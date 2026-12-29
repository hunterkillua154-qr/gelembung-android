package com.gelembung.app.utils

import android.app.ActivityManager
import android.content.Context
import android.graphics.Rect
import android.os.Build
import android.os.Debug
import android.util.DisplayMetrics
import android.view.WindowInsets
import android.view.WindowManager

data class ScreenBounds(
    val widthPx: Int,
    val heightPx: Int,
    val insetLeftPx: Int,
    val insetTopPx: Int,
    val insetRightPx: Int,
    val insetBottomPx: Int,
    val density: Float
) {
    val usableWidthPx: Int
        get() = (widthPx - insetLeftPx - insetRightPx).coerceAtLeast(1)

    val usableHeightPx: Int
        get() = (heightPx - insetTopPx - insetBottomPx).coerceAtLeast(1)

    fun dpToPx(dp: Int): Int = (dp * density + 0.5f).toInt()
    fun dpToPx(dp: Float): Int = (dp * density + 0.5f).toInt()
}

/**
 * Informasi perangkat ringan tanpa proses berat atau polling latar belakang.
 */
object DeviceInfo {

    fun getDeviceLabel(): String {
        val manufacturer = Build.MANUFACTURER.orEmpty()
        val model = Build.MODEL.orEmpty()
        return if (model.startsWith(manufacturer, ignoreCase = true)) {
            model
        } else {
            "$manufacturer $model".trim()
        }
    }

    fun getAndroidVersion(): String = Build.VERSION.RELEASE ?: Build.VERSION.SDK_INT.toString()

    fun getSdkInt(): Int = Build.VERSION.SDK_INT

    fun isLowRamDevice(context: Context): Boolean {
        val am = context.getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager
        return am?.isLowRamDevice ?: false
    }

    /**
     * Estimasi kasar RAM yang digunakan proses aplikasi (PSS dalam MB).
     * Dijalankan hanya saat pengguna membuka Beranda atau menekan segarkan.
     */
    fun estimateAppRamUsageMb(): Int {
        return try {
            val memoryInfo = Debug.MemoryInfo()
            Debug.getMemoryInfo(memoryInfo)
            val totalPssKb = memoryInfo.totalPss
            if (totalPssKb > 0) {
                (totalPssKb / 1024).coerceAtLeast(1)
            } else {
                val rt = Runtime.getRuntime()
                val usedBytes = rt.totalMemory() - rt.freeMemory()
                (usedBytes / (1024L * 1024L)).toInt().coerceAtLeast(1)
            }
        } catch (e: RuntimeException) {
            AppLogger.w("DeviceInfo", "Gagal membaca estimasi RAM proses", e)
            0
        }
    }

    /**
     * Mengambil dimensi layar dan system insets aman untuk API 24 hingga API 35.
     */
    @Suppress("DEPRECATION")
    fun getScreenBounds(context: Context): ScreenBounds {
        val wm = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
        val density = context.resources.displayMetrics.density.coerceAtLeast(0.75f)

        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            val metrics = wm.currentWindowMetrics
            val bounds: Rect = metrics.bounds
            val insets = metrics.windowInsets.getInsetsIgnoringVisibility(
                WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout()
            )
            ScreenBounds(
                widthPx = bounds.width(),
                heightPx = bounds.height(),
                insetLeftPx = insets.left,
                insetTopPx = insets.top,
                insetRightPx = insets.right,
                insetBottomPx = insets.bottom,
                density = density
            )
        } else {
            val dm = DisplayMetrics()
            wm.defaultDisplay.getRealMetrics(dm)
            val statusBarId = context.resources.getIdentifier("status_bar_height", "dimen", "android")
            val navBarId = context.resources.getIdentifier("navigation_bar_height", "dimen", "android")
            val statusBarHeight = if (statusBarId > 0) context.resources.getDimensionPixelSize(statusBarId) else (24 * density).toInt()
            val navBarHeight = if (navBarId > 0) context.resources.getDimensionPixelSize(navBarId) else (48 * density).toInt()

            ScreenBounds(
                widthPx = dm.widthPixels,
                heightPx = dm.heightPixels,
                insetLeftPx = 0,
                insetTopPx = statusBarHeight,
                insetRightPx = 0,
                insetBottomPx = navBarHeight,
                density = density
            )
        }
    }
}
