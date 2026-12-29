package com.arthaku.app

import com.arthaku.app.data.local.ArthakuDatabase
import com.arthaku.app.domain.calculator.RebalanceCalculator
import com.arthaku.app.domain.calculator.SimulationCalculator
import com.arthaku.app.domain.model.AssetPortfolioSummary
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class ArthakuCalculatorsTest {
    @Test
    fun simulation_computes_increasing_scenarios() {
        val assets = ArthakuDatabase.defaultAssets()
        val result = SimulationCalculator.simulate(
            monthlyAmountIdr = 50_000.0,
            years = 5,
            assets = assets
        )
        assertEquals(3_000_000.0, result.totalCapitalIdr, 0.01)
        assertTrue(result.pesimisFinalIdr > result.totalCapitalIdr)
        assertTrue(result.moderatFinalIdr > result.pesimisFinalIdr)
        assertTrue(result.optimisFinalIdr > result.moderatFinalIdr)
        assertEquals(6, result.yearlyPoints.size)
    }

    @Test
    fun simulation_zero_return_equals_total_capital_for_all_scenarios() {
        val assets = ArthakuDatabase.defaultAssets()
        val zeroReturns = assets.associate { it.id to 0.0 }
        val result = SimulationCalculator.simulate(
            monthlyAmountIdr = 10_000.0,
            years = 5,
            assets = assets,
            customReturnsPct = zeroReturns
        )
        assertEquals(600_000.0, result.totalCapitalIdr, 0.01)
        assertEquals(0.0, result.weightedAnnualReturnPct, 0.001)
        assertEquals(0.0, result.pesimisAnnualReturnPct, 0.001)
        assertEquals(0.0, result.optimisAnnualReturnPct, 0.001)
        assertEquals(600_000.0, result.pesimisFinalIdr, 0.01)
        assertEquals(600_000.0, result.moderatFinalIdr, 0.01)
        assertEquals(600_000.0, result.optimisFinalIdr, 0.01)
    }

    @Test
    fun simulation_effective_annual_compounding_matches_calculator() {
        val assets = ArthakuDatabase.defaultAssets()
        val customReturns = assets.associate { it.id to 12.0 }
        val result = SimulationCalculator.simulate(
            monthlyAmountIdr = 10_000.0,
            years = 5,
            assets = assets,
            customReturnsPct = customReturns
        )
        val rMonthly = Math.pow(1.12, 1.0 / 12.0) - 1.0
        val expected5Y = 10_000.0 * (1.0 + rMonthly) * ((Math.pow(1.0 + rMonthly, 60.0) - 1.0) / rMonthly)
        assertEquals(12.0, result.weightedAnnualReturnPct, 0.001)
        assertEquals(600_000.0, result.totalCapitalIdr, 0.01)
        assertEquals(expected5Y, result.moderatFinalIdr, 0.5)
        assertEquals(120_000.0, result.yearlyPoints[1].capitalIdr, 0.01)
        assertEquals(600_000.0, result.yearlyPoints[5].capitalIdr, 0.01)
    }

    @Test
    fun rebalance_flags_drift_above_threshold() {
        val assets = ArthakuDatabase.defaultAssets()
        val summaries = listOf(
            AssetPortfolioSummary(assets[0], 10.0, 1000.0, 10_000.0, 1000.0, 20_000.0, 10_000.0, 100.0, 20.0),
            AssetPortfolioSummary(assets[1], 10.0, 1000.0, 10_000.0, 1000.0, 32_000.0, 22_000.0, 220.0, 32.0),
            AssetPortfolioSummary(assets[2], 10.0, 1000.0, 10_000.0, 1000.0, 48_000.0, 38_000.0, 380.0, 48.0)
        )
        val advice = RebalanceCalculator.evaluate(summaries, 50_000.0, 5.0)
        assertTrue(advice.needsRebalancing)
        assertTrue(advice.headline.contains("BTC"))
        val totalSuggested = advice.items.sumOf { it.suggestedNextBuyIdr }
        assertEquals(50_000.0, totalSuggested, 0.1)
    }
}
