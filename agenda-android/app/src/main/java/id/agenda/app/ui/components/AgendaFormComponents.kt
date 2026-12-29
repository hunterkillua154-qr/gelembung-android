package id.agenda.app.ui.components

import android.app.DatePickerDialog
import android.app.TimePickerDialog
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.ArrowDropDown
import androidx.compose.material.icons.outlined.CalendarToday
import androidx.compose.material.icons.outlined.Schedule
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import id.agenda.app.core.DateTimeUtils
import id.agenda.app.data.local.entity.SubjectEntity
import id.agenda.app.ui.theme.ClayThemeTokens
import id.agenda.app.ui.theme.claySubjectColor
import java.time.LocalDate
import java.util.Locale

private val FORM_LOCALE = Locale("id", "ID")

@Composable
fun AgendaTextField(
    value: String,
    onValueChange: (String) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    placeholder: String = "",
    singleLine: Boolean = true,
    minLines: Int = 1,
    isError: Boolean = false,
    supportingText: String? = null
) {
    ClayTextField(
        value = value,
        onValueChange = onValueChange,
        label = label,
        modifier = modifier,
        placeholder = placeholder,
        singleLine = singleLine,
        minLines = minLines,
        isError = isError,
        supportingText = supportingText
    )
}

@Composable
fun AgendaPickerField(
    label: String,
    valueText: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    isTime: Boolean = false,
    isError: Boolean = false
) {
    val palette = ClayThemeTokens.colors
    Column(modifier = modifier) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelMedium,
            color = if (isError) palette.peach else palette.mutedText
        )
        Spacer(modifier = Modifier.height(6.dp))
        ClayCard(
            color = palette.card,
            cornerRadius = 20.dp,
            elevation = 4.dp,
            onClick = onClick
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(min = 52.dp)
                    .padding(horizontal = 14.dp, vertical = 12.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text(
                    text = valueText,
                    style = MaterialTheme.typography.bodyLarge,
                    color = palette.text
                )
                Icon(
                    imageVector = if (isTime) Icons.Outlined.Schedule else Icons.Outlined.CalendarToday,
                    contentDescription = label,
                    tint = palette.mutedText
                )
            }
        }
    }
}

@Composable
fun rememberDatePickerOpener(
    initialDate: LocalDate,
    onDateSelected: (LocalDate) -> Unit
): () -> Unit {
    val context = LocalContext.current
    return remember(initialDate, onDateSelected) {
        {
            DatePickerDialog(
                context,
                { _, year, month, dayOfMonth ->
                    onDateSelected(LocalDate.of(year, month + 1, dayOfMonth))
                },
                initialDate.year,
                initialDate.monthValue - 1,
                initialDate.dayOfMonth
            ).show()
        }
    }
}

@Composable
fun rememberTimePickerOpener(
    initialMinutesOfDay: Int,
    onTimeSelected: (Int) -> Unit
): () -> Unit {
    val context = LocalContext.current
    return remember(initialMinutesOfDay, onTimeSelected) {
        {
            val safe = initialMinutesOfDay.coerceIn(0, 1439)
            TimePickerDialog(
                context,
                { _, hourOfDay, minute ->
                    onTimeSelected(hourOfDay * 60 + minute)
                },
                safe / 60,
                safe % 60,
                true
            ).show()
        }
    }
}

@Composable
fun SubjectSelectorField(
    subjects: List<SubjectEntity>,
    selectedSubjectId: Long?,
    onSelectSubject: (SubjectEntity) -> Unit,
    onCreateSubject: (name: String, shortCode: String) -> Unit,
    modifier: Modifier = Modifier,
    isError: Boolean = false
) {
    val palette = ClayThemeTokens.colors
    var expanded by remember { mutableStateOf(false) }
    var showAddDialog by remember { mutableStateOf(false) }
    val selected = subjects.firstOrNull { it.id == selectedSubjectId }

    Column(modifier = modifier.fillMaxWidth()) {
        Text(
            text = "Mata Pelajaran",
            style = MaterialTheme.typography.labelMedium,
            color = if (isError) palette.peach else palette.mutedText
        )
        Spacer(modifier = Modifier.height(6.dp))
        Box {
            ClayCard(
                color = palette.card,
                cornerRadius = 20.dp,
                elevation = 4.dp,
                onClick = { expanded = true }
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .heightIn(min = 52.dp)
                        .padding(horizontal = 14.dp, vertical = 12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        if (selected != null) {
                            ClayTagBadge(
                                text = selected.shortCode,
                                backgroundColor = claySubjectColor(selected.id)
                            )
                            Spacer(modifier = Modifier.width(10.dp))
                            Text(
                                text = selected.name,
                                style = MaterialTheme.typography.bodyLarge,
                                color = palette.text
                            )
                        } else {
                            Text(
                                text = "Pilih mata pelajaran",
                                style = MaterialTheme.typography.bodyLarge,
                                color = palette.mutedText
                            )
                        }
                    }
                    Icon(
                        imageVector = Icons.Outlined.ArrowDropDown,
                        contentDescription = "Pilih mata pelajaran",
                        tint = palette.mutedText
                    )
                }
            }

            DropdownMenu(
                expanded = expanded,
                onDismissRequest = { expanded = false },
                containerColor = palette.card
            ) {
                subjects.forEach { subject ->
                    DropdownMenuItem(
                        text = {
                            Text(
                                text = "${subject.shortCode} · ${subject.name}",
                                style = MaterialTheme.typography.bodyMedium,
                                fontWeight = if (subject.id == selectedSubjectId) {
                                    FontWeight.Bold
                                } else {
                                    FontWeight.Normal
                                }
                            )
                        },
                        onClick = {
                            onSelectSubject(subject)
                            expanded = false
                        }
                    )
                }
                ClayDotSeparator(modifier = Modifier.padding(horizontal = 12.dp, vertical = 4.dp))
                DropdownMenuItem(
                    text = {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(
                                imageVector = Icons.Outlined.Add,
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.primary
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                text = "Tambah mata pelajaran baru",
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.primary,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    },
                    onClick = {
                        expanded = false
                        showAddDialog = true
                    }
                )
            }
        }
    }

    if (showAddDialog) {
        AddSubjectDialog(
            onSave = { name, code ->
                onCreateSubject(name, code)
                showAddDialog = false
            },
            onDismiss = { showAddDialog = false }
        )
    }
}

