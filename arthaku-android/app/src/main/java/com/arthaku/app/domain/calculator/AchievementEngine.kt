package com.arthaku.app.domain.calculator

import com.arthaku.app.data.local.entity.AssetEntity
import com.arthaku.app.data.local.entity.BadgeUnlockEntity
import com.arthaku.app.data.local.entity.EmergencyFundEntity
import com.arthaku.app.data.local.entity.GoalEntity
import com.arthaku.app.data.local.entity.MonthlyCheckEntity
import com.arthaku.app.data.local.entity.MonthlyPlanEntity
import com.arthaku.app.data.local.entity.PriceHistoryEntity
import com.arthaku.app.data.local.entity.TransactionEntity
import com.arthaku.app.data.local.entity.TransactionType
import com.arthaku.app.data.local.entity.UserProgressEntity
import com.arthaku.app.domain.model.AchievementSnapshot
import com.arthaku.app.domain.model.BadgeCatalog
import com.arthaku.app.domain.model.BadgeDefinition
import com.arthaku.app.domain.model.BadgeStatus
import com.arthaku.app.domain.model.LevelTier
import com.arthaku.app.domain.model.PortfolioOverview
import com.arthaku.app.util.RupiahFormatter
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import kotlin.math.abs

data class StreakMetrics(
    val currentStreakMonths: Int,
    val maxHistoricalStreakMonths: Int,
    val completedMonthsCount: Int,
    val totalSavingMonths: Int
)

data class AchievementEvaluationResult(
    val snapshot: AchievementSnapshot,
    val newlyUnlockedBadges: List<BadgeDefinition>,
    val newUnlocksToPersist: List<BadgeUnlockEntity>,
    val updatedProgress: UserProgressEntity,
    val leveledUpTo: LevelTier?
)

/**
 * Mesin pencapaian murni (pure Kotlin) yang menghitung ulang XP, level, streak, dan 16 lencana
 * dari data asli (transaksi, checklist bulanan, target, dana darurat, dan riwayat harga).
 * Lencana yang sudah pernah terbuka tidak pernah dicabut jika transaksi/data dikurangi.
 */
object AchievementEngine {

    const val XP_PER_PURCHASE = 10
    const val XP_COMPLETE_MONTH_BONUS = 30
    const val XP_PER_STREAK_MONTH = 20
    const val XP_PER_BADGE_UNLOCK = 25
    const val XP_PER_GOAL_COMPLETED = 100

