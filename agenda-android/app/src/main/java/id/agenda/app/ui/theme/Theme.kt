package id.agenda.app.ui.theme

import android.app.Activity
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import androidx.core.view.WindowCompat
import id.agenda.app.core.DevicePerformanceUtils
import id.agenda.app.data.local.model.ThemeMode

// Dynamic color sengaja dimatikan agar tema Green Claymorphism konsisten.
private val LightColorScheme = lightColorScheme(
    primary = ClayPrimaryGreen,
    onPrimary = ClayWhite,
    primaryContainer = ClayMatcha,
    onPrimaryContainer = ClayInkLight,
    secondary = ClayPeach,
    onSecondary = ClayInkLight,
    secondaryContainer = ClayYellow,
    onSecondaryContainer = ClayInkLight,
    tertiary = ClayMatcha,
    onTertiary = ClayInkLight,
    background = ClayBgLight,
    onBackground = ClayInkLight,
    surface = ClayBgLight,
    onSurface = ClayInkLight,
    surfaceVariant = ClayCardLight,
    onSurfaceVariant = ClayMutedLight,
    surfaceContainerLowest = ClayCardLight,
    surfaceContainerLow = ClayBgLight,
    surfaceContainer = ClayCardLight,
    surfaceContainerHigh = ClayMatcha,
    surfaceContainerHighest = ClayBorderLight,
    outline = ClayBorderLight,
    outlineVariant = ClayBorderLight,
    error = ClayPeach,
    onError = ClayInkLight
)

private val DarkColorScheme = darkColorScheme(
    primary = ClayMatcha,
    onPrimary = ClayInkLight,
    primaryContainer = ClayCardDarkHigh,
    onPrimaryContainer = ClayInkDark,
    secondary = ClayPeach,
    onSecondary = ClayInkLight,
    secondaryContainer = ClayYellow,
    onSecondaryContainer = ClayInkLight,
    tertiary = ClayMatcha,
    onTertiary = ClayInkLight,
    background = ClayBgDark,
    onBackground = ClayInkDark,
    surface = ClayBgDark,
    onSurface = ClayInkDark,
    surfaceVariant = ClayCardDark,
    onSurfaceVariant = ClayMutedDark,
    surfaceContainerLowest = ClayCardDark,
    surfaceContainerLow = ClayBgDark,
    surfaceContainer = ClayCardDark,
    surfaceContainerHigh = ClayCardDarkHigh,
    surfaceContainerHighest = ClayBorderDark,
    outline = ClayBorderDark,
    outlineVariant = ClayBorderDark,
    error = ClayPeach,
    onError = ClayInkLight
)

@Immutable
data class ClayPalette(
    val background: Color,
    val card: Color,
    val primaryGreen: Color,
    val onPrimaryGreen: Color,
    val matcha: Color,
    val peach: Color,
    val yellow: Color,
    val inkOnPastel: Color,
    val text: Color,
    val mutedText: Color,
    val outerShadow: Color,
    val innerHighlight: Color,
    val innerShadow: Color,
    val border: Color,
    val isDark: Boolean
)

private val LightClayPalette = ClayPalette(
    background = ClayBgLight,
    card = ClayCardLight,
    primaryGreen = ClayPrimaryGreen,
    onPrimaryGreen = ClayWhite,
    matcha = ClayMatcha,
    peach = ClayPeach,
    yellow = ClayYellow,
    inkOnPastel = ClayInkLight,
    text = ClayInkLight,
    mutedText = ClayMutedLight,
    outerShadow = ClayOuterShadowLight,
    innerHighlight = ClayInnerHighlightLight,
    innerShadow = ClayInnerShadowLight,
    border = ClayBorderLight,
    isDark = false
)

