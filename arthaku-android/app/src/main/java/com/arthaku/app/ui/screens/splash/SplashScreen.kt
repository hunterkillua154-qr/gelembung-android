package com.arthaku.app.ui.screens.splash

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shadow
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.arthaku.app.ui.components.ArthakuLogoCanvas
import com.arthaku.app.ui.theme.ArthakuThemeTokens
import com.arthaku.app.ui.theme.GoldPrimary
import com.arthaku.app.ui.theme.HeroSerifFontFamily
import com.arthaku.app.ui.theme.MidnightBackground
import com.arthaku.app.ui.theme.MidnightElevatedCard
import com.arthaku.app.ui.theme.luxuryGoldTextBrush
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@Composable
fun SplashScreen(
    onFinished: () -> Unit
) {
    val tokens = ArthakuThemeTokens.colors
    val bar1 = remember { Animatable(0f) }
    val bar2 = remember { Animatable(0f) }
    val bar3 = remember { Animatable(0f) }
    val arrow = remember { Animatable(0f) }
    val glow = remember { Animatable(0f) }
    val textAlpha = remember { Animatable(0f) }

    LaunchedEffect(Unit) {
        bar1.animateTo(1f, tween(durationMillis = 280, easing = FastOutSlowInEasing))
        bar2.animateTo(1f, tween(durationMillis = 280, easing = FastOutSlowInEasing))
        bar3.animateTo(1f, tween(durationMillis = 280, easing = FastOutSlowInEasing))

        launch {
            arrow.animateTo(1f, tween(durationMillis = 420, easing = FastOutSlowInEasing))
        }
        launch {
            delay(140)
            glow.animateTo(1f, tween(durationMillis = 480, easing = FastOutSlowInEasing))
        }
        launch {
            delay(220)
            textAlpha.animateTo(1f, tween(durationMillis = 420, easing = FastOutSlowInEasing))
        }

        delay(1050)
        onFinished()
    }

    val backgroundBrush = if (tokens.isDark) {
        Brush.verticalGradient(listOf(MidnightBackground, Color(0xFF0F1524), MidnightElevatedCard))
    } else {
        Brush.verticalGradient(listOf(tokens.background, tokens.elevatedCardSurface))
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(backgroundBrush)
            .padding(24.dp),
        contentAlignment = Alignment.Center
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            ArthakuLogoCanvas(
                modifier = Modifier.size(144.dp),
                bar1Progress = bar1.value,
                bar2Progress = bar2.value,
                bar3Progress = bar3.value,
                arrowProgress = arrow.value,
                goldGlowAlpha = glow.value,
                showBadgeBackground = true
            )

            Spacer(modifier = Modifier.height(28.dp))

            Text(
                text = "ARTHAKU",
                modifier = Modifier.alpha(textAlpha.value),
                style = TextStyle(
                    brush = luxuryGoldTextBrush(tokens.isDark),
                    fontFamily = HeroSerifFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 30.sp,
                    letterSpacing = 9.sp,
                    shadow = Shadow(
                        color = if (tokens.isDark) GoldPrimary.copy(alpha = 0.36f) else Color.Black.copy(alpha = 0.12f),
                        offset = Offset(0f, 3f),
                        blurRadius = 14f
                    )
                )
            )

            Spacer(modifier = Modifier.height(8.dp))

            Text(
                text = "Buku Catat Investasi Bulanan • 100% Offline",
                modifier = Modifier.alpha(textAlpha.value * 0.85f),
                style = MaterialTheme.typography.bodyMedium,
                color = tokens.textSecondary
            )
        }
    }
}
