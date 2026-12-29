package id.agenda.app.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import id.agenda.app.R
import id.agenda.app.ui.theme.ClayThemeTokens

@Composable
fun PaperDivider(
    modifier: Modifier = Modifier,
    color: Color = ClayThemeTokens.colors.matcha
) {
    ClayDotSeparator(modifier = modifier, dotColor = color)
}

@Composable
fun SectionOverline(
    text: String,
    modifier: Modifier = Modifier,
    color: Color = ClayThemeTokens.colors.mutedText
) {
    Text(
        text = text,
        style = MaterialTheme.typography.labelMedium,
        color = color,
        modifier = modifier
    )
}

@Composable
fun AgendaCheckBox(
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
    modifier: Modifier = Modifier,
    accentColor: Color = ClayThemeTokens.colors.matcha,
    contentDescription: String = "Tandai selesai"
) {
    val palette = ClayThemeTokens.colors
    ClayCheckbox(
        checked = checked,
        onCheckedChange = onCheckedChange,
        modifier = modifier,
        checkedColor = accentColor,
        checkmarkColor = palette.inkOnPastel,
        contentDescription = contentDescription
    )
}

@Composable
fun EmptyStateBlock(
    message: String,
    modifier: Modifier = Modifier,
    detail: String? = null,
    actionLabel: String? = null,
    onActionClick: (() -> Unit)? = null
) {
    val palette = ClayThemeTokens.colors
    ClayCard(
        modifier = modifier
            .fillMaxWidth()
            .padding(vertical = 12.dp),
        color = palette.card,
        cornerRadius = 28.dp
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 24.dp, vertical = 26.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            MimiStatic(size = 86.dp, pose = MimiPose.HAPPY)
            Text(
                text = message,
                style = MaterialTheme.typography.titleLarge,
                color = palette.text
            )
            if (!detail.isNullOrBlank()) {
                Text(
                    text = detail,
                    style = MaterialTheme.typography.bodyMedium,
                    color = palette.mutedText
                )
            }
            if (!actionLabel.isNullOrBlank() && onActionClick != null) {
                Spacer(modifier = Modifier.height(8.dp))
                ClayButton(
                    onClick = onActionClick,
                    color = palette.primaryGreen,
                    contentColor = palette.onPrimaryGreen
                ) {
                    Text(
                        text = actionLabel,
                        style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold)
                    )
                }
            }
        }
    }
}

@Composable
fun ConfirmDeleteDialog(
    title: String = stringResource(id = R.string.dialog_delete_title),
    message: String = stringResource(id = R.string.dialog_delete_message),
    confirmLabel: String = stringResource(id = R.string.action_delete),
    onConfirm: () -> Unit,
    onDismiss: () -> Unit
) {
    val palette = ClayThemeTokens.colors
    AlertDialog(
        onDismissRequest = onDismiss,
        shape = RoundedCornerShape(28.dp),
        containerColor = palette.card,
        title = {
            Text(
                text = title,
                style = MaterialTheme.typography.headlineSmall,
                color = palette.text
            )
        },
        text = {
            Text(
                text = message,
                style = MaterialTheme.typography.bodyMedium,
                color = palette.mutedText
            )
        },
        confirmButton = {
            ClayButton(
                onClick = onConfirm,
                color = palette.peach,
                contentColor = palette.inkOnPastel,
                cornerRadius = 22.dp
            ) {
                Text(
                    text = confirmLabel,
                    style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold)
                )
            }
        },
        dismissButton = {
            Row(verticalAlignment = Alignment.CenterVertically) {
                TextButton(onClick = onDismiss) {
                    Text(
                        text = stringResource(id = R.string.action_cancel),
                        style = MaterialTheme.typography.labelLarge,
                        color = palette.text
                    )
                }
            }
        }
    )
}
