package com.arthaku.app.ui.components

import android.provider.Settings
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.animateIntAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathOperation
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextStyle
import com.arthaku.app.domain.model.BadgeDefinition
import com.arthaku.app.domain.model.BadgeIconShape
import com.arthaku.app.domain.model.LevelTier
import com.arthaku.app.ui.theme.ArthakuThemeTokens
import com.arthaku.app.ui.theme.GoldDark
import com.arthaku.app.ui.theme.GoldHighlight
import com.arthaku.app.ui.theme.GoldPrimary
import java.text.NumberFormat
import java.util.Locale
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

@Composable
fun rememberReducedMotion(): Boolean {
    val context = LocalContext.current
    return remember(context) {
        runCatching {
            Settings.Global.getFloat(
                context.contentResolver,
                Settings.Global.ANIMATOR_DURATION_SCALE,
                1f
            ) == 0f
        }.getOrDefault(false)
    }
}

@Composable
fun AnimatedXpText(
    targetXp: Int,
    style: TextStyle,
    color: Color,
    modifier: Modifier = Modifier,
    suffix: String = " XP",
    brush: androidx.compose.ui.graphics.Brush? = null
) {
    val reducedMotion = rememberReducedMotion()
    val animatedXp by animateIntAsState(
        targetValue = targetXp,
        animationSpec = tween(
            durationMillis = if (reducedMotion) 0 else 650,
            easing = FastOutSlowInEasing
        ),
        label = "xp_count_up"
    )
    val formatted = remember(animatedXp) {
        NumberFormat.getIntegerInstance(Locale("id", "ID")).format(animatedXp)
    }
    Text(
        text = "$formatted$suffix",
        style = if (brush != null) style.copy(brush = brush) else style,
        color = if (brush != null) Color.Unspecified else color,
        modifier = modifier
    )
}

/**
 * Ikon perisai/mahkota vektor untuk tiap level (1..7) dengan warna & ornamentasi meningkat.
 */
