package com.gelembung.app

import android.app.Application
import com.gelembung.app.di.AppContainer
import com.gelembung.app.service.FloatingService
import com.gelembung.app.service.NotificationHelper
import com.gelembung.app.utils.AppLogger

class GelembungApp : Application() {

    lateinit var container: AppContainer
        private set

    override fun onCreate() {
        super.onCreate()
        container = AppContainer(this)
        NotificationHelper.createServiceChannel(this)
        AppLogger.i("GelembungApp", "Aplikasi Gelembung diinisialisasi")
    }

    override fun onTrimMemory(level: Int) {
        super.onTrimMemory(level)
        // Jangan pakai >= TRIM_MEMORY_RUNNING_CRITICAL (15) karena TRIM_MEMORY_UI_HIDDEN (20) ikut memicu saat pindah aplikasi/game
        if (level == TRIM_MEMORY_RUNNING_CRITICAL || level >= TRIM_MEMORY_COMPLETE) {
            AppLogger.w("GelembungApp", "Tekanan memori tinggi (level=$level), meneruskan ke service")
            FloatingService.notifyMemoryPressure(this, level)
        }
    }
}
