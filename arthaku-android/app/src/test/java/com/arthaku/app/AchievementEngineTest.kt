package com.arthaku.app

import com.arthaku.app.data.local.ArthakuDatabase
import com.arthaku.app.data.local.entity.AssetCategory
import com.arthaku.app.data.local.entity.BadgeUnlockEntity
import com.arthaku.app.data.local.entity.EmergencyFundEntity
import com.arthaku.app.data.local.entity.GoalEntity
import com.arthaku.app.data.local.entity.MonthlyCheckEntity
import com.arthaku.app.data.local.entity.MonthlyPlanEntity
import com.arthaku.app.data.local.entity.PriceHistoryEntity
import com.arthaku.app.data.local.entity.TransactionEntity
import com.arthaku.app.data.local.entity.TransactionType
import com.arthaku.app.data.local.entity.UserProgressEntity
import com.arthaku.app.domain.calculator.AchievementEngine
import com.arthaku.app.domain.model.AssetPortfolioSummary
import com.arthaku.app.domain.model.LevelTier
import com.arthaku.app.domain.model.PortfolioOverview
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale

class AchievementEngineTest {

    @Test
    fun empty_state_starts_at_pemula_with_zero_xp() {
        val assets = ArthakuDatabase.defaultAssets()
        val overview = emptyOverview(assets)
        val result = AchievementEngine.evaluate(
            assets = assets,
            transactions = emptyList(),
            priceHistory = emptyList(),
            monthlyChecks = emptyList(),
            goals = emptyList(),
            emergencyFund = EmergencyFundEntity(),
            plan = MonthlyPlanEntity(),
            overview = overview,
            existingUnlocks = emptyList(),
            previousProgress = UserProgressEntity()
        )
        assertEquals(LevelTier.PEMULA, result.snapshot.currentLevel)
        assertEquals(0, result.snapshot.totalXp)
        assertEquals(0, result.snapshot.unlockedCount)
        assertEquals(16, result.snapshot.totalBadgeCount)
    }

    @Test
    fun streak_calculation_tolerates_incomplete_current_month() {
        val cal = Calendar.getInstance(Locale("id", "ID"))
        val fmt = SimpleDateFormat("yyyy-MM", Locale.US)

        val checks = mutableListOf<MonthlyCheckEntity>()
        // Bulan lalu (-1), -2, -3 lengkap semua 3 aset
        for (back in 1..3) {
            val c = (cal.clone() as Calendar).apply { add(Calendar.MONTH, -back) }
            val ym = fmt.format(c.time)
            listOf(AssetCategory.REKSADANA.id, AssetCategory.ETF.id, AssetCategory.BTC.id).forEach { assetId ->
                checks += MonthlyCheckEntity(yearMonth = ym, assetId = assetId, isChecked = true, checkedAt = c.timeInMillis)
            }
        }
        // Bulan berjalan belum lengkap (baru 1 aset)
        checks += MonthlyCheckEntity(
            yearMonth = fmt.format(cal.time),
            assetId = AssetCategory.REKSADANA.id,
            isChecked = true,
            checkedAt = cal.timeInMillis
        )

        val metrics = AchievementEngine.calculateStreakMetrics(
            checks = checks,
            transactions = emptyList(),
            totalAssets = 3,
            nowMillis = cal.timeInMillis
        )
        assertEquals(3, metrics.currentStreakMonths)
        assertEquals(3, metrics.completedMonthsCount)
    }

    @Test
    fun unlocked_badges_are_not_revoked_when_transactions_deleted() {
        val assets = ArthakuDatabase.defaultAssets()
        val existing = listOf(
            BadgeUnlockEntity(badgeId = "MODAL_100K", unlockedAt = 1_700_000_000_000L),
            BadgeUnlockEntity(badgeId = "TIGA_BULAN_TEGUH", unlockedAt = 1_700_000_000_000L)
        )
        val result = AchievementEngine.evaluate(
            assets = assets,
            transactions = emptyList(),
            priceHistory = emptyList(),
            monthlyChecks = emptyList(),
            goals = emptyList(),
            emergencyFund = EmergencyFundEntity(),
            plan = MonthlyPlanEntity(),
            overview = emptyOverview(assets),
            existingUnlocks = existing,
            previousProgress = UserProgressEntity(bestStreakMonths = 4)
        )
        val modal100k = result.snapshot.badges.first { it.definition.id == "MODAL_100K" }
        assertTrue(modal100k.isUnlocked)
        assertEquals(4, result.snapshot.bestStreakMonths)
        assertTrue(result.newlyUnlockedBadges.isEmpty())
    }

