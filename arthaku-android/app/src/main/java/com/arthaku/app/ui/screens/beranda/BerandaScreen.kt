package com.arthaku.app.ui.screens.beranda

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AddCircleOutline
import androidx.compose.material.icons.outlined.CalendarMonth
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.EmojiEvents
import androidx.compose.material.icons.outlined.Flag
import androidx.compose.material.icons.outlined.LocalFireDepartment
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material.icons.outlined.RadioButtonUnchecked
import androidx.compose.material.icons.outlined.TrendingDown
import androidx.compose.material.icons.outlined.TrendingUp
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.arthaku.app.domain.calculator.SimulationCalculator
import com.arthaku.app.domain.model.BadgeCatalog
import com.arthaku.app.ui.components.AllocationDonutChart
import com.arthaku.app.ui.components.AnimatedProgressBar
import com.arthaku.app.ui.components.AnimatedRupiahText
import com.arthaku.app.ui.components.BadgeMedalIcon
import com.arthaku.app.ui.components.BentoCard
import com.arthaku.app.ui.components.LevelShieldIcon
import com.arthaku.app.ui.components.MonthlyProgressRing
import com.arthaku.app.ui.components.PortfolioGrowthLineChart
import com.arthaku.app.ui.theme.ArthakuThemeTokens
import com.arthaku.app.ui.theme.HeroSerifFontFamily
import com.arthaku.app.ui.theme.luxuryGoldTextBrush
import com.arthaku.app.ui.theme.luxuryHeroValueBrush
import com.arthaku.app.ui.viewmodel.ArthakuUiState
import com.arthaku.app.data.local.entity.TransactionType
import com.arthaku.app.data.repository.ArthakuRepository
import com.arthaku.app.util.RupiahFormatter
import java.text.NumberFormat
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

private enum class GrowthRange(val label: String, val monthsBack: Int?) {
    THREE_MONTHS("3 Bulan", 3),
    ONE_YEAR("1 Tahun", 12),
    ALL("Semua", null)
}