@Composable
fun LevelShieldIcon(
    tier: LevelTier,
    modifier: Modifier = Modifier,
    showGlow: Boolean = false
) {
    val primary = Color(tier.primaryColorHex)
    val secondary = Color(tier.secondaryColorHex)

    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        val cx = w / 2f
        val cy = h / 2f

        if (showGlow) {
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(
                        GoldPrimary.copy(alpha = 0.36f),
                        primary.copy(alpha = 0.16f),
                        Color.Transparent
                    ),
                    center = Offset(cx, cy),
                    radius = w * 0.62f
                ),
                radius = w * 0.62f,
                center = Offset(cx, cy)
            )
        }

        // Mahkota / puncak untuk level 3 ke atas
        if (tier.levelNumber >= 3) {
            val crownPath = Path().apply {
                val topY = h * 0.06f
                val baseY = h * 0.24f
                moveTo(w * 0.28f, baseY)
                lineTo(w * 0.33f, topY + h * 0.05f)
                lineTo(w * 0.42f, baseY - h * 0.04f)
                lineTo(cx, topY)
                lineTo(w * 0.58f, baseY - h * 0.04f)
                lineTo(w * 0.67f, topY + h * 0.05f)
                lineTo(w * 0.72f, baseY)
                close()
            }
            drawPath(
                path = crownPath,
                brush = Brush.linearGradient(
                    colors = listOf(GoldHighlight, GoldPrimary, GoldDark),
                    start = Offset(w * 0.28f, h * 0.06f),
                    end = Offset(w * 0.72f, h * 0.24f)
                )
            )
        }

        // Bentuk perisai utama
        val shieldTop = if (tier.levelNumber >= 3) h * 0.22f else h * 0.12f
        val shieldBottom = h * 0.92f
        val shieldPath = Path().apply {
            moveTo(cx, shieldTop)
            lineTo(w * 0.84f, shieldTop + h * 0.11f)
            quadraticTo(w * 0.85f, h * 0.62f, cx, shieldBottom)
            quadraticTo(w * 0.15f, h * 0.62f, w * 0.16f, shieldTop + h * 0.11f)
            close()
        }

        drawPath(
            path = shieldPath,
            brush = Brush.linearGradient(
                colors = listOf(
                    primary.copy(alpha = 0.98f),
                    secondary.copy(alpha = 0.95f)
                ),
                start = Offset(w * 0.2f, shieldTop),
                end = Offset(w * 0.8f, shieldBottom)
            )
        )

        // Bingkai logam perisai
        drawPath(
            path = shieldPath,
            brush = Brush.linearGradient(
                colors = listOf(GoldHighlight, GoldPrimary, secondary),
                start = Offset(0f, shieldTop),
                end = Offset(w, shieldBottom)
            ),
            style = Stroke(width = w * 0.055f, join = StrokeJoin.Round)
        )

        // Highlight bevel kiri
        val bevelPath = Path().apply {
            moveTo(cx, shieldTop + h * 0.05f)
            lineTo(w * 0.22f, shieldTop + h * 0.14f)
            quadraticTo(w * 0.22f, h * 0.56f, cx, shieldBottom - h * 0.07f)
            close()
        }
        drawPath(
            path = bevelPath,
            color = Color.White.copy(alpha = 0.14f)
        )

        // Ornamen tengah sesuai level (1..7)
        val centerY = (shieldTop + shieldBottom) * 0.48f
        when (tier.levelNumber) {
            1 -> {
                // Pemula: satu benih/chevron naik
                val p = Path().apply {
                    moveTo(cx - w * 0.14f, centerY + h * 0.07f)
                    lineTo(cx, centerY - h * 0.08f)
                    lineTo(cx + w * 0.14f, centerY + h * 0.07f)
                }
                drawPath(
                    path = p,
                    color = GoldHighlight.copy(alpha = 0.9f),
                    style = Stroke(width = w * 0.06f, cap = StrokeCap.Round, join = StrokeJoin.Round)
                )
            }
            2 -> {
                // Penabung: dua chevron perak
                for (offsetY in listOf(-h * 0.03f, h * 0.07f)) {
                    val p = Path().apply {
                        moveTo(cx - w * 0.14f, centerY + offsetY)
                        lineTo(cx, centerY + offsetY - h * 0.10f)
                        lineTo(cx + w * 0.14f, centerY + offsetY)
                    }
                    drawPath(
                        path = p,
                        color = Color.White.copy(alpha = 0.92f),
                        style = Stroke(width = w * 0.05f, cap = StrokeCap.Round, join = StrokeJoin.Round)
                    )
                }
            }
            3, 4 -> {
                // Konsisten / Disiplin: bintang empat/lima sudut
                drawStar(
                    center = Offset(cx, centerY),
                    outerRadius = w * 0.16f,
                    innerRadius = w * 0.07f,
                    points = 5,
                    color = GoldHighlight
                )
            }
            5 -> {
                // Strategis: berlian terbelah safir
                val diamond = Path().apply {
                    moveTo(cx, centerY - h * 0.14f)
                    lineTo(cx + w * 0.13f, centerY)
                    lineTo(cx, centerY + h * 0.14f)
                    lineTo(cx - w * 0.13f, centerY)
                    close()
                }
                drawPath(diamond, color = Color.White.copy(alpha = 0.92f))
            }
            6 -> {
                // Veteran: bintang + lingkaran cincin emas
                drawCircle(
                    color = GoldHighlight.copy(alpha = 0.85f),
                    radius = w * 0.17f,
                    center = Offset(cx, centerY),
                    style = Stroke(width = w * 0.035f)
                )
                drawStar(
                    center = Offset(cx, centerY),
                    outerRadius = w * 0.13f,
                    innerRadius = w * 0.055f,
                    points = 6,
                    color = GoldHighlight
                )
            }
            else -> {
                // Legenda: permata berlian bercahaya di dalam lingkaran emas
                drawCircle(
                    color = GoldHighlight.copy(alpha = 0.9f),
                    radius = w * 0.19f,
                    center = Offset(cx, centerY),
                    style = Stroke(width = w * 0.038f)
                )
                val gem = Path().apply {
                    moveTo(cx - w * 0.09f, centerY - h * 0.09f)
                    lineTo(cx + w * 0.09f, centerY - h * 0.09f)
                    lineTo(cx + w * 0.15f, centerY - h * 0.01f)
                    lineTo(cx, centerY + h * 0.14f)
                    lineTo(cx - w * 0.15f, centerY - h * 0.01f)
                    close()
                }
                drawPath(gem, color = Color.White.copy(alpha = 0.95f))
            }
        }
    }
}

/**
 * Medali lencana vektor bergaya emas/abu-abu dengan bentuk ikon unik untuk ke-16 lencana.
 */
