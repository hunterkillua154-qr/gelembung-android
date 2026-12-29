package com.arthaku.app.ui.components

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.arthaku.app.domain.model.AssetPortfolioSummary
import com.arthaku.app.domain.model.PortfolioGrowthPoint
import com.arthaku.app.domain.model.SimulationYearPoint
import com.arthaku.app.ui.theme.ArthakuThemeTokens
import com.arthaku.app.ui.theme.AssetBtcColor
import com.arthaku.app.ui.theme.AssetEtfColor
import com.arthaku.app.ui.theme.AssetReksadanaColor
import com.arthaku.app.util.RupiahFormatter
import kotlin.math.max
import kotlin.math.min

@Composable
fun AnimatedRupiahText(
    targetValue: Double,
    hideBalance: Boolean,
    style: TextStyle,
    color: Color,
    modifier: Modifier = Modifier,
    withSign: Boolean = false,
    brush: Brush? = null
) {
    val animatedVal by animateFloatAsState(
        targetValue = targetValue.toFloat(),
        animationSpec = tween(durationMillis = 550, easing = FastOutSlowInEasing),
        label = "rupiah_count_up"
    )
    Text(
        text = RupiahFormatter.format(
            amount = animatedVal.toDouble(),
            hideBalance = hideBalance,
            withSign = withSign
        ),
        style = if (brush != null) style.copy(brush = brush) else style,
        color = if (brush != null) Color.Unspecified else color,
        modifier = modifier
    )
}

@Composable
fun AnimatedProgressBar(
    progress: Float,
    color: Color,
    trackColor: Color,
    modifier: Modifier = Modifier,
    height: Dp = 8.dp
) {
    val animatedProgress by animateFloatAsState(
        targetValue = progress.coerceIn(0f, 1f),
        animationSpec = tween(durationMillis = 600, easing = FastOutSlowInEasing),
        label = "progress_bar_fill"
    )
    Box(
        modifier = modifier
            .fillMaxWidth()
            .height(height)
            .clip(RoundedCornerShape(percent = 50))
            .background(trackColor)
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth(animatedProgress)
                .height(height)
                .clip(RoundedCornerShape(percent = 50))
                .background(color)
        )
    }
}

@Composable
fun MonthlyProgressRing(
    completedCount: Int,
    totalCount: Int,
    modifier: Modifier = Modifier,
    size: Dp = 68.dp
) {
    val tokens = ArthakuThemeTokens.colors
    val targetProgress = if (totalCount > 0) completedCount.toFloat() / totalCount.toFloat() else 0f
    val animatedProgress by animateFloatAsState(
        targetValue = targetProgress.coerceIn(0f, 1f),
        animationSpec = tween(durationMillis = 650, easing = FastOutSlowInEasing),
        label = "monthly_ring"
    )

    Box(
        modifier = modifier.size(size),
        contentAlignment = Alignment.Center
    ) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            val strokeWidth = 7.dp.toPx()
            val inset = strokeWidth / 2f
            val arcSize = Size(this.size.width - strokeWidth, this.size.height - strokeWidth)
            drawArc(
                color = tokens.hairlineBorder,
                startAngle = 0f,
                sweepAngle = 360f,
                useCenter = false,
                topLeft = Offset(inset, inset),
                size = arcSize,
                style = Stroke(width = strokeWidth, cap = StrokeCap.Round)
            )
            drawArc(
                color = if (completedCount >= totalCount && totalCount > 0) tokens.profit else tokens.goldAccent,
                startAngle = -90f,
                sweepAngle = 360f * animatedProgress,
                useCenter = false,
                topLeft = Offset(inset, inset),
                size = arcSize,
                style = Stroke(width = strokeWidth, cap = StrokeCap.Round)
            )
        }
        Text(
            text = "$completedCount/$totalCount",
            style = MaterialTheme.typography.labelLarge,
            fontWeight = FontWeight.Bold,
            color = tokens.textPrimary
        )
    }
}

