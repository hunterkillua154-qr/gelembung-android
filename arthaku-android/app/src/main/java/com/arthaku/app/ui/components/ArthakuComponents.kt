package com.arthaku.app.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.Shadow
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.arthaku.app.ui.theme.ArthakuThemeTokens
import com.arthaku.app.ui.theme.AssetBtcColor
import com.arthaku.app.ui.theme.AssetEtfColor
import com.arthaku.app.ui.theme.AssetReksadanaColor
import com.arthaku.app.ui.theme.GoldDark
import com.arthaku.app.ui.theme.GoldHighlight
import com.arthaku.app.ui.theme.GoldPrimary
import com.arthaku.app.ui.theme.HeroSerifFontFamily
import com.arthaku.app.ui.theme.luxuryGoldTextBrush

/**
 * Kartu Bento standar Arthaku:
 * - Sudut 20.dp
 * - Border 1.dp keemasan transparan
 * - Gradien halus untuk kartu utama atau permukaan elevated
 * - Bayangan lembut
 */
@Composable
fun BentoCard(
    modifier: Modifier = Modifier,
    isHero: Boolean = false,
    elevated: Boolean = false,
    contentPadding: Dp = 16.dp,
    content: @Composable ColumnScope.() -> Unit
) {
    val tokens = ArthakuThemeTokens.colors
    val shape = RoundedCornerShape(20.dp)

    val cardBrush = when {
        isHero && tokens.isDark -> Brush.verticalGradient(
            colors = listOf(
                Color(0xFF1E263D),
                tokens.cardSurface
            )
        )
        isHero && !tokens.isDark -> Brush.verticalGradient(
            colors = listOf(
                Color(0xFFFFFFFF),
                Color(0xFFF6EFE1)
            )
        )
        elevated -> Brush.verticalGradient(
            colors = listOf(tokens.elevatedCardSurface, tokens.cardSurface)
        )
        else -> Brush.verticalGradient(
            colors = listOf(tokens.cardSurface, tokens.cardSurface)
        )
    }

    Surface(
        modifier = modifier.shadow(
            elevation = if (isHero) 10.dp else 4.dp,
            shape = shape,
            ambientColor = Color.Black.copy(alpha = if (tokens.isDark) 0.45f else 0.12f),
            spotColor = tokens.goldAccent.copy(alpha = 0.18f)
        ),
        shape = shape,
        color = Color.Transparent,
        border = BorderStroke(
            width = 1.dp,
            color = if (isHero) tokens.goldBorder else tokens.hairlineBorder.copy(alpha = 0.85f)
        )
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .background(cardBrush)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(contentPadding),
                content = content
            )
        }
    }
}

/**
 * Logo vektor Arthaku berbasis Canvas Compose:
 * Tiga batang naik bertingkat (Safir, Zamrud, Oranye Emas) membentuk "A" abstrak
 * dengan garis silang & panah naik tajam berwarna emas logam (#D4AF37).
 * Dapat dianimasikan bertahap untuk layar Splash atau statis untuk header Beranda.
 */
