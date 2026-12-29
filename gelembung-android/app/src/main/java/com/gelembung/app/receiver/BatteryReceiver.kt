package com.gelembung.app.receiver

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.BatteryManager
import com.gelembung.app.domain.model.BatteryStatus
import com.gelembung.app.utils.AppLogger

/**
 * Memantau perubahan baterai secara event-driven melalui ACTION_BATTERY_CHANGED.
 * Tidak menggunakan timer atau polling terus-menerus.
 */
class BatteryReceiver(
    private val onBatteryChanged: (BatteryStatus) -> Unit
) : BroadcastReceiver() {

    private var isRegistered = false

    override fun onReceive(context: Context?, intent: Intent?) {
        if (intent?.action != Intent.ACTION_BATTERY_CHANGED) return
        onBatteryChanged(parseIntent(intent))
    }

    fun register(context: Context) {
        if (isRegistered) return
        try {
            val stickyIntent = context.registerReceiver(
                this,
                IntentFilter(Intent.ACTION_BATTERY_CHANGED)
            )
            isRegistered = true
            stickyIntent?.let { onBatteryChanged(parseIntent(it)) }
        } catch (e: RuntimeException) {
            AppLogger.w("BatteryReceiver", "Gagal mendaftarkan penerima status baterai", e)
        }
    }

    fun unregister(context: Context) {
        if (!isRegistered) return
        try {
            context.unregisterReceiver(this)
        } catch (e: IllegalArgumentException) {
            AppLogger.w("BatteryReceiver", "BatteryReceiver sudah dilepas sebelumnya", e)
        } finally {
            isRegistered = false
        }
    }

    companion object {
        fun readCurrentStatus(context: Context): BatteryStatus {
            return try {
                val intent = context.applicationContext.registerReceiver(
                    null,
                    IntentFilter(Intent.ACTION_BATTERY_CHANGED)
                )
                if (intent != null) parseIntent(intent) else BatteryStatus()
            } catch (e: RuntimeException) {
                AppLogger.w("BatteryReceiver", "Gagal membaca status baterai saat ini", e)
                BatteryStatus()
            }
        }

        private fun parseIntent(intent: Intent): BatteryStatus {
            val level = intent.getIntExtra(BatteryManager.EXTRA_LEVEL, -1)
            val scale = intent.getIntExtra(BatteryManager.EXTRA_SCALE, -1)
            val status = intent.getIntExtra(BatteryManager.EXTRA_STATUS, -1)
            val percent = if (level >= 0 && scale > 0) {
                ((level * 100f) / scale).toInt().coerceIn(0, 100)
            } else {
                -1
            }
            val isCharging = status == BatteryManager.BATTERY_STATUS_CHARGING ||
                status == BatteryManager.BATTERY_STATUS_FULL
            return BatteryStatus(levelPercent = percent, isCharging = isCharging)
        }
    }
}
