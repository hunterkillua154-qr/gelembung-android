package id.agenda.app.ui.screens.exams

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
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
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.outlined.Edit
import androidx.compose.material.icons.outlined.ExpandLess
import androidx.compose.material.icons.outlined.ExpandMore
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import id.agenda.app.core.DateTimeUtils
import id.agenda.app.data.local.entity.SubjectEntity
import id.agenda.app.data.local.relation.ExamWithDetails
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
import id.agenda.app.ui.components.rememberDatePickerOpener
import id.agenda.app.ui.components.rememberTimePickerOpener
import id.agenda.app.ui.theme.AgendaTabTitleFamily
import id.agenda.app.ui.theme.ClayThemeTokens
import java.time.LocalDate
import java.util.Locale

private val EXAM_LOCALE = Locale("id", "ID")

@Composable
fun ExamsScreen(
    viewModel: ExamsViewModel,
    modifier: Modifier = Modifier
) {
    val state by viewModel.uiState.collectAsStateWithLifecycle()
    val palette = ClayThemeTokens.colors

    var expandedExamId by remember { mutableStateOf<Long?>(null) }
    var showFormDialog by remember { mutableStateOf(false) }
    var editingExam by remember { mutableStateOf<ExamWithDetails?>(null) }
    var pendingDelete by remember { mutableStateOf<ExamWithDetails?>(null) }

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
                    SectionOverline(
                        text = "${state.upcomingCount} mendatang · H-14/H-3/H-1 pukul ${
                            String.format(EXAM_LOCALE, "%02d:%02d", state.reminderHour, state.reminderMinute)
                        }"
                    )
                    Text(
                        text = "Ulangan & Ujian",
                        style = MaterialTheme.typography.headlineLarge.copy(
                            fontFamily = AgendaTabTitleFamily,
                            fontWeight = FontWeight.SemiBold
                        ),
                        color = palette.text
                    )
                }
                ClayButton(
                    onClick = { editingExam = null; showFormDialog = true },
                    color = palette.peach,
                    contentColor = palette.inkOnPastel,
                    cornerRadius = 24.dp
                ) {
                    Icon(
                        imageVector = Icons.Outlined.Add,
                        contentDescription = "Tambah ulangan",
                        modifier = Modifier.size(20.dp)
                    )
                }
            }
        }

        if (state.exams.isEmpty()) {
            item {
                EmptyStateBlock(
                    message = "Belum ada jadwal ulangan.",
                    detail = "Catat bab materi, tanggal ujian, dan daftar belajar bertahap.",
                    actionLabel = "Tambah Ulangan",
                    onActionClick = { editingExam = null; showFormDialog = true }
                )
            }
        } else {
            items(
                items = state.exams,
                key = { item -> "exam_${item.exam.id}" }
            ) { item ->
                val isExpanded = expandedExamId == item.exam.id
                val daysRemaining = DateTimeUtils.daysUntil(item.exam.examDateEpochDay)
                val examDate = LocalDate.ofEpochDay(item.exam.examDateEpochDay)
                val sortedChecklist = item.sortedChecklist
                val ratio = if (sortedChecklist.isNotEmpty()) {
                    item.completedChecklistCount.toFloat() / sortedChecklist.size.toFloat()
                } else {
                    0f
                }
                var newChecklistText by remember(item.exam.id) { mutableStateOf("") }

                ClayCard(
                    modifier = Modifier.fillMaxWidth(),
                    color = palette.card,
                    cornerRadius = 28.dp,
                    elevation = 7.dp,
                    onClick = { expandedExamId = if (isExpanded) null else item.exam.id }
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 18.dp, vertical = 16.dp)
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            // Badge H-berapa clay persik
                            ClayCard(
                                color = if (item.exam.isCompleted) palette.matcha else palette.peach,
                                cornerRadius = 20.dp,
                                elevation = 3.dp
                            ) {
                                Column(
                                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                                    horizontalAlignment = Alignment.CenterHorizontally
                                ) {
                                    Text(
                                        text = when {
                                            item.exam.isCompleted -> "OK"
                                            daysRemaining == 0L -> "H-0"
                                            daysRemaining > 0L -> "H-$daysRemaining"
                                            else -> "H+${-daysRemaining}"
                                        },
                                        style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.Bold),
                                        color = palette.inkOnPastel
                                    )
                                }
                            }
                            Spacer(modifier = Modifier.width(12.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    ClayTagBadge(
                                        text = item.subject.shortCode,
                                        backgroundColor = palette.peach
                                    )
                                    val stages = buildList {
                                        if (item.exam.reminder14dEnabled) add("H-14")
                                        add("H-7")
                                        if (item.exam.reminder3dEnabled) add("H-3")
                                        add("H-2")
                                        if (item.exam.reminder1dEnabled) add("H-1")
                                    }
                                    if (stages.isNotEmpty() && !item.exam.isCompleted) {
                                        ClayTagBadge(
                                            text = stages.joinToString("/"),
                                            backgroundColor = palette.yellow
                                        )
                                    }
                                }
                                val urgentTargetScore = state.urgentTargetsBySubject[item.subject.id]
                                if (!item.exam.isCompleted && urgentTargetScore != null) {
                                    val targetLabel = if (urgentTargetScore % 1f == 0f) {
                                        String.format(DateTimeUtils.LOCALE_ID, "%.0f", urgentTargetScore)
                                    } else {
                                        String.format(DateTimeUtils.LOCALE_ID, "%.1f", urgentTargetScore)
                                    }
                                    Spacer(modifier = Modifier.height(5.dp))
                                    ClayTagBadge(
                                        text = "Penting · Target ≥ $targetLabel",
                                        backgroundColor = palette.peach
                                    )
                                }
                                Spacer(modifier = Modifier.height(6.dp))
                                Text(
                                    text = item.exam.title,
                                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                                    color = if (item.exam.isCompleted) palette.mutedText else palette.text,
                                    textDecoration = if (item.exam.isCompleted) TextDecoration.LineThrough else TextDecoration.None
                                )
                                Text(
                                    text = "${DateTimeUtils.formatShortDate(examDate)}, ${DateTimeUtils.formatMinutesOfDay(item.exam.examTimeMinutes)} · ${item.exam.topicScope}",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = palette.mutedText,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                            IconButton(onClick = { expandedExamId = if (isExpanded) null else item.exam.id }) {
                                Icon(
                                    imageVector = if (isExpanded) Icons.Outlined.ExpandLess else Icons.Outlined.ExpandMore,
                                    contentDescription = "Rencana belajar",
                                    tint = palette.mutedText
                                )
                            }
                        }

                        if (sortedChecklist.isNotEmpty()) {
                            Spacer(modifier = Modifier.height(12.dp))
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                SectionOverline(text = "Progres belajar")
                                SectionOverline(text = "${item.completedChecklistCount}/${sortedChecklist.size}")
                            }
                            Spacer(modifier = Modifier.height(6.dp))
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(10.dp)
                                    .clip(RoundedCornerShape(50))
                                    .background(if (palette.isDark) palette.background else palette.border)
                            ) {
                                Box(
                                    modifier = Modifier
                                        .fillMaxWidth(ratio.coerceIn(0f, 1f))
                                        .height(10.dp)
                                        .clip(RoundedCornerShape(50))
                                        .background(palette.matcha)
                                )
                            }
                        }

                        AnimatedVisibility(visible = isExpanded) {
                            Column(modifier = Modifier.padding(top = 14.dp)) {
                                ClayDotSeparator()
                                Spacer(modifier = Modifier.height(10.dp))
                                if (item.exam.studyNotes.isNotBlank()) {
                                    Text(
                                        text = item.exam.studyNotes,
                                        style = MaterialTheme.typography.bodyMedium,
                                        color = palette.text
                                    )
                                    Spacer(modifier = Modifier.height(10.dp))
                                }

                                sortedChecklist.forEach { checkItem ->
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        ClayCheckbox(
                                            checked = checkItem.isChecked,
                                            checkedColor = palette.peach,
                                            onCheckedChange = { viewModel.toggleChecklistItem(checkItem, it) }
                                        )
                                        Text(
                                            text = checkItem.itemTitle,
                                            style = MaterialTheme.typography.bodyMedium,
                                            color = if (checkItem.isChecked) palette.mutedText else palette.text,
                                            textDecoration = if (checkItem.isChecked) TextDecoration.LineThrough else TextDecoration.None,
                                            modifier = Modifier.weight(1f)
                                        )
                                        IconButton(onClick = { viewModel.deleteChecklistItem(checkItem.id) }) {
                                            Icon(
                                                imageVector = Icons.Outlined.Close,
                                                contentDescription = "Hapus materi",
                                                tint = palette.mutedText,
                                                modifier = Modifier.size(16.dp)
                                            )
                                        }
                                    }
                                }

                                Row(
                                    modifier = Modifier.fillMaxWidth().padding(top = 8.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    AgendaTextField(
                                        value = newChecklistText,
                                        onValueChange = { newChecklistText = it },
                                        label = "",
                                        placeholder = "Tambah materi belajar...",
                                        modifier = Modifier.weight(1f)
                                    )
                                    ClayButton(
                                        onClick = {
                                            if (newChecklistText.trim().isNotEmpty()) {
                                                viewModel.addChecklistItem(item.exam.id, newChecklistText, item.checklist.size)
                                                newChecklistText = ""
                                            }
                                        },
                                        color = palette.primaryGreen,
                                        contentColor = palette.onPrimaryGreen,
                                        cornerRadius = 20.dp
                                    ) {
                                        Icon(
                                            imageVector = Icons.Outlined.Add,
                                            contentDescription = "Tambah",
                                            modifier = Modifier.size(18.dp)
                                        )
                                    }
                                }

                                Spacer(modifier = Modifier.height(10.dp))
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Row(verticalAlignment = Alignment.CenterVertically) {
                                        ClayCheckbox(
                                            checked = item.exam.isCompleted,
                                            checkedColor = palette.matcha,
                                            onCheckedChange = { viewModel.toggleExamCompleted(item, it) }
                                        )
                                        Text(
                                            text = "Selesai",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = palette.mutedText
                                        )
                                    }
                                    Row {
                                        TextButton(onClick = { editingExam = item; showFormDialog = true }) {
                                            Icon(Icons.Outlined.Edit, contentDescription = null, modifier = Modifier.size(16.dp))
                                            Spacer(modifier = Modifier.width(4.dp))
                                            Text("Ubah")
                                        }
                                        TextButton(onClick = { pendingDelete = item }) {
                                            Icon(
                                                Icons.Outlined.DeleteOutline,
                                                contentDescription = null,
                                                tint = palette.peach,
                                                modifier = Modifier.size(16.dp)
                                            )
                                            Spacer(modifier = Modifier.width(4.dp))
                                            Text("Hapus", color = if (palette.isDark) palette.peach else palette.text)
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (showFormDialog) {
        ExamFormDialog(
            subjects = state.subjects,
            existing = editingExam,
            onCreateSubject = { name, code, onCreated -> viewModel.addSubject(name, code, onCreated) },
            onSave = { subjectId, title, topic, date, time, notes, r14, r3, r1, checklistLines ->
                viewModel.saveExam(
                    existing = editingExam?.exam,
                    subjectId = subjectId,
                    title = title,
                    topicScope = topic,
                    examDate = date,
                    examTimeMinutes = time,
                    studyNotes = notes,
                    reminder14d = r14,
                    reminder3d = r3,
                    reminder1d = r1,
                    checklistLines = checklistLines,
                    existingChecklist = editingExam?.sortedChecklist ?: emptyList()
                )
                showFormDialog = false
                editingExam = null
            },
            onDismiss = { showFormDialog = false; editingExam = null }
        )
    }

    pendingDelete?.let { target ->
        ConfirmDeleteDialog(
            title = "Hapus ulangan?",
            message = "\"${target.exam.title}\" (${target.subject.name}) beserta rencana belajar dan pengingat H-14/H-7/H-3/H-2/H-1 akan dihapus.",
            onConfirm = { viewModel.deleteExam(target.exam); pendingDelete = null },
            onDismiss = { pendingDelete = null }
        )
    }
}

@Composable
private fun ExamFormDialog(
    subjects: List<SubjectEntity>,
    existing: ExamWithDetails?,
    onCreateSubject: (String, String, (Long) -> Unit) -> Unit,
    onSave: (Long, String, String, LocalDate, Int, String, Boolean, Boolean, Boolean, List<String>) -> Unit,
    onDismiss: () -> Unit
) {
    val palette = ClayThemeTokens.colors
    val existingExam = existing?.exam
    var selectedSubjectId by remember(existing, subjects) {
        mutableStateOf(existingExam?.subjectId ?: subjects.firstOrNull()?.id)
    }
    var title by remember(existing) { mutableStateOf(existingExam?.title ?: "") }
    var topicScope by remember(existing) { mutableStateOf(existingExam?.topicScope ?: "") }
    var examDate by remember(existing) {
        mutableStateOf(existingExam?.let { LocalDate.ofEpochDay(it.examDateEpochDay) } ?: LocalDate.now().plusDays(14))
    }
    var examTimeMinutes by remember(existing) { mutableIntStateOf(existingExam?.examTimeMinutes ?: 450) }
    var studyNotes by remember(existing) { mutableStateOf(existingExam?.studyNotes ?: "") }
    var checklistText by remember(existing) {
        mutableStateOf(existing?.sortedChecklist?.joinToString("\n") { it.itemTitle } ?: "")
    }
    var reminder14d by remember(existing) { mutableStateOf(existingExam?.reminder14dEnabled ?: true) }
    var reminder3d by remember(existing) { mutableStateOf(existingExam?.reminder3dEnabled ?: true) }
    var reminder1d by remember(existing) { mutableStateOf(existingExam?.reminder1dEnabled ?: true) }
    var errorMessage by remember { mutableStateOf<String?>(null) }

    val openDatePicker = rememberDatePickerOpener(examDate) { examDate = it; errorMessage = null }
    val openTimePicker = rememberTimePickerOpener(examTimeMinutes) { examTimeMinutes = it }

    AlertDialog(
        onDismissRequest = onDismiss,
        shape = RoundedCornerShape(28.dp),
        containerColor = palette.card,
        title = {
            Text(
                text = if (existing == null) "Ulangan Baru" else "Ubah Ulangan",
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
                    label = "Judul Ulangan",
                    placeholder = "Contoh: Ulangan Harian Bab 4",
                    isError = title.isBlank() && errorMessage != null
                )
                AgendaTextField(
                    value = topicScope,
                    onValueChange = { topicScope = it; errorMessage = null },
                    label = "Materi / Bab",
                    placeholder = "Contoh: Trigonometri & Identitas",
                    isError = topicScope.isBlank() && errorMessage != null
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    AgendaPickerField("Tanggal", DateTimeUtils.formatShortDate(examDate), openDatePicker, Modifier.weight(1f))
                    AgendaPickerField("Jam", DateTimeUtils.formatMinutesOfDay(examTimeMinutes), openTimePicker, Modifier.weight(1f), isTime = true)
                }
                AgendaTextField(
                    value = studyNotes,
                    onValueChange = { studyNotes = it },
                    label = "Catatan Belajar (Opsional)",
                    placeholder = "Kisi-kisi atau rumus penting",
                    singleLine = false,
                    minLines = 2
                )
                AgendaTextField(
                    value = checklistText,
                    onValueChange = { checklistText = it },
                    label = "Daftar Materi (Satu per baris)",
                    placeholder = "Ringkas bab 4\nKerjakan 10 soal latihan",
                    singleLine = false,
                    minLines = 3
                )
                Column {
                    SectionOverline(text = "Pengingat Bertahap (Otomatis +H-7 & H-2)")
                    Spacer(modifier = Modifier.height(6.dp))
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        AgendaSegmentChip("H-14", reminder14d, { reminder14d = !reminder14d }, Modifier.weight(1f), selectedColor = palette.peach)
                        AgendaSegmentChip("H-3", reminder3d, { reminder3d = !reminder3d }, Modifier.weight(1f), selectedColor = palette.peach)
                        AgendaSegmentChip("H-1", reminder1d, { reminder1d = !reminder1d }, Modifier.weight(1f), selectedColor = palette.peach)
                    }
                }
                if (!errorMessage.isNullOrBlank()) {
                    Text(errorMessage ?: "", style = MaterialTheme.typography.bodySmall, color = palette.peach)
                }
            }
        },
        confirmButton = {
            ClayButton(
                onClick = {
                    val subjectId = selectedSubjectId
                    when {
                        subjectId == null -> errorMessage = "Pilih mata pelajaran terlebih dahulu."
                        title.trim().isEmpty() -> errorMessage = "Judul ulangan wajib diisi."
                        topicScope.trim().isEmpty() -> errorMessage = "Materi/bab wajib diisi."
                        else -> onSave(
                            subjectId, title, topicScope, examDate, examTimeMinutes, studyNotes,
                            reminder14d, reminder3d, reminder1d,
                            checklistText.lines().map { it.trim() }.filter { it.isNotEmpty() }
                        )
                    }
                },
                color = palette.peach,
                contentColor = palette.inkOnPastel
            ) {
                Text(text = "Simpan", style = MaterialTheme.typography.labelLarge)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text("Batal", style = MaterialTheme.typography.labelLarge, color = palette.text)
            }
        }
    )
}
