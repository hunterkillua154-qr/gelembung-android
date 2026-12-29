import { AndroidFileItem } from '../types/posTypes';

export const PART4_COMPOSE_THEME_AND_HOME: AndroidFileItem[] = [
  {
    path: 'app/src/main/java/id/kasirzamrud/offline/ui/theme/Color.kt',
    category: 'Tema & Komponen Bento',
    description: 'Palet warna Bento Grid Hijau Zamrud, Sage/Mint, Krem Hangat, dan Emas Champagne',
    content: `package id.kasirzamrud.offline.ui.theme

import androidx.compose.ui.graphics.Color

// Warna Utama Hijau Zamrud & Aksen Emas Champagne
val EmeraldPrimary = Color(0xFF0F5132)
val EmeraldDeep = Color(0xFF14532D)
val EmeraldDarkSurface = Color(0xFF0B1711)
val EmeraldDarkCard = Color(0xFF13261C)

val SageAccent = Color(0xFFA8C3A0)
val MintSoft = Color(0xFFDDEBDD)
val WarmCreamBg = Color(0xFFFAF7F0)
val WarmCardWhite = Color(0xFFFFFDF8)
val ChampagneGold = Color(0xFFC9A961)

// Teks hijau gelap kehitaman (bukan hitam pekat)
val TextForestInk = Color(0xFF112A1E)
val TextForestMuted = Color(0xFF4A6555)
val TextDarkMode = Color(0xFFEDF3EE)
val EmeraldDarkSurfaceVariant = Color(0xFF1A3828)
val EmeraldDarkMuted = Color(0xFFA9C2B2)

val AlertRed = Color(0xFF9E2A2B)
val AlertRedDark = Color(0xFFF87171)
val AlertAmber = Color(0xFFB45309)
val AlertAmberDark = Color(0xFFFBBF24)
`,
  },
  {
    path: 'app/src/main/java/id/kasirzamrud/offline/ui/theme/Type.kt',
    category: 'Tema & Komponen Bento',
    description: 'Tipografi serif (Playfair Display) untuk judul/angka besar & sans-serif (Poppins) untuk isi yang dibundel di res/font',
    content: `package id.kasirzamrud.offline.ui.theme

import androidx.compose.material3.Typography
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import id.kasirzamrud.offline.R

/**
 * Bundel file font di app/src/main/res/font/:
 * - playfair_display_semibold.ttf
 * - playfair_display_bold.ttf
 * - poppins_regular.ttf
 * - poppins_semibold.ttf
 */
val DisplaySerifFamily = FontFamily(
    Font(R.font.playfair_display_semibold, FontWeight.SemiBold),
    Font(R.font.playfair_display_bold, FontWeight.Bold)
)

val BodySansFamily = FontFamily(
    Font(R.font.poppins_regular, FontWeight.Normal),
    Font(R.font.poppins_semibold, FontWeight.SemiBold)
)

val StoreTitleFamily = FontFamily(
    Font(R.font.cormorant_garamond_semibold, FontWeight.SemiBold)
)

val GreetingWarmFamily = FontFamily(
    Font(R.font.fraunces_warm_semibold, FontWeight.SemiBold)
)

val KasirTypography = Typography(
    displaySmall = TextStyle(
        fontFamily = DisplaySerifFamily,
        fontWeight = FontWeight.Bold,
        fontSize = 30.sp,
        lineHeight = 36.sp
    ),
    headlineMedium = TextStyle(
        fontFamily = DisplaySerifFamily,
        fontWeight = FontWeight.SemiBold,
        fontSize = 22.sp,
        lineHeight = 28.sp
    ),
    titleLarge = TextStyle(
        fontFamily = DisplaySerifFamily,
        fontWeight = FontWeight.SemiBold,
        fontSize = 18.sp,
        lineHeight = 24.sp
    ),
    bodyLarge = TextStyle(
        fontFamily = BodySansFamily,
        fontWeight = FontWeight.Normal,
        fontSize = 15.sp,
        lineHeight = 22.sp
    ),
    bodyMedium = TextStyle(
        fontFamily = BodySansFamily,
        fontWeight = FontWeight.Normal,
        fontSize = 13.sp,
        lineHeight = 19.sp
    ),
    labelLarge = TextStyle(
        fontFamily = BodySansFamily,
        fontWeight = FontWeight.SemiBold,
        fontSize = 13.sp,
        lineHeight = 18.sp
    )
)
`,
  },
  {
    path: 'app/src/main/java/id/kasirzamrud/offline/ui/theme/Theme.kt',
    category: 'Tema & Komponen Bento',
    description: 'MaterialTheme Kasir Zamrud mendukung Mode Terang & Mode Gelap',
    content: `package id.kasirzamrud.offline.ui.theme

import android.app.Activity
import android.content.Context
import android.content.ContextWrapper
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.unit.dp
import androidx.core.view.WindowCompat

val LocalIsDarkTheme = compositionLocalOf { false }

private tailrec fun Context.findActivity(): Activity? = when (this) {
    is Activity -> this
    is ContextWrapper -> baseContext.findActivity()
    else -> null
}

private val LightColors = lightColorScheme(
    primary = EmeraldPrimary,
    onPrimary = WarmCreamBg,
    secondary = SageAccent,
    onSecondary = TextForestInk,
    tertiary = ChampagneGold,
    background = WarmCreamBg,
    onBackground = TextForestInk,
    surface = WarmCardWhite,
    onSurface = TextForestInk,
    surfaceVariant = MintSoft,
    onSurfaceVariant = TextForestMuted,
    error = AlertRed
)

private val DarkColors = darkColorScheme(
    primary = SageAccent,
    onPrimary = EmeraldDarkSurface,
    secondary = EmeraldDeep,
    onSecondary = TextDarkMode,
    tertiary = ChampagneGold,
    background = EmeraldDarkSurface,
    onBackground = TextDarkMode,
    surface = EmeraldDarkCard,
    onSurface = TextDarkMode,
    surfaceVariant = EmeraldDarkSurfaceVariant,
    onSurfaceVariant = EmeraldDarkMuted,
    error = AlertRedDark
)

val BentoShapes = Shapes(
    small = RoundedCornerShape(16.dp),
    medium = RoundedCornerShape(24.dp),
    large = RoundedCornerShape(28.dp)
)

@Composable
fun KasirZamrudTheme(
    darkTheme: Boolean,
    content: @Composable () -> Unit
) {
    val view = LocalView.current
    if (!view.isInEditMode) {
        SideEffect {
            val window = view.context.findActivity()?.window
            if (window != null) {
                val controller = WindowCompat.getInsetsController(window, view)
                controller.isAppearanceLightStatusBars = !darkTheme
                controller.isAppearanceLightNavigationBars = !darkTheme
            }
        }
    }

    CompositionLocalProvider(LocalIsDarkTheme provides darkTheme) {
        MaterialTheme(
            colorScheme = if (darkTheme) DarkColors else LightColors,
            typography = KasirTypography,
            shapes = BentoShapes,
            content = content
        )
    }
}
`,
  },
  {
    path: 'app/src/main/java/id/kasirzamrud/offline/ui/components/AppIcons.kt',
    category: 'Tema & Komponen Bento',
    description: 'Ikon vektor ringan lokal (menggantikan material-icons-extended agar ukuran APK jauh lebih kecil dan cepat)',
    content: `package id.kasirzamrud.offline.ui.components

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathFillType
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.path
import androidx.compose.ui.unit.dp

private fun vectorIcon(name: String, block: ImageVector.Builder.() -> Unit): ImageVector =
    ImageVector.Builder(
        name = name,
        defaultWidth = 24.dp,
        defaultHeight = 24.dp,
        viewportWidth = 24f,
        viewportHeight = 24f
    ).apply(block).build()

object AppIcons {
    val Remove: ImageVector by lazy {
        vectorIcon("Remove") {
            path(fill = SolidColor(Color.Black)) {
                moveTo(5f, 11f)
                horizontalLineTo(19f)
                verticalLineTo(13f)
                horizontalLineTo(5f)
                close()
            }
        }
    }

    val AccessTime: ImageVector by lazy {
        vectorIcon("AccessTime") {
            path(fill = SolidColor(Color.Black), pathFillType = PathFillType.EvenOdd) {
                moveTo(12f, 2f)
                curveTo(6.48f, 2f, 2f, 6.48f, 2f, 12f)
                curveTo(2f, 17.52f, 6.48f, 22f, 12f, 22f)
                curveTo(17.52f, 22f, 22f, 17.52f, 22f, 12f)
                curveTo(22f, 6.48f, 17.52f, 2f, 12f, 2f)
                close()
                moveTo(12f, 20f)
                curveTo(7.59f, 20f, 4f, 16.41f, 4f, 12f)
                curveTo(4f, 7.59f, 7.59f, 4f, 12f, 4f)
                curveTo(16.41f, 4f, 20f, 7.59f, 20f, 12f)
                curveTo(20f, 16.41f, 16.41f, 20f, 12f, 20f)
                close()
            }
            path(fill = SolidColor(Color.Black)) {
                moveTo(12.5f, 7f)
                horizontalLineTo(11f)
                verticalLineTo(13f)
                lineTo(16.2f, 16.2f)
                lineTo(17f, 14.9f)
                lineTo(12.5f, 12.2f)
                close()
            }
        }
    }

    val Assessment: ImageVector by lazy {
        vectorIcon("Assessment") {
            path(fill = SolidColor(Color.Black), pathFillType = PathFillType.EvenOdd) {
                moveTo(5f, 3f)
                horizontalLineTo(19f)
                curveTo(20.1f, 3f, 21f, 3.9f, 21f, 5f)
                verticalLineTo(19f)
                curveTo(21f, 20.1f, 20.1f, 21f, 19f, 21f)
                horizontalLineTo(5f)
                curveTo(3.9f, 21f, 3f, 20.1f, 3f, 19f)
                verticalLineTo(5f)
                curveTo(3f, 3.9f, 3.9f, 3f, 5f, 3f)
                close()
                moveTo(5f, 5f)
                verticalLineTo(19f)
                horizontalLineTo(19f)
                verticalLineTo(5f)
                close()
            }
            path(fill = SolidColor(Color.Black)) {
                moveTo(7f, 10f)
                horizontalLineTo(9f)
                verticalLineTo(17f)
                horizontalLineTo(7f)
                close()
                moveTo(11f, 7f)
                horizontalLineTo(13f)
                verticalLineTo(17f)
                horizontalLineTo(11f)
                close()
                moveTo(15f, 13f)
                horizontalLineTo(17f)
                verticalLineTo(17f)
                horizontalLineTo(15f)
                close()
            }
        }
    }

    val Calculate: ImageVector by lazy {
        vectorIcon("Calculate") {
            path(fill = SolidColor(Color.Black), pathFillType = PathFillType.EvenOdd) {
                moveTo(5f, 3f)
                horizontalLineTo(19f)
                curveTo(20.1f, 3f, 21f, 3.9f, 21f, 5f)
                verticalLineTo(19f)
                curveTo(21f, 20.1f, 20.1f, 21f, 19f, 21f)
                horizontalLineTo(5f)
                curveTo(3.9f, 21f, 3f, 20.1f, 3f, 19f)
                verticalLineTo(5f)
                curveTo(3f, 3.9f, 3.9f, 3f, 5f, 3f)
                close()
                moveTo(5f, 5f)
                verticalLineTo(19f)
                horizontalLineTo(19f)
                verticalLineTo(5f)
                close()
            }
            path(fill = SolidColor(Color.Black)) {
                moveTo(7f, 7f)
                horizontalLineTo(17f)
                verticalLineTo(10f)
                horizontalLineTo(7f)
                close()
                moveTo(7f, 12f)
                horizontalLineTo(9.5f)
                verticalLineTo(14f)
                horizontalLineTo(7f)
                close()
                moveTo(10.75f, 12f)
                horizontalLineTo(13.25f)
                verticalLineTo(14f)
                horizontalLineTo(10.75f)
                close()
                moveTo(14.5f, 12f)
                horizontalLineTo(17f)
                verticalLineTo(14f)
                horizontalLineTo(14.5f)
                close()
                moveTo(7f, 15.5f)
                horizontalLineTo(9.5f)
                verticalLineTo(17.5f)
                horizontalLineTo(7f)
                close()
                moveTo(10.75f, 15.5f)
                horizontalLineTo(13.25f)
                verticalLineTo(17.5f)
                horizontalLineTo(10.75f)
                close()
                moveTo(14.5f, 15.5f)
                horizontalLineTo(17f)
                verticalLineTo(17.5f)
                horizontalLineTo(14.5f)
                close()
            }
        }
    }

    val DarkMode: ImageVector by lazy {
        vectorIcon("DarkMode") {
            path(fill = SolidColor(Color.Black)) {
                moveTo(12f, 3f)
                curveTo(7.03f, 3f, 3f, 7.03f, 3f, 12f)
                curveTo(3f, 16.97f, 7.03f, 21f, 12f, 21f)
                curveTo(16.6f, 21f, 20.4f, 17.5f, 20.9f, 13f)
                curveTo(19.9f, 14f, 18.5f, 14.5f, 17f, 14.5f)
                curveTo(13.4f, 14.5f, 10.5f, 11.6f, 10.5f, 8f)
                curveTo(10.5f, 6.2f, 11.2f, 4.5f, 12.4f, 3.3f)
                curveTo(12.3f, 3.1f, 12.1f, 3f, 12f, 3f)
                close()
            }
        }
    }

    val LightMode: ImageVector by lazy {
        vectorIcon("LightMode") {
            path(fill = SolidColor(Color.Black)) {
                moveTo(12f, 7f)
                curveTo(9.24f, 7f, 7f, 9.24f, 7f, 12f)
                curveTo(7f, 14.76f, 9.24f, 17f, 12f, 17f)
                curveTo(14.76f, 17f, 17f, 14.76f, 17f, 12f)
                curveTo(17f, 9.24f, 14.76f, 7f, 12f, 7f)
                close()
                moveTo(11f, 2f)
                horizontalLineTo(13f)
                verticalLineTo(5f)
                horizontalLineTo(11f)
                close()
                moveTo(11f, 19f)
                horizontalLineTo(13f)
                verticalLineTo(22f)
                horizontalLineTo(11f)
                close()
                moveTo(2f, 11f)
                horizontalLineTo(5f)
                verticalLineTo(13f)
                horizontalLineTo(2f)
                close()
                moveTo(19f, 11f)
                horizontalLineTo(22f)
                verticalLineTo(13f)
                horizontalLineTo(19f)
                close()
                moveTo(4.22f, 5.64f)
                lineTo(5.64f, 4.22f)
                lineTo(7.76f, 6.34f)
                lineTo(6.34f, 7.76f)
                close()
                moveTo(16.24f, 17.66f)
                lineTo(17.66f, 16.24f)
                lineTo(19.78f, 18.36f)
                lineTo(18.36f, 19.78f)
                close()
                moveTo(16.24f, 6.34f)
                lineTo(18.36f, 4.22f)
                lineTo(19.78f, 5.64f)
                lineTo(17.66f, 7.76f)
                close()
                moveTo(4.22f, 18.36f)
                lineTo(6.34f, 16.24f)
                lineTo(7.76f, 17.66f)
                lineTo(5.64f, 19.78f)
                close()
            }
        }
    }

    val Image: ImageVector by lazy {
        vectorIcon("Image") {
            path(fill = SolidColor(Color.Black), pathFillType = PathFillType.EvenOdd) {
                moveTo(5f, 3f)
                horizontalLineTo(19f)
                curveTo(20.1f, 3f, 21f, 3.9f, 21f, 5f)
                verticalLineTo(19f)
                curveTo(21f, 20.1f, 20.1f, 21f, 19f, 21f)
                horizontalLineTo(5f)
                curveTo(3.9f, 21f, 3f, 20.1f, 3f, 19f)
                verticalLineTo(5f)
                curveTo(3f, 3.9f, 3.9f, 3f, 5f, 3f)
                close()
                moveTo(5f, 5f)
                verticalLineTo(19f)
                horizontalLineTo(19f)
                verticalLineTo(5f)
                close()
            }
            path(fill = SolidColor(Color.Black)) {
                moveTo(6f, 17f)
                lineTo(10f, 12f)
                lineTo(13f, 15.5f)
                lineTo(15.5f, 12.5f)
                lineTo(18f, 17f)
                close()
            }
        }
    }

    val Inventory2: ImageVector by lazy {
        vectorIcon("Inventory2") {
            path(fill = SolidColor(Color.Black), pathFillType = PathFillType.EvenOdd) {
                moveTo(4f, 3f)
                horizontalLineTo(20f)
                curveTo(21.1f, 3f, 22f, 3.9f, 22f, 5f)
                verticalLineTo(8f)
                horizontalLineTo(21f)
                verticalLineTo(19f)
                curveTo(21f, 20.1f, 20.1f, 21f, 19f, 21f)
                horizontalLineTo(5f)
                curveTo(3.9f, 21f, 3f, 20.1f, 3f, 19f)
                verticalLineTo(8f)
                horizontalLineTo(2f)
                verticalLineTo(5f)
                curveTo(2f, 3.9f, 2.9f, 3f, 4f, 3f)
                close()
                moveTo(4f, 5f)
                verticalLineTo(7f)
                horizontalLineTo(20f)
                verticalLineTo(5f)
                close()
                moveTo(5f, 9f)
                verticalLineTo(19f)
                horizontalLineTo(19f)
                verticalLineTo(9f)
                close()
            }
            path(fill = SolidColor(Color.Black)) {
                moveTo(9f, 12f)
                horizontalLineTo(15f)
                verticalLineTo(14f)
                horizontalLineTo(9f)
                close()
            }
        }
    }

    val PauseCircle: ImageVector by lazy {
        vectorIcon("PauseCircle") {
            path(fill = SolidColor(Color.Black), pathFillType = PathFillType.EvenOdd) {
                moveTo(12f, 2f)
                curveTo(6.48f, 2f, 2f, 6.48f, 2f, 12f)
                curveTo(2f, 17.52f, 6.48f, 22f, 12f, 22f)
                curveTo(17.52f, 22f, 22f, 17.52f, 22f, 12f)
                curveTo(22f, 6.48f, 17.52f, 2f, 12f, 2f)
                close()
                moveTo(12f, 20f)
                curveTo(7.59f, 20f, 4f, 16.41f, 4f, 12f)
                curveTo(4f, 7.59f, 7.59f, 4f, 12f, 4f)
                curveTo(16.41f, 4f, 20f, 7.59f, 20f, 12f)
                curveTo(20f, 16.41f, 16.41f, 20f, 12f, 20f)
                close()
            }
            path(fill = SolidColor(Color.Black)) {
                moveTo(9f, 8f)
                horizontalLineTo(11f)
                verticalLineTo(16f)
                horizontalLineTo(9f)
                close()
                moveTo(13f, 8f)
                horizontalLineTo(15f)
                verticalLineTo(16f)
                horizontalLineTo(13f)
                close()
            }
        }
    }

    val PointOfSale: ImageVector by lazy {
        vectorIcon("PointOfSale") {
            path(fill = SolidColor(Color.Black), pathFillType = PathFillType.EvenOdd) {
                moveTo(6f, 3f)
                horizontalLineTo(18f)
                verticalLineTo(9f)
                horizontalLineTo(6f)
                close()
                moveTo(8f, 5f)
                verticalLineTo(7f)
                horizontalLineTo(16f)
                verticalLineTo(5f)
                close()
            }
            path(fill = SolidColor(Color.Black)) {
                moveTo(4f, 11f)
                horizontalLineTo(20f)
                lineTo(22f, 16f)
                verticalLineTo(20f)
                curveTo(22f, 20.55f, 21.55f, 21f, 21f, 21f)
                horizontalLineTo(3f)
                curveTo(2.45f, 21f, 2f, 20.55f, 2f, 20f)
                verticalLineTo(16f)
                close()
                moveTo(6f, 13f)
                verticalLineTo(15f)
                horizontalLineTo(9f)
                verticalLineTo(13f)
                close()
                moveTo(10.5f, 13f)
                verticalLineTo(15f)
                horizontalLineTo(13.5f)
                verticalLineTo(13f)
                close()
                moveTo(15f, 13f)
                verticalLineTo(15f)
                horizontalLineTo(18f)
                verticalLineTo(13f)
                close()
            }
        }
    }

    val Print: ImageVector by lazy {
        vectorIcon("Print") {
            path(fill = SolidColor(Color.Black)) {
                moveTo(6f, 3f)
                horizontalLineTo(18f)
                verticalLineTo(7f)
                horizontalLineTo(6f)
                close()
                moveTo(4f, 8f)
                horizontalLineTo(20f)
                curveTo(21.1f, 8f, 22f, 8.9f, 22f, 10f)
                verticalLineTo(16f)
                horizontalLineTo(18f)
                verticalLineTo(21f)
                horizontalLineTo(6f)
                verticalLineTo(16f)
                horizontalLineTo(2f)
                verticalLineTo(10f)
                curveTo(2f, 8.9f, 2.9f, 8f, 4f, 8f)
                close()
                moveTo(8f, 15f)
                verticalLineTo(19f)
                horizontalLineTo(16f)
                verticalLineTo(15f)
                close()
            }
        }
    }

    val QrCodeScanner: ImageVector by lazy {
        vectorIcon("QrCodeScanner") {
            path(fill = SolidColor(Color.Black)) {
                moveTo(3f, 3f)
                horizontalLineTo(8f)
                verticalLineTo(5f)
                horizontalLineTo(5f)
                verticalLineTo(8f)
                horizontalLineTo(3f)
                close()
                moveTo(16f, 3f)
                horizontalLineTo(21f)
                verticalLineTo(8f)
                horizontalLineTo(19f)
                verticalLineTo(5f)
                horizontalLineTo(16f)
                close()
                moveTo(3f, 16f)
                horizontalLineTo(5f)
                verticalLineTo(19f)
                horizontalLineTo(8f)
                verticalLineTo(21f)
                horizontalLineTo(3f)
                close()
                moveTo(19f, 16f)
                horizontalLineTo(21f)
                verticalLineTo(21f)
                horizontalLineTo(16f)
                verticalLineTo(19f)
                horizontalLineTo(19f)
                close()
                moveTo(5f, 11f)
                horizontalLineTo(19f)
                verticalLineTo(13f)
                horizontalLineTo(5f)
                close()
            }
        }
    }

    val Receipt: ImageVector by lazy {
        vectorIcon("Receipt") {
            path(fill = SolidColor(Color.Black), pathFillType = PathFillType.EvenOdd) {
                moveTo(5f, 3f)
                horizontalLineTo(19f)
                verticalLineTo(21f)
                lineTo(16.5f, 19.5f)
                lineTo(14f, 21f)
                lineTo(12f, 19.5f)
                lineTo(10f, 21f)
                lineTo(7.5f, 19.5f)
                lineTo(5f, 21f)
                close()
                moveTo(7f, 5f)
                verticalLineTo(17.8f)
                lineTo(17f, 17.8f)
                verticalLineTo(5f)
                close()
            }
            path(fill = SolidColor(Color.Black)) {
                moveTo(9f, 8f)
                horizontalLineTo(15f)
                verticalLineTo(10f)
                horizontalLineTo(9f)
                close()
                moveTo(9f, 12f)
                horizontalLineTo(15f)
                verticalLineTo(14f)
                horizontalLineTo(9f)
                close()
            }
        }
    }

    val ShoppingBag: ImageVector by lazy {
        vectorIcon("ShoppingBag") {
            path(fill = SolidColor(Color.Black), pathFillType = PathFillType.EvenOdd) {
                moveTo(16f, 6f)
                curveTo(16f, 3.79f, 14.21f, 2f, 12f, 2f)
                curveTo(9.79f, 2f, 8f, 3.79f, 8f, 6f)
                horizontalLineTo(4f)
                verticalLineTo(20f)
                curveTo(4f, 21.1f, 4.9f, 22f, 6f, 22f)
                horizontalLineTo(18f)
                curveTo(19.1f, 22f, 20f, 21.1f, 20f, 20f)
                verticalLineTo(6f)
                close()
                moveTo(12f, 4f)
                curveTo(13.1f, 4f, 14f, 4.9f, 14f, 6f)
                horizontalLineTo(10f)
                curveTo(10f, 4.9f, 10.9f, 4f, 12f, 4f)
                close()
            }
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/id/kasirzamrud/offline/ui/components/BentoComponents.kt',
    category: 'Tema & Komponen Bento',
    description: 'Komponen Bento Card 26dp, animasi angka Count-Up, Floating Bottom Navigation, dan dialog konfirmasi hapus',
    content: `package id.kasirzamrud.offline.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.kasirzamrud.offline.ui.theme.AlertRed
import id.kasirzamrud.offline.ui.theme.ChampagneGold
import id.kasirzamrud.offline.ui.theme.EmeraldPrimary
import id.kasirzamrud.offline.util.formatRupiah

/**
 * Kartu Bento standar dengan sudut 26dp, hairline emas pudar, dan sentuhan instan tanpa beban animasi.
 */
@Composable
fun BentoCard(
    modifier: Modifier = Modifier,
    containerColor: Color = MaterialTheme.colorScheme.surface,
    gradientBrush: Brush? = null,
    onClick: (() -> Unit)? = null,
    content: @Composable ColumnScope.() -> Unit
) {
    val shape = remember { RoundedCornerShape(26.dp) }
    val cardModifier = if (onClick != null) {
        modifier
            .clip(shape)
            .clickable(onClick = onClick)
    } else {
        modifier.clip(shape)
    }

    Surface(
        modifier = cardModifier,
        shape = shape,
        color = if (gradientBrush != null) Color.Transparent else containerColor,
        border = BorderStroke(1.dp, ChampagneGold.copy(alpha = 0.38f)),
        shadowElevation = 0.dp
    ) {
        Column(
            modifier = Modifier
                .then(
                    if (gradientBrush != null) Modifier.background(gradientBrush) else Modifier
                )
                .padding(16.dp),
            content = content
        )
    }
}

/**
 * Teks angka Rupiah besar untuk metrik dashboard (render langsung tanpa loop animasi frame).
 */
@Composable
fun CountUpRupiahText(
    targetValue: Long,
    modifier: Modifier = Modifier,
    color: Color = MaterialTheme.colorScheme.onSurface
) {
    Text(
        text = formatRupiah(targetValue),
        style = MaterialTheme.typography.displaySmall,
        color = color,
        modifier = modifier
    )
}

@Composable
fun EmptyStateBento(
    title: String,
    subtitle: String,
    actionLabel: String? = null,
    onAction: (() -> Unit)? = null
) {
    BentoCard(modifier = Modifier.fillMaxWidth()) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 18.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Box(
                modifier = Modifier
                    .size(56.dp)
                    .background(MaterialTheme.colorScheme.surfaceVariant, RoundedCornerShape(20.dp)),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = AppIcons.Inventory2,
                    contentDescription = null,
                    tint = EmeraldPrimary,
                    modifier = Modifier.size(28.dp)
                )
            }
            Text(
                text = title,
                style = MaterialTheme.typography.titleLarge,
                textAlign = TextAlign.Center
            )
            Text(
                text = subtitle,
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                textAlign = TextAlign.Center
            )
            if (actionLabel != null && onAction != null) {
                Spacer(modifier = Modifier.height(4.dp))
                Button(
                    onClick = onAction,
                    shape = RoundedCornerShape(18.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = EmeraldPrimary)
                ) {
                    Text(actionLabel)
                }
            }
        }
    }
}

