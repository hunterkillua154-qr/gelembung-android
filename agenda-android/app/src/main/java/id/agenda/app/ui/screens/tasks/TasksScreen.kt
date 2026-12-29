package id.agenda.app.ui.screens.tasks

import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.outlined.NotificationsActive
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import id.agenda.app.core.DateTimeUtils
import id.agenda.app.data.local.entity.SubjectEntity
import id.agenda.app.data.local.entity.TaskEntity
import id.agenda.app.data.local.model.TaskFilter
import id.agenda.app.data.local.model.TaskPriority
import id.agenda.app.data.local.relation.TaskWithSubject
import id.agenda.app.ui.components.AgendaPickerField
import id.agenda.app.ui.components.AgendaSegmentChip
import id.agenda.app.ui.components.AgendaTextField
import id.agenda.app.ui.components.ClayButton
import id.agenda.app.ui.components.ClayCard
import id.agenda.app.ui.components.ClayCheckbox
import id.agenda.app.ui.components.ClayDotSeparator
import id.agenda.app.ui.components.ClayTagBadge
import id.agenda.app.ui.components.ConfirmDeleteDialog
import id.agenda.app.ui.components.EmptyStateBlock
import id.agenda.app.ui.components.SectionOverline
import id.agenda.app.ui.components.SubjectSelectorField
import id.agenda.app.ui.components.TASK_REMINDER_OPTIONS
import id.agenda.app.ui.components.rememberDatePickerOpener
import id.agenda.app.ui.components.rememberTimePickerOpener
import id.agenda.app.ui.theme.AgendaTabTitleFamily
import id.agenda.app.ui.theme.ClayThemeTokens
import id.agenda.app.ui.theme.claySubjectColor
import java.time.LocalDate

