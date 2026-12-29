package com.gelembung.app.presentation.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.gelembung.app.BuildConfig
import com.gelembung.app.R
import com.gelembung.app.presentation.components.SimpleSectionCard
import com.gelembung.app.utils.DeviceInfo

@Composable
fun AboutScreen(
    onOpenOnboarding: () -> Unit
) {
    val context = LocalContext.current
    val deviceLabel = remember { DeviceInfo.getDeviceLabel() }
    val androidVersion = remember { DeviceInfo.getAndroidVersion() }
    val sdkInt = remember { DeviceInfo.getSdkInt() }
    val isLowRam = remember { DeviceInfo.isLowRamDevice(context) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(
            text = stringResource(R.string.about_title),
            style = MaterialTheme.typography.headlineSmall,
            color = MaterialTheme.colorScheme.onBackground
        )
        Text(
            text = "${stringResource(R.string.app_name)} — ${stringResource(R.string.app_version_label, BuildConfig.VERSION_NAME)}",
            style = MaterialTheme.typography.titleMedium,
            color = MaterialTheme.colorScheme.primary
        )

        SimpleSectionCard(title = stringResource(R.string.about_architecture_title)) {
            Text(
                text = stringResource(R.string.about_architecture_desc),
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurface
            )
        }

        SimpleSectionCard(title = stringResource(R.string.about_privacy_title)) {
            Text(
                text = stringResource(R.string.about_privacy_desc),
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurface
            )
        }

        SimpleSectionCard(title = stringResource(R.string.about_third_party_title)) {
            Text(
                text = stringResource(R.string.about_third_party_desc),
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurface
            )
            Text(
                text = stringResource(R.string.about_play_note),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }

        SimpleSectionCard {
            Text(
                text = stringResource(
                    R.string.about_device_info,
                    deviceLabel,
                    "",
                    androidVersion,
                    sdkInt
                ).replace("  (", " ("),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurface
            )
            Text(
                text = stringResource(
                    R.string.about_low_ram,
                    stringResource(if (isLowRam) R.string.about_yes else R.string.about_no)
                ),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }

        OutlinedButton(
            onClick = onOpenOnboarding,
            modifier = Modifier.fillMaxWidth()
        ) {
            Text(stringResource(R.string.about_view_onboarding))
        }
    }
}
