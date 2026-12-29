package com.arthaku.app.ui.viewmodel

import android.app.Application
import android.net.Uri
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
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
import com.arthaku.app.data.repository.ArthakuRepository
import com.arthaku.app.domain.calculator.RebalanceCalculator
import com.arthaku.app.domain.model.AchievementSnapshot
import com.arthaku.app.domain.model.BadgeCatalog
import com.arthaku.app.domain.model.BadgeStatus
import com.arthaku.app.domain.model.CelebrationEvent
import com.arthaku.app.domain.model.LevelTier
import com.arthaku.app.domain.model.PortfolioOverview
import com.arthaku.app.domain.model.RebalanceAdvice
import com.arthaku.app.reminder.ReminderScheduler
import com.arthaku.app.util.OfflineDataManager
import com.arthaku.app.util.PinSecurityHelper
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.flowOn
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

data class CatatPrefill(
    val assetId: String,
    val suggestedAmountIdr: Double,
    val latestPriceIdr: Double,
    val timestamp: Long = System.currentTimeMillis()
)

data class ArthakuUiState(
    val assets: List<AssetEntity> = emptyList(),
    val transactions: List<TransactionEntity> = emptyList(),
    val priceHistory: List<PriceHistoryEntity> = emptyList(),
    val monthlyChecks: List<MonthlyCheckEntity> = emptyList(),
    val goals: List<GoalEntity> = emptyList(),
    val emergencyFund: EmergencyFundEntity = EmergencyFundEntity(),
    val plan: MonthlyPlanEntity = MonthlyPlanEntity(),
    val settings: SettingEntity = SettingEntity(),
    val overview: PortfolioOverview = PortfolioOverview(
        assetSummaries = emptyList(),
        totalCurrentValueIdr = 0.0,
        totalInvestedCapitalIdr = 0.0,
        totalProfitLossIdr = 0.0,
        totalProfitLossPct = 0.0,
        currentMonthCheckedCount = 0,
        totalPostCount = 3,
        consecutiveMonthsStreak = 0,
        growthHistory = emptyList()
    ),
    val rebalanceAdvice: RebalanceAdvice = RebalanceAdvice(
        needsRebalancing = false,
        headline = "",
        detail = "",
        items = emptyList()
    ),
    val achievements: AchievementSnapshot = AchievementSnapshot(
        totalXp = 0,
        currentLevel = LevelTier.PEMULA,
        nextLevel = LevelTier.PENABUNG,
        levelProgressFraction = 0f,
        xpIntoCurrentLevel = 0,
        xpNeededForNextLevel = 100,
        currentStreakMonths = 0,
        bestStreakMonths = 0,
        totalSavingMonths = 0,
        unlockedCount = 0,
        totalBadgeCount = BadgeCatalog.all.size,
        badges = BadgeCatalog.all.map {
            BadgeStatus(
                definition = it,
                isUnlocked = false,
                unlockedAt = null,
                progressText = "0%",
                progressFraction = 0f
            )
        },
        latestUnlockedBadges = emptyList()
    )
)