@Composable
fun ConfirmDeleteDialog(
    title: String,
    message: String,
    confirmText: String = "Ya, Hapus",
    onConfirm: () -> Unit,
    onDismiss: () -> Unit
) {
    AlertDialog(
        onDismissRequest = onDismiss,
        shape = RoundedCornerShape(26.dp),
        title = { Text(title, style = MaterialTheme.typography.titleLarge) },
        text = { Text(message, style = MaterialTheme.typography.bodyMedium) },
        confirmButton = {
            Button(
                onClick = onConfirm,
                colors = ButtonDefaults.buttonColors(containerColor = AlertRed),
                shape = RoundedCornerShape(16.dp)
            ) {
                Text(confirmText, color = Color.White)
            }
        },
        dismissButton = {
            OutlinedButton(onClick = onDismiss, shape = RoundedCornerShape(16.dp)) {
                Text("Batal")
            }
        }
    )
}

enum class PosDestination(val route: String, val label: String, val icon: ImageVector) {
    BERANDA("beranda", "Beranda", Icons.Rounded.Home),
    KASIR("kasir", "Kasir", AppIcons.PointOfSale),
    PRODUK("produk", "Produk", AppIcons.Inventory2),
    LAPORAN("laporan", "Laporan", AppIcons.Assessment),
    PENGATURAN("pengaturan", "Atur", Icons.Rounded.Settings)
}