@Composable
fun AddSubjectDialog(
    onSave: (name: String, shortCode: String) -> Unit,
    onDismiss: () -> Unit
) {
    var name by remember { mutableStateOf("") }
    var code by remember { mutableStateOf("") }
    var errorText by remember { mutableStateOf<String?>(null) }
    val palette = ClayThemeTokens.colors

    AlertDialog(
        onDismissRequest = onDismiss,
        shape = RoundedCornerShape(28.dp),
        containerColor = palette.card,
        title = {
            Text(
                text = "Mata Pelajaran Baru",
                style = MaterialTheme.typography.headlineSmall,
                color = palette.text
            )
        },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                ClayTextField(
                    value = name,
                    onValueChange = {
                        name = it
                        errorText = null
                    },
                    label = "Nama",
                    placeholder = "Contoh: Ekonomi",
                    isError = errorText != null,
                    supportingText = errorText
                )
                ClayTextField(
                    value = code,
                    onValueChange = { code = it.take(5).uppercase(FORM_LOCALE) },
                    label = "Kode Singkat (Opsional)",
                    placeholder = "EKO"
                )
            }
        },
        confirmButton = {
            ClayButton(
                onClick = {
                    val trimmed = name.trim()
                    if (trimmed.isEmpty()) {
                        errorText = "Nama mata pelajaran wajib diisi."
                    } else {
                        val finalCode = code.trim().ifEmpty {
                            trimmed.replace(" ", "").take(3).uppercase(FORM_LOCALE)
                        }
                        onSave(trimmed, finalCode)
                    }
                },
                color = palette.primaryGreen,
                contentColor = palette.onPrimaryGreen
            ) {
                Text(text = "Simpan", style = MaterialTheme.typography.labelLarge)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text(
                    text = "Batal",
                    style = MaterialTheme.typography.labelLarge,
                    color = palette.text
                )
            }
        }
    )
}

/**
 * Pil Claymorphism lembut yang membal saat ditekan.
 */
@Composable
fun AgendaSegmentChip(
    text: String,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    selectedColor: Color = ClayThemeTokens.colors.matcha,
    selectedContentColor: Color = ClayThemeTokens.colors.inkOnPastel
) {
    val palette = ClayThemeTokens.colors
    val interactionSource = remember { MutableInteractionSource() }
    val isPressed by interactionSource.collectIsPressedAsState()

    val textColor = when {
        selected && selectedColor == palette.primaryGreen -> palette.onPrimaryGreen
        selected -> selectedContentColor
        else -> palette.text
    }

    Box(
        modifier = modifier
            .heightIn(min = 48.dp)
            .drawBehind {
                if (selected) {
                    drawClaySurface(
                        baseColor = selectedColor,
                        outerShadowColor = palette.outerShadow,
                        innerHighlightColor = Color.White,
                        innerShadowColor = palette.innerShadow,
                        cornerRadiusDp = 24.dp,
                        shadowElevationDp = if (isPressed) 2.dp else 5.dp,
                        isDark = palette.isDark
                    )
                } else {
                    val r = 24.dp.toPx()
                    drawRoundRect(color = palette.card, cornerRadius = CornerRadius(r, r))
                    drawRoundRect(
                        brush = Brush.linearGradient(
                            colors = listOf(
                                palette.innerHighlight.copy(alpha = if (palette.isDark) 0.25f else 0.7f),
                                palette.innerShadow.copy(alpha = if (palette.isDark) 0.35f else 0.22f)
                            ),
                            start = Offset.Zero,
                            end = Offset(size.width, size.height)
                        ),
                        cornerRadius = CornerRadius(r, r),
                        style = Stroke(width = 1.5.dp.toPx())
                    )
                }
            }
            .clip(RoundedCornerShape(24.dp))
            .clickable(
                interactionSource = interactionSource,
                indication = null,
                onClick = onClick
            )
            .padding(horizontal = 14.dp, vertical = 10.dp),
        contentAlignment = Alignment.Center
    ) {
        Text(
            text = text,
            style = MaterialTheme.typography.labelMedium.copy(
                fontWeight = if (selected) FontWeight.Bold else FontWeight.SemiBold
            ),
            color = textColor,
            maxLines = 1
        )
    }
}

val TASK_REMINDER_OPTIONS: List<Pair<Int, String>> = listOf(
    60 to "1 jam sebelum",
    180 to "3 jam sebelum",
    720 to "12 jam sebelum",
    1440 to "1 hari sebelum",
    2880 to "2 hari sebelum",
    4320 to "3 hari sebelum",
    7200 to "5 hari sebelum"
)

fun formatReminderChoice(minutes: Int): String = DateTimeUtils.reminderOffsetLabel(minutes)
