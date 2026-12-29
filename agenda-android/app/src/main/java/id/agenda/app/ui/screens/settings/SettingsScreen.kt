package id.agenda.app.ui.screens.settings

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.outlined.DeleteForever
import androidx.compose.material.icons.outlined.Download
import androidx.compose.material.icons.outlined.Upload
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import id.agenda.app.core.DateTimeUtils
import id.agenda.app.data.local.model.ThemeMode
import id.agenda.app.ui.components.AgendaPickerField
import id.agenda.app.ui.components.AgendaSegmentChip
import id.agenda.app.ui.components.AnimatedThemeToggle
import id.agenda.app.ui.components.ClayButton
import id.agenda.app.ui.components.ClayCard
import id.agenda.app.ui.components.ConfirmDeleteDialog
import id.agenda.app.ui.components.SectionOverline
import id.agenda.app.ui.components.TASK_REMINDER_OPTIONS
import id.agenda.app.ui.components.rememberTimePickerOpener
import id.agenda.app.ui.theme.ClayThemeTokens
import java.time.LocalDate
import java.util.Locale

private val SET_LOCALE = Locale("id", "ID")

@Composable
fun SettingsScreen(
    viewModel: SettingsViewModel,
    onBack: () -> Unit,
    modifier: Modifier = Modifier
) {
    val state by viewModel.uiState.collectAsStateWithLifecycle()
    val palette = ClayThemeTokens.colors
    val context = LocalContext.current

    var showResetDialog by remember { mutableStateOf(false) }

    val exportLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.CreateDocument("application/json")
    ) { uri -> if (uri != null) viewModel.exportBackup(context.contentResolver, uri) }

    val importLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri -> if (uri != null) viewModel.importBackup(context.contentResolver, uri) }

    val examReminderMinutes =
        (state.setting.defaultExamReminderHour * 60) + state.setting.defaultExamReminderMinute
    val openExamTimePicker = rememberTimePickerOpener(examReminderMinutes) { picked ->
        viewModel.setDefaultExamReminderTime(picked / 60, picked % 60)
    }

    Column(
        modifier = modifier
            .fillMaxSize()
            .background(palette.background)
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 18.dp, vertical = 16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            ClayButton(
                onClick = onBack,
                color = palette.card,
                contentColor = palette.text,
                cornerRadius = 22.dp
            ) {
                Icon(
                    imageVector = Icons.AutoMirrored.Outlined.ArrowBack,
                    contentDescription = "Kembali",
                    modifier = Modifier.size(20.dp)
                )
            }
            Spacer(modifier = Modifier.width(12.dp))
            Column {
                SectionOverline(text = "100% offline")
                Text(
                    text = "Pengaturan",
                    style = MaterialTheme.typography.headlineLarge,
                    color = palette.text
                )
            }
        }

        if (!state.statusMessage.isNullOrBlank()) {
            ClayCard(color = palette.yellow, cornerRadius = 22.dp, elevation = 5.dp) {
                Text(
                    text = state.statusMessage ?: "",
                    style = MaterialTheme.typography.bodyMedium,
                    color = palette.inkOnPastel,
                    modifier = Modifier.padding(16.dp)
                )
            }
        }

        ClayCard(color = palette.card, cornerRadius = 28.dp, elevation = 7.dp) {
            Column(
                modifier = Modifier.padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                SectionOverline(text = "Tampilan")
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                        Text(
                            text = "Mode Tema",
                            style = MaterialTheme.typography.titleMedium,
                            color = palette.text
                        )
                        Text(
                            text = if (palette.isDark) "Dark Mode aktif" else "Light Mode aktif",
                            style = MaterialTheme.typography.bodySmall,
                            color = palette.mutedText
                        )
                    }
                    AnimatedThemeToggle(
                        isDark = palette.isDark,
                        onToggle = { nextDark ->
                            viewModel.setThemeMode(if (nextDark) ThemeMode.DARK else ThemeMode.LIGHT)
                        }
                    )
                }
            }
        }

        ClayCard(color = palette.card, cornerRadius = 28.dp, elevation = 7.dp) {
            Column(
                modifier = Modifier.padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                SectionOverline(text = "Pengingat Default")
                Text("Tenggat PR / Tugas", style = MaterialTheme.typography.titleMedium, color = palette.text)
                Row(
                    modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    TASK_REMINDER_OPTIONS.forEach { (minutes, label) ->
                        AgendaSegmentChip(
                            text = label.replace(" sebelum", ""),
                            selected = state.setting.defaultTaskReminderMinutes == minutes,
                            onClick = { viewModel.setDefaultTaskReminder(minutes) }
                        )
                    }
                }
                AgendaPickerField(
                    label = "Jam Pengingat Ulangan (H-14, H-7, H-3, H-2, H-1)",
                    valueText = String.format(
                        SET_LOCALE,
                        "%02d:%02d",
                        state.setting.defaultExamReminderHour,
                        state.setting.defaultExamReminderMinute
                    ),
                    onClick = openExamTimePicker,
                    isTime = true
                )
            }
        }

        ClayCard(color = palette.card, cornerRadius = 28.dp, elevation = 7.dp) {
            Column(
                modifier = Modifier.padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                SectionOverline(text = "Cadangan & Pulihkan")
                Text(
                    text = state.setting.lastBackupAtMillis?.let {
                        "Cadangan terakhir: ${DateTimeUtils.formatEpochMillisDateTime(it)}"
                    } ?: "Belum pernah membuat cadangan lokal.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = palette.mutedText
                )
                ClayButton(
                    onClick = { exportLauncher.launch("agenda-backup-${LocalDate.now()}.json") },
                    enabled = !state.isBusy,
                    color = palette.primaryGreen,
                    contentColor = palette.onPrimaryGreen,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Icon(Icons.Outlined.Download, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(modifier = Modifier.width(8.dp))
                    Text("Ekspor Cadangan (.JSON)", style = MaterialTheme.typography.labelLarge)
                }
                ClayButton(
                    onClick = { importLauncher.launch(arrayOf("application/json", "text/plain", "*/*")) },
                    enabled = !state.isBusy,
                    color = palette.matcha,
                    contentColor = palette.inkOnPastel,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Icon(Icons.Outlined.Upload, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(modifier = Modifier.width(8.dp))
                    Text("Pulihkan dari Berkas", style = MaterialTheme.typography.labelLarge)
                }
            }
        }

        ClayCard(color = palette.card, cornerRadius = 28.dp, elevation = 7.dp) {
            Column(
                modifier = Modifier.padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                SectionOverline(text = "Reset Data", color = if (palette.isDark) palette.peach else palette.text)
                Text(
                    text = "Menghapus seluruh jadwal, tugas, ulangan, checklist, dan mata pelajaran dari perangkat ini.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = palette.mutedText
                )
                ClayButton(
                    onClick = { showResetDialog = true },
                    enabled = !state.isBusy,
                    color = palette.peach,
                    contentColor = palette.inkOnPastel,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Icon(Icons.Outlined.DeleteForever, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(modifier = Modifier.width(8.dp))
                    Text("Reset Semua Data", style = MaterialTheme.typography.labelLarge)
                }
            }
        }

        Spacer(modifier = Modifier.height(16.dp))
    }

    if (showResetDialog) {
        ConfirmDeleteDialog(
            title = "Reset semua data?",
            message = "Semua jadwal, PR, ulangan, dan checklist akan dihapus permanen. Pastikan kamu sudah mengekspor cadangan jika diperlukan.",
            confirmLabel = "Reset",
            onConfirm = { viewModel.resetAllData(); showResetDialog = false },
            onDismiss = { showResetDialog = false }
        )
    }
}