    fun evaluate(
        assets: List<AssetEntity>,
        transactions: List<TransactionEntity>,
        priceHistory: List<PriceHistoryEntity>,
        monthlyChecks: List<MonthlyCheckEntity>,
        goals: List<GoalEntity>,
        emergencyFund: EmergencyFundEntity,
        plan: MonthlyPlanEntity,
        overview: PortfolioOverview,
        existingUnlocks: List<BadgeUnlockEntity>,
        previousProgress: UserProgressEntity,
        nowMillis: Long = System.currentTimeMillis()
    ): AchievementEvaluationResult {
        val assetCount = assets.size.coerceAtLeast(1)
        val streakMetrics = calculateStreakMetrics(
            checks = monthlyChecks,
            transactions = transactions,
            totalAssets = assetCount,
            nowMillis = nowMillis
        )
        val effectiveBestStreak = maxOf(
            previousProgress.bestStreakMonths,
            streakMetrics.maxHistoricalStreakMonths,
            streakMetrics.currentStreakMonths
        )

        val buyTxs = transactions.filter {
            it.type == TransactionType.BUY || it.type == TransactionType.INITIAL_TOP_UP
        }
        val buyTxCount = buyTxs.size
        val notedTxCount = transactions.count { it.note.trim().isNotEmpty() }
        val totalModalIdr = overview.totalInvestedCapitalIdr
        val onTimeChecksCount = countOnTimeMonthlyChecks(monthlyChecks, plan)
        val hasTrioMonth = hasAllAssetsInSingleMonth(assets, buyTxs)
        val isBalancedWithin3Pct = overview.totalCurrentValueIdr > 0.0 &&
            overview.assetSummaries.isNotEmpty() &&
            overview.assetSummaries.all { abs(it.allocationDriftPct) <= 3.0 }
        val boughtDuringLoss = hasBoughtDuringPortfolioLoss(
            assets = assets,
            chronologicalTx = transactions.sortedBy { it.timestamp },
            prices = priceHistory.sortedBy { it.recordedAt }
        )

        val completedGoalsCount = goals.count { goal ->
            val currentVal = if (goal.isLinkedToPortfolio) {
                overview.totalCurrentValueIdr
            } else {
                goal.currentSavedIdr
            }
            goal.targetAmountIdr > 0.0 && currentVal >= goal.targetAmountIdr
        }
        val emergencyComplete = emergencyFund.targetAmountIdr > 0.0 &&
            emergencyFund.collectedAmountIdr >= emergencyFund.targetAmountIdr

        // Cek kondisi pemenuhan tiap lencana beserta progress ringkasnya
        val conditionByBadgeId = mapOf(
            "LANGKAH_PERTAMA" to BadgeCheckEval(
                met = buyTxCount >= 1,
                progressText = "${buyTxCount.coerceAtMost(1)}/1 beli",
                fraction = if (buyTxCount >= 1) 1f else 0f
            ),
            "TIGA_BULAN_TEGUH" to BadgeCheckEval(
                met = effectiveBestStreak >= 3,
                progressText = "${effectiveBestStreak.coerceAtMost(3)}/3 bulan",
                fraction = (effectiveBestStreak / 3f).coerceIn(0f, 1f)
            ),
            "SETENGAH_TAHUN" to BadgeCheckEval(
                met = effectiveBestStreak >= 6,
                progressText = "${effectiveBestStreak.coerceAtMost(6)}/6 bulan",
                fraction = (effectiveBestStreak / 6f).coerceIn(0f, 1f)
            ),
            "SETAHUN_PENUH" to BadgeCheckEval(
                met = effectiveBestStreak >= 12,
                progressText = "${effectiveBestStreak.coerceAtMost(12)}/12 bulan",
                fraction = (effectiveBestStreak / 12f).coerceIn(0f, 1f)
            ),
            "TEPAT_WAKTU" to BadgeCheckEval(
                met = onTimeChecksCount >= 3,
                progressText = "${onTimeChecksCount.coerceAtMost(3)}/3 tepat waktu",
                fraction = (onTimeChecksCount / 3f).coerceIn(0f, 1f)
            ),
            "MODAL_100K" to BadgeCheckEval(
                met = totalModalIdr >= 100_000.0,
                progressText = "${RupiahFormatter.formatCompact(totalModalIdr)} / Rp 100 rb",
                fraction = (totalModalIdr / 100_000.0).toFloat().coerceIn(0f, 1f)
            ),
            "MODAL_500K" to BadgeCheckEval(
                met = totalModalIdr >= 500_000.0,
                progressText = "${RupiahFormatter.formatCompact(totalModalIdr)} / Rp 500 rb",
                fraction = (totalModalIdr / 500_000.0).toFloat().coerceIn(0f, 1f)
            ),
            "MODAL_1M" to BadgeCheckEval(
                met = totalModalIdr >= 1_000_000.0,
                progressText = "${RupiahFormatter.formatCompact(totalModalIdr)} / Rp 1 jt",
                fraction = (totalModalIdr / 1_000_000.0).toFloat().coerceIn(0f, 1f)
            ),
            "MODAL_5M" to BadgeCheckEval(
                met = totalModalIdr >= 5_000_000.0,
                progressText = "${RupiahFormatter.formatCompact(totalModalIdr)} / Rp 5 jt",
                fraction = (totalModalIdr / 5_000_000.0).toFloat().coerceIn(0f, 1f)
            ),
            "TIGA_SERANGKAI" to BadgeCheckEval(
                met = hasTrioMonth,
                progressText = if (hasTrioMonth) "3/3 aset sebulan" else "${maxAssetsInAnyMonth(buyTxs)}/${assetCount} aset sebulan",
                fraction = if (hasTrioMonth) 1f else (maxAssetsInAnyMonth(buyTxs).toFloat() / assetCount.toFloat()).coerceIn(0f, 1f)
            ),
            "SEIMBANG" to BadgeCheckEval(
                met = isBalancedWithin3Pct,
                progressText = if (isBalancedWithin3Pct) "Selisih <=3 poin" else "Jaga selisih <=3 poin",
                fraction = if (isBalancedWithin3Pct) 1f else 0f
            ),
            "TAHAN_BANTING" to BadgeCheckEval(
                met = boughtDuringLoss,
                progressText = if (boughtDuringLoss) "1/1 beli saat rugi" else "0/1 beli saat rugi",
                fraction = if (boughtDuringLoss) 1f else 0f
            ),
            "PENULIS_ALASAN" to BadgeCheckEval(
                met = notedTxCount >= 5,
                progressText = "${notedTxCount.coerceAtMost(5)}/5 catatan",
                fraction = (notedTxCount / 5f).coerceIn(0f, 1f)
            ),
            "TARGET_TERCAPAI" to BadgeCheckEval(
                met = completedGoalsCount >= 1,
                progressText = "${completedGoalsCount.coerceAtMost(1)}/1 target selesai",
                fraction = if (completedGoalsCount >= 1) 1f else 0f
            ),
            "PERENCANA" to BadgeCheckEval(
                met = goals.isNotEmpty(),
                progressText = "${goals.size.coerceAtMost(1)}/1 target dibuat",
                fraction = if (goals.isNotEmpty()) 1f else 0f
            ),
            "DANA_AMAN" to BadgeCheckEval(
                met = emergencyComplete,
                progressText = if (emergencyFund.targetAmountIdr > 0.0) {
                    val pct = ((emergencyFund.collectedAmountIdr / emergencyFund.targetAmountIdr) * 100.0).toInt().coerceIn(0, 100)
                    "$pct% dana darurat"
                } else {
                    "Belum ada target"
                },
                fraction = if (emergencyFund.targetAmountIdr > 0.0) {
                    (emergencyFund.collectedAmountIdr / emergencyFund.targetAmountIdr).toFloat().coerceIn(0f, 1f)
                } else 0f
            )
        )

        val unlockById = existingUnlocks.associateBy { it.badgeId }
        val newlyUnlocked = mutableListOf<BadgeDefinition>()
        val newUnlocksToPersist = mutableListOf<BadgeUnlockEntity>()

        val badgeStatuses = BadgeCatalog.all.map { def ->
            val existing = unlockById[def.id]
            val eval = conditionByBadgeId[def.id] ?: BadgeCheckEval(false, "0%", 0f)
            if (existing != null) {
                // Lencana yang sudah terbuka tidak pernah dicabut
                BadgeStatus(
                    definition = def,
                    isUnlocked = true,
                    unlockedAt = existing.unlockedAt,
                    progressText = "Tercapai",
                    progressFraction = 1f
                )
            } else if (eval.met) {
                newlyUnlocked.add(def)
                newUnlocksToPersist.add(BadgeUnlockEntity(badgeId = def.id, unlockedAt = nowMillis))
                BadgeStatus(
                    definition = def,
                    isUnlocked = true,
                    unlockedAt = nowMillis,
                    progressText = "Tercapai",
                    progressFraction = 1f
                )
            } else {
                BadgeStatus(
                    definition = def,
                    isUnlocked = false,
                    unlockedAt = null,
                    progressText = eval.progressText,
                    progressFraction = eval.fraction
                )
            }
        }

        val unlockedCount = badgeStatuses.count { it.isUnlocked }
        val totalXp = (buyTxCount * XP_PER_PURCHASE) +
            (streakMetrics.completedMonthsCount * XP_COMPLETE_MONTH_BONUS) +
            (streakMetrics.currentStreakMonths * XP_PER_STREAK_MONTH) +
            (unlockedCount * XP_PER_BADGE_UNLOCK) +
            (completedGoalsCount * XP_PER_GOAL_COMPLETED)

        val currentLevel = LevelTier.fromXp(totalXp)
        val nextLevel = LevelTier.nextTierFor(currentLevel)
        val xpIntoLevel = (totalXp - currentLevel.minXp).coerceAtLeast(0)
        val xpSpanForNext = if (nextLevel != null) (nextLevel.minXp - currentLevel.minXp).coerceAtLeast(1) else 1
        val levelFraction = if (nextLevel != null) (xpIntoLevel.toFloat() / xpSpanForNext.toFloat()).coerceIn(0f, 1f) else 1f

        val leveledUpTo = if (currentLevel.levelNumber > previousProgress.currentLevelNumber) currentLevel else null
        val updatedProgress = UserProgressEntity(
            id = 1,
            totalXp = totalXp,
            currentLevelNumber = currentLevel.levelNumber,
            bestStreakMonths = effectiveBestStreak,
            lastUpdatedAt = nowMillis
        )

        val latestUnlocked = badgeStatuses
            .filter { it.isUnlocked }
            .sortedByDescending { it.unlockedAt ?: 0L }
            .take(2)

        val snapshot = AchievementSnapshot(
            totalXp = totalXp,
            currentLevel = currentLevel,
            nextLevel = nextLevel,
            levelProgressFraction = levelFraction,
            xpIntoCurrentLevel = xpIntoLevel,
            xpNeededForNextLevel = if (nextLevel != null) (nextLevel.minXp - totalXp).coerceAtLeast(0) else 0,
            currentStreakMonths = streakMetrics.currentStreakMonths,
            bestStreakMonths = effectiveBestStreak,
            totalSavingMonths = streakMetrics.totalSavingMonths,
            unlockedCount = unlockedCount,
            totalBadgeCount = BadgeCatalog.all.size,
            badges = badgeStatuses,
            latestUnlockedBadges = latestUnlocked
        )

        return AchievementEvaluationResult(
            snapshot = snapshot,
            newlyUnlockedBadges = newlyUnlocked,
            newUnlocksToPersist = newUnlocksToPersist,
            updatedProgress = updatedProgress,
            leveledUpTo = leveledUpTo
        )
    }

