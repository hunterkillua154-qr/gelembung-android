package com.gelembung.app.presentation.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.gelembung.app.R
import com.gelembung.app.domain.model.BubbleItem
import com.gelembung.app.domain.model.BubbleType
import com.gelembung.app.domain.model.PresetCompatibilityNote
import com.gelembung.app.domain.model.ServicePresets
import com.gelembung.app.presentation.components.BubbleIconMapper
import com.gelembung.app.presentation.components.SimpleSectionCard

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun AddEditBubbleScreen(
    existing: BubbleItem?,
    allowHttpCustomUrl: Boolean,
    onBack: () -> Unit,
    onSave: (
        existing: BubbleItem?,
        name: String,
        url: String,
        icon: String,
        packageName: String?,
        bubbleType: BubbleType,
        isActive: Boolean,
        onError: (Int) -> Unit
    ) -> Unit
) {
    var name by remember(existing?.id) { mutableStateOf(existing?.name.orEmpty()) }
    var url by remember(existing?.id) { mutableStateOf(existing?.url.orEmpty()) }
    var packageName by remember(existing?.id) { mutableStateOf(existing?.packageName.orEmpty()) }
    var iconKey by remember(existing?.id) { mutableStateOf(existing?.icon ?: "chat") }
    var bubbleType by remember(existing?.id) { mutableStateOf(existing?.bubbleType ?: BubbleType.WEB) }
    var isActive by remember(existing?.id) { mutableStateOf(existing?.isActive ?: true) }
    var errorRes by remember { mutableStateOf<Int?>(null) }
    var presetNoteRes by remember { mutableStateOf<Int?>(null) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            IconButton(onClick = onBack) {
                Icon(
                    painter = painterResource(id = R.drawable.ic_arrow_back),
                    contentDescription = stringResource(R.string.nav_back),
                    tint = MaterialTheme.colorScheme.onBackground
                )
            }
            Text(
                text = stringResource(
                    if (existing == null) R.string.add_bubble_title else R.string.edit_bubble_title
                ),
                style = MaterialTheme.typography.headlineSmall,
                color = MaterialTheme.colorScheme.onBackground
            )
        }

        if (existing == null) {
            SimpleSectionCard(title = stringResource(R.string.field_presets)) {
                Text(
                    text = stringResource(R.string.field_presets_note),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    ServicePresets.ALL.forEach { preset ->
                        FilterChip(
                            selected = url == preset.url && name == preset.name,
                            onClick = {
                                name = preset.name
                                url = preset.url
                                iconKey = preset.iconKey
                                packageName = preset.suggestedPackageName
                                bubbleType = preset.defaultType
                                errorRes = null
                                presetNoteRes = when (preset.note) {
                                    PresetCompatibilityNote.WHATSAPP_LINKED_DEVICE -> R.string.preset_note_whatsapp
                                    PresetCompatibilityNote.MAY_LIMIT_WEBVIEW -> R.string.preset_note_limited
                                    PresetCompatibilityNote.STANDARD_WEB -> R.string.preset_note_general
                                }
                            },
                            label = { Text(preset.name) }
                        )
                    }
                }
                presetNoteRes?.let { noteId ->
                    Text(
                        text = stringResource(noteId),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.primary
                    )
                }
            }
        }

        SimpleSectionCard {
            OutlinedTextField(
                value = name,
                onValueChange = {
                    name = it.take(40)
                    errorRes = null
                },
                label = { Text(stringResource(R.string.field_name)) },
                placeholder = { Text(stringResource(R.string.field_name_hint)) },
                singleLine = true,
                modifier = Modifier.fillMaxWidth()
            )

            Text(
                text = stringResource(R.string.field_type),
                style = MaterialTheme.typography.labelLarge,
                color = MaterialTheme.colorScheme.onSurface
            )
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterChip(
                    selected = bubbleType == BubbleType.WEB,
                    onClick = {
                        bubbleType = BubbleType.WEB
                        errorRes = null
                    },
                    label = { Text(stringResource(R.string.bubbles_type_web)) }
                )
                FilterChip(
                    selected = bubbleType == BubbleType.APP_SHORTCUT,
                    onClick = {
                        bubbleType = BubbleType.APP_SHORTCUT
                        errorRes = null
                    },
                    label = { Text(stringResource(R.string.bubbles_type_shortcut)) }
                )
            }

            OutlinedTextField(
                value = url,
                onValueChange = {
                    url = it
                    errorRes = null
                },
                label = { Text(stringResource(R.string.field_url)) },
                placeholder = { Text(stringResource(R.string.field_url_hint)) },
                singleLine = true,
                modifier = Modifier.fillMaxWidth()
            )

            if (url.trim().startsWith("http://", ignoreCase = true) || allowHttpCustomUrl) {
                Text(
                    text = stringResource(R.string.http_warning_note),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.error
                )
            }

            if (bubbleType == BubbleType.APP_SHORTCUT) {
                OutlinedTextField(
                    value = packageName,
                    onValueChange = {
                        packageName = it
                        errorRes = null
                    },
                    label = { Text(stringResource(R.string.field_package)) },
                    placeholder = { Text(stringResource(R.string.field_package_hint)) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
            }

            Text(
                text = stringResource(R.string.field_icon),
                style = MaterialTheme.typography.labelLarge,
                color = MaterialTheme.colorScheme.onSurface
            )
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                BubbleIconMapper.ALL_ICON_KEYS.forEach { key ->
                    val selected = iconKey == key
                    Surface(
                        shape = CircleShape,
                        color = if (selected) {
                            MaterialTheme.colorScheme.primary
                        } else {
                            MaterialTheme.colorScheme.surfaceVariant
                        },
                        border = if (selected) {
                            BorderStroke(2.dp, MaterialTheme.colorScheme.onSurface)
                        } else {
                            null
                        },
                        modifier = Modifier
                            .size(42.dp)
                            .clickable { iconKey = key }
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(
                                painter = painterResource(id = BubbleIconMapper.drawableFor(key)),
                                contentDescription = key,
                                modifier = Modifier.size(20.dp),
                                tint = if (selected) {
                                    MaterialTheme.colorScheme.onPrimary
                                } else {
                                    MaterialTheme.colorScheme.onSurfaceVariant
                                }
                            )
                        }
                    }
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text(
                    text = stringResource(R.string.field_active),
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurface
                )
                Switch(
                    checked = isActive,
                    onCheckedChange = { isActive = it }
                )
            }

            errorRes?.let { resId ->
                Surface(
                    shape = RoundedCornerShape(8.dp),
                    color = MaterialTheme.colorScheme.error.copy(alpha = 0.12f),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(
                        text = stringResource(resId),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.error,
                        modifier = Modifier.padding(10.dp)
                    )
                }
            }
        }

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedButton(
                onClick = onBack,
                modifier = Modifier.weight(1f)
            ) {
                Text(stringResource(R.string.btn_cancel))
            }
            Button(
                onClick = {
                    onSave(
                        existing,
                        name,
                        url,
                        iconKey,
                        packageName.ifBlank { null },
                        bubbleType,
                        isActive
                    ) { errRes ->
                        errorRes = errRes
                    }
                },
                modifier = Modifier.weight(1f)
            ) {
                Text(stringResource(R.string.btn_save))
            }
        }
    }
}