@Composable
fun PortfolioGrowthLineChart(
    points: List<PortfolioGrowthPoint>,
    hideBalance: Boolean,
    modifier: Modifier = Modifier
) {
    val tokens = ArthakuThemeTokens.colors
    val drawAnim = remember(points.size) { Animatable(0f) }

    LaunchedEffect(points) {
        drawAnim.snapTo(0f)
        drawAnim.animateTo(1f, tween(durationMillis = 700, easing = FastOutSlowInEasing))
    }

    if (points.isEmpty()) {
        Box(
            modifier = modifier
                .fillMaxWidth()
                .height(150.dp),
            contentAlignment = Alignment.Center
        ) {
            Text(
                text = "Belum ada riwayat nilai portofolio.\nCatat transaksi atau perbarui harga aset.",
                style = MaterialTheme.typography.bodyMedium,
                color = tokens.textSecondary
            )
        }
        return
    }

    val safePoints = if (points.size == 1) listOf(points.first(), points.first()) else points
    val minVal = safePoints.minOf { min(it.portfolioValueIdr, it.investedCapitalIdr) } * 0.92
    val maxVal = max(
        safePoints.maxOf { max(it.portfolioValueIdr, it.investedCapitalIdr) },
        minVal + 1.0
    ) * 1.05
    val range = (maxVal - minVal).coerceAtLeast(1.0)

    Column(modifier = modifier.fillMaxWidth()) {
        Canvas(
            modifier = Modifier
                .fillMaxWidth()
                .height(152.dp)
        ) {
            val w = size.width
            val h = size.height
            val topPad = 12.dp.toPx()
            val botPad = 12.dp.toPx()
            val chartH = (h - topPad - botPad).coerceAtLeast(1f)
            val progress = drawAnim.value

            // Garis grid horizontal tipis
            for (step in 0..3) {
                val gy = topPad + (chartH / 3f) * step
                drawLine(
                    color = tokens.hairlineBorder.copy(alpha = 0.55f),
                    start = Offset(0f, gy),
                    end = Offset(w, gy),
                    strokeWidth = 1.dp.toPx()
                )
            }

            fun xAt(index: Int): Float =
                if (safePoints.size <= 1) w else (index.toFloat() / (safePoints.size - 1)) * w

            fun yAt(value: Double): Float {
                val ratio = ((value - minVal) / range).toFloat().coerceIn(0f, 1f)
                return topPad + chartH * (1f - ratio)
            }

            val visibleCount = ((safePoints.size - 1) * progress).toInt().coerceAtLeast(1)
            val capPath = Path()
            val valPath = Path()
            val fillPath = Path()

            safePoints.forEachIndexed { idx, pt ->
                if (idx <= visibleCount) {
                    val x = xAt(idx)
                    val yCap = yAt(pt.investedCapitalIdr)
                    val yVal = yAt(pt.portfolioValueIdr)
                    if (idx == 0) {
                        capPath.moveTo(x, yCap)
                        valPath.moveTo(x, yVal)
                        fillPath.moveTo(x, h - botPad)
                        fillPath.lineTo(x, yVal)
                    } else {
                        capPath.lineTo(x, yCap)
                        valPath.lineTo(x, yVal)
                        fillPath.lineTo(x, yVal)
                    }
                    if (idx == visibleCount) {
                        fillPath.lineTo(x, h - botPad)
                        fillPath.close()
                    }
                }
            }

            // Area gradien nilai portofolio
            drawPath(
                path = fillPath,
                brush = Brush.verticalGradient(
                    colors = listOf(
                        tokens.goldAccent.copy(alpha = 0.30f),
                        Color.Transparent
                    ),
                    startY = topPad,
                    endY = h
                )
            )

            // Garis modal masuk (putus-putus)
            drawPath(
                path = capPath,
                color = tokens.textSecondary.copy(alpha = 0.7f),
                style = Stroke(
                    width = 1.75.dp.toPx(),
                    pathEffect = PathEffect.dashPathEffect(floatArrayOf(10f, 8f))
                )
            )

            // Garis nilai portofolio utama
            drawPath(
                path = valPath,
                color = tokens.goldAccent,
                style = Stroke(width = 2.6.dp.toPx(), cap = StrokeCap.Round)
            )

            // Titik terakhir
            val lastPt = safePoints[visibleCount.coerceAtMost(safePoints.lastIndex)]
            val lastX = xAt(visibleCount.coerceAtMost(safePoints.lastIndex))
            val lastY = yAt(lastPt.portfolioValueIdr)
            drawCircle(
                color = tokens.goldAccent,
                radius = 4.5.dp.toPx(),
                center = Offset(lastX, lastY)
            )
            drawCircle(
                color = tokens.cardSurface,
                radius = 2.dp.toPx(),
                center = Offset(lastX, lastY)
            )
        }

        Spacer(modifier = Modifier.height(6.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(
                text = safePoints.first().label,
                style = MaterialTheme.typography.labelSmall,
                color = tokens.textSecondary
            )
            Text(
                text = "Garis putus: Modal • Emas: Nilai (${RupiahFormatter.format(safePoints.last().portfolioValueIdr, hideBalance)})",
                style = MaterialTheme.typography.labelSmall,
                color = tokens.textSecondary
            )
            Text(
                text = safePoints.last().label,
                style = MaterialTheme.typography.labelSmall,
                color = tokens.textSecondary
            )
        }
    }
}

@Composable
fun AllocationDonutChart(
    summaries: List<AssetPortfolioSummary>,
    modifier: Modifier = Modifier
) {
    val tokens = ArthakuThemeTokens.colors
    val drawAnim = remember(summaries) { Animatable(0f) }

    LaunchedEffect(summaries) {
        drawAnim.snapTo(0f)
        drawAnim.animateTo(1f, tween(durationMillis = 650, easing = FastOutSlowInEasing))
    }

    val totalVal = summaries.sumOf { it.currentValueIdr }

    Row(
        modifier = modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Box(
            modifier = Modifier.size(104.dp),
            contentAlignment = Alignment.Center
        ) {
            Canvas(modifier = Modifier.fillMaxSize()) {
                val strokeWidth = 14.dp.toPx()
                val inset = strokeWidth / 2f
                val arcSize = Size(size.width - strokeWidth, size.height - strokeWidth)

                if (totalVal <= 0.0) {
                    // Tampilkan ring target 20/40/40 dengan opasitas redup jika belum ada nilai
                    var start = -90f
                    summaries.forEach { summary ->
                        val sweep = (summary.targetAllocationPct.toFloat() / 100f) * 360f * drawAnim.value
                        drawArc(
                            color = Color(summary.asset.accentColorHex).copy(alpha = 0.4f),
                            startAngle = start,
                            sweepAngle = (sweep - 2f).coerceAtLeast(0f),
                            useCenter = false,
                            topLeft = Offset(inset, inset),
                            size = arcSize,
                            style = Stroke(width = strokeWidth, cap = StrokeCap.Butt)
                        )
                        start += sweep
                    }
                } else {
                    var start = -90f
                    summaries.forEach { summary ->
                        val sweep = (summary.actualAllocationPct.toFloat() / 100f) * 360f * drawAnim.value
                        if (sweep > 0.5f) {
                            drawArc(
                                color = Color(summary.asset.accentColorHex),
                                startAngle = start,
                                sweepAngle = (sweep - 2f).coerceAtLeast(0.5f),
                                useCenter = false,
                                topLeft = Offset(inset, inset),
                                size = arcSize,
                                style = Stroke(width = strokeWidth, cap = StrokeCap.Butt)
                            )
                            start += sweep
                        }
                    }
                }
            }
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text(
                    text = if (totalVal > 0.0) "Aktual" else "Target",
                    style = MaterialTheme.typography.labelSmall,
                    color = tokens.textSecondary
                )
                Text(
                    text = "20/40/40",
                    style = MaterialTheme.typography.labelMedium,
                    fontWeight = FontWeight.Bold,
                    color = tokens.textPrimary
                )
            }
        }

        Column(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            summaries.forEach { s ->
                val color = Color(s.asset.accentColorHex)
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
                                .size(8.dp)
                                .clip(CircleShape)
                                .background(color)
                        )
                        Text(
                            text = s.asset.categoryName,
                            style = MaterialTheme.typography.bodyMedium,
                            color = tokens.textPrimary
                        )
                    }
                    Text(
                        text = "${RupiahFormatter.formatPercent(s.actualAllocationPct, withSign = false)} / ${s.targetAllocationPct.toInt()}%",
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.SemiBold,
                        color = color
                    )
                }
            }
        }
    }
}

