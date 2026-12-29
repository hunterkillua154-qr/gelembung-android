package com.gelembung.app.data.entity

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.PrimaryKey
import com.gelembung.app.domain.model.AppSetting
import com.gelembung.app.domain.model.ThemeMode

@Entity(tableName = "app_settings")
data class AppSettingEntity(
    @PrimaryKey
    val id: Int = AppSetting.SINGLETON_ID,
    @ColumnInfo(name = "bubble_size")
    val bubbleSize: Int = AppSetting.DEFAULT_BUBBLE_SIZE_DP,
    @ColumnInfo(name = "bubble_opacity")
    val bubbleOpacity: Float = AppSetting.DEFAULT_BUBBLE_OPACITY,
    @ColumnInfo(name = "snap_to_edge")
    val snapToEdge: Boolean = true,
    @ColumnInfo(name = "battery_saver_enabled")
    val batterySaverEnabled: Boolean = true,
    @ColumnInfo(name = "battery_threshold")
    val batteryThreshold: Int = AppSetting.DEFAULT_BATTERY_THRESHOLD,
    @ColumnInfo(name = "battery_auto_disable")
    val batteryAutoDisable: Boolean = false,
    @ColumnInfo(name = "all_bubbles_enabled")
    val allBubblesEnabled: Boolean = true,
    @ColumnInfo(name = "theme_mode")
    val themeMode: String = ThemeMode.SYSTEM.raw,
    @ColumnInfo(name = "onboarding_completed")
    val onboardingCompleted: Boolean = false,
    @ColumnInfo(name = "badge_detection_enabled")
    val badgeDetectionEnabled: Boolean = false,
    @ColumnInfo(name = "bubbles_grouped")
    val bubblesGrouped: Boolean = false,
    @ColumnInfo(name = "allow_http_custom_url")
    val allowHttpCustomUrl: Boolean = false,
    @ColumnInfo(name = "last_updated")
    val lastUpdated: Long = System.currentTimeMillis()
) {
    fun toDomain(): AppSetting = AppSetting(
        id = id,
        bubbleSize = bubbleSize.coerceIn(AppSetting.MIN_BUBBLE_SIZE_DP, AppSetting.MAX_BUBBLE_SIZE_DP),
        bubbleOpacity = bubbleOpacity.coerceIn(AppSetting.MIN_BUBBLE_OPACITY, AppSetting.MAX_BUBBLE_OPACITY),
        snapToEdge = snapToEdge,
        batterySaverEnabled = batterySaverEnabled,
        batteryThreshold = batteryThreshold.coerceIn(AppSetting.MIN_BATTERY_THRESHOLD, AppSetting.MAX_BATTERY_THRESHOLD),
        batteryAutoDisable = batteryAutoDisable,
        allBubblesEnabled = allBubblesEnabled,
        themeMode = ThemeMode.fromRaw(themeMode),
        onboardingCompleted = onboardingCompleted,
        badgeDetectionEnabled = badgeDetectionEnabled,
        bubblesGrouped = bubblesGrouped,
        allowHttpCustomUrl = allowHttpCustomUrl,
        lastUpdated = lastUpdated
    )

    companion object {
        fun fromDomain(setting: AppSetting): AppSettingEntity = AppSettingEntity(
            id = AppSetting.SINGLETON_ID,
            bubbleSize = setting.bubbleSize.coerceIn(AppSetting.MIN_BUBBLE_SIZE_DP, AppSetting.MAX_BUBBLE_SIZE_DP),
            bubbleOpacity = setting.bubbleOpacity.coerceIn(AppSetting.MIN_BUBBLE_OPACITY, AppSetting.MAX_BUBBLE_OPACITY),
            snapToEdge = setting.snapToEdge,
            batterySaverEnabled = setting.batterySaverEnabled,
            batteryThreshold = setting.batteryThreshold.coerceIn(AppSetting.MIN_BATTERY_THRESHOLD, AppSetting.MAX_BATTERY_THRESHOLD),
            batteryAutoDisable = setting.batteryAutoDisable,
            allBubblesEnabled = setting.allBubblesEnabled,
            themeMode = setting.themeMode.raw,
            onboardingCompleted = setting.onboardingCompleted,
            badgeDetectionEnabled = setting.badgeDetectionEnabled,
            bubblesGrouped = setting.bubblesGrouped,
            allowHttpCustomUrl = setting.allowHttpCustomUrl,
            lastUpdated = setting.lastUpdated
        )
    }
}