@Composable
fun BerandaScreen(
    uiState: ArthakuUiState,
    onOpenCatat: () -> Unit,
    onOpenCatatPlan: () -> Unit,
    onQuickBuyAsset: (String) -> Unit,
    onOpenPortofolio: () -> Unit,
    onOpenSimulasi: () -> Unit,
    onOpenProfilPencapaian: () -> Unit,
    onLoadSampleData: () -> Unit,
    modifier: Modifier = Modifier
) {
    val tokens = ArthakuThemeTokens.colors
    val overview = uiState.overview
    val hide = uiState.settings.hideBalances
    var selectedRange by remember { mutableStateOf(GrowthRange.ALL) }

    val filteredGrowth = remember(overview.growthHistory, selectedRange) {
        val months = selectedRange.monthsBack
        if (months == null || overview.growthHistory.isEmpty()) {
            overview.growthHistory
        } else {
            val cal = Calendar.getInstance(Locale("id", "ID")).apply {
                add(Calendar.MONTH, -months)
            }
            val cutoff = cal.timeInMillis
            overview.growthHistory.filter { it.timestamp >= cutoff }.ifEmpty {
                overview.growthHistory.takeLast(2)
            }
        }
    }

    val daysUntilNextBuy = remember(uiState.plan.purchaseDayOfMonth) {
        SimulationCalculator.daysUntilNextPurchase(uiState.plan.purchaseDayOfMonth)
    }

    val primaryGoal = uiState.goals.firstOrNull()
    val goalCurrent = remember(primaryGoal, overview.totalCurrentValueIdr) {
        if (primaryGoal == null) 0.0
        else if (primaryGoal.isLinkedToPortfolio) overview.totalCurrentValueIdr
        else primaryGoal.currentSavedIdr
    }

    val currentYearMonth = remember {
        val cal = Calendar.getInstance(Locale("id", "ID"))
        String.format(Locale.US, "%04d-%02d", cal.get(Calendar.YEAR), cal.get(Calendar.MONTH) + 1)
    }
    val checkedMap = remember(uiState.monthlyChecks, currentYearMonth) {
        uiState.monthlyChecks
            .filter { it.yearMonth == currentYearMonth }
            .associate { it.assetId to it.isChecked }
    }

    val lastSixMonthsStreak = remember(uiState.monthlyChecks, uiState.transactions, uiState.assets) {
        val totalRequired = uiState.assets.size.coerceAtLeast(1)
        val completedByMonth = mutableMapOf<String, MutableSet<String>>()
        uiState.monthlyChecks
            .filter { it.isChecked }
            .forEach { chk ->
                completedByMonth.getOrPut(chk.yearMonth) { mutableSetOf() }.add(chk.assetId)
            }
        uiState.transactions
            .filter { it.type != TransactionType.SELL }
            .forEach { tx ->
                val ym = ArthakuRepository.yearMonthFromTimestamp(tx.timestamp)
                completedByMonth.getOrPut(ym) { mutableSetOf() }.add(tx.assetId)
            }
        val ymFmt = SimpleDateFormat("yyyy-MM", Locale.US)
        val labelFmt = SimpleDateFormat("MMM", Locale("id", "ID"))
        (5 downTo 0).map { monthsAgo ->
            val cal = Calendar.getInstance(Locale("id", "ID")).apply {
                add(Calendar.MONTH, -monthsAgo)
            }
            val ym = ymFmt.format(cal.time)
            val label = labelFmt.format(cal.time).replace(".", "")
            val count = completedByMonth[ym]?.size ?: 0
            Triple(ym, label, count >= totalRequired)
        }
    }

    val isProfit = overview.totalProfitLossIdr >= 0.0
    val pnlColor = if (isProfit) tokens.profit else tokens.loss

    LazyVerticalGrid(
        columns = GridCells.Adaptive(minSize = 164.dp),
        contentPadding = PaddingValues(16.dp),
        horizontalArrangement = Arrangement.spacedBy(12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
        modifier = modifier.fillMaxSize()
    ) {
        // 1. Kartu Hero Kekayaan Portofolio (Full Span)
        item(span = { GridItemSpan(maxLineSpan) }) {
            BentoCard(isHero = true) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.Top
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "Kekayaan Portofolio",
                            style = MaterialTheme.typography.labelLarge,
                            color = tokens.goldAccent
                        )
                        Spacer(modifier = Modifier.height(6.dp))
                        AnimatedRupiahText(
                            targetValue = overview.totalCurrentValueIdr,
                            hideBalance = hide,
                            style = MaterialTheme.typography.displaySmall,
                            color = tokens.textPrimary,
                            brush = luxuryHeroValueBrush(tokens.isDark)
                        )
                    }
                    Box(
                        modifier = Modifier
                            .size(46.dp)
                            .clip(RoundedCornerShape(14.dp))
                            .background(pnlColor.copy(alpha = 0.14f)),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(
                            imageVector = if (isProfit) Icons.Outlined.TrendingUp else Icons.Outlined.TrendingDown,
                            contentDescription = null,
                            tint = pnlColor
                        )
                    }
                }

                Spacer(modifier = Modifier.height(14.dp))

                // Bar Proporsi Multi-Aset Terintegrasi
                if (overview.assetSummaries.isNotEmpty()) {
                    val totalVal = overview.totalCurrentValueIdr
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(8.dp)
                            .clip(RoundedCornerShape(50))
                            .background(tokens.hairlineBorder.copy(alpha = 0.45f)),
                        horizontalArrangement = Arrangement.spacedBy(2.dp)
                    ) {
                        overview.assetSummaries.forEach { s ->
                            val weight = if (totalVal > 0.0) {
                                (s.actualAllocationPct.toFloat() / 100f).coerceAtLeast(0.04f)
                            } else {
                                (s.targetAllocationPct.toFloat() / 100f).coerceAtLeast(0.05f)
                            }
                            Box(
                                modifier = Modifier
                                    .weight(weight)
                                    .height(8.dp)
                                    .clip(RoundedCornerShape(50))
                                    .background(Color(s.asset.accentColorHex))
                            )
                        }
                    }
                    Spacer(modifier = Modifier.height(8.dp))
                    Column(
                        modifier = Modifier.fillMaxWidth(),
                        verticalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            overview.assetSummaries.forEach { s ->
                                val pct = if (totalVal > 0.0) s.actualAllocationPct else s.targetAllocationPct
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .size(7.dp)
                                            .clip(CircleShape)
                                            .background(Color(s.asset.accentColorHex))
                                    )
                                    Text(
                                        text = "${s.asset.categoryName} ${pct.toInt()}%",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = tokens.textSecondary,
                                        maxLines = 1,
                                        softWrap = false
                                    )
                                }
                            }
                        }
                        Text(
                            text = "Target ${overview.assetSummaries.joinToString(" / ") { "${it.targetAllocationPct.toInt()}" }}",
                            style = MaterialTheme.typography.labelSmall,
                            color = tokens.textSecondary,
                            textAlign = TextAlign.End,
                            maxLines = 1,
                            softWrap = false,
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                    Spacer(modifier = Modifier.height(12.dp))
                    HorizontalDivider(color = tokens.hairlineBorder.copy(alpha = 0.45f))
                    Spacer(modifier = Modifier.height(10.dp))
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Column {
                        Text(
                            text = "Modal Masuk",
                            style = MaterialTheme.typography.labelMedium,
                            color = tokens.textSecondary
                        )
                        Text(
                            text = RupiahFormatter.format(overview.totalInvestedCapitalIdr, hideBalance = hide),
                            style = MaterialTheme.typography.titleMedium,
                            color = tokens.textPrimary
                        )
                    }

                    Column(horizontalAlignment = Alignment.End) {
                        Text(
                            text = "Imbal Hasil",
                            style = MaterialTheme.typography.labelMedium,
                            color = tokens.textSecondary
                        )
                        Text(
                            text = "${RupiahFormatter.format(overview.totalProfitLossIdr, hideBalance = hide, withSign = true)} (${RupiahFormatter.formatPercent(overview.totalProfitLossPct)})",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                            color = pnlColor
                        )
                    }
                }

                Spacer(modifier = Modifier.height(14.dp))

                if (uiState.transactions.isEmpty()) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Button(
                            onClick = onOpenCatat,
                            modifier = Modifier
                                .weight(1f)
                                .height(48.dp),
                            contentPadding = PaddingValues(horizontal = 12.dp),
                            shape = RoundedCornerShape(14.dp),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = tokens.goldAccent,
                                contentColor = Color(0xFF0A0E17)
                            )
                        ) {
                            Icon(Icons.Outlined.AddCircleOutline, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(modifier = Modifier.size(6.dp))
                            Text(
                                text = "Catat Pertama",
                                fontWeight = FontWeight.SemiBold,
                                maxLines = 1,
                                softWrap = false
                            )
                        }
                        OutlinedButton(
                            onClick = onLoadSampleData,
                            modifier = Modifier.height(48.dp),
                            contentPadding = PaddingValues(horizontal = 14.dp),
                            shape = RoundedCornerShape(14.dp)
                        ) {
                            Text(
                                text = "Data Contoh",
                                color = tokens.textPrimary,
                                maxLines = 1,
                                softWrap = false
                            )
                        }
                    }
                } else {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Button(
                            onClick = onOpenCatat,
                            modifier = Modifier
                                .weight(1f)
                                .height(44.dp),
                            contentPadding = PaddingValues(horizontal = 12.dp),
                            shape = RoundedCornerShape(12.dp),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = tokens.goldAccent,
                                contentColor = Color(0xFF0A0E17)
                            )
                        ) {
                            Icon(Icons.Outlined.AddCircleOutline, contentDescription = null, modifier = Modifier.size(17.dp))
                            Spacer(modifier = Modifier.size(6.dp))
                            Text(
                                text = "Catat Pembelian",
                                fontWeight = FontWeight.SemiBold,
                                maxLines = 1,
                                softWrap = false
                            )
                        }
                        OutlinedButton(
                            onClick = onOpenPortofolio,
                            modifier = Modifier.height(44.dp),
                            contentPadding = PaddingValues(horizontal = 14.dp),
                            shape = RoundedCornerShape(12.dp)
                        ) {
                            Text(
                                text = "Detail Aset",
                                color = tokens.goldAccent,
                                maxLines = 1,
                                softWrap = false
                            )
                        }
                    }
                }
            }
        }

        // 1b. Kartu Level (2x1 - Full Span) menuju Profil & Pencapaian
        item(span = { GridItemSpan(maxLineSpan) }) {
            val achievements = uiState.achievements
            val nextLevel = achievements.nextLevel
            val xpSpan = if (nextLevel != null) {
                (nextLevel.minXp - achievements.currentLevel.minXp).coerceAtLeast(1)
            } else 1
            val streakTarget = when {
                achievements.currentStreakMonths < 3 -> 3
                achievements.currentStreakMonths < 6 -> 6
                achievements.currentStreakMonths < 12 -> 12
                else -> 12
            }
            val xpFormatter = remember { NumberFormat.getIntegerInstance(Locale("id", "ID")) }

            BentoCard(
                elevated = true,
                modifier = Modifier.clickable(onClick = onOpenProfilPencapaian)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        LevelShieldIcon(
                            tier = achievements.currentLevel,
                            showGlow = true,
                            modifier = Modifier.size(48.dp)
                        )
                        Column {
                            Text(
                                text = "LEVEL ${achievements.currentLevel.levelNumber}",
                                style = MaterialTheme.typography.labelSmall,
                                color = tokens.goldAccent
                            )
                            Text(
                                text = achievements.currentLevel.title,
                                style = MaterialTheme.typography.titleLarge.copy(
                                    fontFamily = HeroSerifFontFamily,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 21.sp,
                                    brush = luxuryGoldTextBrush(tokens.isDark)
                                )
                            )
                        }
                    }

                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(4.dp),
                        modifier = Modifier
                            .clip(RoundedCornerShape(12.dp))
                            .background(Color(0xFFF7931A).copy(alpha = 0.14f))
                            .padding(horizontal = 10.dp, vertical = 6.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.LocalFireDepartment,
                            contentDescription = "Streak bulan beruntun",
                            tint = Color(0xFFF7931A),
                            modifier = Modifier.size(16.dp)
                        )
                        Text(
                            text = "${achievements.currentStreakMonths} bln",
                            style = MaterialTheme.typography.labelMedium,
                            fontWeight = FontWeight.Bold,
                            color = Color(0xFFF7931A)
                        )
                    }
                }

                Spacer(modifier = Modifier.height(12.dp))

                AnimatedProgressBar(
                    progress = achievements.levelProgressFraction,
                    color = tokens.goldAccent,
                    trackColor = tokens.hairlineBorder,
                    height = 7.dp
                )

                Spacer(modifier = Modifier.height(8.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = if (nextLevel != null) {
                            "${xpFormatter.format(achievements.xpIntoCurrentLevel)} / ${xpFormatter.format(xpSpan)} XP ke ${nextLevel.title}"
                        } else {
                            "${xpFormatter.format(achievements.totalXp)} XP • Level Puncak"
                        },
                        style = MaterialTheme.typography.labelSmall,
                        color = tokens.textSecondary
                    )
                    Text(
                        text = "${achievements.currentStreakMonths} dari $streakTarget bulan",
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.SemiBold,
                        color = tokens.goldAccent
                    )
                }
            }
        }

        // 1c. Kartu Lencana Terbaru (1x1) di bawah Nilai Portofolio & Level
        item {
            val achievements = uiState.achievements
            val latest = achievements.latestUnlockedBadges
            val firstLocked = remember(achievements.badges) {
                achievements.badges.firstOrNull { !it.isUnlocked }?.definition ?: BadgeCatalog.all.first()
            }

            BentoCard(
                modifier = Modifier.clickable(onClick = onOpenProfilPencapaian)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "Lencana Terbaru",
                        style = MaterialTheme.typography.labelLarge,
                        color = tokens.goldAccent
                    )
                    Text(
                        text = "${achievements.unlockedCount}/${achievements.totalBadgeCount}",
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.Bold,
                        color = tokens.textSecondary
                    )
                }

                Spacer(modifier = Modifier.height(10.dp))

                if (latest.isNotEmpty()) {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        latest.take(2).forEach { status ->
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                BadgeMedalIcon(
                                    badge = status.definition,
                                    isUnlocked = true,
                                    modifier = Modifier.size(34.dp)
                                )
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = status.definition.name,
                                        style = MaterialTheme.typography.labelMedium,
                                        fontWeight = FontWeight.SemiBold,
                                        color = tokens.textPrimary,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                    Text(
                                        text = status.definition.category.label,
                                        style = MaterialTheme.typography.labelSmall,
                                        color = Color(status.definition.category.accentColorHex),
                                        maxLines = 1
                                    )
                                }
                            }
                        }
                    }
                } else {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Box(modifier = Modifier.size(40.dp)) {
                            BadgeMedalIcon(
                                badge = firstLocked,
                                isUnlocked = false,
                                modifier = Modifier.fillMaxSize()
                            )
                            Icon(
                                imageVector = Icons.Outlined.Lock,
                                contentDescription = "Terkunci",
                                tint = tokens.textSecondary,
                                modifier = Modifier
                                    .size(14.dp)
                                    .align(Alignment.BottomEnd)
                            )
                        }
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = firstLocked.name,
                                style = MaterialTheme.typography.labelMedium,
                                fontWeight = FontWeight.SemiBold,
                                color = tokens.textPrimary,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text(
                                text = "Selangkah lagi",
                                style = MaterialTheme.typography.labelSmall,
                                color = tokens.goldAccent
                            )
                        }
                    }
                }
            }
        }

        // 2. Kartu Status Bulan Ini + Mini Checklist 3 Pos
        item {
            BentoCard(
                modifier = Modifier.clickable(onClick = onOpenCatat)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "Status Bulan Ini",
                        style = MaterialTheme.typography.labelLarge,
                        color = tokens.goldAccent,
                        modifier = Modifier.weight(1f)
                    )
                    Text(
                        text = "Atur",
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.SemiBold,
                        color = tokens.goldAccent,
                        maxLines = 1,
                        softWrap = false,
                        modifier = Modifier
                            .clip(RoundedCornerShape(8.dp))
                            .clickable(onClick = onOpenCatatPlan)
                            .padding(horizontal = 6.dp, vertical = 2.dp)
                    )
                }
                Spacer(modifier = Modifier.height(10.dp))
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    MonthlyProgressRing(
                        completedCount = overview.currentMonthCheckedCount,
                        totalCount = overview.totalPostCount,
                        size = 58.dp
                    )
                    Column {
                        Text(
                            text = "${overview.currentMonthCheckedCount} dari ${overview.totalPostCount} pos selesai",
                            style = MaterialTheme.typography.titleMedium,
                            color = tokens.textPrimary
                        )
                        Text(
                            text = if (overview.currentMonthCheckedCount >= overview.totalPostCount) {
                                "Target bulan ini tuntas!"
                            } else {
                                "Ketuk pos untuk catat"
                            },
                            style = MaterialTheme.typography.labelSmall,
                            color = tokens.textSecondary
                        )
                    }
                }
                Spacer(modifier = Modifier.height(10.dp))
                Column(verticalArrangement = Arrangement.spacedBy(5.dp)) {
                    uiState.assets.forEach { asset ->
                        val done = checkedMap[asset.id] == true
                        val nominalPos = uiState.plan.monthlyAmountIdr * (asset.targetAllocationPct / 100.0)
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(10.dp))
                                .background(
                                    if (done) tokens.profit.copy(alpha = 0.08f)
                                    else tokens.elevatedCardSurface.copy(alpha = 0.65f)
                                )
                                .clickable {
                                    if (done) onOpenCatatPlan() else onQuickBuyAsset(asset.id)
                                }
                                .padding(horizontal = 8.dp, vertical = 6.dp)
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Icon(
                                    imageVector = if (done) Icons.Outlined.CheckCircle else Icons.Outlined.RadioButtonUnchecked,
                                    contentDescription = null,
                                    tint = if (done) tokens.profit else tokens.textSecondary,
                                    modifier = Modifier.size(14.dp)
                                )
                                Text(
                                    text = asset.categoryName,
                                    style = MaterialTheme.typography.labelSmall,
                                    color = if (done) tokens.textPrimary else tokens.textSecondary
                                )
                            }
                            Text(
                                text = if (done) "Sudah" else RupiahFormatter.format(nominalPos, hideBalance = hide),
                                style = MaterialTheme.typography.labelSmall,
                                fontWeight = FontWeight.SemiBold,
                                color = if (done) tokens.profit else Color(asset.accentColorHex)
                            )
                        }
                    }
                }
            }
        }

        // 3. Kartu Hitung Mundur Jadwal DCA + Streak 6 Bulan
        item {
            BentoCard(
                elevated = true,
                modifier = Modifier.clickable(onClick = onOpenCatat)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "Jadwal DCA",
                        style = MaterialTheme.typography.labelLarge,
                        color = tokens.goldAccent
                    )
                    Icon(
                        imageVector = Icons.Outlined.CalendarMonth,
                        contentDescription = null,
                        tint = tokens.goldAccent,
                        modifier = Modifier.size(18.dp)
                    )
                }
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = if (daysUntilNextBuy == 0) "Hari Ini!" else "$daysUntilNextBuy Hari Lagi",
                    style = MaterialTheme.typography.headlineSmall.copy(
                        brush = luxuryHeroValueBrush(tokens.isDark)
                    ),
                    fontWeight = FontWeight.Bold
                )
                Text(
                    text = "Tgl ${uiState.plan.purchaseDayOfMonth} • ${RupiahFormatter.format(uiState.plan.monthlyAmountIdr, hideBalance = hide)}/bln",
                    style = MaterialTheme.typography.labelSmall,
                    color = tokens.textSecondary
                )
                Spacer(modifier = Modifier.height(10.dp))
                HorizontalDivider(color = tokens.hairlineBorder.copy(alpha = 0.45f))
                Spacer(modifier = Modifier.height(8.dp))
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Icon(
                        imageVector = Icons.Outlined.EmojiEvents,
                        contentDescription = null,
                        tint = tokens.goldAccent,
                        modifier = Modifier.size(16.dp)
                    )
                    Text(
                        text = "Streak ${overview.consecutiveMonthsStreak} bulan",
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.SemiBold,
                        color = tokens.textPrimary
                    )
                }
                Spacer(modifier = Modifier.height(8.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    lastSixMonthsStreak.forEach { (_, monthLabel, completed) ->
                        Column(
                            modifier = Modifier.weight(1f),
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(3.dp)
                        ) {
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(22.dp)
                                    .clip(RoundedCornerShape(6.dp))
                                    .background(
                                        if (completed) tokens.goldAccent.copy(alpha = 0.2f)
                                        else tokens.background.copy(alpha = 0.45f)
                                    )
                                    .border(
                                        width = 1.dp,
                                        color = if (completed) tokens.goldAccent.copy(alpha = 0.65f) else tokens.hairlineBorder,
                                        shape = RoundedCornerShape(6.dp)
                                    ),
                                contentAlignment = Alignment.Center
                            ) {
                                if (completed) {
                                    Icon(
                                        imageVector = Icons.Outlined.Check,
                                        contentDescription = "Lengkap",
                                        tint = tokens.goldAccent,
                                        modifier = Modifier.size(12.dp)
                                    )
                                } else {
                                    Text(
                                        text = "·",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = tokens.textSecondary
                                    )
                                }
                            }
                            Text(
                                text = monthLabel,
                                style = MaterialTheme.typography.labelSmall,
                                color = tokens.textSecondary
                            )
                        }
                    }
                }
            }
        }

        // 4. Tiga Kartu Aset Spotlight (dengan Mini Sparkline & Meter Porsi)
        items(overview.assetSummaries, key = { it.asset.id }) { summary ->
            val assetColor = Color(summary.asset.accentColorHex)
            val assetProfit = summary.profitLossIdr >= 0.0
            val sparkValues = remember(uiState.transactions, uiState.priceHistory, summary.asset.id) {
                val txPrices = uiState.transactions
                    .filter { it.assetId == summary.asset.id }
                    .sortedBy { it.timestamp }
                    .map { it.pricePerUnit }
                val histPrices = uiState.priceHistory
                    .filter { it.assetId == summary.asset.id }
                    .sortedBy { it.recordedAt }
                    .map { it.pricePerUnit }
                val combined = (txPrices + histPrices).takeLast(8)
                when {
                    combined.size >= 2 -> combined
                    summary.latestPriceIdr > 0.0 -> listOf(summary.latestPriceIdr * 0.96, summary.latestPriceIdr)
                    else -> listOf(1.0, 1.0)
                }
            }

            BentoCard(
                modifier = Modifier.clickable(onClick = onOpenPortofolio)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(9.dp)
                                .clip(CircleShape)
                                .background(assetColor)
                        )
                        Text(
                            text = summary.asset.categoryName,
                            style = MaterialTheme.typography.titleMedium,
                            color = tokens.textPrimary
                        )
                    }
                    Text(
                        text = "${RupiahFormatter.formatPercent(summary.actualAllocationPct, withSign = false)} / ${summary.targetAllocationPct.toInt()}%",
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.SemiBold,
                        color = assetColor
                    )
                }
                Text(
                    text = summary.asset.productName,
                    style = MaterialTheme.typography.labelSmall,
                    color = tokens.textSecondary,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )

                Spacer(modifier = Modifier.height(10.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = RupiahFormatter.format(summary.currentValueIdr, hideBalance = hide),
                            style = MaterialTheme.typography.titleLarge.copy(
                                fontFamily = HeroSerifFontFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 19.sp,
                                fontFeatureSettings = "tnum",
                                brush = luxuryHeroValueBrush(tokens.isDark)
                            )
                        )
                        Spacer(modifier = Modifier.height(2.dp))
                        Text(
                            text = "${RupiahFormatter.format(summary.profitLossIdr, hideBalance = hide, withSign = true)} (${RupiahFormatter.formatPercent(summary.profitLossPct)})",
                            style = MaterialTheme.typography.labelMedium,
                            color = if (assetProfit) tokens.profit else tokens.loss
                        )
                    }
                    Spacer(modifier = Modifier.width(8.dp))
                    AssetMiniSparkline(
                        values = sparkValues,
                        lineColor = assetColor,
                        modifier = Modifier
                            .width(64.dp)
                            .height(34.dp)
                    )
                }

                Spacer(modifier = Modifier.height(10.dp))
                val allocProgress = if (summary.targetAllocationPct > 0.0) {
                    (summary.actualAllocationPct / summary.targetAllocationPct).toFloat().coerceIn(0f, 1f)
                } else 0f
                AnimatedProgressBar(
                    progress = allocProgress,
                    color = assetColor,
                    trackColor = tokens.hairlineBorder.copy(alpha = 0.5f),
                    height = 5.dp
                )
            }
        }

        // 5. Kartu Grafik Pertumbuhan Portofolio (Full Span)
        item(span = { GridItemSpan(maxLineSpan) }) {
            BentoCard {
                Column(
                    modifier = Modifier.fillMaxWidth(),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(
                        text = "Pertumbuhan Portofolio",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.SemiBold,
                        color = tokens.goldAccent
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        GrowthRange.entries.forEach { range ->
                            val selected = selectedRange == range
                            FilterChip(
                                selected = selected,
                                onClick = { selectedRange = range },
                                label = {
                                    Text(
                                        text = range.label,
                                        style = MaterialTheme.typography.labelSmall,
                                        maxLines = 1,
                                        softWrap = false
                                    )
                                },
                                colors = FilterChipDefaults.filterChipColors(
                                    selectedContainerColor = tokens.goldAccent.copy(alpha = 0.2f),
                                    selectedLabelColor = tokens.goldAccent
                                )
                            )
                        }
                    }
                }
                Spacer(modifier = Modifier.height(8.dp))
                PortfolioGrowthLineChart(
                    points = filteredGrowth,
                    hideBalance = hide
                )
            }
        }

        // 6. Kartu Donat Alokasi Aktual vs Target
        item(span = { GridItemSpan(maxLineSpan) }) {
            BentoCard {
                Text(
                    text = "Alokasi Aktual vs Target",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold,
                    color = tokens.goldAccent
                )
                Spacer(modifier = Modifier.height(12.dp))
                AllocationDonutChart(summaries = overview.assetSummaries)
            }
        }

        // 7. Kartu Progress Target Tabungan (Full Span)
        item(span = { GridItemSpan(maxLineSpan) }) {
            BentoCard(
                modifier = Modifier.clickable(onClick = onOpenSimulasi)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.Flag,
                            contentDescription = null,
                            tint = tokens.goldAccent,
                            modifier = Modifier.size(18.dp)
                        )
                        Text(
                            text = primaryGoal?.name ?: "Target Tabungan",
                            style = MaterialTheme.typography.titleMedium,
                            color = tokens.textPrimary,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = "Lihat semua",
                        style = MaterialTheme.typography.labelMedium,
                        color = tokens.goldAccent,
                        maxLines = 1,
                        softWrap = false
                    )
                }

                Spacer(modifier = Modifier.height(10.dp))

                if (primaryGoal != null) {
                    val progress = if (primaryGoal.targetAmountIdr > 0.0) {
                        (goalCurrent / primaryGoal.targetAmountIdr).toFloat().coerceIn(0f, 1f)
                    } else 0f
                    val monthsEstimate = SimulationCalculator.estimateMonthsToGoal(
                        targetAmountIdr = primaryGoal.targetAmountIdr,
                        currentAmountIdr = goalCurrent,
                        monthlyPaceIdr = uiState.plan.monthlyAmountIdr
                    )
                    val targetDateLabel = remember(primaryGoal.targetDateEpochMillis) {
                        SimpleDateFormat("dd MMM yyyy", Locale("id", "ID"))
                            .format(Date(primaryGoal.targetDateEpochMillis))
                    }
                    val estLabel = when (monthsEstimate) {
                        0 -> "Target tercapai!"
                        null -> "Diatur manual"
                        else -> "Estimasi ~$monthsEstimate bulan lagi"
                    }
                    Text(
                        text = "Target $targetDateLabel • $estLabel",
                        style = MaterialTheme.typography.labelSmall,
                        color = tokens.textSecondary
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    AnimatedProgressBar(
                        progress = progress,
                        color = tokens.profit,
                        trackColor = tokens.hairlineBorder
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(
                            text = "${RupiahFormatter.format(goalCurrent, hideBalance = hide)} / ${RupiahFormatter.format(primaryGoal.targetAmountIdr, hideBalance = hide)}",
                            style = MaterialTheme.typography.bodyMedium,
                            color = tokens.textSecondary
                        )
                        Text(
                            text = "${(progress * 100).toInt()}%",
                            style = MaterialTheme.typography.labelLarge,
                            color = tokens.profit
                        )
                    }
                } else {
                    Text(
                        text = "Belum ada target tabungan. Ketuk untuk membuat target pertamamu.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = tokens.textSecondary
                    )
                }
            }
        }
    }
}