@Composable
fun ArthakuLogoCanvas(
    modifier: Modifier = Modifier,
    bar1Progress: Float = 1f,
    bar2Progress: Float = 1f,
    bar3Progress: Float = 1f,
    arrowProgress: Float = 1f,
    goldGlowAlpha: Float = 0.35f,
    showBadgeBackground: Boolean = true
) {
    Canvas(modifier = modifier) {
        val scaleX = size.width / 108f
        val scaleY = size.height / 108f

        if (showBadgeBackground) {
            drawRoundRect(
                brush = Brush.linearGradient(
                    colors = listOf(Color(0xFF0A0E17), Color(0xFF131826), Color(0xFF1B2235)),
                    start = Offset.Zero,
                    end = Offset(size.width, size.height)
                ),
                cornerRadius = androidx.compose.ui.geometry.CornerRadius(24f * scaleX, 24f * scaleY)
            )
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(
                        GoldPrimary.copy(alpha = 0.22f * goldGlowAlpha.coerceIn(0.3f, 1f)),
                        Color.Transparent
                    ),
                    center = Offset(90f * scaleX, 18f * scaleY),
                    radius = 65f * scaleX
                ),
                radius = 65f * scaleX,
                center = Offset(90f * scaleX, 18f * scaleY)
            )
        }

        withTransform({
            scale(scaleX = scaleX, scaleY = scaleY, pivot = Offset.Zero)
        }) {
            // Batang 1: Reksadana (Biru Safir #4F8CFF) tumbuh dari y=78 ke y=54
            if (bar1Progress > 0f) {
                val p = bar1Progress.coerceIn(0f, 1f)
                val topY = 78f - (78f - 54f) * p
                val topLeftX = 27.5f + (35.5f - 27.5f) * p
                val topRightX = 36f + (44f - 36f) * p
                val path1 = Path().apply {
                    moveTo(27.5f, 78f)
                    lineTo(36f, 78f)
                    lineTo(topRightX, topY)
                    lineTo(topLeftX, topY)
                    close()
                }
                drawPath(
                    path = path1,
                    brush = Brush.linearGradient(
                        colors = listOf(Color(0xFF78AAFF), AssetReksadanaColor, Color(0xFF2858C4)),
                        start = Offset(41f, 54f),
                        end = Offset(33f, 78f)
                    )
                )
            }

            // Batang 2: ETF (Zamrud #2ECC8F) tumbuh dari y=78 ke y=46
            if (bar2Progress > 0f) {
                val p = bar2Progress.coerceIn(0f, 1f)
                val topY = 78f - (78f - 46f) * p
                val path2 = Path().apply {
                    moveTo(49.75f, 78f)
                    lineTo(58.25f, 78f)
                    lineTo(58.25f, topY)
                    lineTo(49.75f, topY)
                    close()
                }
                drawPath(
                    path = path2,
                    brush = Brush.linearGradient(
                        colors = listOf(Color(0xFF5CE0AC), AssetEtfColor, Color(0xFF189464)),
                        start = Offset(54f, 46f),
                        end = Offset(54f, 78f)
                    )
                )
            }

            // Batang 3: Bitcoin (Oranye Emas #F7931A) tumbuh dari y=78 ke y=38
            if (bar3Progress > 0f) {
                val p = bar3Progress.coerceIn(0f, 1f)
                val topY = 78f - (78f - 38f) * p
                val topLeftX = 72f + (64f - 72f) * p
                val topRightX = 80.5f + (72.5f - 80.5f) * p
                val path3 = Path().apply {
                    moveTo(72f, 78f)
                    lineTo(80.5f, 78f)
                    lineTo(topRightX, topY)
                    lineTo(topLeftX, topY)
                    close()
                }
                drawPath(
                    path = path3,
                    brush = Brush.linearGradient(
                        colors = listOf(Color(0xFFFFB65C), AssetBtcColor, Color(0xFFC26506)),
                        start = Offset(67f, 38f),
                        end = Offset(75f, 78f)
                    )
                )
            }

            // Garis silang & panah puncak Emas Logam (#D4AF37)
            if (arrowProgress > 0f) {
                val p = arrowProgress.coerceIn(0f, 1f)
                val crossbarTopRightX = 33f + (77.2f - 33f) * p
                val crossbarBotRightX = 31.67f + (78f - 31.67f) * p
                val crossbar = Path().apply {
                    moveTo(33f, 61.5f)
                    lineTo(crossbarTopRightX, 61.5f)
                    lineTo(crossbarBotRightX, 65.5f)
                    lineTo(31.67f, 65.5f)
                    close()
                }
                drawPath(
                    path = crossbar,
                    brush = Brush.linearGradient(
                        colors = listOf(GoldHighlight, GoldPrimary, GoldDark),
                        start = Offset(31.67f, 61.5f),
                        end = Offset(78f, 65.5f)
                    ),
                    alpha = p
                )

                // Cahaya halo lembut di puncak panah
                if (goldGlowAlpha > 0f) {
                    drawCircle(
                        brush = Brush.radialGradient(
                            colors = listOf(
                                GoldHighlight.copy(alpha = 0.48f * goldGlowAlpha),
                                GoldPrimary.copy(alpha = 0.16f * goldGlowAlpha),
                                Color.Transparent
                            ),
                            center = Offset(54f, 32f),
                            radius = 22f
                        ),
                        radius = 22f,
                        center = Offset(54f, 32f)
                    )
                }

                // Panah simetris menembus puncak A
                val yOffset = (1f - p) * 12f
                withTransform({
                    translate(top = yOffset)
                }) {
                    val arrow = Path().apply {
                        moveTo(54f, 21.5f)
                        lineTo(65.5f, 34.5f)
                        lineTo(62.2f, 37.2f)
                        lineTo(56.25f, 31.2f)
                        lineTo(56.25f, 58.5f)
                        lineTo(51.75f, 58.5f)
                        lineTo(51.75f, 31.2f)
                        lineTo(45.8f, 37.2f)
                        lineTo(42.5f, 34.5f)
                        close()
                    }
                    drawPath(
                        path = arrow,
                        brush = Brush.linearGradient(
                            colors = listOf(GoldHighlight, GoldPrimary, GoldDark),
                            start = Offset(42.5f, 21.5f),
                            end = Offset(65.5f, 58.5f)
                        ),
                        alpha = p
                    )

                    val bevel = Path().apply {
                        moveTo(54f, 21.5f)
                        lineTo(42.5f, 34.5f)
                        lineTo(45.8f, 37.2f)
                        lineTo(54f, 28.8f)
                        close()
                    }
                    drawPath(
                        path = bevel,
                        color = Color.White.copy(alpha = 0.28f * p)
                    )
                }
            }
        }
    }
}

@Composable
fun ArthakuBrandMark(
    modifier: Modifier = Modifier,
    logoSize: Dp = 32.dp
) {
    val tokens = ArthakuThemeTokens.colors
    Row(
        modifier = modifier,
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        ArthakuLogoCanvas(
            modifier = Modifier.size(logoSize),
            showBadgeBackground = true
        )
        Text(
            text = "ARTHAKU",
            style = TextStyle(
                brush = luxuryGoldTextBrush(tokens.isDark),
                fontFamily = HeroSerifFontFamily,
                fontWeight = FontWeight.Bold,
                fontSize = 19.sp,
                letterSpacing = 5.5.sp,
                shadow = Shadow(
                    color = if (tokens.isDark) GoldPrimary.copy(alpha = 0.30f) else Color.Black.copy(alpha = 0.10f),
                    offset = Offset(0f, 2f),
                    blurRadius = 8f
                )
            )
        )
    }
}