@Composable
fun BadgeMedalIcon(
    badge: BadgeDefinition,
    isUnlocked: Boolean,
    modifier: Modifier = Modifier
) {
    val tokens = ArthakuThemeTokens.colors
    val categoryColor = Color(badge.category.accentColorHex)

    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        val cx = w / 2f
        val cy = h / 2f
        val radius = minOf(w, h) * 0.44f

        val rimBrush = if (isUnlocked) {
            Brush.linearGradient(
                colors = listOf(GoldHighlight, GoldPrimary, GoldDark),
                start = Offset(0f, 0f),
                end = Offset(w, h)
            )
        } else {
            val muted = tokens.textSecondary.copy(alpha = 0.35f)
            Brush.linearGradient(colors = listOf(muted, muted))
        }

        val innerFill = if (isUnlocked) {
            Brush.radialGradient(
                colors = listOf(
                    categoryColor.copy(alpha = 0.32f),
                    Color(0xFF161D30)
                ),
                center = Offset(cx, cy),
                radius = radius
            )
        } else {
            val bg = if (tokens.isDark) Color(0xFF121725) else Color(0xFFE7E1D3)
            Brush.radialGradient(colors = listOf(bg, bg))
        }

        // Bentuk dasar medali bervariasi per kategori agar siluet terasa kaya
        when (badge.sortOrder % 3) {
            0 -> {
                // Oktagon elegan
                drawPolygon(cx, cy, radius, sides = 8, fillBrush = innerFill, rimBrush = rimBrush, strokeWidth = w * 0.06f)
            }
            1 -> {
                // Lingkaran klasik dengan cincin dalam
                drawCircle(brush = innerFill, radius = radius, center = Offset(cx, cy))
                drawCircle(brush = rimBrush, radius = radius, center = Offset(cx, cy), style = Stroke(width = w * 0.06f))
            }
            else -> {
                // Perisai medali membulat
                val shield = Path().apply {
                    moveTo(cx, cy - radius)
                    lineTo(cx + radius * 0.92f, cy - radius * 0.68f)
                    quadraticTo(cx + radius * 0.92f, cy + radius * 0.45f, cx, cy + radius * 1.02f)
                    quadraticTo(cx - radius * 0.92f, cy + radius * 0.45f, cx - radius * 0.92f, cy - radius * 0.68f)
                    close()
                }
                drawPath(path = shield, brush = innerFill)
                drawPath(path = shield, brush = rimBrush, style = Stroke(width = w * 0.055f, join = StrokeJoin.Round))
            }
        }

        val glyphColor = if (isUnlocked) GoldHighlight else tokens.textSecondary.copy(alpha = 0.55f)
        val accentGlyph = if (isUnlocked) categoryColor else tokens.textSecondary.copy(alpha = 0.4f)
        val strokeW = w * 0.055f

        drawBadgeShapeGlyph(
            shape = badge.iconShape,
            cx = cx,
            cy = cy,
            unit = radius * 0.55f,
            primaryColor = glyphColor,
            accentColor = accentGlyph,
            strokeWidth = strokeW
        )
    }
}