@Composable
private fun AssetMiniSparkline(
    values: List<Double>,
    lineColor: Color,
    modifier: Modifier = Modifier
) {
    Canvas(modifier = modifier) {
        if (values.size < 2) return@Canvas
        val minVal = values.minOrNull() ?: 0.0
        val maxVal = values.maxOrNull() ?: 1.0
        val span = (maxVal - minVal).coerceAtLeast(1e-6)
        val w = size.width
        val h = size.height
        val pad = 3.dp.toPx()

        val linePath = Path()
        val fillPath = Path()
        values.forEachIndexed { i, v ->
            val x = (i.toFloat() / (values.size - 1)) * w
            val ratio = ((v - minVal) / span).toFloat().coerceIn(0f, 1f)
            val y = pad + (h - pad * 2f) * (1f - ratio)
            if (i == 0) {
                linePath.moveTo(x, y)
                fillPath.moveTo(x, h)
                fillPath.lineTo(x, y)
            } else {
                linePath.lineTo(x, y)
                fillPath.lineTo(x, y)
            }
            if (i == values.lastIndex) {
                fillPath.lineTo(x, h)
                fillPath.close()
            }
        }

        drawPath(
            path = fillPath,
            brush = Brush.verticalGradient(
                colors = listOf(lineColor.copy(alpha = 0.25f), Color.Transparent)
            )
        )
        drawPath(
            path = linePath,
            color = lineColor,
            style = Stroke(width = 2.dp.toPx(), cap = StrokeCap.Round)
        )
    }
}