    fun calculateStreakMetrics(
        checks: List<MonthlyCheckEntity>,
        transactions: List<TransactionEntity>,
        totalAssets: Int,
        nowMillis: Long = System.currentTimeMillis()
    ): StreakMetrics {
        val checkedCountByMonth = checks
            .filter { it.isChecked }
            .groupBy { it.yearMonth }
            .mapValues { (_, list) -> list.distinctBy { it.assetId }.size }

        val completeMonths = checkedCountByMonth
            .filterValues { it >= totalAssets }
            .keys
            .sorted()

        val formatter = SimpleDateFormat("yyyy-MM", Locale.US)
        val currentMonthKey = formatter.format(Date(nowMillis))
        val cal = Calendar.getInstance(Locale("id", "ID")).apply { timeInMillis = nowMillis }

        // Streak saat ini: bulan berjalan yang belum lengkap tidak memutus streak bulan-bulan sebelumnya
        var currentStreak = 0
        if ((checkedCountByMonth[currentMonthKey] ?: 0) >= totalAssets) {
            currentStreak += 1
        }
        while (true) {
            cal.add(Calendar.MONTH, -1)
            val key = formatter.format(cal.time)
            if ((checkedCountByMonth[key] ?: 0) >= totalAssets) {
                currentStreak += 1
            } else {
                break
            }
            if (currentStreak >= 240) break
        }

        // Rekor streak historis dari daftar bulan lengkap
        var maxHistorical = 0
        var run = 0
        var prevIndex: Int? = null
        for (ym in completeMonths) {
            val idx = yearMonthToLinearIndex(ym) ?: continue
            run = if (prevIndex != null && idx == prevIndex + 1) run + 1 else 1
            if (run > maxHistorical) maxHistorical = run
            prevIndex = idx
        }

        val savingMonths = (checkedCountByMonth.filterValues { it > 0 }.keys +
            transactions.filter { it.type != TransactionType.SELL }
                .map { formatter.format(Date(it.timestamp)) })
            .distinct()
            .size

        return StreakMetrics(
            currentStreakMonths = currentStreak,
            maxHistoricalStreakMonths = maxOf(maxHistorical, currentStreak),
            completedMonthsCount = completeMonths.size,
            totalSavingMonths = savingMonths
        )
    }