@Composable
fun TasksScreen(
    viewModel: TasksViewModel,
    modifier: Modifier = Modifier
) {
    val state by viewModel.uiState.collectAsStateWithLifecycle()
    val palette = ClayThemeTokens.colors

    var showFormDialog by remember { mutableStateOf(false) }
    var editingTask by remember { mutableStateOf<TaskWithSubject?>(null) }
    var pendingDelete by remember { mutableStateOf<TaskWithSubject?>(null) }

    LazyColumn(
        modifier = modifier
            .fillMaxSize()
            .background(palette.background),
        contentPadding = PaddingValues(start = 18.dp, end = 18.dp, top = 16.dp, bottom = 108.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    SectionOverline(text = "${state.pendingCount} belum selesai")
                    Text(
                        text = "PR & Tugas",
                        style = MaterialTheme.typography.headlineLarge.copy(
                            fontFamily = AgendaTabTitleFamily,
                            fontWeight = FontWeight.SemiBold
                        ),
                        color = palette.text
                    )
                }
                ClayButton(
                    onClick = {
                        editingTask = null
                        showFormDialog = true
                    },
                    color = palette.primaryGreen,
                    contentColor = palette.onPrimaryGreen,
                    cornerRadius = 24.dp
                ) {
                    Icon(
                        imageVector = Icons.Outlined.Add,
                        contentDescription = "Tambah tugas",
                        modifier = Modifier.size(20.dp)
                    )
                }
            }
        }

        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                TaskFilter.entries.forEach { filter ->
                    AgendaSegmentChip(
                        text = filter.label,
                        selected = state.filter == filter,
                        onClick = { viewModel.setFilter(filter) },
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        }

        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                AgendaSegmentChip(
                    text = "Semua Mapel",
                    selected = state.selectedSubjectId == null,
                    onClick = { viewModel.setSubjectFilter(null) }
                )
                state.subjects.forEach { subject ->
                    AgendaSegmentChip(
                        text = subject.shortCode,
                        selected = state.selectedSubjectId == subject.id,
                        onClick = { viewModel.setSubjectFilter(subject.id) }
                    )
                }
            }
        }

        if (state.tasks.isEmpty()) {
            item {
                EmptyStateBlock(
                    message = "Belum ada tugas. Waktunya santai sebentar!",
                    detail = if (state.filter != TaskFilter.ALL || state.selectedSubjectId != null) {
                        "Tidak ada tugas yang cocok dengan filter aktif."
                    } else {
                        "Tambahkan mata pelajaran, tenggat, dan pengingat otomatis."
                    },
                    actionLabel = "Tambah PR",
                    onActionClick = {
                        editingTask = null
                        showFormDialog = true
                    }
                )
            }
        } else {
            items(
                items = state.tasks,
                key = { item -> "task_${item.task.id}" }
            ) { item ->
                val daysRemaining = DateTimeUtils.daysUntil(item.task.dueDateEpochDay)
                val isUrgent = !item.task.isCompleted && (daysRemaining <= 1L || item.task.priority == TaskPriority.HIGH)

                ClayCard(
                    modifier = Modifier.fillMaxWidth(),
                    color = palette.card,
                    cornerRadius = 26.dp,
                    elevation = 6.dp,
                    onClick = {
                        editingTask = item
                        showFormDialog = true
                    }
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(start = 16.dp, end = 6.dp, top = 14.dp, bottom = 14.dp),
                        verticalAlignment = Alignment.Top
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                ClayTagBadge(
                                    text = item.subject.shortCode,
                                    backgroundColor = claySubjectColor(item.subject.id)
                                )
                                ClayTagBadge(
                                    text = item.task.priority.label,
                                    backgroundColor = if (item.task.priority == TaskPriority.HIGH) {
                                        palette.peach
                                    } else {
                                        palette.yellow
                                    }
                                )
                                if (item.task.reminderEnabled && !item.task.isCompleted) {
                                    Icon(
                                        imageVector = Icons.Outlined.NotificationsActive,
                                        contentDescription = "Pengingat aktif",
                                        tint = palette.mutedText,
                                        modifier = Modifier.size(14.dp)
                                    )
                                }
                            }
                            Spacer(modifier = Modifier.height(8.dp))
                            Text(
                                text = item.task.title,
                                style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                                color = if (item.task.isCompleted) palette.mutedText else palette.text,
                                textDecoration = if (item.task.isCompleted) TextDecoration.LineThrough else TextDecoration.None,
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis
                            )
                            if (item.task.description.isNotBlank()) {
                                Spacer(modifier = Modifier.height(3.dp))
                                Text(
                                    text = item.task.description,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = palette.mutedText,
                                    maxLines = 2,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                            Spacer(modifier = Modifier.height(5.dp))
                            Text(
                                text = "${DateTimeUtils.countdownLabel(daysRemaining)} · ${DateTimeUtils.formatEpochMillisDateTime(item.task.dueAtMillis)}",
                                style = MaterialTheme.typography.bodySmall,
                                color = if (isUrgent && palette.isDark) palette.peach else palette.mutedText
                            )
                        }
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            ClayCheckbox(
                                checked = item.task.isCompleted,
                                checkedColor = if (isUrgent) palette.peach else palette.matcha,
                                onCheckedChange = { checked -> viewModel.toggleCompleted(item, checked) }
                            )
                            IconButton(onClick = { pendingDelete = item }) {
                                Icon(
                                    imageVector = Icons.Outlined.DeleteOutline,
                                    contentDescription = "Hapus tugas",
                                    tint = palette.peach,
                                    modifier = Modifier.size(18.dp)
                                )
                            }
                        }
                    }
                }
            }
        }
    }

    if (showFormDialog) {
        TaskFormDialog(
            subjects = state.subjects,
            defaultReminderMinutes = state.defaultReminderMinutes,
            existing = editingTask?.task,
            onCreateSubject = { name, code, onCreated -> viewModel.addSubject(name, code, onCreated) },
            onSave = { subjectId, title, desc, dueDate, dueTime, priority, remEnabled, remOffset ->
                viewModel.saveTask(
                    existing = editingTask?.task,
                    subjectId = subjectId,
                    title = title,
                    description = desc,
                    dueDate = dueDate,
                    dueTimeMinutes = dueTime,
                    priority = priority,
                    reminderEnabled = remEnabled,
                    reminderOffsetMinutes = remOffset
                )
                showFormDialog = false
                editingTask = null
            },
            onDismiss = {
                showFormDialog = false
                editingTask = null
            }
        )
    }

    pendingDelete?.let { target ->
        ConfirmDeleteDialog(
            title = "Hapus tugas?",
            message = "\"${target.task.title}\" (${target.subject.name}) dan pengingatnya akan dihapus permanen.",
            onConfirm = {
                viewModel.deleteTask(target.task)
                pendingDelete = null
            },
            onDismiss = { pendingDelete = null }
        )
    }
}

