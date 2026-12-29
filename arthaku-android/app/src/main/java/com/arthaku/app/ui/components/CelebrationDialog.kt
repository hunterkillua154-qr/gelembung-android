package com.arthaku.app.ui.components

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.scale
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.arthaku.app.domain.model.CelebrationEvent
import com.arthaku.app.ui.theme.ArthakuThemeTokens
import com.arthaku.app.ui.theme.GoldHighlight
import com.arthaku.app.ui.theme.GoldPrimary
import com.arthaku.app.ui.theme.luxuryGoldTextBrush
import com.arthaku.app.ui.theme.luxuryHeroValueBrush
import java.text.NumberFormat
import java.util.Locale
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

private data class GoldConfettiParticle(
    val angleRad: Double,
    val distanceFactor: Float,
    val sizeDp: Float,
    val color: Color
)

@Composable
fun CelebrationDialog(
    event: CelebrationEvent,
    onDismiss: () -> Unit
) {
    val tokens = ArthakuThemeTokens.colors
    val reducedMotion = rememberReducedMotion()
    val haptic = LocalHapticFeedback.current

    val isLevelUp = event is CelebrationEvent.LevelUp
    val iconScale = remember(event) { Animatable(if (reducedMotion) 1f else 0.35f) }
    val burstProgress = remember(event) { Animatable(if (reducedMotion) 1f else 0f) }

    val particles = remember(isLevelUp) {
        val count = if (isLevelUp) 28 else 16
        val palette = listOf(GoldHighlight, GoldPrimary, tokens.profit, Color(0xFF4F8CFF))
        List(count) { i ->
            GoldConfettiParticle(
                angleRad = (2.0 * PI * i / count) + (i % 3) * 0.14,
                distanceFactor = 0.55f + ((i * 19) % 45) / 100f,
                sizeDp = if (isLevelUp) 4.2f + (i % 3) * 1.5f else 3.2f + (i % 2) * 1.2f,
                color = palette[i % palette.size]
            )
        }
    }

    LaunchedEffect(event) {
        haptic.performHapticFeedback(HapticFeedbackType.LongPress)
        if (!reducedMotion) {
            iconScale.animateTo(
                targetValue = 1.08f,
                animationSpec = tween(durationMillis = 360, easing = FastOutSlowInEasing)
            )
            iconScale.animateTo(
                targetValue = 1f,
                animationSpec = tween(durationMillis = 180, easing = FastOutSlowInEasing)
            )
            burstProgress.animateTo(
                targetValue = 1f,
                animationSpec = tween(durationMillis = if (isLevelUp) 950 else 750, easing = FastOutSlowInEasing)
            )
        }
    }

    val haloPulse by rememberInfiniteTransition(label = "celebration_halo").animateFloat(
        initialValue = 0.78f,
        targetValue = 1.0f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 1600, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "halo_alpha"
    )

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(
            usePlatformDefaultWidth = false,
            dismissOnBackPress = true,
            dismissOnClickOutside = true
        )
    ) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(Color(0xD9060910))
                .padding(24.dp),
            contentAlignment = Alignment.Center
        ) {
            if (!reducedMotion) {
                Canvas(modifier = Modifier.fillMaxSize()) {
                    val cx = size.width / 2f
                    val cy = size.height * 0.42f
                    val maxRadius = minOf(size.width, size.height) * (if (isLevelUp) 0.44f else 0.34f)
                    val p = burstProgress.value

                    // Sinar emas lembut di belakang ikon
                    drawCircle(
                        brush = Brush.radialGradient(
                            colors = listOf(
                                GoldPrimary.copy(alpha = 0.30f * haloPulse),
                                GoldPrimary.copy(alpha = 0.08f * haloPulse),
                                Color.Transparent
                            ),
                            center = Offset(cx, cy),
                            radius = maxRadius * 1.1f
                        ),
                        radius = maxRadius * 1.1f,
                        center = Offset(cx, cy)
                    )

                    // Konfeti emas menyebar ringan
                    val alpha = (1f - p * 0.85f).coerceIn(0f, 1f)
                    particles.forEach { part ->
                        val r = maxRadius * part.distanceFactor * (0.3f + 0.7f * p)
                        val px = cx + (r * cos(part.angleRad)).toFloat()
                        val py = cy + (r * sin(part.angleRad)).toFloat()
                        drawCircle(
                            color = part.color.copy(alpha = alpha),
                            radius = part.sizeDp.dp.toPx(),
                            center = Offset(px, py)
                        )
                    }
                }
            }

            Surface(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(24.dp),
                color = tokens.cardSurface,
                border = BorderStroke(1.2.dp, tokens.goldAccent.copy(alpha = 0.65f))
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 24.dp, vertical = 28.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center
                ) {
                    Text(
                        text = if (isLevelUp) "NAIK LEVEL!" else "LENCANA TERBUKA!",
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.Bold,
                        color = tokens.goldAccent
                    )

                    Spacer(modifier = Modifier.height(18.dp))

                    Box(
                        modifier = Modifier
                            .size(if (isLevelUp) 128.dp else 112.dp)
                            .scale(iconScale.value),
                        contentAlignment = Alignment.Center
                    ) {
                        when (event) {
                            is CelebrationEvent.BadgeUnlocked -> {
                                BadgeMedalIcon(
                                    badge = event.badge,
                                    isUnlocked = true,
                                    modifier = Modifier.fillMaxSize()
                                )
                            }
                            is CelebrationEvent.LevelUp -> {
                                LevelShieldIcon(
                                    tier = event.newLevel,
                                    showGlow = true,
                                    modifier = Modifier.fillMaxSize()
                                )
                            }
                        }
                    }

                    Spacer(modifier = Modifier.height(18.dp))

                    when (event) {
                        is CelebrationEvent.BadgeUnlocked -> {
                            Text(
                                text = event.badge.name,
                                style = MaterialTheme.typography.headlineSmall.copy(
                                    brush = luxuryHeroValueBrush(tokens.isDark)
                                ),
                                fontWeight = FontWeight.Bold,
                                textAlign = TextAlign.Center
                            )
                            Spacer(modifier = Modifier.height(6.dp))
                            Text(
                                text = "${event.badge.category.label} • +25 XP",
                                style = MaterialTheme.typography.labelMedium,
                                fontWeight = FontWeight.SemiBold,
                                color = Color(event.badge.category.accentColorHex)
                            )
                            Spacer(modifier = Modifier.height(10.dp))
                            Text(
                                text = event.badge.description,
                                style = MaterialTheme.typography.bodyMedium,
                                color = tokens.textSecondary,
                                textAlign = TextAlign.Center
                            )
                        }
                        is CelebrationEvent.LevelUp -> {
                            val formattedXp = remember(event.totalXp) {
                                NumberFormat.getIntegerInstance(Locale("id", "ID")).format(event.totalXp)
                            }
                            Text(
                                text = "Level ${event.newLevel.levelNumber}: ${event.newLevel.title}",
                                style = MaterialTheme.typography.headlineSmall.copy(
                                    brush = luxuryGoldTextBrush(tokens.isDark)
                                ),
                                fontWeight = FontWeight.Bold,
                                textAlign = TextAlign.Center
                            )
                            Spacer(modifier = Modifier.height(6.dp))
                            Text(
                                text = "$formattedXp XP Terkumpul",
                                style = MaterialTheme.typography.labelMedium,
                                fontWeight = FontWeight.SemiBold,
                                color = tokens.goldAccent
                            )
                            Spacer(modifier = Modifier.height(10.dp))
                            Text(
                                text = event.newLevel.description,
                                style = MaterialTheme.typography.bodyMedium,
                                color = tokens.textSecondary,
                                textAlign = TextAlign.Center
                            )
                        }
                    }

                    Spacer(modifier = Modifier.height(22.dp))

                    Button(
                        onClick = onDismiss,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(48.dp),
                        shape = RoundedCornerShape(14.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = tokens.goldAccent,
                            contentColor = Color(0xFF0A0E17)
                        )
                    ) {
                        Text(
                            text = "Keren!",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }
            }
        }
    }
}
