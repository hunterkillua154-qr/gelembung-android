package com.arthaku.app.domain.model

import com.arthaku.app.data.local.entity.AssetEntity

data class AssetPortfolioSummary(
    val asset: AssetEntity,
    val totalUnits: Double,
    val averageBuyPriceIdr: Double,
    val investedCapitalIdr: Double,
    val latestPriceIdr: Double,
    val currentValueIdr: Double,
    val profitLossIdr: Double,
    val profitLossPct: Double,
    val actualAllocationPct: Double
) {
    val targetAllocationPct: Double
        get() = asset.targetAllocationPct

    val allocationDriftPct: Double
        get() = actualAllocationPct - targetAllocationPct
}

data class PortfolioGrowthPoint(
    val timestamp: Long,
    val label: String,
    val portfolioValueIdr: Double,
    val investedCapitalIdr: Double
)

data class PortfolioOverview(
    val assetSummaries: List<AssetPortfolioSummary>,
    val totalCurrentValueIdr: Double,
    val totalInvestedCapitalIdr: Double,
    val totalProfitLossIdr: Double,
    val totalProfitLossPct: Double,
    val currentMonthCheckedCount: Int,
    val totalPostCount: Int,
    val consecutiveMonthsStreak: Int,
    val growthHistory: List<PortfolioGrowthPoint>
)

data class RebalanceSuggestionItem(
    val asset: AssetEntity,
    val actualPct: Double,
    val targetPct: Double,
    val driftPct: Double,
    val suggestedNextBuyIdr: Double
)

data class RebalanceAdvice(
    val needsRebalancing: Boolean,
    val headline: String,
    val detail: String,
    val items: List<RebalanceSuggestionItem>
)

data class SimulationYearPoint(
    val year: Int,
    val capitalIdr: Double,
    val pesimisIdr: Double,
    val moderatIdr: Double,
    val optimisIdr: Double
)

data class SimulationResult(
    val years: Int,
    val monthlyContributionIdr: Double,
    val totalCapitalIdr: Double,
    val pesimisFinalIdr: Double,
    val moderatFinalIdr: Double,
    val optimisFinalIdr: Double,
    val weightedAnnualReturnPct: Double,
    val yearlyPoints: List<SimulationYearPoint>,
    val pesimisAnnualReturnPct: Double = 0.0,
    val optimisAnnualReturnPct: Double = 0.0
)
