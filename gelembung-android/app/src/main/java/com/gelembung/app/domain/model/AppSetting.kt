package com.gelembung.app.domain.model

data class AppSetting(
    val id: Int = SINGLETON_ID,
    val bubbleSize: Int = DEFAULT_BUBBLE_SIZE_DP,
    val bubbleOpacity: Float = DEFAULT_BUBBLE_OPACITY,
    val snapToEdge: Boolean = true,
    val batterySaverEnabled: Boolean = true,
    val batteryThreshold: Int = DEFAULT_BATTERY_THRESHOLD,
    val batteryAutoDisable: Boolean = false,
    val allBubblesEnabled: Boolean = true,
    val themeMode: ThemeMode = ThemeMode.SYSTEM,
    val onboardingCompleted: Boolean = false,
    val badgeDetectionEnabled: Boolean = false,
    val bubblesGrouped: Boolean = false,
    val allowHttpCustomUrl: Boolean = false,
    val lastUpdated: Long = System.currentTimeMillis()
) {
    companion object {
        const val SINGLETON_ID = 1
        const val MIN_BUBBLE_SIZE_DP = 44
        const val MAX_BUBBLE_SIZE_DP = 76
        const val DEFAULT_BUBBLE_SIZE_DP = 56
        const val MIN_BUBBLE_OPACITY = 0.4f
        const val MAX_BUBBLE_OPACITY = 1.0f
        const val DEFAULT_BUBBLE_OPACITY = 0.92f
        const val MIN_BATTERY_THRESHOLD = 5
        const val MAX_BATTERY_THRESHOLD = 50
        const val DEFAULT_BATTERY_THRESHOLD = 15
    }
}
