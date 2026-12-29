package id.agenda.app.core

import android.app.ActivityManager
import android.content.Context
import android.provider.Settings

/**
 * Utilitas optimasi performa untuk perangkat RAM 2GB-4GB.
 * Mengecek status perangkat low-RAM dan pengaturan skala animasi sistem
 * agar maskot Mimi tampil statis bila performa/preferensi tidak mendukung.
 */
object DevicePerformanceUtils {

    fun shouldRunMascotAnimation(context: Context): Boolean {
        return try {
            val activityManager =
                context.getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager
            if (activityManager?.isLowRamDevice == true) {
                return false
            }
            val animatorScale = Settings.Global.getFloat(
                context.contentResolver,
                Settings.Global.ANIMATOR_DURATION_SCALE,
                1f
            )
            animatorScale > 0f
        } catch (_: Exception) {
            false
        }
    }
}

/**
 * Penanda sesi proses agar animasi Splash dan animasi idle Beranda
 * HANYA dijalankan satu kali per sesi aplikasi (tidak mengulang saat kembali
 * dari background, rotasi layar, atau berpindah tab).
 */
object AppSessionState {
    @Volatile
    var hasPlayedSplash: Boolean = false

    @Volatile
    var hasPlayedHomeIdle: Boolean = false
}
