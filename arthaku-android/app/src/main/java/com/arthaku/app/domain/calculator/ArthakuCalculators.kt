package com.arthaku.app.domain.calculator

import com.arthaku.app.data.local.entity.AssetEntity
import com.arthaku.app.domain.model.AssetPortfolioSummary
import com.arthaku.app.domain.model.RebalanceAdvice
import com.arthaku.app.domain.model.RebalanceSuggestionItem
import com.arthaku.app.domain.model.SimulationResult
import com.arthaku.app.domain.model.SimulationYearPoint
import java.util.Calendar
import java.util.Locale
import kotlin.math.abs
import kotlin.math.pow

object RebalanceCalculator {

    fun evaluate(
        summaries: List<AssetPortfolioSummary>,
        monthlyBudgetIdr: Double,
        thresholdPct: Double
    ): RebalanceAdvice {
        val totalVal = summaries.sumOf { it.currentValueIdr }
        if (summaries.isEmpty() || totalVal <= 0.0) {
            return RebalanceAdvice(
                needsRebalancing = false,
                headline = "Portofolio Masih Seimbang",
                detail = "Catat pembelian pertamamu untuk melihat perbandingan porsi aktual dan target.",
                items = summaries.map {
                    RebalanceSuggestionItem(
                        asset = it.asset,
                        actualPct = 0.0,
                        targetPct = it.targetAllocationPct,
                        driftPct = 0.0,
                        suggestedNextBuyIdr = monthlyBudgetIdr * (it.targetAllocationPct / 100.0)
                    )
                }
            )
        }

        val overweight = summaries.maxByOrNull { it.allocationDriftPct }
        val maxDrift = summaries.maxOfOrNull { abs(it.allocationDriftPct) } ?: 0.0
        val needs = maxDrift > thresholdPct

        // Hitung kekurangan masing-masing pos agar pembelian bulan depan diarahkan ke pos yang tertinggal
        val deficits = summaries.map { s ->
            val targetVal = totalVal * (s.targetAllocationPct / 100.0)
            val gap = (targetVal - s.currentValueIdr).coerceAtLeast(0.0)
            s to gap
        }
        val totalDeficit = deficits.sumOf { it.second }

        val items = deficits.map { (s, gap) ->
            val suggested = if (!needs || totalDeficit <= 0.0) {
                monthlyBudgetIdr * (s.targetAllocationPct / 100.0)
            } else {
                monthlyBudgetIdr * (gap / totalDeficit)
            }
            RebalanceSuggestionItem(
                asset = s.asset,
                actualPct = s.actualAllocationPct,
                targetPct = s.targetAllocationPct,
                driftPct = s.allocationDriftPct,
                suggestedNextBuyIdr = suggested
            )
        }

        val locale = Locale("id", "ID")
        val headline = if (needs && overweight != null && overweight.allocationDriftPct > thresholdPct) {
            "${overweight.asset.productName} sekarang ${String.format(locale, "%.0f%%", overweight.actualAllocationPct)}, target ${overweight.targetAllocationPct.toInt()}%."
        } else if (needs) {
            val underweight = summaries.minByOrNull { it.allocationDriftPct }
            if (underweight != null) {
                "${underweight.asset.productName} sekarang ${String.format(locale, "%.0f%%", underweight.actualAllocationPct)}, di bawah target ${underweight.targetAllocationPct.toInt()}%."
            } else {
                "Porsi aset mulai bergeser dari target"
            }
        } else {
            "Porsi Aset Sudah Sesuai Target"
        }

        val detail = if (needs) {
            "Alihkan pembelian bulan depan ke pos yang porsinya masih di bawah target, tanpa perlu menjual aset yang ada."
        } else {
            "Seluruh aset masih berada dalam batas toleransi ${thresholdPct.toInt()} poin dari target 20/40/40."
        }

        return RebalanceAdvice(
            needsRebalancing = needs,
            headline = headline,
            detail = detail,
            items = items
        )
    }
}

object SimulationCalculator {

