package id.agenda.app.ui.screens.schedule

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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.outlined.Edit
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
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
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import id.agenda.app.core.DateTimeUtils
import id.agenda.app.data.local.entity.ScheduleItemEntity
import id.agenda.app.data.local.entity.SubjectEntity
import id.agenda.app.data.local.relation.ScheduleItemWithSubject
import id.agenda.app.ui.components.AgendaPickerField
import id.agenda.app.ui.components.AgendaSegmentChip
import id.agenda.app.ui.components.AgendaTextField
import id.agenda.app.ui.components.ClayButton
import id.agenda.app.ui.components.ClayCard
import id.agenda.app.ui.components.ClayTagBadge
import id.agenda.app.ui.components.ConfirmDeleteDialog
import id.agenda.app.ui.components.EmptyStateBlock
import id.agenda.app.ui.components.SectionOverline
import id.agenda.app.ui.components.SubjectSelectorField
import id.agenda.app.ui.components.rememberTimePickerOpener
import id.agenda.app.ui.theme.AgendaTabTitleFamily
import id.agenda.app.ui.theme.ClayThemeTokens
import id.agenda.app.ui.theme.claySubjectColor
import java.time.LocalDate

@Composable
fun ScheduleScreen(
    viewModel: ScheduleViewModel,
    modifier: Modifier = Modifier
) {
    val state by viewModel.uiState.collectAsStateWithLifecycle()
    val palette = ClayThemeTokens.colors

    var editingItem by remember { mutableStateOf<ScheduleItemWithSubject?>(null) }
    var showFormDialog by remember { mutableStateOf(false) }
    var pendingDelete by remember { mutableStateOf<ScheduleItemWithSubject?>(null) }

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
                    SectionOverline(text = "Daftar mingguan")
                    Text(
                        text = "Jadwal Pelajaran",
                        style = MaterialTheme.typography.headlineLarge.copy(
                            fontFamily = AgendaTabTitleFamily,
                            fontWeight = FontWeight.SemiBold
                        ),
                        color = palette.text
                    )
                }
                ClayButton(
                    onClick = {
                        editingItem = null
                        showFormDialog = true
                    },
                    color = palette.primaryGreen,
                    contentColor = palette.onPrimaryGreen,
                    cornerRadius = 24.dp
                ) {
                    Icon(
                        imageVector = Icons.Outlined.Add,
                        contentDescription = "Tambah jadwal",
                        modifier = Modifier.size(20.dp)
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
                    text = "Semua",
                    selected = state.selectedDayFilter == null,
                    onClick = { viewModel.setDayFilter(null) }
                )
                (1..7).forEach { day ->
                    AgendaSegmentChip(
                        text = DateTimeUtils.shortDayName(day),
                        selected = state.selectedDayFilter == day,
                        onClick = { viewModel.setDayFilter(day) }
                    )
                }
            }
        }

        if (state.groupedByDay.isEmpty()) {
            item {
                EmptyStateBlock(
                    message = "Belum ada pelajaran pada hari ini.",
                    detail = "Tambahkan jam belajar, ruangan, dan nama guru.",
                    actionLabel = "Tambah Jadwal",
                    onActionClick = {
                        editingItem = null
                        showFormDialog = true
                    }
                )
            }
        } else {
            state.groupedByDay.forEach { (dayOfWeek, items) ->
                item(key = "day_header_$dayOfWeek") {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(top = 6.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = DateTimeUtils.dayName(dayOfWeek),
                            style = MaterialTheme.typography.titleLarge,
                            color = palette.text
                        )
                        ClayTagBadge(
                            text = "${items.size} sesi",
                            backgroundColor = if (dayOfWeek == LocalDate.now().dayOfWeek.value) {
                                palette.yellow
                            } else {
                                palette.matcha
                            }
                        )
                    }
                }

                items(
                    items = items,
                    key = { item -> "schedule_${item.scheduleItem.id}" }
                ) { item ->
                    ClayCard(
                        modifier = Modifier.fillMaxWidth(),
                        color = palette.card,
                        cornerRadius = 26.dp,
                        elevation = 6.dp,
                        onClick = {
                            editingItem = item
                            showFormDialog = true
                        }
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(start = 16.dp, end = 6.dp, top = 14.dp, bottom = 14.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(
                                modifier = Modifier.width(64.dp),
                                horizontalAlignment = Alignment.CenterHorizontally
                            ) {
                                Text(
                                    text = DateTimeUtils.formatMinutesOfDay(item.scheduleItem.startMinutes),
                                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                                    color = if (palette.isDark) palette.matcha else palette.primaryGreen
                                )
                                Text(
                                    text = DateTimeUtils.formatMinutesOfDay(item.scheduleItem.endMinutes),
                                    style = MaterialTheme.typography.bodySmall,
                                    color = palette.mutedText
                                )
                            }
                            Spacer(modifier = Modifier.width(12.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                ClayTagBadge(
                                    text = item.subject.shortCode,
                                    backgroundColor = claySubjectColor(item.subject.id)
                                )
                                Spacer(modifier = Modifier.height(6.dp))
                                Text(
                                    text = item.subject.name,
                                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                                    color = palette.text
                                )
                                val meta = buildList {
                                    if (item.scheduleItem.room.isNotBlank()) add(item.scheduleItem.room)
                                    if (item.scheduleItem.teacher.isNotBlank()) add(item.scheduleItem.teacher)
                                }
                                if (meta.isNotEmpty()) {
                                    Text(
                                        text = meta.joinToString(" · "),
                                        style = MaterialTheme.typography.bodySmall,
                                        color = palette.mutedText
                                    )
                                }
                            }
                            IconButton(onClick = {
                                editingItem = item
                                showFormDialog = true
                            }) {
                                Icon(
                                    imageVector = Icons.Outlined.Edit,
                                    contentDescription = "Ubah jadwal",
                                    tint = palette.mutedText,
                                    modifier = Modifier.size(19.dp)
                                )
                            }
                            IconButton(onClick = { pendingDelete = item }) {
                                Icon(
                                    imageVector = Icons.Outlined.DeleteOutline,
                                    contentDescription = "Hapus jadwal",
                                    tint = palette.peach,
                                    modifier = Modifier.size(19.dp)
                                )
                            }
                        }
                    }
                }
            }
        }
    }

    if (showFormDialog) {
        ScheduleFormDialog(
            subjects = state.subjects,
            defaultDay = state.selectedDayFilter ?: LocalDate.now().dayOfWeek.value,
            existing = editingItem?.scheduleItem,
            onCreateSubject = { name, code, onCreated -> viewModel.addSubject(name, code, onCreated) },
            onSave = { subjectId, day, startMin, endMin, room, teacher, notes ->
                viewModel.saveScheduleItem(
                    existingId = editingItem?.scheduleItem?.id,
                    subjectId = subjectId,
                    dayOfWeek = day,
                    startMinutes = startMin,
                    endMinutes = endMin,
                    room = room,
                    teacher = teacher,
                    notes = notes
                )
                showFormDialog = false
                editingItem = null
            },
            onDismiss = {
                showFormDialog = false
                editingItem = null
            }
        )
    }

    pendingDelete?.let { target ->
        ConfirmDeleteDialog(
            title = "Hapus jadwal?",
            message = "Sesi ${target.subject.name} hari ${DateTimeUtils.dayName(target.scheduleItem.dayOfWeek)} (${DateTimeUtils.formatMinutesOfDay(target.scheduleItem.startMinutes)}–${DateTimeUtils.formatMinutesOfDay(target.scheduleItem.endMinutes)}) akan dihapus.",
            onConfirm = {
                viewModel.deleteScheduleItem(target.scheduleItem)
                pendingDelete = null
            },
            onDismiss = { pendingDelete = null }
        )
    }
}