class ArthakuAppViewModel(
    application: Application,
    private val repository: ArthakuRepository
) : AndroidViewModel(application) {

    private val primaryDataFlow = combine(
        repository.assetsFlow,
        repository.transactionsFlow,
        repository.priceHistoryFlow,
        repository.allMonthlyChecksFlow,
        repository.goalsFlow
    ) { assets, transactions, prices, checks, goals ->
        PrimaryDataBundle(assets, transactions, prices, checks, goals)
    }

    private val configDataFlow = combine(
        repository.emergencyFundFlow,
        repository.monthlyPlanFlow,
        repository.settingsFlow,
        repository.portfolioOverviewFlow,
        repository.achievementSnapshotFlow
    ) { emergency, plan, settings, overview, achievements ->
        ConfigDataBundle(emergency, plan, settings, overview, achievements)
    }

    val uiState: StateFlow<ArthakuUiState> = combine(
        primaryDataFlow,
        configDataFlow
    ) { primary, config ->
        val rebalanceAdvice = RebalanceCalculator.evaluate(
            summaries = config.overview.assetSummaries,
            monthlyBudgetIdr = config.plan.monthlyAmountIdr,
            thresholdPct = config.plan.rebalanceThresholdPct
        )
        ArthakuUiState(
            assets = primary.assets,
            transactions = primary.transactions,
            priceHistory = primary.priceHistory,
            monthlyChecks = primary.checks,
            goals = primary.goals,
            emergencyFund = config.emergency,
            plan = config.plan,
            settings = config.settings,
            overview = config.overview,
            rebalanceAdvice = rebalanceAdvice,
            achievements = config.achievements
        )
    }
        .flowOn(Dispatchers.Default)
        .stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(5_000),
            initialValue = ArthakuUiState()
        )

    private val _catatPrefill = MutableStateFlow<CatatPrefill?>(null)
    val catatPrefill: StateFlow<CatatPrefill?> = _catatPrefill.asStateFlow()

    private val _catatSubTabTarget = MutableStateFlow<Int?>(null)
    val catatSubTabTarget: StateFlow<Int?> = _catatSubTabTarget.asStateFlow()

    private val _isUnlocked = MutableStateFlow(false)
    val isUnlocked: StateFlow<Boolean> = _isUnlocked.asStateFlow()

    private val _snackbarEvents = MutableSharedFlow<String>(extraBufferCapacity = 4)
    val snackbarEvents: SharedFlow<String> = _snackbarEvents.asSharedFlow()

    private val _csvShareEvents = MutableSharedFlow<Uri>(extraBufferCapacity = 2)
    val csvShareEvents: SharedFlow<Uri> = _csvShareEvents.asSharedFlow()

    private val _isSyncingPrices = MutableStateFlow(false)
    val isSyncingPrices: StateFlow<Boolean> = _isSyncingPrices.asStateFlow()

    private val celebrationQueue = ArrayDeque<CelebrationEvent>()
    private val _activeCelebration = MutableStateFlow<CelebrationEvent?>(null)
    val activeCelebration: StateFlow<CelebrationEvent?> = _activeCelebration.asStateFlow()

    init {
        viewModelScope.launch {
            repository.ensureDefaultsPresent()
            repository.recalculateAchievements()
            val plan = repository.getPlanOnce()
            ReminderScheduler.scheduleAll(getApplication(), plan)
        }
    }

    fun dismissCurrentCelebration() {
        _activeCelebration.value = if (celebrationQueue.isEmpty()) {
            null
        } else {
            celebrationQueue.removeFirst()
        }
    }

    private fun enqueueCelebrations(events: List<CelebrationEvent>) {
        if (!uiState.value.settings.celebrationEffectsEnabled || events.isEmpty()) return
        events.forEach { celebrationQueue.addLast(it) }
        if (_activeCelebration.value == null && celebrationQueue.isNotEmpty()) {
            _activeCelebration.value = celebrationQueue.removeFirst()
        }
    }

    fun setCelebrationEffectsEnabled(enabled: Boolean) {
        viewModelScope.launch {
            repository.setCelebrationEffectsEnabled(enabled)
        }
    }

    fun recalculateAchievementsManually() {
        viewModelScope.launch {
            val events = repository.recalculateAchievements()
            enqueueCelebrations(events)
            _snackbarEvents.tryEmit("Pencapaian & level berhasil dihitung ulang.")
        }
    }

    fun requestCatatPrefill(assetId: String) {
        val state = uiState.value
        val asset = state.assets.firstOrNull { it.id == assetId }
        val targetPct = asset?.targetAllocationPct ?: 0.0
        val suggestedAmount = state.plan.monthlyAmountIdr * (targetPct / 100.0)
        val latestPrice = state.overview.assetSummaries
            .firstOrNull { it.asset.id == assetId }
            ?.latestPriceIdr ?: 0.0
        _catatPrefill.value = CatatPrefill(
            assetId = assetId,
            suggestedAmountIdr = suggestedAmount,
            latestPriceIdr = latestPrice
        )
    }

    fun clearCatatPrefill() {
        _catatPrefill.value = null
    }

    fun requestCatatSubTab(subTabIndex: Int) {
        _catatSubTabTarget.value = subTabIndex
    }

    fun clearCatatSubTabTarget() {
        _catatSubTabTarget.value = null
    }

    fun toggleTheme() {
        viewModelScope.launch { repository.toggleDarkTheme() }
    }

    fun toggleHideBalances() {
        viewModelScope.launch {
            repository.setHideBalances(!uiState.value.settings.hideBalances)
        }
    }

    fun unlockWithPin(pin: String): Boolean {
        val ok = PinSecurityHelper.verifyPin(pin, uiState.value.settings.pinHash)
        if (ok) _isUnlocked.value = true
        return ok
    }

    fun unlockBiometricSuccess() {
        _isUnlocked.value = true
    }

    fun enablePinLock(newPin: String, biometricEnabled: Boolean) {
        viewModelScope.launch {
            val hash = PinSecurityHelper.hashPin(newPin)
            repository.updateAppLockSettings(
                enabled = true,
                pinHash = hash,
                biometricEnabled = biometricEnabled
            )
            _isUnlocked.value = true
            _snackbarEvents.tryEmit("Kunci aplikasi diaktifkan.")
        }
    }

    fun updateBiometricOnly(biometricEnabled: Boolean) {
        viewModelScope.launch {
            val s = uiState.value.settings
            repository.updateAppLockSettings(
                enabled = s.appLockEnabled,
                pinHash = s.pinHash,
                biometricEnabled = biometricEnabled
            )
        }
    }

    fun disableAppLock() {
        viewModelScope.launch {
            repository.updateAppLockSettings(
                enabled = false,
                pinHash = "",
                biometricEnabled = false
            )
            _isUnlocked.value = true
            _snackbarEvents.tryEmit("Kunci aplikasi dinonaktifkan.")
        }
    }

    fun saveTransaction(
        id: Long,
        assetId: String,
        type: TransactionType,
        amountIdr: Double,
        pricePerUnit: Double,
        units: Double,
        feeIdr: Double,
        note: String,
        timestamp: Long
    ) {
        viewModelScope.launch {
            repository.saveTransaction(
                TransactionEntity(
                    id = id,
                    assetId = assetId,
                    type = type,
                    amountIdr = amountIdr,
                    pricePerUnit = pricePerUnit,
                    units = units,
                    feeIdr = feeIdr,
                    note = note.trim(),
                    timestamp = timestamp
                )
            )
            enqueueCelebrations(repository.recalculateAchievements())
            _snackbarEvents.tryEmit(if (id == 0L) "Transaksi tersimpan." else "Transaksi diperbarui.")
        }
    }

    fun deleteTransaction(tx: TransactionEntity) {
        viewModelScope.launch {
            repository.deleteTransaction(tx)
            enqueueCelebrations(repository.recalculateAchievements())
            _snackbarEvents.tryEmit("Transaksi dihapus.")
        }
    }

    fun updateMonthlyPlan(
        monthlyAmountIdr: Double,
        purchaseDay: Int,
        reminderHour: Int,
        reminderMinute: Int,
        rebalanceThresholdPct: Double,
        allocations: Map<String, Double>,
        productNames: Map<String, String>
    ) {
        viewModelScope.launch {
            val currentPlan = uiState.value.plan
            val updatedPlan = currentPlan.copy(
                monthlyAmountIdr = monthlyAmountIdr,
                purchaseDayOfMonth = purchaseDay.coerceIn(1, 28),
                reminderHour = reminderHour.coerceIn(0, 23),
                reminderMinute = reminderMinute.coerceIn(0, 59),
                rebalanceThresholdPct = rebalanceThresholdPct.coerceIn(1.0, 25.0)
            )
            val updatedAssets = uiState.value.assets.map { asset ->
                asset.copy(
                    targetAllocationPct = allocations[asset.id] ?: asset.targetAllocationPct,
                    productName = productNames[asset.id]?.trim()?.takeIf { it.isNotEmpty() } ?: asset.productName
                )
            }
            repository.updatePlanAndAllocations(updatedPlan, updatedAssets)
            ReminderScheduler.scheduleAll(getApplication(), updatedPlan)
            enqueueCelebrations(repository.recalculateAchievements())
            _snackbarEvents.tryEmit("Rencana bulanan diperbarui.")
        }
    }

    fun updateReminderToggles(
        reminderEnabled: Boolean,
        followUpEnabled: Boolean,
        priceUpdateEnabled: Boolean
    ) {
        viewModelScope.launch {
            val updatedPlan = uiState.value.plan.copy(
                reminderEnabled = reminderEnabled,
                followUpReminderEnabled = followUpEnabled,
                priceUpdateReminderEnabled = priceUpdateEnabled
            )
            repository.updatePlanAndAllocations(updatedPlan, uiState.value.assets)
            ReminderScheduler.scheduleAll(getApplication(), updatedPlan)
        }
    }

    fun toggleMonthlyCheck(yearMonth: String, assetId: String, checked: Boolean) {
        viewModelScope.launch {
            repository.markMonthlyCheck(yearMonth, assetId, checked)
            enqueueCelebrations(repository.recalculateAchievements())
        }
    }

    fun recordLatestPrice(assetId: String, pricePerUnit: Double) {
        viewModelScope.launch {
            repository.recordPriceUpdate(assetId, pricePerUnit)
            enqueueCelebrations(repository.recalculateAchievements())
            _snackbarEvents.tryEmit("Harga terbaru diperbarui.")
        }
    }

    fun deletePriceHistory(entry: PriceHistoryEntity) {
        viewModelScope.launch {
            repository.deletePriceHistory(entry)
            _snackbarEvents.tryEmit("Riwayat harga dihapus.")
        }
    }

    fun toggleAutoSyncWeekly(enabled: Boolean) {
        viewModelScope.launch {
            repository.setAutoSyncMarketPriceWeekly(enabled)
            val updatedPlan = repository.getPlanOnce()
            ReminderScheduler.scheduleAll(getApplication(), updatedPlan)
            _snackbarEvents.tryEmit(
                if (enabled) "Update harga pasar mingguan otomatis diaktifkan."
                else "Update harga pasar mingguan otomatis dimatikan."
            )
        }
    }

    fun syncMarketPricesNow() {
        if (_isSyncingPrices.value) return
        viewModelScope.launch {
            _isSyncingPrices.value = true
            try {
                val updated = repository.syncWeeklyMarketPrices()
                if (updated > 0) {
                    enqueueCelebrations(repository.recalculateAchievements())
                    _snackbarEvents.tryEmit("Harga pasar diperbarui ($updated aset).")
                } else {
                    _snackbarEvents.tryEmit("Gagal menyinkronkan harga. Periksa koneksi internet.")
                }
            } catch (_: Exception) {
                _snackbarEvents.tryEmit("Gagal menyinkronkan harga. Periksa koneksi internet.")
            } finally {
                _isSyncingPrices.value = false
            }
        }
    }

    fun updateAssetReturnAssumptions(assumptionsPct: Map<String, Double>) {
        viewModelScope.launch {
            val updated = uiState.value.assets.map { asset ->
                asset.copy(
                    annualReturnAssumptionPct = assumptionsPct[asset.id] ?: asset.annualReturnAssumptionPct
                )
            }
            repository.updateAssets(updated)
            _snackbarEvents.tryEmit("Asumsi return tahunan disimpan.")
        }
    }

    fun saveGoal(goal: GoalEntity) {
        viewModelScope.launch {
            repository.saveGoal(goal)
            enqueueCelebrations(repository.recalculateAchievements())
            _snackbarEvents.tryEmit("Target tabungan disimpan.")
        }
    }

    fun deleteGoal(goal: GoalEntity) {
        viewModelScope.launch {
            repository.deleteGoal(goal)
            enqueueCelebrations(repository.recalculateAchievements())
            _snackbarEvents.tryEmit("Target tabungan dihapus.")
        }
    }

    fun updateEmergencyFund(targetAmountIdr: Double, collectedAmountIdr: Double) {
        viewModelScope.launch {
            repository.updateEmergencyFund(targetAmountIdr, collectedAmountIdr)
            enqueueCelebrations(repository.recalculateAchievements())
            _snackbarEvents.tryEmit("Dana darurat diperbarui.")
        }
    }

    fun loadSampleData() {
        viewModelScope.launch {
            repository.loadSampleDataIfRequested()
            enqueueCelebrations(repository.recalculateAchievements())
            _snackbarEvents.tryEmit("Data contoh berhasil dimuat.")
        }
    }

    fun resetAllData() {
        viewModelScope.launch {
            repository.resetAllUserData()
            celebrationQueue.clear()
            _activeCelebration.value = null
            _snackbarEvents.tryEmit("Semua data berhasil direset.")
        }
    }

    fun exportCsv() {
        viewModelScope.launch {
            val txs = uiState.value.transactions
            if (txs.isEmpty()) {
                _snackbarEvents.tryEmit("Belum ada transaksi untuk diekspor.")
                return@launch
            }
            val nameMap = uiState.value.assets.associate { it.id to "${it.categoryName} (${it.productName})" }
            val uri = OfflineDataManager.exportCsvToCacheAndGetUri(getApplication(), txs, nameMap)
            _csvShareEvents.tryEmit(uri)
        }
    }

    fun exportDatabaseBackup(destinationUri: Uri) {
        viewModelScope.launch {
            val result = OfflineDataManager.exportDatabaseBackup(getApplication(), destinationUri)
            result.onSuccess {
                _snackbarEvents.tryEmit("Cadangan database berhasil diekspor.")
            }.onFailure { err ->
                _snackbarEvents.tryEmit(err.message ?: "Gagal mengekspor cadangan.")
            }
        }
    }

    fun restoreDatabaseBackup(sourceUri: Uri, onRestoredRestart: () -> Unit) {
        viewModelScope.launch {
            val result = OfflineDataManager.restoreDatabaseBackup(getApplication(), sourceUri)
            result.onSuccess {
                _snackbarEvents.tryEmit("Database berhasil dipulihkan.")
                onRestoredRestart()
            }.onFailure { err ->
                _snackbarEvents.tryEmit(err.message ?: "Gagal memulihkan database.")
            }
        }
    }

    private data class PrimaryDataBundle(
        val assets: List<AssetEntity>,
        val transactions: List<TransactionEntity>,
        val priceHistory: List<PriceHistoryEntity>,
        val checks: List<MonthlyCheckEntity>,
        val goals: List<GoalEntity>
    )

    private data class ConfigDataBundle(
        val emergency: EmergencyFundEntity,
        val plan: MonthlyPlanEntity,
        val settings: SettingEntity,
        val overview: PortfolioOverview,
        val achievements: AchievementSnapshot
    )

    class Factory(
        private val application: Application,
        private val repository: ArthakuRepository
    ) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            if (modelClass.isAssignableFrom(ArthakuAppViewModel::class.java)) {
                return ArthakuAppViewModel(application, repository) as T
            }
            throw IllegalArgumentException("Unknown ViewModel class: ${modelClass.name}")
        }
    }
}
