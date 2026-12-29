package id.agenda.app.ui.components

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import id.agenda.app.R
import id.agenda.app.core.AppSessionState
import id.agenda.app.core.DevicePerformanceUtils
import id.agenda.app.ui.theme.MimiForestGreen
import id.agenda.app.ui.theme.MimiMintGreen
import id.agenda.app.ui.theme.MimiPistachio
import id.agenda.app.ui.theme.MimiSageGreen
import id.agenda.app.ui.theme.MimiSoftPeach
import id.agenda.app.ui.theme.MimiWarmCream
import kotlinx.coroutines.delay

enum class MimiPose {
    DEFAULT,
    HAPPY,
    STUDYING
}

/**
 * Maskot Mimi statis berbasis VectorDrawable (nol alokasi animasi, hemat RAM).
 * Dipakai pada empty state, perangkat low-RAM, dan fallback non-animasi.
 */
@Composable
fun MimiStatic(
    modifier: Modifier = Modifier,
    size: Dp = 72.dp,
    pose: MimiPose = MimiPose.DEFAULT,
    contentDescription: String = "Maskot Mimi"
) {
    val resId = when (pose) {
        MimiPose.DEFAULT -> R.drawable.mimi_default
        MimiPose.HAPPY -> R.drawable.mimi_happy
        MimiPose.STUDYING -> R.drawable.mimi_studying
    }
    Image(
        painter = painterResource(id = resId),
        contentDescription = contentDescription,
        modifier = modifier.size(size)
    )
}

/**
 * Mimi untuk Header Beranda:
 * - Menjalankan SATU kali gerakan idle singkat (floating ringan + 1 kedipan mata)
 *   hanya pada pembukaan pertama Beranda di satu sesi aplikasi.
 * - Otomatis berhenti saat halaman tidak terlihat / aplikasi masuk background.
 * - Pada perangkat low-RAM atau skala animasi 0, langsung tampil sebagai gambar statis.
 */
@Composable
fun MimiHomeHeader(
    modifier: Modifier = Modifier,
    size: Dp = 56.dp,
    pose: MimiPose = MimiPose.DEFAULT
) {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    val canAnimate = remember(context) {
        DevicePerformanceUtils.shouldRunMascotAnimation(context) &&
            !AppSessionState.hasPlayedHomeIdle
    }

    var isResumed by remember { mutableStateOf(true) }
    var useStatic by remember { mutableStateOf(!canAnimate) }

    val floatY = remember { Animatable(0f) }
    val blink = remember { Animatable(0f) }

    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            when (event) {
                Lifecycle.Event.ON_RESUME -> isResumed = true
                Lifecycle.Event.ON_PAUSE,
                Lifecycle.Event.ON_STOP -> {
                    isResumed = false
                    useStatic = true
                }
                else -> Unit
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }

    LaunchedEffect(canAnimate, isResumed) {
        if (!canAnimate || !isResumed || useStatic) return@LaunchedEffect
        AppSessionState.hasPlayedHomeIdle = true

        // Satu siklus floating sangat halus
        floatY.animateTo(
            targetValue = -4f,
            animationSpec = tween(durationMillis = 480, easing = FastOutSlowInEasing)
        )
        // Satu kedipan mata ramah
        blink.animateTo(targetValue = 1f, animationSpec = tween(durationMillis = 90))
        delay(50L)
        blink.animateTo(targetValue = 0f, animationSpec = tween(durationMillis = 100))

        // Kembali tenang ke posisi awal & berhenti permanen
        floatY.animateTo(
            targetValue = 0f,
            animationSpec = tween(durationMillis = 480, easing = FastOutSlowInEasing)
        )
        useStatic = true
    }

    if (useStatic) {
        MimiStatic(modifier = modifier, size = size, pose = pose)
    } else {
        MimiCanvasMark(
            modifier = modifier
                .size(size)
                .graphicsLayer { translationY = floatY.value },
            blinkProgress = blink.value,
            showHighlightDot = true
        )
    }
}

/**
 * Mimi ringan berbasis Compose Canvas untuk animasi kedip di Splash & satu siklus idle di Beranda.
 * Koordinat identik dengan res/drawable/ic_launcher_foreground.xml dan mimi_default.xml.
 */