private fun DrawScope.drawBadgeShapeGlyph(
    shape: BadgeIconShape,
    cx: Float,
    cy: Float,
    unit: Float,
    primaryColor: Color,
    accentColor: Color,
    strokeWidth: Float
) {
    when (shape) {
        BadgeIconShape.FOOTSTEP -> {
            // Jejak langkah & panah naik
            drawCircle(color = accentColor, radius = unit * 0.36f, center = Offset(cx - unit * 0.22f, cy + unit * 0.25f))
            drawCircle(color = primaryColor, radius = unit * 0.42f, center = Offset(cx + unit * 0.20f, cy - unit * 0.22f))
        }
        BadgeIconShape.SHIELD_THREE -> {
            // Tiga batang tumbuh di tengah
            for (i in -1..1) {
                val barH = unit * (0.9f + i * 0.25f)
                drawLine(
                    color = if (i == 0) accentColor else primaryColor,
                    start = Offset(cx + i * unit * 0.42f, cy + unit * 0.55f),
                    end = Offset(cx + i * unit * 0.42f, cy + unit * 0.55f - barH),
                    strokeWidth = strokeWidth * 1.15f,
                    cap = StrokeCap.Round
                )
            }
        }
        BadgeIconShape.HALF_MOON -> {
            // Bulan sabit bersih (tanpa warna latar hardcoded agar aman di tema terang & gelap)
            val outer = Path().apply {
                addOval(Rect(center = Offset(cx - unit * 0.06f, cy), radius = unit * 0.72f))
            }
            val inner = Path().apply {
                addOval(Rect(center = Offset(cx + unit * 0.28f, cy - unit * 0.14f), radius = unit * 0.58f))
            }
            val crescent = Path.combine(PathOperation.Difference, outer, inner)
            drawPath(path = crescent, color = primaryColor)
        }
        BadgeIconShape.CROWN_STAR -> {
            drawStar(Offset(cx, cy), outerRadius = unit * 0.85f, innerRadius = unit * 0.38f, points = 5, color = primaryColor)
        }
        BadgeIconShape.CLOCK_CHECK -> {
            drawCircle(color = primaryColor, radius = unit * 0.72f, center = Offset(cx, cy), style = Stroke(width = strokeWidth))
            val hands = Path().apply {
                moveTo(cx, cy - unit * 0.38f)
                lineTo(cx, cy)
                lineTo(cx + unit * 0.34f, cy + unit * 0.18f)
            }
            drawPath(hands, color = accentColor, style = Stroke(width = strokeWidth, cap = StrokeCap.Round, join = StrokeJoin.Round))
        }
        BadgeIconShape.COIN_STACK -> {
            for (i in -1..1) {
                drawRoundRect(
                    color = if (i == 0) accentColor else primaryColor,
                    topLeft = Offset(cx - unit * 0.65f, cy + i * unit * 0.34f - unit * 0.12f),
                    size = Size(unit * 1.3f, unit * 0.24f),
                    cornerRadius = CornerRadius(unit * 0.12f, unit * 0.12f)
                )
            }
        }
        BadgeIconShape.WALLET_GOLD -> {
            drawRoundRect(
                color = primaryColor,
                topLeft = Offset(cx - unit * 0.7f, cy - unit * 0.45f),
                size = Size(unit * 1.4f, unit * 0.9f),
                cornerRadius = CornerRadius(unit * 0.2f, unit * 0.2f),
                style = Stroke(width = strokeWidth)
            )
            drawCircle(color = accentColor, radius = unit * 0.16f, center = Offset(cx + unit * 0.32f, cy))
        }
        BadgeIconShape.GEM_MILLION -> {
            val gem = Path().apply {
                moveTo(cx - unit * 0.45f, cy - unit * 0.45f)
                lineTo(cx + unit * 0.45f, cy - unit * 0.45f)
                lineTo(cx + unit * 0.78f, cy - unit * 0.05f)
                lineTo(cx, cy + unit * 0.72f)
                lineTo(cx - unit * 0.78f, cy - unit * 0.05f)
                close()
            }
            drawPath(gem, color = accentColor)
            drawPath(gem, color = primaryColor, style = Stroke(width = strokeWidth * 0.8f, join = StrokeJoin.Round))
        }
        BadgeIconShape.VAULT_FIVE -> {
            drawRoundRect(
                color = primaryColor,
                topLeft = Offset(cx - unit * 0.65f, cy - unit * 0.65f),
                size = Size(unit * 1.3f, unit * 1.3f),
                cornerRadius = CornerRadius(unit * 0.22f, unit * 0.22f),
                style = Stroke(width = strokeWidth)
            )
            drawCircle(color = accentColor, radius = unit * 0.28f, center = Offset(cx, cy))
        }
        BadgeIconShape.TRIO_PRISM -> {
            // Tiga titik terhubung membentuk segitiga
            val top = Offset(cx, cy - unit * 0.58f)
            val left = Offset(cx - unit * 0.55f, cy + unit * 0.42f)
            val right = Offset(cx + unit * 0.55f, cy + unit * 0.42f)
            drawLine(primaryColor, top, left, strokeWidth = strokeWidth * 0.8f)
            drawLine(primaryColor, left, right, strokeWidth = strokeWidth * 0.8f)
            drawLine(primaryColor, right, top, strokeWidth = strokeWidth * 0.8f)
            drawCircle(Color(0xFF4F8CFF), radius = unit * 0.2f, center = left)
            drawCircle(Color(0xFF2ECC8F), radius = unit * 0.2f, center = top)
            drawCircle(Color(0xFFF7931A), radius = unit * 0.2f, center = right)
        }
        BadgeIconShape.BALANCE_SCALE -> {
            drawLine(primaryColor, Offset(cx - unit * 0.68f, cy - unit * 0.25f), Offset(cx + unit * 0.68f, cy - unit * 0.25f), strokeWidth = strokeWidth, cap = StrokeCap.Round)
            drawLine(primaryColor, Offset(cx, cy - unit * 0.5f), Offset(cx, cy + unit * 0.6f), strokeWidth = strokeWidth, cap = StrokeCap.Round)
            drawLine(accentColor, Offset(cx - unit * 0.38f, cy + unit * 0.6f), Offset(cx + unit * 0.38f, cy + unit * 0.6f), strokeWidth = strokeWidth, cap = StrokeCap.Round)
        }
        BadgeIconShape.ANCHOR_STORM -> {
            // Api / ketahanan badai
            val flame = Path().apply {
                moveTo(cx, cy - unit * 0.78f)
                quadraticTo(cx + unit * 0.68f, cy - unit * 0.05f, cx + unit * 0.42f, cy + unit * 0.56f)
                quadraticTo(cx, cy + unit * 0.85f, cx - unit * 0.42f, cy + unit * 0.56f)
                quadraticTo(cx - unit * 0.68f, cy - unit * 0.05f, cx, cy - unit * 0.78f)
                close()
            }
            drawPath(flame, color = accentColor)
            drawCircle(color = primaryColor, radius = unit * 0.22f, center = Offset(cx, cy + unit * 0.22f))
        }
        BadgeIconShape.QUILL_NOTE -> {
            // Daun / pena catatan
            val leaf = Path().apply {
                moveTo(cx - unit * 0.52f, cy + unit * 0.52f)
                quadraticTo(cx - unit * 0.42f, cy - unit * 0.48f, cx + unit * 0.62f, cy - unit * 0.58f)
                quadraticTo(cx + unit * 0.42f, cy + unit * 0.42f, cx - unit * 0.52f, cy + unit * 0.52f)
                close()
            }
            drawPath(leaf, color = primaryColor)
            drawLine(accentColor, Offset(cx - unit * 0.56f, cy + unit * 0.56f), Offset(cx + unit * 0.32f, cy - unit * 0.28f), strokeWidth = strokeWidth * 0.75f, cap = StrokeCap.Round)
        }
        BadgeIconShape.FLAG_PEAK -> {
            drawLine(primaryColor, Offset(cx - unit * 0.42f, cy - unit * 0.65f), Offset(cx - unit * 0.42f, cy + unit * 0.68f), strokeWidth = strokeWidth, cap = StrokeCap.Round)
            val flag = Path().apply {
                moveTo(cx - unit * 0.42f, cy - unit * 0.62f)
                lineTo(cx + unit * 0.64f, cy - unit * 0.32f)
                lineTo(cx - unit * 0.42f, cy + unit * 0.04f)
                close()
            }
            drawPath(flag, color = accentColor)
        }
        BadgeIconShape.COMPASS_PLAN -> {
            drawCircle(color = primaryColor, radius = unit * 0.72f, center = Offset(cx, cy), style = Stroke(width = strokeWidth))
            val needle = Path().apply {
                moveTo(cx + unit * 0.38f, cy - unit * 0.38f)
                lineTo(cx + unit * 0.1f, cy + unit * 0.1f)
                lineTo(cx - unit * 0.38f, cy + unit * 0.38f)
                lineTo(cx - unit * 0.1f, cy - unit * 0.1f)
                close()
            }
            drawPath(needle, color = accentColor)
        }
        BadgeIconShape.LIFEBUOY_SAFE -> {
            drawCircle(color = primaryColor, radius = unit * 0.68f, center = Offset(cx, cy), style = Stroke(width = strokeWidth * 1.4f))
            drawCircle(color = accentColor, radius = unit * 0.28f, center = Offset(cx, cy))
        }
    }
}