@Composable
private fun TaskFormDialog(
    subjects: List<SubjectEntity>,
    defaultReminderMinutes: Int,
    existing: TaskEntity?,
    onCreateSubject: (name: String, code: String, onCreated: (Long) -> Unit) -> Unit,
    onSave: (Long, String, String, LocalDate, Int, TaskPriority, Boolean, Int) -> Unit,
    onDismiss: () -> Unit
) {
    val palette = ClayThemeTokens.colors
    var selectedSubjectId by remember(existing, subjects) {
        mutableStateOf(existing?.subjectId ?: subjects.firstOrNull()?.id)
    }
    var title by remember(existing) { mutableStateOf(existing?.title ?: "") }
    var description by remember(existing) { mutableStateOf(existing?.description ?: "") }
    var dueDate by remember(existing) {
        mutableStateOf(existing?.let { LocalDate.ofEpochDay(it.dueDateEpochDay) } ?: LocalDate.now().plusDays(1))
    }
    var dueTimeMinutes by remember(existing) { mutableIntStateOf(existing?.dueTimeMinutes ?: 1200) }
    var priority by remember(existing) { mutableStateOf(existing?.priority ?: TaskPriority.MEDIUM) }
    var reminderEnabled by remember(existing) { mutableStateOf(existing?.reminderEnabled ?: true) }
    var reminderOffsetMinutes by remember(existing, defaultReminderMinutes) {
        mutableIntStateOf(existing?.reminderOffsetMinutes ?: defaultReminderMinutes)
    }
    var errorMessage by remember { mutableStateOf<String?>(null) }

    val openDatePicker = rememberDatePickerOpener(dueDate) { picked -> dueDate = picked; errorMessage = null }
    val openTimePicker = rememberTimePickerOpener(dueTimeMinutes) { picked -> dueTimeMinutes = picked }

    AlertDialog(
        onDismissRequest = onDismiss,
        shape = RoundedCornerShape(28.dp),
        containerColor = palette.card,
        title = {
            Text(
                text = if (existing == null) "Tugas Baru" else "Ubah Tugas",
                style = MaterialTheme.typography.headlineSmall,
                color = palette.text
            )
        },
        text = {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                SubjectSelectorField(
                    subjects = subjects,
                    selectedSubjectId = selectedSubjectId,
                    onSelectSubject = { selectedSubjectId = it.id; errorMessage = null },
                    onCreateSubject = { name, code -> onCreateSubject(name, code) { selectedSubjectId = it } },
                    isError = selectedSubjectId == null && errorMessage != null
                )
                AgendaTextField(
                    value = title,
                    onValueChange = { title = it; errorMessage = null },
                    label = "Judul Tugas",
                    placeholder = "Contoh: Latihan soal halaman 42",
                    isError = title.isBlank() && errorMessage != null
                )
                AgendaTextField(
                    value = description,
                    onValueChange = { description = it },
                    label = "Deskripsi (Opsional)",
                    placeholder = "Detail atau catatan pengerjaan",
                    singleLine = false,
                    minLines = 2
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    AgendaPickerField(
                        label = "Tanggal",
                        valueText = DateTimeUtils.formatShortDate(dueDate),
                        onClick = openDatePicker,
                        modifier = Modifier.weight(1f)
                    )
                    AgendaPickerField(
                        label = "Jam",
                        valueText = DateTimeUtils.formatMinutesOfDay(dueTimeMinutes),
                        onClick = openTimePicker,
                        isTime = true,
                        modifier = Modifier.weight(1f)
                    )
                }
                Column {
                    SectionOverline(text = "Prioritas")
                    Spacer(modifier = Modifier.height(6.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        TaskPriority.entries.forEach { p ->
                            AgendaSegmentChip(
                                text = p.label,
                                selected = priority == p,
                                onClick = { priority = p },
                                selectedColor = if (p == TaskPriority.HIGH) palette.peach else palette.matcha,
                                modifier = Modifier.weight(1f)
                            )
                        }
                    }
                }
                ClayDotSeparator()
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        SectionOverline(text = "Pengingat")
                        Text(
                            text = if (reminderEnabled) DateTimeUtils.reminderOffsetLabel(reminderOffsetMinutes) else "Nonaktif",
                            style = MaterialTheme.typography.bodySmall,
                            color = palette.mutedText
                        )
                    }
                    Switch(
                        checked = reminderEnabled,
                        onCheckedChange = { reminderEnabled = it },
                        colors = SwitchDefaults.colors(
                            checkedThumbColor = palette.onPrimaryGreen,
                            checkedTrackColor = palette.primaryGreen
                        )
                    )
                }
                if (reminderEnabled) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        TASK_REMINDER_OPTIONS.forEach { (minutes, label) ->
                            AgendaSegmentChip(
                                text = label.replace(" sebelum", ""),
                                selected = reminderOffsetMinutes == minutes,
                                onClick = { reminderOffsetMinutes = minutes }
                            )
                        }
                    }
                }
                if (!errorMessage.isNullOrBlank()) {
                    Text(
                        text = errorMessage ?: "",
                        style = MaterialTheme.typography.bodySmall,
                        color = palette.peach
                    )
                }
            }
        },
        confirmButton = {
            ClayButton(
                onClick = {
                    val subjectId = selectedSubjectId
                    when {
                        subjectId == null -> errorMessage = "Pilih mata pelajaran terlebih dahulu."
                        title.trim().isEmpty() -> errorMessage = "Judul tugas wajib diisi."
                        else -> onSave(
                            subjectId, title, description, dueDate, dueTimeMinutes,
                            priority, reminderEnabled, reminderOffsetMinutes
                        )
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
                Text(text = "Batal", style = MaterialTheme.typography.labelLarge, color = palette.text)
            }
        }
    )
}