    private fun countOnTimeMonthlyChecks(
        checks: List<MonthlyCheckEntity>,
        plan: MonthlyPlanEntity
    ): Int {
        val parser = SimpleDateFormat("yyyy-MM", Locale.US)
        return checks.count { check ->
            if (!check.isChecked || check.checkedAt == null) return@count false
            val monthDate = runCatching { parser.parse(check.yearMonth) }.getOrNull() ?: return@count false
            val reminderCal = Calendar.getInstance(Locale("id", "ID")).apply {
                time = monthDate
                val maxDay = getActualMaximum(Calendar.DAY_OF_MONTH)
                set(Calendar.DAY_OF_MONTH, plan.purchaseDayOfMonth.coerceIn(1, maxDay))
                set(Calendar.HOUR_OF_DAY, plan.reminderHour.coerceIn(0, 23))
                set(Calendar.MINUTE, plan.reminderMinute.coerceIn(0, 59))
                set(Calendar.SECOND, 0)
                set(Calendar.MILLISECOND, 0)
            }
            val diff = check.checkedAt - reminderCal.timeInMillis
            diff in 0L..86_400_000L
        }
    }

    private fun hasAllAssetsInSingleMonth(
        assets: List<AssetEntity>,
        buyTxs: List<TransactionEntity>
    ): Boolean {
        if (assets.isEmpty()) return false
        val requiredIds = assets.map { it.id }.toSet()
        val formatter = SimpleDateFormat("yyyy-MM", Locale.US)
        return buyTxs
            .groupBy { formatter.format(Date(it.timestamp)) }
            .any { (_, list) -> list.map { it.assetId }.toSet().containsAll(requiredIds) }
    }

