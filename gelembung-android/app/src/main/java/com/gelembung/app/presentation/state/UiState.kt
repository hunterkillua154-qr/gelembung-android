package com.gelembung.app.presentation.state

import com.gelembung.app.domain.model.AppSetting
import com.gelembung.app.domain.model.BatteryStatus
import com.gelembung.app.domain.model.BubbleItem
import com.gelembung.app.domain.model.ResourceStats

data class MainUiState(
    val isLoaded: Boolean = false,
    val bubbles: List<BubbleItem> = emptyList(),
    val setting: AppSetting = AppSetting(),
    val hasOverlayPermission: Boolean = false,
    val hasNotificationPermission: Boolean = true,
    val isServiceRunning: Boolean = false,
    val isWebViewActive: Boolean = false,
    val batteryStatus: BatteryStatus = BatteryStatus(),
    val showBatteryPrompt: Boolean = false,
    val resourceStats: ResourceStats = ResourceStats(),
    val snackbarMessageRes: Int? = null
) {
    val activeBubbleCount: Int
        get() = bubbles.count { it.isActive }
}
