package com.gelembung.app.domain.model

data class BatteryStatus(
    val levelPercent: Int = -1,
    val isCharging: Boolean = false
) {
    val isAvailable: Boolean
        get() = levelPercent in 0..100
}

data class ResourceStats(
    val estimatedRamMb: Int = 0,
    val isWebViewActive: Boolean = false,
    val activeBubbleCount: Int = 0,
    val totalBubbleCount: Int = 0,
    val isServiceRunning: Boolean = false,
    val batteryStatus: BatteryStatus = BatteryStatus(),
    val isBatterySaverEnabled: Boolean = true,
    val isLowRamDevice: Boolean = false
)
