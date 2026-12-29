package com.arthaku.app.data.repository

import androidx.room.withTransaction
import com.arthaku.app.data.local.ArthakuDatabase
import com.arthaku.app.data.local.SampleDataProvider
import com.arthaku.app.data.local.entity.AssetCategory
import com.arthaku.app.data.local.entity.AssetEntity
import com.arthaku.app.data.local.entity.EmergencyFundEntity
import com.arthaku.app.data.local.entity.GoalEntity
import com.arthaku.app.data.local.entity.MonthlyCheckEntity
import com.arthaku.app.data.local.entity.MonthlyPlanEntity
import com.arthaku.app.data.local.entity.PriceHistoryEntity
import com.arthaku.app.data.local.entity.SettingEntity
import com.arthaku.app.data.local.entity.TransactionEntity
import com.arthaku.app.data.local.entity.TransactionType
import com.arthaku.app.data.local.entity.UserProgressEntity
import com.arthaku.app.data.remote.MarketPriceSyncService
import com.arthaku.app.domain.calculator.AchievementEngine
import com.arthaku.app.domain.model.AchievementSnapshot
import com.arthaku.app.domain.model.AssetPortfolioSummary
import com.arthaku.app.domain.model.CelebrationEvent
import com.arthaku.app.domain.model.PortfolioGrowthPoint
import com.arthaku.app.domain.model.PortfolioOverview
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.flowOn
import kotlinx.coroutines.flow.map
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

