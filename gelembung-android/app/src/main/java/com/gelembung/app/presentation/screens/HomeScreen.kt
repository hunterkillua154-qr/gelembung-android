package com.gelembung.app.presentation.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.gelembung.app.R
import com.gelembung.app.presentation.components.SimpleSectionCard
import com.gelembung.app.presentation.components.StatKeyValueRow
import com.gelembung.app.presentation.state.MainUiState

@Composable
fun HomeScreen(
    uiState: MainUiState,
    onRequestOverlayPermission: () -> Unit,
    onRequestNotificationPermission: () -> Unit,
    onStartService: () -> Unit,
    onStopService: () -> Unit,
    onToggleGroupBubbles: (Boolean) -> Unit,
    onDisableAllBubbles: () -> Unit,
    onEnableAllBubbles: () -> Unit,
    onDismissBatteryPrompt: () -> Unit,
    onRefreshStats: () -> Unit,
    onNavigateAddBubble: () -> Unit,
    onNavigateBubbles: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(
            text = stringResource(R.string.app_name),
            style = MaterialTheme.typography.headlineSmall,
            color = MaterialTheme.colorScheme.onBackground
        )
        Text(
            text = stringResource(R.string.app_tagline),
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )

        if (uiState.showBatteryPrompt) {
            SimpleSectionCard(
                title = stringResource(R.string.home_battery_warning_title, uiState.batteryStatus.levelPercent)
            ) {
                Text(
                    text = stringResource(R.string.home_battery_warning_desc, uiState.setting.batteryThreshold),
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurface
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(
                        onClick = onDisableAllBubbles,
                        colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.error),
                        modifier = Modifier.weight(1f)
                    ) {
                        Text(stringResource(R.string.home_battery_warning_action))
                    }
                    TextButton(
                        onClick = onDismissBatteryPrompt,
                        modifier = Modifier.weight(1f)
                    ) {
                        Text(stringResource(R.string.home_battery_warning_dismiss))
                    }
                }
            }
        }

        if (!uiState.hasOverlayPermission) {
            SimpleSectionCard(title = stringResource(R.string.home_overlay_denied)) {
                Text(
                    text = stringResource(R.string.error_overlay_required),
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurface
                )
                Button(
                    onClick = onRequestOverlayPermission,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(stringResource(R.string.home_grant_overlay))
                }
            }
        }

        if (!uiState.hasNotificationPermission) {
            SimpleSectionCard {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Icon(
                        painter = painterResource(id = R.drawable.ic_warning),
                        contentDescription = null,
                        modifier = Modifier.size(20.dp),
                        tint = MaterialTheme.colorScheme.primary
                    )
                    Text(
                        text = stringResource(R.string.home_notif_denied),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                }
                OutlinedButton(
                    onClick = onRequestNotificationPermission,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(stringResource(R.string.home_grant_notif))
                }
            }
        }

        SimpleSectionCard(title = stringResource(R.string.home_service_status_title)) {
            StatKeyValueRow(
                label = stringResource(R.string.home_service_status_title),
                value = stringResource(
                    if (uiState.isServiceRunning) R.string.home_service_running else R.string.home_service_stopped
                ),
                iconRes = R.drawable.ic_power
            )
            StatKeyValueRow(
                label = stringResource(R.string.settings_overlay_status),
                value = stringResource(
                    if (uiState.hasOverlayPermission) R.string.home_overlay_granted else R.string.home_overlay_denied
                ),
                iconRes = R.drawable.ic_shield
            )

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                if (uiState.isServiceRunning) {
                    OutlinedButton(
                        onClick = onStopService,
                        modifier = Modifier.weight(1f)
                    ) {
                        Text(stringResource(R.string.home_stop_service))
                    }
                } else {
                    Button(
                        onClick = onStartService,
                        modifier = Modifier.weight(1f)
                    ) {
                        Text(stringResource(R.string.home_start_service))
                    }
                }

                if (uiState.setting.allBubblesEnabled) {
                    OutlinedButton(
                        onClick = onDisableAllBubbles,
                        modifier = Modifier.weight(1f)
                    ) {
                        Text(stringResource(R.string.home_disable_all))
                    }
                } else {
                    Button(
                        onClick = onEnableAllBubbles,
                        modifier = Modifier.weight(1f)
                    ) {
                        Text(stringResource(R.string.home_enable_all))
                    }
                }
            }

            if (uiState.isServiceRunning && uiState.activeBubbleCount > 1) {
                OutlinedButton(
                    onClick = { onToggleGroupBubbles(!uiState.setting.bubblesGrouped) },
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(
                        stringResource(
                            if (uiState.setting.bubblesGrouped) R.string.home_ungroup_bubbles
                            else R.string.home_group_bubbles
                        )
                    )
                }
            }
        }

        SimpleSectionCard(title = stringResource(R.string.nav_bubbles)) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(
                    onClick = onNavigateAddBubble,
                    modifier = Modifier.weight(1f)
                ) {
                    Icon(
                        painter = painterResource(id = R.drawable.ic_add),
                        contentDescription = null,
                        modifier = Modifier.size(18.dp)
                    )
                    Text(
                        text = stringResource(R.string.home_quick_add),
                        modifier = Modifier.padding(start = 6.dp)
                    )
                }
                OutlinedButton(
                    onClick = onNavigateBubbles,
                    modifier = Modifier.weight(1f)
                ) {
                    Text(stringResource(R.string.home_manage_bubbles))
                }
            }
        }

        SimpleSectionCard(title = stringResource(R.string.home_resource_title)) {
            val stats = uiState.resourceStats
            StatKeyValueRow(
                label = stringResource(R.string.home_stat_ram),
                value = stringResource(R.string.home_stat_ram_value, stats.estimatedRamMb)
            )
            StatKeyValueRow(
                label = stringResource(R.string.home_stat_webview),
                value = stringResource(
                    if (stats.isWebViewActive) R.string.home_stat_webview_active else R.string.home_stat_webview_idle
                )
            )
            StatKeyValueRow(
                label = stringResource(R.string.home_stat_bubbles),
                value = stringResource(
                    R.string.home_stat_bubbles_value,
                    stats.activeBubbleCount,
                    stats.totalBubbleCount
                )
            )
            StatKeyValueRow(
                label = stringResource(R.string.home_stat_battery),
                value = if (stats.batteryStatus.isAvailable) {
                    stringResource(
                        R.string.home_stat_battery_value,
                        stats.batteryStatus.levelPercent,
                        stringResource(
                            if (stats.batteryStatus.isCharging) R.string.status_charging else R.string.status_discharging
                        )
                    )
                } else {
                    stringResource(R.string.home_stat_battery_unknown)
                },
                iconRes = R.drawable.ic_battery
            )
            StatKeyValueRow(
                label = stringResource(R.string.home_stat_battery_saver),
                value = stringResource(
                    if (stats.isBatterySaverEnabled) R.string.status_on else R.string.status_off
                )
            )
            Text(
                text = stringResource(R.string.home_stat_disclaimer),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            TextButton(onClick = onRefreshStats) {
                Text(stringResource(R.string.window_reload))
            }
        }

        Text(
            text = stringResource(R.string.home_compat_note),
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.padding(horizontal = 4.dp)
        )
    }
}