private fun DrawScope.drawPolygon(
    cx: Float,
    cy: Float,
    radius: Float,
    sides: Int,
    fillBrush: Brush,
    rimBrush: Brush,
    strokeWidth: Float
) {
    val path = Path()
    for (i in 0 until sides) {
        val angle = (2.0 * PI * i / sides) - (PI / 2.0)
        val x = cx + (radius * cos(angle)).toFloat()
        val y = cy + (radius * sin(angle)).toFloat()
        if (i == 0) path.moveTo(x, y) else path.lineTo(x, y)
    }
    path.close()
    drawPath(path = path, brush = fillBrush)
    drawPath(path = path, brush = rimBrush, style = Stroke(width = strokeWidth, join = StrokeJoin.Round))
}

private fun DrawScope.drawStar(
    center: Offset,
    outerRadius: Float,
    innerRadius: Float,
    points: Int,
    color: Color
) {
    val path = Path()
    val totalVertices = points * 2
    for (i in 0 until totalVertices) {
        val r = if (i % 2 == 0) outerRadius else innerRadius
        val angle = (PI * i / points) - (PI / 2.0)
        val x = center.x + (r * cos(angle)).toFloat()
        val y = center.y + (r * sin(angle)).toFloat()
        if (i == 0) path.moveTo(x, y) else path.lineTo(x, y)
    }
    path.close()
    drawPath(path = path, color = color)
}