    private fun maxAssetsInAnyMonth(buyTxs: List<TransactionEntity>): Int {
        if (buyTxs.isEmpty()) return 0
        val formatter = SimpleDateFormat("yyyy-MM", Locale.US)
        return buyTxs
            .groupBy { formatter.format(Date(it.timestamp)) }
            .maxOfOrNull { (_, list) -> list.distinctBy { it.assetId }.size } ?: 0
    }

    private fun hasBoughtDuringPortfolioLoss(
        assets: List<AssetEntity>,
        chronologicalTx: List<TransactionEntity>,
        prices: List<PriceHistoryEntity>
    ): Boolean {
        if (chronologicalTx.isEmpty()) return false
        val unitsMap = mutableMapOf<String, Double>()
        val costMap = mutableMapOf<String, Double>()
        val priceMap = mutableMapOf<String, Double>()
        assets.forEach {
            unitsMap[it.id] = 0.0
            costMap[it.id] = 0.0
            priceMap[it.id] = 0.0
        }

        var priceIdx = 0
        for (tx in chronologicalTx) {
            while (priceIdx < prices.size && prices[priceIdx].recordedAt <= tx.timestamp) {
                val p = prices[priceIdx]
                priceMap[p.assetId] = p.pricePerUnit
                priceIdx++
            }

            if (tx.type == TransactionType.BUY || tx.type == TransactionType.INITIAL_TOP_UP) {
                val totalCostBefore = costMap.values.sum()
                val totalValBefore = assets.sumOf { a ->
                    (unitsMap[a.id] ?: 0.0) * (priceMap[a.id] ?: 0.0)
                }
                if (totalCostBefore > 0.0 && totalValBefore < totalCostBefore) {
                    return true
                }
            }

            val prevUnits = unitsMap[tx.assetId] ?: 0.0
            val prevCost = costMap[tx.assetId] ?: 0.0
            if (tx.pricePerUnit > 0.0) priceMap[tx.assetId] = tx.pricePerUnit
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
        }
        return false
    }

    private fun yearMonthToLinearIndex(ym: String): Int? {
        val parts = ym.split("-")
        if (parts.size != 2) return null
        val y = parts[0].toIntOrNull() ?: return null
        val m = parts[1].toIntOrNull() ?: return null
        return y * 12 + (m - 1)
    }

    private data class BadgeCheckEval(
        val met: Boolean,
        val progressText: String,
        val fraction: Float
    )
}
