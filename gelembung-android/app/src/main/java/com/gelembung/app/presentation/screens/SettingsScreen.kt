package com.gelembung.app.presentation.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Slider
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.gelembung.app.BuildConfig
import com.gelembung.app.R
import com.gelembung.app.domain.model.AppSetting
import com.gelembung.app.domain.model.ThemeMode
import com.gelembung.app.presentation.components.ConfirmActionDialog
import com.gelembung.app.presentation.components.SimpleSectionCard
import com.gelembung.app.presentation.components.StatKeyValueRow
import com.gelembung.app.presentation.state.MainUiState
import kotlin.math.roundToInt

@Composable
fun SettingsScreen(
    uiState: MainUiState,
    onOpenOverlaySettings: () -> Unit,
    onOpenNotificationSettings: () -> Unit,
    onSetBubbleSize: (Int) -> Unit,
    onSetBubbleOpacity: (Float) -> Unit,
    onSetSnapToEdge: (Boolean) -> Unit,
    onSetBubblesGrouped: (Boolean) -> Unit,
    onSetBadgeDetection: (Boolean) -> Unit,
    onSetBatterySaver: (Boolean) -> Unit,
    onSetBatteryThreshold: (Int) -> Unit,
    onSetBatteryAutoDisable: (Boolean) -> Unit,
    onDisableAllBubblesConfirmed: () -> Unit,
    onEnableAllBubbles: () -> Unit,
    onSetThemeMode: (ThemeMode) -> Unit,
    onSetAllowHttp: (Boolean) -> Unit,
    onClearCache: () -> Unit
) {
    val setting = uiState.setting
    var showDisableAllDialog by remember { mutableStateOf(false) }
    var draftBubbleSize by remember(setting.bubbleSize) { mutableIntStateOf(setting.bubbleSize) }
    var draftBubbleOpacity by remember(setting.bubbleOpacity) { mutableFloatStateOf(setting.bubbleOpacity) }
    var draftBatteryThreshold by remember(setting.batteryThreshold) { mutableIntStateOf(setting.batteryThreshold) }

    if (showDisableAllDialog) {
        ConfirmActionDialog(
            title = stringResource(R.string.settings_disable_all_confirm_title),
            message = stringResource(R.string.settings_disable_all_confirm_desc),
            confirmText = stringResource(R.string.home_disable_all),
            isDestructive = true,
            onConfirm = {
                showDisableAllDialog = false
                onDisableAllBubblesConfirmed()
            },
            onDismiss = { showDisableAllDialog = false }
        )
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(
            text = stringResource(R.string.settings_title),
            style = MaterialTheme.typography.headlineSmall,
            color = MaterialTheme.colorScheme.onBackground
        )

        SimpleSectionCard(title = stringResource(R.string.settings_section_permissions)) {
            StatKeyValueRow(
                label = stringResource(R.string.settings_overlay_status),
                value = stringResource(
                    if (uiState.hasOverlayPermission) R.string.home_overlay_granted else R.string.home_overlay_denied
                )
            )
            StatKeyValueRow(
                label = stringResource(R.string.home_service_status_title),
                value = stringResource(
                    if (uiState.isServiceRunning) R.string.home_service_running else R.string.home_service_stopped
                )
            )
            OutlinedButton(
                onClick = onOpenOverlaySettings,
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(stringResource(R.string.settings_overlay_action))
            }
            SettingsSwitchRow(
                label = stringResource(R.string.settings_all_bubbles),
                checked = setting.allBubblesEnabled,
                onCheckedChange = { enabled ->
                    if (!enabled) {
                        showDisableAllDialog = true
                    } else {
                        onEnableAllBubbles()
                    }
                }
            )
        }

        SimpleSectionCard(title = stringResource(R.string.settings_section_bubble)) {
            Text(
                text = stringResource(R.string.settings_bubble_size, draftBubbleSize),
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurface
            )
            Slider(
                value = draftBubbleSize.toFloat(),
                onValueChange = { draftBubbleSize = it.roundToInt() },
                onValueChangeFinished = { onSetBubbleSize(draftBubbleSize) },
                valueRange = AppSetting.MIN_BUBBLE_SIZE_DP.toFloat()..AppSetting.MAX_BUBBLE_SIZE_DP.toFloat()
            )

            Text(
                text = stringResource(R.string.settings_bubble_opacity, (draftBubbleOpacity * 100).roundToInt()),
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurface
            )
            Slider(
                value = draftBubbleOpacity,
                onValueChange = { draftBubbleOpacity = it },
                onValueChangeFinished = { onSetBubbleOpacity(draftBubbleOpacity) },
                valueRange = AppSetting.MIN_BUBBLE_OPACITY..AppSetting.MAX_BUBBLE_OPACITY
            )

            SettingsSwitchRow(
                label = stringResource(R.string.settings_snap_edge),
                checked = setting.snapToEdge,
                onCheckedChange = onSetSnapToEdge
            )
            SettingsSwitchRow(
                label = stringResource(R.string.settings_group_bubbles),
                checked = setting.bubblesGrouped,
                onCheckedChange = onSetBubblesGrouped
            )
            SettingsSwitchRow(
                label = stringResource(R.string.settings_badge_optional),
                checked = setting.badgeDetectionEnabled,
                onCheckedChange = onSetBadgeDetection
            )
            Text(
                text = stringResource(R.string.settings_badge_desc),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }

        SimpleSectionCard(title = stringResource(R.string.settings_section_battery)) {
            SettingsSwitchRow(
                label = stringResource(R.string.settings_battery_saver),
                checked = setting.batterySaverEnabled,
                onCheckedChange = onSetBatterySaver
            )
            Text(
                text = stringResource(R.string.settings_battery_threshold, draftBatteryThreshold),
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurface
            )
            Slider(
                value = draftBatteryThreshold.toFloat(),
                onValueChange = { draftBatteryThreshold = it.roundToInt() },
                onValueChangeFinished = { onSetBatteryThreshold(draftBatteryThreshold) },
                valueRange = AppSetting.MIN_BATTERY_THRESHOLD.toFloat()..AppSetting.MAX_BATTERY_THRESHOLD.toFloat(),
                enabled = setting.batterySaverEnabled
            )
            SettingsSwitchRow(
                label = stringResource(R.string.settings_battery_auto_disable),
                checked = setting.batteryAutoDisable,
                onCheckedChange = onSetBatteryAutoDisable,
                enabled = setting.batterySaverEnabled
            )
            Text(
                text = stringResource(R.string.settings_battery_auto_desc),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }

        SimpleSectionCard(title = stringResource(R.string.settings_section_appearance)) {
            Text(
                text = stringResource(R.string.settings_theme),
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurface
            )
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterChip(
                    selected = setting.themeMode == ThemeMode.LIGHT,
                    onClick = { onSetThemeMode(ThemeMode.LIGHT) },
                    label = { Text(stringResource(R.string.theme_light)) }
                )
                FilterChip(
                    selected = setting.themeMode == ThemeMode.DARK,
                    onClick = { onSetThemeMode(ThemeMode.DARK) },
                    label = { Text(stringResource(R.string.theme_dark)) }
                )
                FilterChip(
                    selected = setting.themeMode == ThemeMode.SYSTEM,
                    onClick = { onSetThemeMode(ThemeMode.SYSTEM) },
                    label = { Text(stringResource(R.string.theme_system)) }
                )
            }

            SettingsSwitchRow(
                label = stringResource(R.string.settings_allow_http),
                checked = setting.allowHttpCustomUrl,
                onCheckedChange = onSetAllowHttp
            )
            Text(
                text = stringResource(R.string.settings_allow_http_desc),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )

            OutlinedButton(
                onClick = onClearCache,
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(stringResource(R.string.settings_clear_cache))
            }
            Text(
                text = stringResource(R.string.settings_clear_cache_desc),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }

        SimpleSectionCard(title = stringResource(R.string.settings_section_notification)) {
            Text(
                text = stringResource(R.string.settings_notif_desc),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Button(
                onClick = onOpenNotificationSettings,
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(stringResource(R.string.settings_notif_action))
            }
        }

        Text(
            text = stringResource(R.string.app_version_label, BuildConfig.VERSION_NAME),
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.padding(horizontal = 4.dp, vertical = 4.dp)
        )
    }
}

@Composable
private fun SettingsSwitchRow(
    label: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
    enabled: Boolean = true
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.bodyMedium,
            color = if (enabled) MaterialTheme.colorScheme.onSurface else MaterialTheme.colorScheme.outline,
            modifier = Modifier
                .weight(1f)
                .padding(end = 12.dp)
        )
        Switch(
            checked = checked,
            onCheckedChange = onCheckedChange,
            enabled = enabled
        )
    }
}
