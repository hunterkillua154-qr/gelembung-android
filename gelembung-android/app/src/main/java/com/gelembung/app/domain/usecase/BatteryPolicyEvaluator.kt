package com.gelembung.app.domain.usecase

import com.gelembung.app.domain.model.AppSetting
import com.gelembung.app.domain.model.BatteryStatus

enum class BatteryAction {
    NONE,
    PROMPT_USER_DISABLE,
    AUTO_DISABLE_BUBBLES
}

/**
 * Evaluasi kebijakan mode hemat baterai secara murni (tanpa polling).
 */
object BatteryPolicyEvaluator {

    fun evaluate(
        batteryStatus: BatteryStatus,
        setting: AppSetting,
        hasActiveBubblesOrService: Boolean
    ): BatteryAction {
        if (!setting.batterySaverEnabled) return BatteryAction.NONE
        if (!batteryStatus.isAvailable) return BatteryAction.NONE
        if (batteryStatus.isCharging) return BatteryAction.NONE
        if (!hasActiveBubblesOrService) return BatteryAction.NONE

        return if (batteryStatus.levelPercent <= setting.batteryThreshold) {
            if (setting.batteryAutoDisable) {
                BatteryAction.AUTO_DISABLE_BUBBLES
            } else {
                BatteryAction.PROMPT_USER_DISABLE
            }
        } else {
            BatteryAction.NONE
        }
    }
}
