package id.agenda.app.ui.screens.splash

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import id.agenda.app.core.AppSessionState
import id.agenda.app.core.DevicePerformanceUtils
import id.agenda.app.ui.components.MimiCanvasMark
import id.agenda.app.ui.components.MimiPose
import id.agenda.app.ui.components.MimiStatic
import id.agenda.app.ui.theme.ClayBgLight
import id.agenda.app.ui.theme.ClayThemeTokens
import kotlinx.coroutines.delay

/**
 * Splash Screen AGENDA (maksimal ~1,25 detik, hanya dijalankan saat aplikasi dibuka pertama kali):
 * 1. Background muncul.
 * 2. Mimi muncul dengan bounce ringan.
 * 3. Mimi berkedip satu kali.
 * 4. Tulisan "AGENDA" muncul dengan fade-in.
 * 5. Melanjutkan ke halaman Beranda.
 *
 * Jika perangkat low-RAM / skala animasi 0, langsung menampilkan Mimi statis lalu masuk ke Beranda.
 */
@Composable
fun AgendaSplashScreen(
    onFinished: () -> Unit,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    val palette = ClayThemeTokens.colors
    val bgColor = palette.background
    val wordmarkColor = if (palette.isDark) ClayBgLight else palette.primaryGreen

    val shouldAnimate = remember(context) {
        DevicePerformanceUtils.shouldRunMascotAnimation(context)
    }

    val mimiScale = remember { Animatable(if (shouldAnimate) 0.72f else 1f) }
    val blink = remember { Animatable(0f) }
    val titleAlpha = remember { Animatable(if (shouldAnimate) 0f else 1f) }

    // Jika aplikasi masuk background saat splash, langsung selesaikan agar tidak mengulang saat kembali.
    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_STOP) {
                AppSessionState.hasPlayedSplash = true
                onFinished()
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }

    LaunchedEffect(shouldAnimate) {
        AppSessionState.hasPlayedSplash = true
        if (!shouldAnimate) {
            delay(320L)
            onFinished()
            return@LaunchedEffect
        }

        // 1. Bounce ringan masuk
        mimiScale.animateTo(
            targetValue = 1.06f,
            animationSpec = tween(durationMillis = 260, easing = FastOutSlowInEasing)
        )
        mimiScale.animateTo(
            targetValue = 1f,
            animationSpec = tween(durationMillis = 150, easing = FastOutSlowInEasing)
        )

        // 2. Satu kedipan mata
        blink.animateTo(targetValue = 1f, animationSpec = tween(durationMillis = 90))
        delay(50L)
        blink.animateTo(targetValue = 0f, animationSpec = tween(durationMillis = 100))

        // 3. Fade-in tulisan "AGENDA"
        titleAlpha.animateTo(
            targetValue = 1f,
            animationSpec = tween(durationMillis = 260, easing = FastOutSlowInEasing)
        )

        // 4. Lanjut ke Beranda (total ~1,2 detik)
        delay(240L)
        onFinished()
    }

    Box(
        modifier = modifier
            .fillMaxSize()
            .background(bgColor)
            .clickable(
                interactionSource = remember { MutableInteractionSource() },
                indication = null,
                onClick = {
                    AppSessionState.hasPlayedSplash = true
                    onFinished()
                }
            ),
        contentAlignment = Alignment.Center
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            if (shouldAnimate) {
                MimiCanvasMark(
                    modifier = Modifier
                        .size(112.dp)
                        .graphicsLayer {
                            scaleX = mimiScale.value
                            scaleY = mimiScale.value
                        },
                    blinkProgress = blink.value,
                    showHighlightDot = true,
                    happyPose = true
                )
            } else {
                MimiStatic(size = 112.dp, pose = MimiPose.HAPPY)
            }
            Spacer(modifier = Modifier.height(14.dp))
            Text(
                text = "AGENDA",
                style = MaterialTheme.typography.headlineMedium.copy(
                    fontWeight = FontWeight.ExtraBold,
                    letterSpacing = 6.sp,
                    fontSize = 22.sp
                ),
                color = wordmarkColor,
                modifier = Modifier.graphicsLayer { alpha = titleAlpha.value }
            )
        }
    }
}
