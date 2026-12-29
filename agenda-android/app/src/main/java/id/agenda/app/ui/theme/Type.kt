package id.agenda.app.ui.theme

import androidx.compose.material3.Typography
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

/**
 * Tipografi "AGENDA" — Nunito:
 * - Heading: Nunito ExtraBold
 * - Subheading: Nunito SemiBold
 * - Body: Nunito Regular
 * - Caption: Nunito Medium
 *
 * File biner .ttf tidak disertakan di lingkungan ini sehingga sementara memakai
 * FontFamily.SansSerif agar APK tetap ringan & langsung dapat di-build.
 * Setelah menambahkan nunito_regular.ttf, nunito_medium.ttf, nunito_semibold.ttf,
 * dan nunito_extrabold.ttf ke app/src/main/res/font/, aktifkan blok komentar di bawah.
 */
val NunitoFamily: FontFamily = FontFamily.SansSerif
/*
val NunitoFamily: FontFamily = FontFamily(
    Font(resId = R.font.nunito_regular, weight = FontWeight.Normal),
    Font(resId = R.font.nunito_medium, weight = FontWeight.Medium),
    Font(resId = R.font.nunito_semibold, weight = FontWeight.SemiBold),
    Font(resId = R.font.nunito_extrabold, weight = FontWeight.ExtraBold)
)
*/

/**
 * Font wordmark "AGENDA" di bawah maskot Mimi (Fredoka: bulat, lucu, aesthetic).
 * Setelah menambahkan fredoka_semibold.ttf & fredoka_bold.ttf ke app/src/main/res/font/,
 * aktifkan blok komentar di bawah untuk tampilan offline penuh.
 */
val AgendaBrandFamily: FontFamily = FontFamily.SansSerif
/*
val AgendaBrandFamily: FontFamily = FontFamily(
    Font(resId = R.font.fredoka_semibold, weight = FontWeight.SemiBold),
    Font(resId = R.font.fredoka_bold, weight = FontWeight.Bold)
)
*/

/**
 * Font sapaan Beranda (Fraunces: serif lembut yang hangat dan aesthetic).
 * Sementara memakai FontFamily.Serif agar kontras hangatnya tetap terasa.
 * Setelah menambahkan fraunces_medium.ttf, fraunces_semibold.ttf, dan fraunces_bold.ttf
 * ke app/src/main/res/font/, aktifkan blok komentar di bawah.
 */
val AgendaGreetingFamily: FontFamily = FontFamily.Serif
/*
val AgendaGreetingFamily: FontFamily = FontFamily(
    Font(resId = R.font.fraunces_medium, weight = FontWeight.Medium),
    Font(resId = R.font.fraunces_semibold, weight = FontWeight.SemiBold),
    Font(resId = R.font.fraunces_bold, weight = FontWeight.Bold)
)
*/

/**
 * Font judul tab (Jadwal Pelajaran, PR & Tugas, Progres Belajar, Ulangan & Ujian) — Lora:
 * serif lembut, rapi, dan aesthetic dengan bentuk huruf J/j yang halus dan proporsional.
 * Setelah menambahkan lora_medium.ttf, lora_semibold.ttf, dan lora_bold.ttf
 * ke app/src/main/res/font/, aktifkan blok komentar di bawah.
 */
val AgendaTabTitleFamily: FontFamily = FontFamily.Serif
/*
val AgendaTabTitleFamily: FontFamily = FontFamily(
    Font(resId = R.font.lora_medium, weight = FontWeight.Medium),
    Font(resId = R.font.lora_semibold, weight = FontWeight.SemiBold),
    Font(resId = R.font.lora_bold, weight = FontWeight.Bold)
)
*/

val AgendaTypography = Typography(
    // Heading (Nunito ExtraBold)
    displayLarge = TextStyle(
        fontFamily = NunitoFamily,
        fontWeight = FontWeight.ExtraBold,
        fontSize = 52.sp,
        lineHeight = 56.sp,
        letterSpacing = (-0.5).sp
    ),
    displayMedium = TextStyle(
        fontFamily = NunitoFamily,
        fontWeight = FontWeight.ExtraBold,
        fontSize = 40.sp,
        lineHeight = 44.sp,
        letterSpacing = (-0.4).sp
    ),
    displaySmall = TextStyle(
        fontFamily = NunitoFamily,
        fontWeight = FontWeight.ExtraBold,
        fontSize = 28.sp,
        lineHeight = 34.sp,
        letterSpacing = (-0.2).sp
    ),
    headlineLarge = TextStyle(
        fontFamily = NunitoFamily,
        fontWeight = FontWeight.ExtraBold,
        fontSize = 28.sp,
        lineHeight = 34.sp,
        letterSpacing = (-0.2).sp
    ),
    headlineMedium = TextStyle(
        fontFamily = NunitoFamily,
        fontWeight = FontWeight.ExtraBold,
        fontSize = 22.sp,
        lineHeight = 28.sp,
        letterSpacing = (-0.1).sp
    ),
    // Subheading (Nunito SemiBold)
    headlineSmall = TextStyle(
        fontFamily = NunitoFamily,
        fontWeight = FontWeight.SemiBold,
        fontSize = 19.sp,
        lineHeight = 25.sp,
        letterSpacing = 0.sp
    ),
    titleLarge = TextStyle(
        fontFamily = NunitoFamily,
        fontWeight = FontWeight.SemiBold,
        fontSize = 18.sp,
        lineHeight = 24.sp,
        letterSpacing = 0.sp
    ),
    titleMedium = TextStyle(
        fontFamily = NunitoFamily,
        fontWeight = FontWeight.SemiBold,
        fontSize = 16.sp,
        lineHeight = 22.sp,
        letterSpacing = 0.sp
    ),
    titleSmall = TextStyle(
        fontFamily = NunitoFamily,
        fontWeight = FontWeight.SemiBold,
        fontSize = 14.sp,
        lineHeight = 20.sp,
        letterSpacing = 0.1.sp
    ),
    // Body (Nunito Regular)
    bodyLarge = TextStyle(
        fontFamily = NunitoFamily,
        fontWeight = FontWeight.Normal,
        fontSize = 16.sp,
        lineHeight = 24.sp,
        letterSpacing = 0.sp
    ),
    bodyMedium = TextStyle(
        fontFamily = NunitoFamily,
        fontWeight = FontWeight.Normal,
        fontSize = 14.sp,
        lineHeight = 21.sp,
        letterSpacing = 0.1.sp
    ),
    // Caption (Nunito Medium)
    bodySmall = TextStyle(
        fontFamily = NunitoFamily,
        fontWeight = FontWeight.Medium,
        fontSize = 12.sp,
        lineHeight = 18.sp,
        letterSpacing = 0.15.sp
    ),
    labelLarge = TextStyle(
        fontFamily = NunitoFamily,
        fontWeight = FontWeight.SemiBold,
        fontSize = 13.sp,
        lineHeight = 18.sp,
        letterSpacing = 0.2.sp
    ),
    labelMedium = TextStyle(
        fontFamily = NunitoFamily,
        fontWeight = FontWeight.Medium,
        fontSize = 12.sp,
        lineHeight = 16.sp,
        letterSpacing = 0.3.sp
    ),
    labelSmall = TextStyle(
        fontFamily = NunitoFamily,
        fontWeight = FontWeight.Medium,
        fontSize = 11.sp,
        lineHeight = 14.sp,
        letterSpacing = 0.25.sp
    )
)