    fun simulate(
        monthlyAmountIdr: Double,
        years: Int,
        assets: List<AssetEntity>,
        customReturnsPct: Map<String, Double> = emptyMap()
    ): SimulationResult {
        val safeYears = years.coerceIn(1, 40)
        val safeMonthly = monthlyAmountIdr.coerceAtLeast(0.0)

        val totalTargetPct = assets.sumOf { it.targetAllocationPct }.takeIf { it > 0.0 } ?: 100.0
        val weightedAnnualPct = assets.sumOf { asset ->
            val weight = asset.targetAllocationPct / totalTargetPct
            val returnPct = (customReturnsPct[asset.id] ?: asset.annualReturnAssumptionPct)
                .coerceAtLeast(0.0)
            weight * returnPct
        }

        val moderatAnnualRate = (weightedAnnualPct / 100.0).coerceAtLeast(0.0)
        val pesimisAnnualRate = if (moderatAnnualRate <= 0.0) {
            0.0
        } else {
            (moderatAnnualRate * 0.55).coerceAtMost(moderatAnnualRate)
        }
        val optimisAnnualRate = if (moderatAnnualRate <= 0.0) {
            0.0
        } else {
            (moderatAnnualRate * 1.45).coerceAtLeast(moderatAnnualRate + 0.03)
        }

        fun effectiveMonthlyRate(annualRate: Double): Double =
            if (annualRate <= 0.0) 0.0 else (1.0 + annualRate).pow(1.0 / 12.0) - 1.0

        val rModerat = effectiveMonthlyRate(moderatAnnualRate)
        val rPesimis = effectiveMonthlyRate(pesimisAnnualRate)
        val rOptimis = effectiveMonthlyRate(optimisAnnualRate)

        var balPesimis = 0.0
        var balModerat = 0.0
        var balOptimis = 0.0
        var capital = 0.0

        val points = mutableListOf(
            SimulationYearPoint(
                year = 0,
                capitalIdr = 0.0,
                pesimisIdr = 0.0,
                moderatIdr = 0.0,
                optimisIdr = 0.0
            )
        )

        val totalMonths = safeYears * 12
        for (month in 1..totalMonths) {
            capital += safeMonthly
            balPesimis = (balPesimis + safeMonthly) * (1.0 + rPesimis)
            balModerat = (balModerat + safeMonthly) * (1.0 + rModerat)
            balOptimis = (balOptimis + safeMonthly) * (1.0 + rOptimis)

            if (month % 12 == 0) {
                points.add(
                    SimulationYearPoint(
                        year = month / 12,
                        capitalIdr = capital,
                        pesimisIdr = balPesimis,
                        moderatIdr = balModerat,
                        optimisIdr = balOptimis
                    )
                )
            }
        }

        return SimulationResult(
            years = safeYears,
            monthlyContributionIdr = safeMonthly,
            totalCapitalIdr = capital,
            pesimisFinalIdr = balPesimis,
            moderatFinalIdr = balModerat,
            optimisFinalIdr = balOptimis,
            weightedAnnualReturnPct = weightedAnnualPct,
            yearlyPoints = points,
            pesimisAnnualReturnPct = pesimisAnnualRate * 100.0,
            optimisAnnualReturnPct = optimisAnnualRate * 100.0
        )
    }

    fun daysUntilNextPurchase(purchaseDayOfMonth: Int, nowMillis: Long = System.currentTimeMillis()): Int {
        val safeDay = purchaseDayOfMonth.coerceIn(1, 28)
        val today = Calendar.getInstance(Locale("id", "ID")).apply {
            timeInMillis = nowMillis
            set(Calendar.HOUR_OF_DAY, 0)
            set(Calendar.MINUTE, 0)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }
        val target = Calendar.getInstance(Locale("id", "ID")).apply {
            timeInMillis = today.timeInMillis
            set(Calendar.DAY_OF_MONTH, safeDay.coerceAtMost(getActualMaximum(Calendar.DAY_OF_MONTH)))
        }
        if (target.timeInMillis < today.timeInMillis) {
            target.add(Calendar.MONTH, 1)
            target.set(Calendar.DAY_OF_MONTH, safeDay.coerceAtMost(target.getActualMaximum(Calendar.DAY_OF_MONTH)))
        }
        val diffMillis = target.timeInMillis - today.timeInMillis
        return (diffMillis / 86_400_000L).toInt().coerceAtLeast(0)
    }

    fun estimateMonthsToGoal(targetAmountIdr: Double, currentAmountIdr: Double, monthlyPaceIdr: Double): Int? {
        val remaining = targetAmountIdr - currentAmountIdr
        if (remaining <= 0.0) return 0
        if (monthlyPaceIdr <= 0.0) return null
        return kotlin.math.ceil(remaining / monthlyPaceIdr).toInt()
    }
}
