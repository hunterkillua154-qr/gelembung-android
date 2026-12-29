package com.gelembung.app

import com.gelembung.app.domain.model.AppSetting
import com.gelembung.app.domain.model.BatteryStatus
import com.gelembung.app.domain.usecase.BatteryAction
import com.gelembung.app.domain.usecase.BatteryPolicyEvaluator
import org.junit.Assert.assertEquals
import org.junit.Test

class BatteryPolicyEvaluatorTest {

    @Test
    fun `prompts user at or below threshold when auto disable is false`() {
        val action = BatteryPolicyEvaluator.evaluate(
            batteryStatus = BatteryStatus(levelPercent = 15, isCharging = false),
            setting = AppSetting(batterySaverEnabled = true, batteryThreshold = 15, batteryAutoDisable = false),
            hasActiveBubblesOrService = true
        )
        assertEquals(BatteryAction.PROMPT_USER_DISABLE, action)
    }

    @Test
    fun `auto disables only when user explicitly enables auto disable`() {
        val action = BatteryPolicyEvaluator.evaluate(
            batteryStatus = BatteryStatus(levelPercent = 12, isCharging = false),
            setting = AppSetting(batterySaverEnabled = true, batteryThreshold = 15, batteryAutoDisable = true),
            hasActiveBubblesOrService = true
        )
        assertEquals(BatteryAction.AUTO_DISABLE_BUBBLES, action)
    }

    @Test
    fun `returns none when charging`() {
        val action = BatteryPolicyEvaluator.evaluate(
            batteryStatus = BatteryStatus(levelPercent = 10, isCharging = true),
            setting = AppSetting(batterySaverEnabled = true, batteryThreshold = 15, batteryAutoDisable = true),
            hasActiveBubblesOrService = true
        )
        assertEquals(BatteryAction.NONE, action)
    }
}
