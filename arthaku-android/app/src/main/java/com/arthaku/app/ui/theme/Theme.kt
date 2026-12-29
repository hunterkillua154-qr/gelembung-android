package com.arthaku.app.ui.theme

import android.app.Activity
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalView
import androidx.core.view.WindowCompat

@Immutable
data class ArthakuExtendedColors(
    val isDark: Boolean,
    val background: Color,
    val cardSurface: Color,
    val elevatedCardSurface: Color,
    val hairlineBorder: Color,
    val goldBorder: Color,
    val goldAccent: Color,
    val profit: Color,
    val loss: Color,
    val textPrimary: Color,
    val textSecondary: Color,
    val reksadana: Color = AssetReksadanaColor,
    val etf: Color = AssetEtfColor,
    val btc: Color = AssetBtcColor
)

private val DarkExtendedColors = ArthakuExtendedColors(
    isDark = true,
    background = MidnightBackground,
    cardSurface = MidnightCard,
    elevatedCardSurface = MidnightElevatedCard,
    hairlineBorder = MidnightBorder,
    goldBorder = GoldSubtleBorder,
    goldAccent = GoldPrimary,
    profit = EmeraldProfit,
    loss = CoralLoss,
    textPrimary = DarkTextPrimary,
    textSecondary = DarkTextSecondary
)

private val LightExtendedColors = ArthakuExtendedColors(
    isDark = false,
    background = IvoryBackground,
    cardSurface = IvoryCard,
    elevatedCardSurface = IvoryElevatedCard,
    hairlineBorder = IvoryBorder,
    goldBorder = IvoryGoldSubtleBorder,
    goldAccent = IvoryGoldPrimary,
    profit = IvoryEmeraldProfit,
    loss = IvoryCoralLoss,
    textPrimary = LightTextPrimary,
    textSecondary = LightTextSecondary
)

val LocalArthakuColors = staticCompositionLocalOf { DarkExtendedColors }

private val DarkMaterialColorScheme = darkColorScheme(
    primary = GoldPrimary,
    onPrimary = MidnightBackground,
    primaryContainer = GoldPrimary.copy(alpha = 0.16f),
    onPrimaryContainer = GoldPrimary,
    secondary = EmeraldProfit,
    onSecondary = MidnightBackground,
    secondaryContainer = MidnightElevatedCard,
    onSecondaryContainer = GoldPrimary,
    tertiary = AssetReksadanaColor,
    background = MidnightBackground,
    onBackground = DarkTextPrimary,
    surface = MidnightCard,
    onSurface = DarkTextPrimary,
    surfaceVariant = MidnightElevatedCard,
    onSurfaceVariant = DarkTextSecondary,
    outline = MidnightBorder,
    error = CoralLoss,
    onError = Color.White
)

private val LightMaterialColorScheme = lightColorScheme(
    primary = IvoryGoldPrimary,
    onPrimary = Color.White,
    primaryContainer = IvoryGoldPrimary.copy(alpha = 0.16f),
    onPrimaryContainer = IvoryGoldPrimary,
    secondary = IvoryEmeraldProfit,
    onSecondary = Color.White,
    secondaryContainer = IvoryElevatedCard,
    onSecondaryContainer = IvoryGoldPrimary,
    tertiary = AssetReksadanaColor,
    background = IvoryBackground,
    onBackground = LightTextPrimary,
    surface = IvoryCard,
    onSurface = LightTextPrimary,
    surfaceVariant = IvoryElevatedCard,
    onSurfaceVariant = LightTextSecondary,
    outline = IvoryBorder,
    error = IvoryCoralLoss,
    onError = Color.White
)

object ArthakuThemeTokens {
    val colors: ArthakuExtendedColors
        @Composable
        get() = LocalArthakuColors.current
}

@Composable
fun ArthakuTheme(
    darkTheme: Boolean = true,
    content: @Composable () -> Unit
) {
    val extendedColors = if (darkTheme) DarkExtendedColors else LightExtendedColors
    val colorScheme = if (darkTheme) DarkMaterialColorScheme else LightMaterialColorScheme

    val view = LocalView.current
    if (!view.isInEditMode) {
        SideEffect {
            val window = (view.context as? Activity)?.window
            if (window != null) {
                @Suppress("DEPRECATION")
                window.statusBarColor = extendedColors.background.toArgb()
                @Suppress("DEPRECATION")
                window.navigationBarColor = extendedColors.cardSurface.toArgb()
                WindowCompat.getInsetsController(window, view).apply {
                    isAppearanceLightStatusBars = !darkTheme
                    isAppearanceLightNavigationBars = !darkTheme
                }
            }
        }
    }

    CompositionLocalProvider(LocalArthakuColors provides extendedColors) {
        MaterialTheme(
            colorScheme = colorScheme,
            typography = ArthakuTypography,
            content = content
        )
    }
}