    @Test
    fun unlocks_badges_xp_and_levels_from_real_data() {
        val assets = ArthakuDatabase.defaultAssets()
        val cal = Calendar.getInstance(Locale("id", "ID")).apply {
            set(Calendar.DAY_OF_MONTH, 1)
            set(Calendar.HOUR_OF_DAY, 10)
            set(Calendar.MINUTE, 0)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }
        val fmt = SimpleDateFormat("yyyy-MM", Locale.US)
        val ym = fmt.format(cal.time)
        val t0 = cal.timeInMillis

        // Beli 3 aset + catatan alasan (5 transaksi) + pernah beli saat rugi
        val txs = listOf(
            TransactionEntity(1, AssetCategory.REKSADANA.id, TransactionType.BUY, 200_000.0, 1_000.0, 200.0, 0.0, "Rutin #1", t0),
            TransactionEntity(2, AssetCategory.ETF.id, TransactionType.BUY, 400_000.0, 2_000.0, 200.0, 0.0, "Rutin #2", t0 + 1_000),
            TransactionEntity(3, AssetCategory.BTC.id, TransactionType.BUY, 400_000.0, 4_000.0, 100.0, 0.0, "Rutin #3", t0 + 2_000),
            TransactionEntity(4, AssetCategory.BTC.id, TransactionType.BUY, 50_000.0, 3_000.0, 16.6, 0.0, "Serok diskon", t0 + 4_000),
            TransactionEntity(5, AssetCategory.ETF.id, TransactionType.BUY, 50_000.0, 2_000.0, 25.0, 0.0, "Tambah posisi", t0 + 5_000)
        )
        val prices = listOf(
            PriceHistoryEntity(1, AssetCategory.BTC.id, 2_500.0, t0 + 3_000)
        )
        val checks = listOf(AssetCategory.REKSADANA.id, AssetCategory.ETF.id, AssetCategory.BTC.id).map { assetId ->
            MonthlyCheckEntity(
                yearMonth = ym,
                assetId = assetId,
                isChecked = true,
                checkedAt = t0 + 3_600_000L // dalam 24 jam
            )
        }
        val goals = listOf(
            GoalEntity(
                id = 1L,
                name = "Dana Laptop",
                targetAmountIdr = 1_000_000.0,
                currentSavedIdr = 1_100_000.0,
                targetDateEpochMillis = t0 + 86_400_000L * 365L,
                isLinkedToPortfolio = false,
                createdAt = t0
            )
        )
        val emergency = EmergencyFundEntity(
            id = 1,
            targetAmountIdr = 500_000.0,
            collectedAmountIdr = 500_000.0
        )
        val plan = MonthlyPlanEntity(purchaseDayOfMonth = 1, reminderHour = 9, reminderMinute = 0)
        val overview = PortfolioOverview(
            assetSummaries = listOf(
                AssetPortfolioSummary(assets[0], 200.0, 1_000.0, 200_000.0, 1_000.0, 220_000.0, 20_000.0, 10.0, 20.0),
                AssetPortfolioSummary(assets[1], 225.0, 2_000.0, 450_000.0, 2_000.0, 440_000.0, -10_000.0, -2.2, 40.0),
                AssetPortfolioSummary(assets[2], 116.6, 3_500.0, 450_000.0, 3_800.0, 440_000.0, -10_000.0, -2.2, 40.0)
            ),
            totalCurrentValueIdr = 1_100_000.0,
            totalInvestedCapitalIdr = 1_100_000.0,
            totalProfitLossIdr = 0.0,
            totalProfitLossPct = 0.0,
            currentMonthCheckedCount = 3,
            totalPostCount = 3,
            consecutiveMonthsStreak = 1,
            growthHistory = emptyList()
        )

        val result = AchievementEngine.evaluate(
            assets = assets,
            transactions = txs,
            priceHistory = prices,
            monthlyChecks = checks,
            goals = goals,
            emergencyFund = emergency,
            plan = plan,
            overview = overview,
            existingUnlocks = emptyList(),
            previousProgress = UserProgressEntity(),
            nowMillis = t0 + 6_000
        )

        val unlockedIds = result.snapshot.badges.filter { it.isUnlocked }.map { it.definition.id }.toSet()
        assertTrue(unlockedIds.contains("LANGKAH_PERTAMA"))
        assertTrue(unlockedIds.contains("TEPAT_WAKTU"))
        assertTrue(unlockedIds.contains("MODAL_100K"))
        assertTrue(unlockedIds.contains("MODAL_500K"))
        assertTrue(unlockedIds.contains("MODAL_1M"))
        assertFalse(unlockedIds.contains("MODAL_5M"))
        assertTrue(unlockedIds.contains("TIGA_SERANGKAI"))
        assertTrue(unlockedIds.contains("SEIMBANG"))
        assertTrue(unlockedIds.contains("TAHAN_BANTING"))
        assertTrue(unlockedIds.contains("PENULIS_ALASAN"))
        assertTrue(unlockedIds.contains("TARGET_TERCAPAI"))
        assertTrue(unlockedIds.contains("PERENCANA"))
        assertTrue(unlockedIds.contains("DANA_AMAN"))
        assertTrue(result.snapshot.totalXp >= 300)
        assertTrue(result.snapshot.currentLevel.levelNumber >= LevelTier.KONSISTEN.levelNumber)
    }

    private fun emptyOverview(assets: List<com.arthaku.app.data.local.entity.AssetEntity>): PortfolioOverview =
        PortfolioOverview(
            assetSummaries = assets.map {
                AssetPortfolioSummary(it, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0)
            },
            totalCurrentValueIdr = 0.0,
            totalInvestedCapitalIdr = 0.0,
            totalProfitLossIdr = 0.0,
            totalProfitLossPct = 0.0,
            currentMonthCheckedCount = 0,
            totalPostCount = 3,
            consecutiveMonthsStreak = 0,
            growthHistory = emptyList()
        )
}