@Composable
fun SimulationScenarioChart(
    points: List<SimulationYearPoint>,
    modifier: Modifier = Modifier,
    hideBalance: Boolean = false
) {
    val tokens = ArthakuThemeTokens.colors
    if (points.size < 2) return

    val maxVal = points.maxOf { max(it.optimisIdr, it.capitalIdr) }.coerceAtLeast(1.0) * 1.05
    val lastYear = points.last().year

    Column(modifier = modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = "Maks: ${RupiahFormatter.formatCompact(maxVal, hideBalance)}",
                style = MaterialTheme.typography.labelSmall,
                color = tokens.textSecondary
            )
            Text(
                text = if (hideBalance) "Dasar: Rp ••••" else "Dasar: Rp 0",
                style = MaterialTheme.typography.labelSmall,
                color = tokens.textSecondary
            )
        }

        Canvas(
            modifier = Modifier
                .fillMaxWidth()
                .height(176.dp)
                .padding(vertical = 8.dp)
        ) {
            val w = size.width
            val h = size.height

            for (step in 0..3) {
                val gy = (h / 3f) * step
                drawLine(
                    color = tokens.hairlineBorder.copy(alpha = 0.55f),
                    start = Offset(0f, gy),
                    end = Offset(w, gy),
                    strokeWidth = 1.dp.toPx()
                )
            }

            fun xAt(i: Int) = (i.toFloat() / (points.size - 1)) * w
            fun yAt(v: Double) = h * (1f - (v / maxVal).toFloat().coerceIn(0f, 1f))

            val capPath = Path()
            val pesPath = Path()
            val modPath = Path()
            val optPath = Path()

            points.forEachIndexed { idx, p ->
                val x = xAt(idx)
                val yCap = yAt(p.capitalIdr)
                val yPes = yAt(p.pesimisIdr)
                val yMod = yAt(p.moderatIdr)
                val yOpt = yAt(p.optimisIdr)

                if (idx == 0) {
                    capPath.moveTo(x, yCap)
                    pesPath.moveTo(x, yPes)
                    modPath.moveTo(x, yMod)
                    optPath.moveTo(x, yOpt)
                } else {
                    capPath.lineTo(x, yCap)
                    pesPath.lineTo(x, yPes)
                    modPath.lineTo(x, yMod)
                    optPath.lineTo(x, yOpt)
                }
            }

            drawPath(
                path = capPath,
                color = tokens.textSecondary.copy(alpha = 0.65f),
                style = Stroke(
                    width = 1.5.dp.toPx(),
                    pathEffect = PathEffect.dashPathEffect(floatArrayOf(8f, 8f))
                )
            )
            drawPath(
                path = pesPath,
                color = AssetReksadanaColor,
                style = Stroke(width = 2.dp.toPx(), cap = StrokeCap.Round)
            )
            drawPath(
                path = modPath,
                color = tokens.goldAccent,
                style = Stroke(width = 2.6.dp.toPx(), cap = StrokeCap.Round)
            )
            drawPath(
                path = optPath,
                color = AssetEtfColor,
                style = Stroke(width = 2.2.dp.toPx(), cap = StrokeCap.Round)
            )
        }

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(
                text = "Thn 0",
                style = MaterialTheme.typography.labelSmall,
                color = tokens.textSecondary
            )
            if (lastYear >= 4) {
                Text(
                    text = "Thn ${lastYear / 2}",
                    style = MaterialTheme.typography.labelSmall,
                    color = tokens.textSecondary
                )
            }
            Text(
                text = "Thn $lastYear",
                style = MaterialTheme.typography.labelSmall,
                color = tokens.textSecondary
            )
        }

        Spacer(modifier = Modifier.height(8.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            LegendDot("Pesimis", AssetReksadanaColor)
            LegendDot("Moderat", tokens.goldAccent)
            LegendDot("Optimis", AssetEtfColor)
            LegendDot("Modal", tokens.textSecondary)
        }
    }
}

@Composable
private fun LegendDot(label: String, color: Color) {
    val tokens = ArthakuThemeTokens.colors
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(5.dp)
    ) {
        Box(
            modifier = Modifier
                .size(8.dp)
                .clip(CircleShape)
                .background(color)
        )
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall,
            color = tokens.textSecondary
        )
    }
}