@Composable
fun MimiCanvasMark(
    modifier: Modifier = Modifier,
    blinkProgress: Float = 0f,
    showHighlightDot: Boolean = true,
    happyPose: Boolean = false
) {
    val bodyPath = remember {
        Path().apply {
            moveTo(52f, 32.5f)
            cubicTo(67.5f, 31.5f, 79f, 41f, 80.5f, 56f)
            cubicTo(82f, 70.5f, 72f, 81f, 54.5f, 81f)
            cubicTo(36f, 81f, 27.5f, 71.5f, 29f, 56.5f)
            cubicTo(30.2f, 43f, 38.5f, 33.2f, 52f, 32.5f)
            close()
        }
    }
    val sagePath = remember {
        Path().apply {
            moveTo(80.4f, 57.5f)
            cubicTo(81.4f, 70.8f, 71.8f, 81f, 54.5f, 81f)
            cubicTo(43f, 81f, 35f, 76.8f, 31.2f, 70.2f)
            cubicTo(39f, 75.5f, 51f, 77.2f, 62.5f, 74.2f)
            cubicTo(72.5f, 71.5f, 78.2f, 65.2f, 80.4f, 57.5f)
            close()
        }
    }
    val highlightPath = remember {
        Path().apply {
            moveTo(37.5f, 47.5f)
            cubicTo(37f, 43.2f, 40.2f, 39.2f, 45f, 38.2f)
            cubicTo(47.2f, 37.8f, 48.2f, 39.6f, 46.8f, 41.4f)
            cubicTo(44.2f, 44.4f, 42f, 46.2f, 40f, 48.5f)
            cubicTo(38.8f, 49.8f, 37.6f, 49.1f, 37.5f, 47.5f)
            close()
        }
    }
    val starPath = remember {
        Path().apply {
            moveTo(64f, 23f)
            quadraticTo(65.5f, 29.2f, 71.2f, 31.2f)
            quadraticTo(65.5f, 33.2f, 64f, 39.4f)
            quadraticTo(62.5f, 33.2f, 56.8f, 31.2f)
            quadraticTo(62.5f, 29.2f, 64f, 23f)
            close()
        }
    }
    val smilePath = remember {
        Path().apply {
            moveTo(51.2f, 62f)
            quadraticTo(54f, 64.8f, 56.8f, 62f)
        }
    }
    val happySmilePath = remember {
        Path().apply {
            moveTo(50.5f, 62.2f)
            quadraticTo(54f, 66f, 57.5f, 62.2f)
        }
    }

    val clampedBlink = blinkProgress.coerceIn(0f, 1f)

    Canvas(modifier = modifier) {
        val boxW = 60f
        val boxH = 64f
        val scale = minOf(size.width / boxW, size.height / boxH)
        val offsetX = (size.width - boxW * scale) / 2f - 24f * scale
        val offsetY = (size.height - boxH * scale) / 2f - 20f * scale

        withTransform({
            translate(left = offsetX, top = offsetY)
            scale(scaleX = scale, scaleY = scale, pivot = Offset.Zero)
        }) {
            drawPath(path = bodyPath, color = MimiMintGreen)
            drawPath(path = sagePath, color = MimiSageGreen)
            drawPath(path = highlightPath, color = MimiPistachio)

            drawPath(path = starPath, color = MimiPistachio)
            drawPath(
                path = starPath,
                color = MimiForestGreen,
                style = Stroke(width = 1.9f, join = StrokeJoin.Round)
            )

            if (happyPose) {
                drawCircle(
                    color = MimiSoftPeach,
                    radius = 2.2f,
                    center = Offset(33.7f, 33.5f)
                )
            }

            // Pipi soft peach halus
            val cheekAlpha = if (happyPose) 0.72f else 0.65f
            val cheekWidth = if (happyPose) 8.4f else 8f
            val cheekHeight = if (happyPose) 4.8f else 4.6f
            drawOval(
                color = MimiSoftPeach.copy(alpha = cheekAlpha),
                topLeft = Offset(35.2f, 59.8f),
                size = Size(cheekWidth, cheekHeight)
            )
            drawOval(
                color = MimiSoftPeach.copy(alpha = cheekAlpha),
                topLeft = Offset(64.4f, 59.8f),
                size = Size(cheekWidth, cheekHeight)
            )

            if (happyPose) {
                // Mata lengkung gembira identik dengan mimi_happy.xml
                val eyeArchScale = (1f - clampedBlink * 0.75f).coerceAtLeast(0.25f)
                val controlY = 58f - (4.8f * eyeArchScale)
                val leftEye = Path().apply {
                    moveTo(41.5f, 58f)
                    quadraticTo(45.5f, controlY, 49.5f, 58f)
                }
                val rightEye = Path().apply {
                    moveTo(58.5f, 58f)
                    quadraticTo(62.5f, controlY, 66.5f, 58f)
                }
                drawPath(
                    path = leftEye,
                    color = MimiForestGreen,
                    style = Stroke(width = 2.8f, cap = StrokeCap.Round)
                )
                drawPath(
                    path = rightEye,
                    color = MimiForestGreen,
                    style = Stroke(width = 2.8f, cap = StrokeCap.Round)
                )
                drawPath(
                    path = happySmilePath,
                    color = MimiForestGreen,
                    style = Stroke(width = 2.5f, cap = StrokeCap.Round)
                )
            } else {
                // Mata Forest Green dengan animasi kedip sangat ringan
                val eyeScaleY = (1f - clampedBlink * 0.85f).coerceAtLeast(0.15f)
                val eyeHeight = 8.2f * eyeScaleY
                val eyeTop = 56.5f - eyeHeight / 2f
                drawRoundRect(
                    color = MimiForestGreen,
                    topLeft = Offset(41.7f, eyeTop),
                    size = Size(7.6f, eyeHeight),
                    cornerRadius = CornerRadius(4f, 4f)
                )
                drawRoundRect(
                    color = MimiForestGreen,
                    topLeft = Offset(58.7f, eyeTop),
                    size = Size(7.6f, eyeHeight),
                    cornerRadius = CornerRadius(4f, 4f)
                )

                if (showHighlightDot && clampedBlink < 0.35f) {
                    drawCircle(
                        color = MimiWarmCream,
                        radius = 1.2f,
                        center = Offset(44.4f, 54.8f)
                    )
                    drawCircle(
                        color = MimiWarmCream,
                        radius = 1.2f,
                        center = Offset(61.4f, 54.8f)
                    )
                }

                drawPath(
                    path = smilePath,
                    color = MimiForestGreen,
                    style = Stroke(width = 2.4f, cap = StrokeCap.Round)
                )
            }
        }
    }
}
