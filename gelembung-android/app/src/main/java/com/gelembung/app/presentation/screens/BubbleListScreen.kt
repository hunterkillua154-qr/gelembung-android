package com.gelembung.app.presentation.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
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
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.gelembung.app.R
import com.gelembung.app.domain.model.BubbleItem
import com.gelembung.app.domain.model.BubbleType
import com.gelembung.app.presentation.components.BubbleIconMapper
import com.gelembung.app.presentation.components.ConfirmActionDialog
import com.gelembung.app.presentation.components.SimpleSectionCard
import com.gelembung.app.utils.UrlValidator

@Composable
fun BubbleListScreen(
    bubbles: List<BubbleItem>,
    bubblesGrouped: Boolean,
    onAddClick: () -> Unit,
    onEditClick: (Long) -> Unit,
    onDeleteConfirm: (Long) -> Unit,
    onToggleActive: (Long, Boolean) -> Unit,
    onMoveUp: (Long) -> Unit,
    onMoveDown: (Long) -> Unit,
    onToggleGrouped: (Boolean) -> Unit,
    onOpenNow: (BubbleItem) -> Unit
) {
    var pendingDelete by remember { mutableStateOf<BubbleItem?>(null) }

    pendingDelete?.let { item ->
        ConfirmActionDialog(
            title = stringResource(R.string.bubbles_delete_confirm_title),
            message = stringResource(R.string.bubbles_delete_confirm_desc, item.name),
            confirmText = stringResource(R.string.bubbles_delete),
            isDestructive = true,
            onConfirm = {
                onDeleteConfirm(item.id)
                pendingDelete = null
            },
            onDismiss = { pendingDelete = null }
        )
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(
                text = stringResource(R.string.bubbles_title),
                style = MaterialTheme.typography.headlineSmall,
                color = MaterialTheme.colorScheme.onBackground
            )
            Button(onClick = onAddClick) {
                Icon(
                    painter = painterResource(id = R.drawable.ic_add),
                    contentDescription = null,
                    modifier = Modifier.size(18.dp)
                )
                Text(
                    text = stringResource(R.string.home_quick_add),
                    modifier = Modifier.padding(start = 4.dp)
                )
            }
        }

        if (bubbles.size > 1) {
            SimpleSectionCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Text(
                        text = stringResource(R.string.bubbles_group_toggle),
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                    Switch(
                        checked = bubblesGrouped,
                        onCheckedChange = onToggleGrouped
                    )
                }
            }
        }

        if (bubbles.isEmpty()) {
            SimpleSectionCard(title = stringResource(R.string.bubbles_empty_title)) {
                Text(
                    text = stringResource(R.string.bubbles_empty_desc),
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Button(
                    onClick = onAddClick,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(stringResource(R.string.home_quick_add))
                }
            }
        } else {
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                itemsIndexed(
                    items = bubbles,
                    key = { _, item -> item.id }
                ) { index, item ->
                    SimpleSectionCard {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(42.dp)
                                    .background(MaterialTheme.colorScheme.primary, CircleShape),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(
                                    painter = painterResource(id = BubbleIconMapper.drawableFor(item.icon)),
                                    contentDescription = item.name,
                                    modifier = Modifier.size(22.dp),
                                    tint = MaterialTheme.colorScheme.onPrimary
                                )
                            }

                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = item.name,
                                    style = MaterialTheme.typography.titleMedium,
                                    color = MaterialTheme.colorScheme.onSurface,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                val subtitle = if (item.bubbleType == BubbleType.APP_SHORTCUT) {
                                    "${stringResource(R.string.bubbles_type_shortcut)} • ${item.packageName ?: UrlValidator.extractHostForDisplay(item.url)}"
                                } else {
                                    "${stringResource(R.string.bubbles_type_web)} • ${UrlValidator.extractHostForDisplay(item.url)}"
                                }
                                Text(
                                    text = subtitle,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Text(
                                    text = stringResource(
                                        if (item.isActive) R.string.bubbles_status_active else R.string.bubbles_status_inactive
                                    ),
                                    style = MaterialTheme.typography.labelSmall,
                                    color = if (item.isActive) {
                                        MaterialTheme.colorScheme.primary
                                    } else {
                                        MaterialTheme.colorScheme.onSurfaceVariant
                                    }
                                )
                            }

                            Switch(
                                checked = item.isActive,
                                onCheckedChange = { onToggleActive(item.id, it) }
                            )
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Row {
                                IconButton(
                                    onClick = { onMoveUp(item.id) },
                                    enabled = index > 0
                                ) {
                                    Icon(
                                        painter = painterResource(id = R.drawable.ic_arrow_up),
                                        contentDescription = stringResource(R.string.bubbles_move_up),
                                        tint = if (index > 0) MaterialTheme.colorScheme.onSurface else MaterialTheme.colorScheme.outline
                                    )
                                }
                                IconButton(
                                    onClick = { onMoveDown(item.id) },
                                    enabled = index < bubbles.lastIndex
                                ) {
                                    Icon(
                                        painter = painterResource(id = R.drawable.ic_arrow_down),
                                        contentDescription = stringResource(R.string.bubbles_move_down),
                                        tint = if (index < bubbles.lastIndex) MaterialTheme.colorScheme.onSurface else MaterialTheme.colorScheme.outline
                                    )
                                }
                                IconButton(onClick = { onEditClick(item.id) }) {
                                    Icon(
                                        painter = painterResource(id = R.drawable.ic_edit),
                                        contentDescription = stringResource(R.string.bubbles_edit),
                                        tint = MaterialTheme.colorScheme.primary
                                    )
                                }
                                IconButton(onClick = { pendingDelete = item }) {
                                    Icon(
                                        painter = painterResource(id = R.drawable.ic_delete),
                                        contentDescription = stringResource(R.string.bubbles_delete),
                                        tint = MaterialTheme.colorScheme.error
                                    )
                                }
                            }

                            OutlinedButton(onClick = { onOpenNow(item) }) {
                                Text(stringResource(R.string.bubbles_open_now))
                            }
                        }
                    }
                }
            }
        }
    }
}
