package com.arthaku.app.data.local

import com.arthaku.app.data.local.entity.AssetCategory
import com.arthaku.app.data.local.entity.EmergencyFundEntity
import com.arthaku.app.data.local.entity.GoalEntity
import com.arthaku.app.data.local.entity.MonthlyCheckEntity
import com.arthaku.app.data.local.entity.PriceHistoryEntity
import com.arthaku.app.data.local.entity.TransactionEntity
import com.arthaku.app.data.local.entity.TransactionType
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale

object SampleDataProvider {

    fun generateSampleTransactions(nowMillis: Long = System.currentTimeMillis()): List<TransactionEntity> {
        val list = mutableListOf<TransactionEntity>()
        // 5 bulan DCA rutin Rp50.000/bulan (Reksadana 10rb, QQQ 20rb, BTC 20rb)
        val reksadanaPrices = listOf(1_720.0, 1_729.0, 1_738.0, 1_747.0, 1_756.0)
        val etfPrices = listOf(7_800_000.0, 7_950_000.0, 8_120_000.0, 8_050_000.0, 8_350_000.0)
        val btcPrices = listOf(1_420_000_000.0, 1_490_000_000.0, 1_540_000_000.0, 1_610_000_000.0, 1_685_000_000.0)

        for (monthsAgo in 4 downTo 0) {
            val idx = 4 - monthsAgo
            val cal = Calendar.getInstance(Locale("id", "ID")).apply {
                timeInMillis = nowMillis
                add(Calendar.MONTH, -monthsAgo)
                set(Calendar.DAY_OF_MONTH, 25.coerceAtMost(getActualMaximum(Calendar.DAY_OF_MONTH)))
                set(Calendar.HOUR_OF_DAY, 10)
                set(Calendar.MINUTE, 15)
                set(Calendar.SECOND, 0)
                set(Calendar.MILLISECOND, 0)
            }
            val ts = minOf(cal.timeInMillis, nowMillis - 3_600_000L)

            val rdPrice = reksadanaPrices[idx]
            val etfPrice = etfPrices[idx]
            val btcPrice = btcPrices[idx]

            list.add(
                TransactionEntity(
                    assetId = AssetCategory.REKSADANA.id,
                    type = TransactionType.BUY,
                    amountIdr = 10_000.0,
                    pricePerUnit = rdPrice,
                    units = 10_000.0 / rdPrice,
                    feeIdr = 0.0,
                    note = "DCA rutin bulan ke-${idx + 1}",
                    timestamp = ts
                )
            )
            // Pada bulan berjalan (idx == 4), simulasikan 2 dari 3 pos sudah dibeli (Reksadana & ETF)
            list.add(
                TransactionEntity(
                    assetId = AssetCategory.ETF.id,
                    type = TransactionType.BUY,
                    amountIdr = 20_000.0,
                    pricePerUnit = etfPrice,
                    units = 20_000.0 / etfPrice,
                    feeIdr = 0.0,
                    note = "DCA rutin QQQ bulan ke-${idx + 1}",
                    timestamp = ts + 60_000L
                )
            )
            if (monthsAgo > 0) {
                list.add(
                    TransactionEntity(
                        assetId = AssetCategory.BTC.id,
                        type = TransactionType.BUY,
                        amountIdr = 20_000.0,
                        pricePerUnit = btcPrice,
                        units = 20_000.0 / btcPrice,
                        feeIdr = 110.0,
                        note = "DCA rutin BTC bulan ke-${idx + 1}",
                        timestamp = ts + 120_000L
                    )
                )
            }
        }
        return list
    }

    fun generateSamplePriceHistory(nowMillis: Long = System.currentTimeMillis()): List<PriceHistoryEntity> {
        val list = mutableListOf<PriceHistoryEntity>()
        val reksadanaPrices = listOf(1_720.0, 1_729.0, 1_738.0, 1_747.0, 1_762.0)
        val etfPrices = listOf(7_800_000.0, 7_950_000.0, 8_120_000.0, 8_050_000.0, 8_480_000.0)
        val btcPrices = listOf(1_420_000_000.0, 1_490_000_000.0, 1_540_000_000.0, 1_610_000_000.0, 1_740_000_000.0)

        for (monthsAgo in 4 downTo 0) {
            val idx = 4 - monthsAgo
            val cal = Calendar.getInstance(Locale("id", "ID")).apply {
                timeInMillis = nowMillis
                add(Calendar.MONTH, -monthsAgo)
                set(Calendar.DAY_OF_MONTH, 26.coerceAtMost(getActualMaximum(Calendar.DAY_OF_MONTH)))
                set(Calendar.HOUR_OF_DAY, 19)
                set(Calendar.MINUTE, 0)
            }
            val ts = minOf(cal.timeInMillis, nowMillis)
            list.add(PriceHistoryEntity(assetId = AssetCategory.REKSADANA.id, pricePerUnit = reksadanaPrices[idx], recordedAt = ts))
            list.add(PriceHistoryEntity(assetId = AssetCategory.ETF.id, pricePerUnit = etfPrices[idx], recordedAt = ts))
            list.add(PriceHistoryEntity(assetId = AssetCategory.BTC.id, pricePerUnit = btcPrices[idx], recordedAt = ts))
        }
        return list
    }

    fun generateSampleMonthlyChecks(nowMillis: Long = System.currentTimeMillis()): List<MonthlyCheckEntity> {
        val list = mutableListOf<MonthlyCheckEntity>()
        val formatter = SimpleDateFormat("yyyy-MM", Locale.US)

        for (monthsAgo in 4 downTo 0) {
            val cal = Calendar.getInstance(Locale("id", "ID")).apply {
                timeInMillis = nowMillis
                add(Calendar.MONTH, -monthsAgo)
            }
            val ym = formatter.format(cal.time)
            list.add(MonthlyCheckEntity(yearMonth = ym, assetId = AssetCategory.REKSADANA.id, isChecked = true, checkedAt = cal.timeInMillis))
            list.add(MonthlyCheckEntity(yearMonth = ym, assetId = AssetCategory.ETF.id, isChecked = true, checkedAt = cal.timeInMillis))
            list.add(
                MonthlyCheckEntity(
                    yearMonth = ym,
                    assetId = AssetCategory.BTC.id,
                    isChecked = monthsAgo > 0,
                    checkedAt = if (monthsAgo > 0) cal.timeInMillis else null
                )
            )
        }
        return list
    }

    fun generateSampleGoals(nowMillis: Long = System.currentTimeMillis()): List<GoalEntity> {
        val twoYears = Calendar.getInstance(Locale("id", "ID")).apply {
            timeInMillis = nowMillis
            add(Calendar.YEAR, 2)
        }.timeInMillis
        return listOf(
            GoalEntity(
                name = "Dana Laptop & Upgrade Skill",
                targetAmountIdr = 2_500_000.0,
                currentSavedIdr = 0.0,
                targetDateEpochMillis = twoYears,
                isLinkedToPortfolio = true,
                createdAt = nowMillis
            )
        )
    }

    fun generateSampleEmergencyFund(nowMillis: Long = System.currentTimeMillis()): EmergencyFundEntity =
        EmergencyFundEntity(
            id = 1,
            targetAmountIdr = 1_500_000.0,
            collectedAmountIdr = 450_000.0,
            updatedAt = nowMillis
        )
}