/**
 * Bottom Navigation Bar melayang (floating) dengan sudut 28dp dan garis aksen emas tipis.
 */
@Composable
fun FloatingBottomNavBar(
    currentRoute: String?,
    onSelect: (PosDestination) -> Unit
) {
    val activeColor = MaterialTheme.colorScheme.primary
    val inactiveColor = MaterialTheme.colorScheme.onSurfaceVariant
    val navItemShape = remember { RoundedCornerShape(20.dp) }
    val selectedBg = remember(activeColor) { activeColor.copy(alpha = 0.14f) }

    Box(
        modifier = Modifier
            .fillMaxWidth()
            .navigationBarsPadding()
            .padding(horizontal = 14.dp, vertical = 8.dp),
        contentAlignment = Alignment.Center
    ) {
        Surface(
            shape = RoundedCornerShape(28.dp),
            color = MaterialTheme.colorScheme.surface,
            border = BorderStroke(1.dp, ChampagneGold.copy(alpha = 0.45f)),
            shadowElevation = 3.dp
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 6.dp, vertical = 6.dp),
                horizontalArrangement = Arrangement.SpaceEvenly,
                verticalAlignment = Alignment.CenterVertically
            ) {
                PosDestination.entries.forEach { dest ->
                    val selected = currentRoute == dest.route
                    val tintColor = if (selected) activeColor else inactiveColor
                    Column(
                        modifier = Modifier
                            .weight(1f)
                            .heightIn(min = 52.dp)
                            .clip(navItemShape)
                            .background(if (selected) selectedBg else Color.Transparent, navItemShape)
                            .clickable { onSelect(dest) }
                            .padding(vertical = 6.dp, horizontal = 4.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.Center
                    ) {
                        Icon(
                            imageVector = dest.icon,
                            contentDescription = dest.label,
                            tint = tintColor,
                            modifier = Modifier.size(22.dp)
                        )
                        Spacer(modifier = Modifier.height(2.dp))
                        Text(
                            text = dest.label,
                            fontSize = 11.sp,
                            fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal,
                            color = tintColor,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }
            }
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/id/kasirzamrud/offline/ui/screens/DashboardScreen.kt',
    category: 'Layar Aplikasi',
    description: 'Beranda Bento Grid dengan kartu Omzet gradasi hijau zamrud, count-up angka, grafik 7 hari Canvas, produk terlaris, dan peringatan stok',
    content: `package id.kasirzamrud.offline.ui.screens

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.kasirzamrud.offline.ui.components.BentoCard
import id.kasirzamrud.offline.ui.components.CountUpRupiahText
import id.kasirzamrud.offline.ui.components.EmptyStateBento
import id.kasirzamrud.offline.ui.theme.AlertAmber
import id.kasirzamrud.offline.ui.theme.AlertAmberDark
import id.kasirzamrud.offline.ui.theme.ChampagneGold
import id.kasirzamrud.offline.ui.theme.DisplaySerifFamily
import id.kasirzamrud.offline.ui.theme.EmeraldDeep
import id.kasirzamrud.offline.ui.theme.EmeraldPrimary
import id.kasirzamrud.offline.ui.theme.GreetingWarmFamily
import id.kasirzamrud.offline.ui.theme.LocalIsDarkTheme
import id.kasirzamrud.offline.ui.theme.MintSoft
import id.kasirzamrud.offline.ui.theme.StoreTitleFamily
import id.kasirzamrud.offline.ui.theme.WarmCreamBg
import id.kasirzamrud.offline.ui.viewmodel.PosMainState
import id.kasirzamrud.offline.util.formatRupiah
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

private fun aestheticAmpersandText(text: String): AnnotatedString = buildAnnotatedString {
    val parts = text.split("&")
    parts.forEachIndexed { idx, part ->
        append(part)
        if (idx < parts.lastIndex) {
            withStyle(
                SpanStyle(
                    fontFamily = DisplaySerifFamily,
                    fontWeight = FontWeight.SemiBold
                )
            ) {
                append("&")
            }
        }
    }
}

@Composable
fun DashboardScreen(
    state: PosMainState,
    bottomPadding: Dp = 112.dp,
    onOpenKasir: () -> Unit,
    onOpenProduk: () -> Unit,
    onLoadSeedDemo: () -> Unit
) {
    val isDark = LocalIsDarkTheme.current
    val primaryAccent = MaterialTheme.colorScheme.primary
    val errorColor = MaterialTheme.colorScheme.error
    val amberColor = if (isDark) AlertAmberDark else AlertAmber

    val todayStats = remember(state.transactions) {
        val cal = Calendar.getInstance()
        cal.set(Calendar.HOUR_OF_DAY, 0)
        cal.set(Calendar.MINUTE, 0)
        cal.set(Calendar.SECOND, 0)
        cal.set(Calendar.MILLISECOND, 0)
        val startOfToday = cal.timeInMillis

        val todayTxs = state.transactions.filter { it.transaction.createdAt >= startOfToday }
        val omzet = todayTxs.sumOf { it.transaction.totalAmount }
        val gross = todayTxs.sumOf { it.transaction.grossProfit }
        Triple(omzet, gross, todayTxs.size)
    }

    val chart7Days = remember(state.transactions) {
        val fmt = SimpleDateFormat("EEE", Locale("id", "ID"))
        (6 downTo 0).map { offset ->
            val startCal = Calendar.getInstance().apply {
                add(Calendar.DAY_OF_YEAR, -offset)
                set(Calendar.HOUR_OF_DAY, 0)
                set(Calendar.MINUTE, 0)
                set(Calendar.SECOND, 0)
                set(Calendar.MILLISECOND, 0)
            }
            val start = startCal.timeInMillis
            val end = start + 86_400_000L
            val dayTxs = state.transactions.filter { it.transaction.createdAt in start until end }
            Triple(fmt.format(Date(start)), dayTxs.sumOf { it.transaction.totalAmount }, dayTxs.size)
        }
    }

    var selectedDayIndex by remember { mutableIntStateOf(6) }

    val topProducts = remember(state.transactions) {
        val map = mutableMapOf<String, Pair<String, Int>>()
        state.transactions.forEach { full ->
            full.items.forEach { item ->
                val cur = map[item.productId]
                map[item.productId] = item.productName to ((cur?.second ?: 0) + item.quantity)
            }
        }
        map.values.sortedByDescending { it.second }.take(4)
    }

    val lowStockProducts = remember(state.products) {
        state.products.filter { it.stock <= it.minStock }.sortedBy { it.stock }.take(4)
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 16.dp, bottom = bottomPadding),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            val storeTitleText = remember(state.settings.storeName) {
                aestheticAmpersandText(state.settings.storeName)
            }
            val greetingTitleText = remember(state.settings.ownerName) {
                aestheticAmpersandText("Halo, \${state.settings.ownerName}")
            }
            Column(verticalArrangement = Arrangement.spacedBy(3.dp)) {
                Text(
                    text = storeTitleText,
                    fontFamily = StoreTitleFamily,
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 16.sp,
                    letterSpacing = 0.4.sp,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Text(
                    text = greetingTitleText,
                    fontFamily = GreetingWarmFamily,
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 25.sp,
                    lineHeight = 31.sp,
                    letterSpacing = (-0.2).sp,
                    color = MaterialTheme.colorScheme.onBackground
                )
            }
        }

        if (state.products.isEmpty() && state.transactions.isEmpty()) {
            item {
                EmptyStateBento(
                    title = "Toko Siap Digunakan",
                    subtitle = "Belum ada produk atau transaksi. Tambahkan produk atau muat data contoh demo.",
                    actionLabel = "Muat Data Contoh Demo",
                    onAction = onLoadSeedDemo
                )
            }
        } else {
            // Bento 2x1: Kartu Omzet Hari Ini dengan Gradasi Hijau Zamrud
            item {
                BentoCard(
                    modifier = Modifier.fillMaxWidth(),
                    gradientBrush = Brush.linearGradient(listOf(EmeraldPrimary, EmeraldDeep)),
                    onClick = onOpenKasir
                ) {
                    Text(
                        text = "Omzet Penjualan Hari Ini",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MintSoft
                    )
                    Spacer(modifier = Modifier.height(6.dp))
                    CountUpRupiahText(
                        targetValue = todayStats.first,
                        color = WarmCreamBg
                    )
                    Spacer(modifier = Modifier.height(10.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "\${todayStats.third} transaksi hari ini",
                            style = MaterialTheme.typography.bodyMedium,
                            color = Color(0xFFF4E7C1)
                        )
                        Button(
                            onClick = onOpenKasir,
                            shape = RoundedCornerShape(16.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = ChampagneGold)
                        ) {
                            Text("Buka Kasir", color = EmeraldDeep, fontWeight = FontWeight.SemiBold)
                        }
                    }
                }
            }

            // Bento 1x1 + 1x1: Laba Kotor & Jumlah Transaksi
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    BentoCard(
                        modifier = Modifier.weight(1f),
                        containerColor = MaterialTheme.colorScheme.surfaceVariant
                    ) {
                        Text("Laba Kotor Hari Ini", style = MaterialTheme.typography.bodyMedium)
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            text = formatRupiah(todayStats.second),
                            fontSize = 17.sp,
                            fontWeight = FontWeight.Bold,
                            color = primaryAccent,
                            maxLines = 1,
                            softWrap = false,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                    BentoCard(modifier = Modifier.weight(1f)) {
                        Text("Transaksi Hari Ini", style = MaterialTheme.typography.bodyMedium)
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            text = "\${todayStats.third} selesai",
                            fontSize = 17.sp,
                            fontWeight = FontWeight.Bold,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                        if (state.holdOrders.isNotEmpty()) {
                            Text(
                                text = "\${state.holdOrders.size} ditahan",
                                style = MaterialTheme.typography.bodyMedium,
                                color = ChampagneGold
                            )
                        }
                    }
                }
            }

            // Bento 2x1: Grafik Penjualan 7 Hari (Interaktif saat diketuk)
            item {
                val activeDay = chart7Days.getOrNull(selectedDayIndex)
                BentoCard(modifier = Modifier.fillMaxWidth()) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("Grafik Penjualan 7 Hari", style = MaterialTheme.typography.titleLarge)
                    }
                    if (activeDay != null) {
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = "\${activeDay.first}: \${activeDay.third} transaksi · \${formatRupiah(activeDay.second)}",
                            style = MaterialTheme.typography.bodyMedium,
                            color = primaryAccent,
                            fontWeight = FontWeight.SemiBold
                        )
                    }
                    Spacer(modifier = Modifier.height(14.dp))
                    val maxVal = (chart7Days.maxOfOrNull { it.second } ?: 1L).coerceAtLeast(1L)

                    Canvas(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(110.dp)
                    ) {
                        val barWidth = size.width / (chart7Days.size * 1.8f)
                        val gap = (size.width - barWidth * chart7Days.size) / (chart7Days.size + 1)
                        chart7Days.forEachIndexed { idx, triple ->
                            val ratio = triple.second.toFloat() / maxVal.toFloat()
                            val barHeight = (size.height * ratio).coerceAtLeast(10f)
                            val x = gap + idx * (barWidth + gap)
                            val y = size.height - barHeight
                            val barColor = when {
                                idx == selectedDayIndex -> ChampagneGold
                                idx == chart7Days.lastIndex -> EmeraldPrimary
                                isDark -> Color(0xFF284D38)
                                else -> MintSoft
                            }
                            drawRoundRect(
                                color = barColor,
                                topLeft = Offset(x, y),
                                size = Size(barWidth, barHeight),
                                cornerRadius = CornerRadius(14f, 14f)
                            )
                        }
                    }

                    Spacer(modifier = Modifier.height(8.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceAround
                    ) {
                        chart7Days.forEachIndexed { idx, (label, _, _) ->
                            val active = idx == selectedDayIndex
                            Text(
                                text = label,
                                style = MaterialTheme.typography.bodyMedium,
                                fontWeight = if (active) FontWeight.Bold else FontWeight.Normal,
                                color = if (active) primaryAccent else MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier
                                    .clip(RoundedCornerShape(8.dp))
                                    .clickable { selectedDayIndex = idx }
                                    .padding(horizontal = 6.dp, vertical = 4.dp)
                            )
                        }
                    }
                }
            }

            // Bento 1x1 + 1x1: Produk Terlaris & Perhatian Stok
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    BentoCard(modifier = Modifier.weight(1f)) {
                        Text("Produk Terlaris", style = MaterialTheme.typography.titleLarge)
                        Spacer(modifier = Modifier.height(8.dp))
                        if (topProducts.isEmpty()) {
                            Text(
                                "Belum ada penjualan",
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        } else {
                            topProducts.forEach { (name, qty) ->
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(vertical = 3.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text(
                                        name,
                                        modifier = Modifier.weight(1f),
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                        style = MaterialTheme.typography.bodyMedium
                                    )
                                    Text("\${qty}x", fontWeight = FontWeight.SemiBold, color = primaryAccent)
                                }
                            }
                        }
                    }

                    BentoCard(
                        modifier = Modifier.weight(1f),
                        onClick = onOpenProduk
                    ) {
                        Text("Perhatian Stok", style = MaterialTheme.typography.titleLarge)
                        Spacer(modifier = Modifier.height(8.dp))
                        if (lowStockProducts.isEmpty()) {
                            Text(
                                "Semua stok aman",
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        } else {
                            lowStockProducts.forEach { p ->
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(vertical = 3.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text(
                                        p.name,
                                        modifier = Modifier.weight(1f),
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                        style = MaterialTheme.typography.bodyMedium
                                    )
                                    Text(
                                        text = if (p.stock == 0) "Habis" else "\${p.stock}",
                                        fontWeight = FontWeight.Bold,
                                        color = if (p.stock == 0) errorColor else amberColor
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
`,
  },
];