@Composable
private fun ScheduleFormDialog(
    subjects: List<SubjectEntity>,
    defaultDay: Int,
    existing: ScheduleItemEntity?,
    onCreateSubject: (name: String, code: String, onCreated: (Long) -> Unit) -> Unit,
    onSave: (Long, Int, Int, Int, String, String, String) -> Unit,
    onDismiss: () -> Unit
) {
    val palette = ClayThemeTokens.colors
    var selectedSubjectId by remember(existing, subjects) {
        mutableStateOf(existing?.subjectId ?: subjects.firstOrNull()?.id)
    }
    var dayOfWeek by remember(existing) { mutableIntStateOf(existing?.dayOfWeek ?: defaultDay) }
    var startMinutes by remember(existing) { mutableIntStateOf(existing?.startMinutes ?: 450) }
    var endMinutes by remember(existing) { mutableIntStateOf(existing?.endMinutes ?: 540) }
    var room by remember(existing) { mutableStateOf(existing?.room ?: "") }
    var teacher by remember(existing) { mutableStateOf(existing?.teacher ?: "") }
    var notes by remember(existing) { mutableStateOf(existing?.notes ?: "") }
    var errorMessage by remember { mutableStateOf<String?>(null) }

    val openStartPicker = rememberTimePickerOpener(startMinutes) { picked ->
        startMinutes = picked
        if (endMinutes <= picked) endMinutes = (picked + 45).coerceAtMost(1439)
        errorMessage = null
    }
    val openEndPicker = rememberTimePickerOpener(endMinutes) { picked ->
        endMinutes = picked
        errorMessage = null
    }

    AlertDialog(
        onDismissRequest = onDismiss,
        shape = RoundedCornerShape(28.dp),
        containerColor = palette.card,
        title = {
            Text(
                text = if (existing == null) "Tambah Jadwal" else "Ubah Jadwal",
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
                    onSelectSubject = {
                        selectedSubjectId = it.id
                        if (room.isBlank() && it.defaultRoom.isNotBlank()) room = it.defaultRoom
                        if (teacher.isBlank() && it.defaultTeacher.isNotBlank()) teacher = it.defaultTeacher
                        errorMessage = null
                    },
                    onCreateSubject = { name, code ->
                        onCreateSubject(name, code) { newId -> selectedSubjectId = newId }
                    },
                    isError = selectedSubjectId == null && errorMessage != null
                )

                Column {
                    SectionOverline(text = "Hari")
                    Spacer(modifier = Modifier.height(6.dp))
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        (1..7).forEach { day ->
                            AgendaSegmentChip(
                                text = DateTimeUtils.shortDayName(day),
                                selected = dayOfWeek == day,
                                onClick = { dayOfWeek = day }
                            )
                        }
                    }
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    AgendaPickerField(
                        label = "Mulai",
                        valueText = DateTimeUtils.formatMinutesOfDay(startMinutes),
                        onClick = openStartPicker,
                        isTime = true,
                        modifier = Modifier.weight(1f)
                    )
                    AgendaPickerField(
                        label = "Selesai",
                        valueText = DateTimeUtils.formatMinutesOfDay(endMinutes),
                        onClick = openEndPicker,
                        isTime = true,
                        isError = endMinutes <= startMinutes && errorMessage != null,
                        modifier = Modifier.weight(1f)
                    )
                }

                AgendaTextField(
                    value = room,
                    onValueChange = { room = it },
                    label = "Ruangan",
                    placeholder = "Contoh: R. 204 / Lab Fisika"
                )
                AgendaTextField(
                    value = teacher,
                    onValueChange = { teacher = it },
                    label = "Guru (Opsional)",
                    placeholder = "Nama pengajar"
                )
                AgendaTextField(
                    value = notes,
                    onValueChange = { notes = it },
                    label = "Catatan (Opsional)",
                    placeholder = "Contoh: Bawa buku praktikum"
                )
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
                        endMinutes <= startMinutes -> errorMessage = "Jam selesai harus lebih akhir dari jam mulai."
                        else -> onSave(subjectId, dayOfWeek, startMinutes, endMinutes, room, teacher, notes)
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