private val DarkClayPalette = ClayPalette(
    background = ClayBgDark,
    card = ClayCardDark,
    primaryGreen = ClayPrimaryGreen,
    onPrimaryGreen = ClayWhite,
    matcha = ClayMatcha,
    peach = ClayPeach,
    yellow = ClayYellow,
    inkOnPastel = ClayInkLight,
    text = ClayInkDark,
    mutedText = ClayMutedDark,
    outerShadow = ClayOuterShadowDark,
    innerHighlight = ClayInnerHighlightDark,
    innerShadow = ClayInnerShadowDark,
    border = ClayBorderDark,
    isDark = true
)

val LocalClayPalette = staticCompositionLocalOf { LightClayPalette }

object ClayThemeTokens {
    val colors: ClayPalette
        @Composable
        get() = LocalClayPalette.current
}

fun claySubjectColor(subjectId: Long): Color {
    return when ((subjectId % 3L).toInt()) {
        0 -> ClayMatcha
        1 -> ClayYellow
        else -> ClayPeach
    }
}

@Composable
fun AgendaTheme(
    themeMode: ThemeMode = ThemeMode.SYSTEM,
    content: @Composable () -> Unit
) {
    val darkTheme = when (themeMode) {
        ThemeMode.SYSTEM -> isSystemInDarkTheme()
        ThemeMode.LIGHT -> false
        ThemeMode.DARK -> true
    }

    val context = LocalContext.current
    val view = LocalView.current
    val shouldAnimate = remember(context, view.isInEditMode) {
        !view.isInEditMode && DevicePerformanceUtils.shouldRunMascotAnimation(context)
    }
    val colorSpec = if (shouldAnimate) {
        tween<Color>(durationMillis = 300, easing = FastOutSlowInEasing)
    } else {
        snap()
    }

    val targetColorScheme = if (darkTheme) DarkColorScheme else LightColorScheme
    val targetPalette = if (darkTheme) DarkClayPalette else LightClayPalette

    val background by animateColorAsState(targetPalette.background, colorSpec, label = "theme_bg")
    val card by animateColorAsState(targetPalette.card, colorSpec, label = "theme_card")
    val text by animateColorAsState(targetPalette.text, colorSpec, label = "theme_text")
    val mutedText by animateColorAsState(targetPalette.mutedText, colorSpec, label = "theme_muted")
    val border by animateColorAsState(targetPalette.border, colorSpec, label = "theme_border")
    val outerShadow by animateColorAsState(targetPalette.outerShadow, colorSpec, label = "theme_outer_shadow")
    val innerHighlight by animateColorAsState(targetPalette.innerHighlight, colorSpec, label = "theme_inner_hi")
    val innerShadow by animateColorAsState(targetPalette.innerShadow, colorSpec, label = "theme_inner_sh")

    val palette = targetPalette.copy(
        background = background,
        card = card,
        text = text,
        mutedText = mutedText,
        border = border,
        outerShadow = outerShadow,
        innerHighlight = innerHighlight,
        innerShadow = innerShadow
    )
    val colorScheme = targetColorScheme.copy(
        background = background,
        onBackground = text,
        surface = background,
        onSurface = text,
        surfaceVariant = card,
        onSurfaceVariant = mutedText,
        surfaceContainerLowest = card,
        surfaceContainerLow = background,
        surfaceContainer = card,
        outline = border,
        outlineVariant = border
    )

    if (!view.isInEditMode) {
        SideEffect {
            val window = (view.context as? Activity)?.window
            if (window != null) {
                window.statusBarColor = Color.Transparent.toArgb()
                window.navigationBarColor = Color.Transparent.toArgb()
                val insetsController = WindowCompat.getInsetsController(window, view)
                insetsController.isAppearanceLightStatusBars = !darkTheme
                insetsController.isAppearanceLightNavigationBars = !darkTheme
            }
        }
    }

    CompositionLocalProvider(LocalClayPalette provides palette) {
        MaterialTheme(
            colorScheme = colorScheme,
            typography = AgendaTypography,
            shapes = ClayShapes,
            content = content
        )
    }
}