class ArthakuRepository(
    private val database: ArthakuDatabase
) {
    private val assetDao = database.assetDao()
    private val transactionDao = database.transactionDao()
    private val priceHistoryDao = database.priceHistoryDao()
    private val monthlyPlanDao = database.monthlyPlanDao()
    private val monthlyCheckDao = database.monthlyCheckDao()
    private val goalDao = database.goalDao()
    private val emergencyFundDao = database.emergencyFundDao()
    private val settingDao = database.settingDao()
    private val badgeUnlockDao = database.badgeUnlockDao()
    private val userProgressDao = database.userProgressDao()

    val assetsFlow: Flow<List<AssetEntity>> = assetDao.observeAllAssets()
    val transactionsFlow: Flow<List<TransactionEntity>> = transactionDao.observeAllTransactions()
    val priceHistoryFlow: Flow<List<PriceHistoryEntity>> = priceHistoryDao.observeAllPriceHistory()
    val monthlyPlanFlow: Flow<MonthlyPlanEntity> = monthlyPlanDao.observePlan().map { it ?: MonthlyPlanEntity() }
    val allMonthlyChecksFlow: Flow<List<MonthlyCheckEntity>> = monthlyCheckDao.observeAllChecks()
    val goalsFlow: Flow<List<GoalEntity>> = goalDao.observeAllGoals()
    val emergencyFundFlow: Flow<EmergencyFundEntity> =
        emergencyFundDao.observeEmergencyFund().map { it ?: EmergencyFundEntity() }
    val settingsFlow: Flow<SettingEntity> = settingDao.observeSettings().map { it ?: SettingEntity() }
    val badgeUnlocksFlow = badgeUnlockDao.observeAllUnlocks()
    val userProgressFlow: Flow<UserProgressEntity> =
        userProgressDao.observeUserProgress().map { it ?: UserProgressEntity() }

    val portfolioOverviewFlow: Flow<PortfolioOverview> = combine(
        assetsFlow,
        transactionDao.observeAllTransactionsChronological(),
        priceHistoryFlow,
        allMonthlyChecksFlow
    ) { assets, chronologicalTx, prices, checks ->
        computePortfolioOverview(assets, chronologicalTx, prices, checks)
    }.flowOn(Dispatchers.Default)

    private val achievementCoreInputsFlow = combine(
        assetsFlow,
        transactionDao.observeAllTransactionsChronological(),
        priceHistoryFlow,
        allMonthlyChecksFlow,
        goalsFlow
    ) { assets, txs, prices, checks, goals ->
        AchievementCoreInputs(assets, txs, prices, checks, goals)
    }

    private val achievementContextInputsFlow = combine(
        emergencyFundFlow,
        monthlyPlanFlow,
        portfolioOverviewFlow,
        badgeUnlocksFlow,
        userProgressFlow
    ) { emergency, plan, overview, unlocks, progress ->
        AchievementContextInputs(emergency, plan, overview, unlocks, progress)
    }

    val achievementSnapshotFlow: Flow<AchievementSnapshot> = combine(
        achievementCoreInputsFlow,
        achievementContextInputsFlow
    ) { core, ctx ->
        AchievementEngine.evaluate(
            assets = core.assets,
            transactions = core.transactions,
            priceHistory = core.prices,
            monthlyChecks = core.checks,
            goals = core.goals,
            emergencyFund = ctx.emergency,
            plan = ctx.plan,
            overview = ctx.overview,
            existingUnlocks = ctx.unlocks,
            previousProgress = ctx.progress
        ).snapshot
    }.flowOn(Dispatchers.Default)

    suspend fun ensureDefaultsPresent() {
        if (assetDao.getAllAssetsOnce().isEmpty()) {
            assetDao.insertAll(ArthakuDatabase.defaultAssets())
        }
        if (monthlyPlanDao.getPlanOnce() == null) {
            monthlyPlanDao.upsert(MonthlyPlanEntity())
        }
        if (settingDao.getSettingsOnce() == null) {
            settingDao.upsert(SettingEntity())
        }
        if (userProgressDao.getUserProgressOnce() == null) {
            userProgressDao.upsert(UserProgressEntity())
        }
    }

    suspend fun getPlanOnce(): MonthlyPlanEntity =
        monthlyPlanDao.getPlanOnce() ?: MonthlyPlanEntity()

    suspend fun getAllChecksOnce(yearMonth: String): List<MonthlyCheckEntity> {
        val assets = assetDao.getAllAssetsOnce()
        return assets.mapNotNull { monthlyCheckDao.getCheck(yearMonth, it.id) }
    }

    suspend fun getAllTransactionsOnce(): List<TransactionEntity> =
        transactionDao.getAllOnce()

    suspend fun setDarkTheme(isDark: Boolean) {
        val current = settingDao.getSettingsOnce() ?: SettingEntity()
        settingDao.upsert(current.copy(isDarkTheme = isDark))
    }

    suspend fun toggleDarkTheme() {
        val current = settingDao.getSettingsOnce() ?: SettingEntity()
        settingDao.upsert(current.copy(isDarkTheme = !current.isDarkTheme))
    }

    suspend fun setHideBalances(hide: Boolean) {
        val current = settingDao.getSettingsOnce() ?: SettingEntity()
        settingDao.upsert(current.copy(hideBalances = hide))
    }

    suspend fun updateAppLockSettings(
        enabled: Boolean,
        pinHash: String,
        biometricEnabled: Boolean
    ) {
        val current = settingDao.getSettingsOnce() ?: SettingEntity()
        settingDao.upsert(
            current.copy(
                appLockEnabled = enabled,
                pinHash = pinHash,
                biometricEnabled = biometricEnabled
            )
        )
    }

    suspend fun setCelebrationEffectsEnabled(enabled: Boolean) {
        val current = settingDao.getSettingsOnce() ?: SettingEntity()
        settingDao.upsert(current.copy(celebrationEffectsEnabled = enabled))
    }

    suspend fun recalculateAchievements(): List<CelebrationEvent> {
        return database.withTransaction {
            val assets = assetDao.getAllAssetsOnce()
            val chronologicalTx = transactionDao.observeAllTransactionsChronological().first()
            val prices = priceHistoryDao.observeAllPriceHistory().first()
            val checks = monthlyCheckDao.observeAllChecks().first()
            val goals = goalDao.observeAllGoals().first()
            val emergency = emergencyFundDao.observeEmergencyFund().first() ?: EmergencyFundEntity()
            val plan = monthlyPlanDao.getPlanOnce() ?: MonthlyPlanEntity()
            val overview = computePortfolioOverview(assets, chronologicalTx, prices, checks)
            val existingUnlocks = badgeUnlockDao.getAllUnlocksOnce()
            val prevProgress = userProgressDao.getUserProgressOnce() ?: UserProgressEntity()

            val eval = AchievementEngine.evaluate(
                assets = assets,
                transactions = chronologicalTx,
                priceHistory = prices,
                monthlyChecks = checks,
                goals = goals,
                emergencyFund = emergency,
                plan = plan,
                overview = overview,
                existingUnlocks = existingUnlocks,
                previousProgress = prevProgress
            )

            if (eval.newUnlocksToPersist.isNotEmpty()) {
                badgeUnlockDao.insertAllIgnore(eval.newUnlocksToPersist)
            }
            userProgressDao.upsert(eval.updatedProgress)

            val events = mutableListOf<CelebrationEvent>()
            eval.newlyUnlockedBadges.forEach { badge ->
                events.add(CelebrationEvent.BadgeUnlocked(badge))
            }
            eval.leveledUpTo?.let { nextTier ->
                events.add(CelebrationEvent.LevelUp(nextTier, eval.updatedProgress.totalXp))
            }
            events
        }
    }

    suspend fun loadSampleDataIfRequested() {
        database.withTransaction {
            ensureDefaultsPresent()
            val now = System.currentTimeMillis()
            transactionDao.deleteAll()
            priceHistoryDao.deleteAll()
            monthlyCheckDao.deleteAll()
            goalDao.deleteAll()
            badgeUnlockDao.deleteAll()
            userProgressDao.upsert(UserProgressEntity())

            transactionDao.insertAll(SampleDataProvider.generateSampleTransactions(now))
            priceHistoryDao.insertAll(SampleDataProvider.generateSamplePriceHistory(now))
            monthlyCheckDao.upsertAll(SampleDataProvider.generateSampleMonthlyChecks(now))
            goalDao.insertAll(SampleDataProvider.generateSampleGoals(now))
            emergencyFundDao.upsert(SampleDataProvider.generateSampleEmergencyFund(now))

            val currentSetting = settingDao.getSettingsOnce() ?: SettingEntity()
            settingDao.upsert(currentSetting.copy(isSampleDataLoaded = true))
        }
    }

    suspend fun resetAllUserData() {
        database.withTransaction {
            transactionDao.deleteAll()
            priceHistoryDao.deleteAll()
            monthlyCheckDao.deleteAll()
            goalDao.deleteAll()
            badgeUnlockDao.deleteAll()
            userProgressDao.upsert(UserProgressEntity())
            assetDao.insertAll(ArthakuDatabase.defaultAssets())
            monthlyPlanDao.upsert(MonthlyPlanEntity())
            emergencyFundDao.upsert(EmergencyFundEntity(targetAmountIdr = 3_000_000.0, collectedAmountIdr = 0.0))
            val currentSetting = settingDao.getSettingsOnce() ?: SettingEntity()
            settingDao.upsert(currentSetting.copy(isSampleDataLoaded = false))
        }
    }

    suspend fun saveTransaction(transaction: TransactionEntity, autoMarkMonthCheck: Boolean = true): Long {
        return database.withTransaction {
            val id = if (transaction.id == 0L) {
                transactionDao.insert(transaction)
            } else {
                transactionDao.update(transaction)
                transaction.id
            }
            if (autoMarkMonthCheck && (transaction.type == TransactionType.BUY || transaction.type == TransactionType.INITIAL_TOP_UP)) {
                val ym = yearMonthFromTimestamp(transaction.timestamp)
                val existing = monthlyCheckDao.getCheck(ym, transaction.assetId)
                monthlyCheckDao.upsert(
                    (existing ?: MonthlyCheckEntity(yearMonth = ym, assetId = transaction.assetId)).copy(
                        isChecked = true,
                        checkedAt = System.currentTimeMillis(),
                        linkedTransactionId = id
                    )
                )
            }
            id
        }
    }

    suspend fun deleteTransaction(transaction: TransactionEntity) =
        transactionDao.delete(transaction)

    suspend fun recordPriceUpdate(assetId: String, pricePerUnit: Double, recordedAt: Long = System.currentTimeMillis()) {
        priceHistoryDao.insert(
            PriceHistoryEntity(
                assetId = assetId,
                pricePerUnit = pricePerUnit,
                recordedAt = recordedAt
            )
        )
    }

    suspend fun deletePriceHistory(entry: PriceHistoryEntity) =
        priceHistoryDao.delete(entry)

    suspend fun updatePlanAndAllocations(plan: MonthlyPlanEntity, assets: List<AssetEntity>) {
        database.withTransaction {
            monthlyPlanDao.upsert(plan)
            assetDao.updateAssets(assets)
        }
    }

    suspend fun updateAssets(assets: List<AssetEntity>) {
        assetDao.updateAssets(assets)
    }

    suspend fun setAutoSyncMarketPriceWeekly(enabled: Boolean) {
        val current = getPlanOnce()
        monthlyPlanDao.upsert(current.copy(autoSyncMarketPriceWeekly = enabled))
    }

    suspend fun syncWeeklyMarketPrices(): Int {
        val result = MarketPriceSyncService.fetchPublicMarketPricesIdr()
        val assets = assetDao.getAllAssetsOnce()
        var updatedCount = 0
        val now = result.fetchedAt

        result.btcPriceIdr?.let { btcIdr ->
            priceHistoryDao.insert(
                PriceHistoryEntity(
                    assetId = AssetCategory.BTC.id,
                    pricePerUnit = btcIdr,
                    recordedAt = now
                )
            )
            updatedCount++
        }

        result.etfQqqPriceIdr?.let { qqqIdr ->
            priceHistoryDao.insert(
                PriceHistoryEntity(
                    assetId = AssetCategory.ETF.id,
                    pricePerUnit = qqqIdr,
                    recordedAt = now
                )
            )
            updatedCount++
        }

        // Reksadana tidak memiliki API publik terbuka dari Ajaib; perbarui estimasi NAB mingguan dari harga terakhir jika sudah > 6 hari
        val rdAsset = assets.firstOrNull { it.id == AssetCategory.REKSADANA.id }
        val lastRd = priceHistoryDao.getLatestPriceForAsset(AssetCategory.REKSADANA.id)
        if (rdAsset != null && lastRd != null && (now - lastRd.recordedAt) >= 6 * 86_400_000L) {
            val estPrice = MarketPriceSyncService.estimateWeeklyReksadanaPrice(
                lastKnownPrice = lastRd.pricePerUnit,
                annualReturnPct = rdAsset.annualReturnAssumptionPct
            )
            priceHistoryDao.insert(
                PriceHistoryEntity(
                    assetId = AssetCategory.REKSADANA.id,
                    pricePerUnit = estPrice,
                    recordedAt = now
                )
            )
            updatedCount++
        }

        val currentPlan = getPlanOnce()
        monthlyPlanDao.upsert(currentPlan.copy(lastPriceSyncAt = now))
        return updatedCount
    }

    suspend fun markMonthlyCheck(yearMonth: String, assetId: String, checked: Boolean, linkedTxId: Long? = null) {
        val existing = monthlyCheckDao.getCheck(yearMonth, assetId)
        val entity = (existing ?: MonthlyCheckEntity(yearMonth = yearMonth, assetId = assetId)).copy(
            isChecked = checked,
            checkedAt = if (checked) System.currentTimeMillis() else null,
            linkedTransactionId = linkedTxId ?: existing?.linkedTransactionId
        )
        monthlyCheckDao.upsert(entity)
    }

    suspend fun saveGoal(goal: GoalEntity) {
        if (goal.id == 0L) {
            goalDao.insert(goal)
        } else {
            goalDao.update(goal)
        }
    }

    suspend fun deleteGoal(goal: GoalEntity) {
        goalDao.delete(goal)
    }

    suspend fun updateEmergencyFund(targetAmountIdr: Double, collectedAmountIdr: Double) {
        emergencyFundDao.upsert(
            EmergencyFundEntity(
                id = 1,
                targetAmountIdr = targetAmountIdr.coerceAtLeast(0.0),
                collectedAmountIdr = collectedAmountIdr.coerceAtLeast(0.0),
                updatedAt = System.currentTimeMillis()
            )
        )
    }

    private fun computePortfolioOverview(
        assets: List<AssetEntity>,
        chronologicalTx: List<TransactionEntity>,
        prices: List<PriceHistoryEntity>,
        checks: List<MonthlyCheckEntity>
    ): PortfolioOverview {
        val latestPriceByAsset = prices
            .groupBy { it.assetId }
            .mapValues { (_, entries) -> entries.maxByOrNull { it.recordedAt }?.pricePerUnit }

        val rawSummaries = assets.map { asset ->
            val assetTxs = chronologicalTx.filter { it.assetId == asset.id }
            var netUnits = 0.0
            var netCostBasis = 0.0
            var lastTxPrice = 0.0

            for (tx in assetTxs) {
                lastTxPrice = tx.pricePerUnit
                when (tx.type) {
                    TransactionType.BUY, TransactionType.INITIAL_TOP_UP -> {
                        netUnits += tx.units
                        netCostBasis += tx.amountIdr + tx.feeIdr
                    }
                    TransactionType.SELL -> {
                        if (netUnits > 0.0 && tx.units > 0.0) {
                            val avgCost = netCostBasis / netUnits
                            val unitsSold = tx.units.coerceAtMost(netUnits)
                            netUnits -= unitsSold
                            netCostBasis = (netCostBasis - avgCost * unitsSold).coerceAtLeast(0.0)
                        }
                    }
                }
            }

            val avgBuyPrice = if (netUnits > 0.0) netCostBasis / netUnits else 0.0
            val latestPrice = latestPriceByAsset[asset.id] ?: lastTxPrice
            val currentValue = if (netUnits > 0.0 && latestPrice > 0.0) netUnits * latestPrice else 0.0
            val profitLossIdr = currentValue - netCostBasis
            val profitLossPct = if (netCostBasis > 0.0) (profitLossIdr / netCostBasis) * 100.0 else 0.0

            AssetPortfolioSummary(
                asset = asset,
                totalUnits = netUnits,
                averageBuyPriceIdr = avgBuyPrice,
                investedCapitalIdr = netCostBasis,
                latestPriceIdr = latestPrice,
                currentValueIdr = currentValue,
                profitLossIdr = profitLossIdr,
                profitLossPct = profitLossPct,
                actualAllocationPct = 0.0
            )
        }

        val totalValue = rawSummaries.sumOf { it.currentValueIdr }
        val totalCapital = rawSummaries.sumOf { it.investedCapitalIdr }
        val totalProfitLoss = totalValue - totalCapital
        val totalProfitLossPct = if (totalCapital > 0.0) (totalProfitLoss / totalCapital) * 100.0 else 0.0

        val summariesWithShare = rawSummaries.map { summary ->
            val share = if (totalValue > 0.0) (summary.currentValueIdr / totalValue) * 100.0 else 0.0
            summary.copy(actualAllocationPct = share)
        }

        val currentMonthKey = currentYearMonthKey()
        val currentMonthCheckedCount = checks
            .filter { it.yearMonth == currentMonthKey && it.isChecked }
            .distinctBy { it.assetId }
            .size
        val streak = calculateConsecutiveMonthsStreak(checks, assets.size.coerceAtLeast(1), currentMonthKey)
        val growthHistory = buildGrowthHistory(assets, chronologicalTx, prices)

        return PortfolioOverview(
            assetSummaries = summariesWithShare,
            totalCurrentValueIdr = totalValue,
            totalInvestedCapitalIdr = totalCapital,
            totalProfitLossIdr = totalProfitLoss,
            totalProfitLossPct = totalProfitLossPct,
            currentMonthCheckedCount = currentMonthCheckedCount,
            totalPostCount = assets.size,
            consecutiveMonthsStreak = streak,
            growthHistory = growthHistory
        )
    }

    private fun buildGrowthHistory(
        assets: List<AssetEntity>,
        chronologicalTx: List<TransactionEntity>,
        prices: List<PriceHistoryEntity>
    ): List<PortfolioGrowthPoint> {
        if (chronologicalTx.isEmpty()) return emptyList()

        val allTimestamps = (chronologicalTx.map { it.timestamp } + prices.map { it.recordedAt })
            .distinct()
            .sorted()
        if (allTimestamps.isEmpty()) return emptyList()

        val labelFormat = SimpleDateFormat("dd MMM", Locale("id", "ID"))
        val unitsMap = mutableMapOf<String, Double>()
        val costMap = mutableMapOf<String, Double>()
        val priceMap = mutableMapOf<String, Double>()
        for (asset in assets) {
            unitsMap[asset.id] = 0.0
            costMap[asset.id] = 0.0
            priceMap[asset.id] = 0.0
        }

        var txIndex = 0
        var priceIndex = 0
        val sortedPrices = prices.sortedBy { it.recordedAt }
        val rawPoints = mutableListOf<PortfolioGrowthPoint>()

        for (ts in allTimestamps) {
            while (txIndex < chronologicalTx.size && chronologicalTx[txIndex].timestamp <= ts) {
                val tx = chronologicalTx[txIndex]
                val prevUnits = unitsMap[tx.assetId] ?: 0.0
                val prevCost = costMap[tx.assetId] ?: 0.0
                if (tx.pricePerUnit > 0.0) {
                    priceMap[tx.assetId] = tx.pricePerUnit
                }
                when (tx.type) {
                    TransactionType.BUY, TransactionType.INITIAL_TOP_UP -> {
                        unitsMap[tx.assetId] = prevUnits + tx.units
                        costMap[tx.assetId] = prevCost + tx.amountIdr + tx.feeIdr
                    }
                    TransactionType.SELL -> {
                        if (prevUnits > 0.0 && tx.units > 0.0) {
                            val avg = prevCost / prevUnits
                            val sold = tx.units.coerceAtMost(prevUnits)
                            unitsMap[tx.assetId] = prevUnits - sold
                            costMap[tx.assetId] = (prevCost - avg * sold).coerceAtLeast(0.0)
                        }
                    }
                }
                txIndex++
            }
            while (priceIndex < sortedPrices.size && sortedPrices[priceIndex].recordedAt <= ts) {
                val pr = sortedPrices[priceIndex]
                priceMap[pr.assetId] = pr.pricePerUnit
                priceIndex++
            }

            val totalCap = costMap.values.sum()
            val totalVal = assets.sumOf { a ->
                (unitsMap[a.id] ?: 0.0) * (priceMap[a.id] ?: 0.0)
            }
            rawPoints.add(
                PortfolioGrowthPoint(
                    timestamp = ts,
                    label = labelFormat.format(Date(ts)),
                    portfolioValueIdr = totalVal,
                    investedCapitalIdr = totalCap
                )
            )
        }

        // Gabungkan titik di hari yang sama agar grafik bersih dan cepat dirender
        return rawPoints
            .groupBy { it.label }
            .values
            .map { it.last() }
    }

    private fun calculateConsecutiveMonthsStreak(
        checks: List<MonthlyCheckEntity>,
        totalAssets: Int,
        currentYearMonth: String
    ): Int {
        val checkedCountByMonth = checks
            .filter { it.isChecked }
            .groupBy { it.yearMonth }
            .mapValues { (_, list) -> list.distinctBy { it.assetId }.size }

        val formatter = SimpleDateFormat("yyyy-MM", Locale.US)
        val cal = Calendar.getInstance(Locale("id", "ID"))
        var streak = 0

        val currentCount = checkedCountByMonth[currentYearMonth] ?: 0
        if (currentCount >= totalAssets) {
            streak += 1
        }

        while (true) {
            cal.add(Calendar.MONTH, -1)
            val key = formatter.format(cal.time)
            val count = checkedCountByMonth[key] ?: 0
            if (count >= totalAssets) {
                streak += 1
            } else {
                break
            }
            if (streak >= 120) break
        }
        return streak
    }

    private data class AchievementCoreInputs(
        val assets: List<AssetEntity>,
        val transactions: List<TransactionEntity>,
        val prices: List<PriceHistoryEntity>,
        val checks: List<MonthlyCheckEntity>,
        val goals: List<GoalEntity>
    )

    private data class AchievementContextInputs(
        val emergency: EmergencyFundEntity,
        val plan: MonthlyPlanEntity,
        val overview: PortfolioOverview,
        val unlocks: List<com.arthaku.app.data.local.entity.BadgeUnlockEntity>,
        val progress: UserProgressEntity
    )

    companion object {
        fun currentYearMonthKey(): String {
            val formatter = SimpleDateFormat("yyyy-MM", Locale.US)
            return formatter.format(Calendar.getInstance(Locale("id", "ID")).time)
        }

        fun yearMonthFromTimestamp(timestamp: Long): String {
            val formatter = SimpleDateFormat("yyyy-MM", Locale.US)
            return formatter.format(Date(timestamp))
        }
    }
}
