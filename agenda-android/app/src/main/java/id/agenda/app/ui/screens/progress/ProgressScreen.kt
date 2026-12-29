package id.agenda.app.ui.screens.progress

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.outlined.Edit
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.TrackChanges
import androidx.compose.material.icons.outlined.TrendingDown
import androidx.compose.material.icons.outlined.TrendingUp
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import kotlinx.coroutines.delay
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import id.agenda.app.core.DateTimeUtils
import id.agenda.app.data.local.entity.ExamEntity
import id.agenda.app.data.local.entity.ExamGradeEntity
import id.agenda.app.data.local.entity.SubjectEntity
import id.agenda.app.data.local.entity.WeeklyReflectionEntity
import id.agenda.app.ui.components.AgendaPickerField
import id.agenda.app.ui.components.AgendaSegmentChip
import id.agenda.app.ui.components.AgendaTextField
import id.agenda.app.ui.components.ClayButton
import id.agenda.app.ui.components.ClayCard
import id.agenda.app.ui.components.ClayTagBadge
import id.agenda.app.ui.components.ConfirmDeleteDialog
import id.agenda.app.ui.components.MimiCanvasMark
import id.agenda.app.ui.components.SectionOverline
import id.agenda.app.ui.components.rememberDatePickerOpener
import id.agenda.app.ui.theme.AgendaTabTitleFamily
import id.agenda.app.ui.theme.ClayThemeTokens
import id.agenda.app.ui.theme.claySubjectColor
import androidx.compose.foundation.border
import androidx.compose.material3.Surface
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.temporal.TemporalAdjusters
import java.util.Locale

private val PROG_LOCALE = Locale("id", "ID")

private fun formatScore(score: Float): String {
    return if (score % 1f == 0f) {
        String.format(PROG_LOCALE, "%.0f", score)
    } else {
        String.format(PROG_LOCALE, "%.1f", score)
    }
}

@Composable
fun ProgressScreen(
    viewModel: ProgressViewModel,
    modifier: Modifier = Modifier
) {
    val state by viewModel.uiState.collectAsStateWithLifecycle()
    val palette = ClayThemeTokens.colors

    val lifecycleOwner = LocalLifecycleOwner.current
    var today by remember { mutableStateOf(LocalDate.now()) }

    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) {
                val nowDate = LocalDate.now()
                if (nowDate != today) today = nowDate
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }

    LaunchedEffect(Unit) {
        while (true) {
            delay(30_000L)
            val nowDate = LocalDate.now()
            if (nowDate != today) today = nowDate
        }
    }

    val currentWeekStart = remember(today) {
        today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY))
    }
    val currentWeekEnd = remember(currentWeekStart) { currentWeekStart.plusDays(6) }

    val currentReflection = state.reflections.firstOrNull {
        it.weekStartEpochDay == currentWeekStart.toEpochDay()
    }
    val pastReflections = remember(state.reflections, currentWeekStart) {
        state.reflections.filter { it.weekStartEpochDay != currentWeekStart.toEpochDay() }
    }

    var learnedText by remember(currentReflection?.id, currentReflection?.updatedAtMillis) {
        mutableStateOf(currentReflection?.learnedText ?: "")
    }
    var improveText by remember(currentReflection?.id, currentReflection?.updatedAtMillis) {
        mutableStateOf(currentReflection?.improveText ?: "")
    }
    var reflectionMsg by remember { mutableStateOf<String?>(null) }
    var showPastReflections by remember { mutableStateOf(false) }

    val subjectsById = remember(state.subjects) { state.subjects.associateBy { it.id } }
    val defaultSubjectId = remember(state.grades, state.subjects) {
        state.grades.firstOrNull()?.subjectId ?: state.subjects.firstOrNull()?.id ?: 0L
    }
    var selectedSubjectId by remember(defaultSubjectId) { mutableLongStateOf(defaultSubjectId) }
    val activeSubjectId = if (subjectsById.containsKey(selectedSubjectId)) selectedSubjectId else defaultSubjectId

    val subjectGrades = remember(state.grades, activeSubjectId) {
        state.grades.filter { it.subjectId == activeSubjectId }
            .sortedWith(compareBy<ExamGradeEntity> { it.dateEpochDay }.thenBy { it.id })
    }
    val activeTarget = remember(state.targets, activeSubjectId) {
        state.targets.firstOrNull { it.subjectId == activeSubjectId }
    }
    val averageScore = remember(subjectGrades) {
        if (subjectGrades.isEmpty()) null else subjectGrades.map { it.score }.average().toFloat()
    }
    val deltaScore = remember(subjectGrades) {
        if (subjectGrades.size >= 2) {
            subjectGrades.last().score - subjectGrades[subjectGrades.size - 2].score
        } else {
            null
        }
    }

    var showGradeDialog by remember { mutableStateOf(false) }
    var editingGrade by remember { mutableStateOf<ExamGradeEntity?>(null) }
    var prefillExam by remember { mutableStateOf<ExamEntity?>(null) }
    var pendingDeleteGrade by remember { mutableStateOf<ExamGradeEntity?>(null) }
    var pendingDeleteReflection by remember { mutableStateOf<WeeklyReflectionEntity?>(null) }
    var showTargetDialog by remember { mutableStateOf(false) }
    var editingTargetSubjectId by remember { mutableLongStateOf(0L) }
    var feedbackState by remember { mutableStateOf<TargetFeedbackModalState?>(null) }
    var feedbackSeedCounter by remember { mutableIntStateOf(0) }

    fun openTargetFeedback(subjectId: Long, score: Float, targetScore: Float, label: String) {
        val nextSeed = feedbackSeedCounter + subjectId.toInt()
        feedbackSeedCounter += 1
        feedbackState = TargetFeedbackModalState(
            subjectId = subjectId,
            score = score,
            targetScore = targetScore,
            label = label,
            seed = nextSeed
        )
    }

    LazyColumn(
        modifier = modifier
            .fillMaxSize()
            .background(palette.background),
        contentPadding = PaddingValues(start = 18.dp, end = 18.dp, top = 16.dp, bottom = 108.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        item {
            ClayCard(
                modifier = Modifier.fillMaxWidth(),
                color = palette.primaryGreen,
                cornerRadius = 28.dp,
                elevation = 8.dp
            ) {
                Column(modifier = Modifier.padding(18.dp)) {
                    Text(
                        text = "Refleksi, Nilai & Target",
                        style = MaterialTheme.typography.labelMedium,
                        color = palette.onPrimaryGreen.copy(alpha = 0.85f)
                    )
                    Text(
                        text = "Progres Belajar",
                        style = MaterialTheme.typography.headlineLarge.copy(
                            fontFamily = AgendaTabTitleFamily,
                            fontWeight = FontWeight.SemiBold
                        ),
                        color = palette.onPrimaryGreen
                    )
                }
            }
        }

        // 1. Catatan Refleksi Mingguan
        item {
            ClayCard(
                modifier = Modifier.fillMaxWidth(),
                color = palette.card,
                cornerRadius = 28.dp,
                elevation = 7.dp
            ) {
                Column(
                    modifier = Modifier.padding(18.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        SectionOverline(text = "Refleksi Mingguan")
                        Text(
                            text = "${DateTimeUtils.formatShortDate(currentWeekStart)} – ${DateTimeUtils.formatShortDate(currentWeekEnd)}",
                            style = MaterialTheme.typography.labelSmall,
                            color = palette.mutedText
                        )
                    }
                    AgendaTextField(
                        value = learnedText,
                        onValueChange = { learnedText = it; reflectionMsg = null },
                        label = "Minggu ini belajar apa?",
                        placeholder = "Contoh: Selesai latihan trigonometri dan ringkas Bab 4.",
                        singleLine = false,
                        minLines = 2
                    )
                    AgendaTextField(
                        value = improveText,
                        onValueChange = { improveText = it; reflectionMsg = null },
                        label = "Yang perlu diperbaiki apa?",
                        placeholder = "Contoh: Kurangi menunda PR dan tambah latihan soal.",
                        singleLine = false,
                        minLines = 2
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = reflectionMsg ?: if (currentReflection != null) "Tersimpan minggu ini" else "1 catatan per minggu",
                            style = MaterialTheme.typography.bodySmall,
                            color = palette.mutedText,
                            modifier = Modifier.weight(1f)
                        )
                        ClayButton(
                            onClick = {
                                if (learnedText.isBlank() && improveText.isBlank()) {
                                    reflectionMsg = "Isi minimal salah satu kolom."
                                } else {
                                    viewModel.saveReflection(
                                        existingId = currentReflection?.id ?: 0L,
                                        weekStartEpochDay = currentWeekStart.toEpochDay(),
                                        learnedText = learnedText,
                                        improveText = improveText
                                    )
                                    reflectionMsg = "Refleksi tersimpan."
                                }
                            },
                            color = palette.primaryGreen,
                            contentColor = palette.onPrimaryGreen,
                            cornerRadius = 18.dp
                        ) {
                            Icon(Icons.Outlined.Check, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("Simpan", style = MaterialTheme.typography.labelMedium)
                        }
                    }

                    if (pastReflections.isNotEmpty()) {
                        Text(
                            text = if (showPastReflections) "Sembunyikan refleksi lama" else "Lihat ${pastReflections.size} refleksi sebelumnya",
                            style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.Bold),
                            color = palette.text,
                            modifier = Modifier
                                .padding(top = 4.dp)
                                .clickable { showPastReflections = !showPastReflections }
                        )
                        if (showPastReflections) {
                            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                pastReflections.forEach { ref ->
                                    val start = LocalDate.ofEpochDay(ref.weekStartEpochDay)
                                    val end = start.plusDays(6)
                                    Column(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .clip(RoundedCornerShape(16.dp))
                                            .background(palette.background)
                                            .padding(12.dp),
                                        verticalArrangement = Arrangement.spacedBy(4.dp)
                                    ) {
                                        Row(
                                            modifier = Modifier.fillMaxWidth(),
                                            horizontalArrangement = Arrangement.SpaceBetween,
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Text(
                                                text = "${DateTimeUtils.formatShortDate(start)} – ${DateTimeUtils.formatShortDate(end)}",
                                                style = MaterialTheme.typography.labelSmall,
                                                color = palette.mutedText
                                            )
                                            IconButton(
                                                onClick = { pendingDeleteReflection = ref },
                                                modifier = Modifier.size(28.dp)
                                            ) {
                                                Icon(
                                                    Icons.Outlined.DeleteOutline,
                                                    contentDescription = "Hapus refleksi",
                                                    tint = palette.mutedText,
                                                    modifier = Modifier.size(16.dp)
                                                )
                                            }
                                        }
                                        if (ref.learnedText.isNotBlank()) {
                                            Text(
                                                text = "Belajar: ${ref.learnedText}",
                                                style = MaterialTheme.typography.bodySmall,
                                                color = palette.text
                                            )
                                        }
                                        if (ref.improveText.isNotBlank()) {
                                            Text(
                                                text = "Perlu diperbaiki: ${ref.improveText}",
                                                style = MaterialTheme.typography.bodySmall,
                                                color = palette.text
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        // 2. Catatan Nilai & Grafik Naik/Turun
        item {
            ClayCard(
                modifier = Modifier.fillMaxWidth(),
                color = palette.card,
                cornerRadius = 28.dp,
                elevation = 7.dp
            ) {
                Column(
                    modifier = Modifier.padding(18.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        SectionOverline(text = "Catatan Nilai")
                        ClayButton(
                            onClick = {
                                editingGrade = null
                                prefillExam = null
                                showGradeDialog = true
                            },
                            color = palette.matcha,
                            contentColor = palette.inkOnPastel,
                            cornerRadius = 16.dp
                        ) {
                            Icon(Icons.Outlined.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.width(4.dp))
                            Text("Nilai", style = MaterialTheme.typography.labelMedium)
                        }
                    }

                    if (state.ungradedCompletedExams.isNotEmpty()) {
                        ClayCard(
                            modifier = Modifier.fillMaxWidth(),
                            color = palette.yellow,
                            cornerRadius = 18.dp,
                            elevation = 3.dp
                        ) {
                            Column(
                                modifier = Modifier.padding(12.dp),
                                verticalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Text(
                                    text = "Ulangan selesai belum ada nilainya:",
                                    style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.Bold),
                                    color = palette.inkOnPastel
                                )
                                state.ungradedCompletedExams.take(3).forEach { exam ->
                                    val sub = subjectsById[exam.subjectId]
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Text(
                                            text = "${sub?.shortCode?.let { "$it · " } ?: ""}${exam.title}",
                                            style = MaterialTheme.typography.bodySmall.copy(fontWeight = FontWeight.SemiBold),
                                            color = palette.inkOnPastel,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis,
                                            modifier = Modifier.weight(1f)
                                        )
                                        TextButton(
                                            onClick = {
                                                editingGrade = null
                                                prefillExam = exam
                                                showGradeDialog = true
                                            }
                                        ) {
                                            Text(
                                                "Isi Nilai",
                                                style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.ExtraBold),
                                                color = palette.inkOnPastel
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }

                    if (state.subjects.isNotEmpty()) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .horizontalScroll(rememberScrollState()),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            state.subjects.forEach { subject ->
                                AgendaSegmentChip(
                                    text = subject.shortCode,
                                    selected = subject.id == activeSubjectId,
                                    onClick = { selectedSubjectId = subject.id }
                                )
                            }
                        }
                    }

                    if (subjectGrades.isNotEmpty() && averageScore != null) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column {
                                Text(
                                    text = "Rata-rata ${subjectsById[activeSubjectId]?.name ?: ""}",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = palette.mutedText
                                )
                                Text(
                                    text = formatScore(averageScore),
                                    style = MaterialTheme.typography.headlineMedium.copy(fontWeight = FontWeight.ExtraBold),
                                    color = palette.text
                                )
                            }
                            if (deltaScore != null) {
                                val positive = deltaScore >= 0f
                                ClayCard(
                                    color = if (positive) palette.matcha else palette.peach,
                                    cornerRadius = 16.dp,
                                    elevation = 2.dp
                                ) {
                                    Row(
                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                                    ) {
                                        Icon(
                                            imageVector = if (positive) Icons.Outlined.TrendingUp else Icons.Outlined.TrendingDown,
                                            contentDescription = null,
                                            tint = palette.inkOnPastel,
                                            modifier = Modifier.size(16.dp)
                                        )
                                        Text(
                                            text = if (deltaScore > 0f) "+${formatScore(deltaScore)}" else formatScore(deltaScore),
                                            style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.Bold),
                                            color = palette.inkOnPastel
                                        )
                                    }
                                }
                            }
                        }

                        GradeTrendCanvas(
                            grades = subjectGrades,
                            targetScore = activeTarget?.targetScore,
                            lineColor = if (palette.isDark) palette.matcha else palette.primaryGreen,
                            pointOkColor = palette.matcha,
                            pointLowColor = palette.peach,
                            targetColor = palette.peach,
                            gridColor = palette.mutedText.copy(alpha = 0.2f),
                            containerColor = palette.background
                        )

                        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            subjectGrades.reversed().forEach { grade ->
                                val belowTarget = activeTarget != null && grade.score < activeTarget.targetScore
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .clip(RoundedCornerShape(16.dp))
                                        .background(palette.background)
                                        .padding(horizontal = 12.dp, vertical = 10.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(
                                            text = grade.title,
                                            style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.Bold),
                                            color = palette.text,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                        Text(
                                            text = DateTimeUtils.formatShortDate(LocalDate.ofEpochDay(grade.dateEpochDay)),
                                            style = MaterialTheme.typography.bodySmall,
                                            color = palette.mutedText
                                        )
                                    }
                                    Row(verticalAlignment = Alignment.CenterVertically) {
                                        ClayTagBadge(
                                            text = formatScore(grade.score),
                                            backgroundColor = if (belowTarget) palette.peach else palette.matcha
                                        )
                                        IconButton(
                                            onClick = {
                                                editingGrade = grade
                                                prefillExam = null
                                                showGradeDialog = true
                                            },
                                            modifier = Modifier.size(34.dp)
                                        ) {
                                            Icon(Icons.Outlined.Edit, contentDescription = "Ubah nilai", tint = palette.mutedText, modifier = Modifier.size(16.dp))
                                        }
                                        IconButton(
                                            onClick = { pendingDeleteGrade = grade },
                                            modifier = Modifier.size(34.dp)
                                        ) {
                                            Icon(Icons.Outlined.DeleteOutline, contentDescription = "Hapus nilai", tint = palette.mutedText, modifier = Modifier.size(16.dp))
                                        }
                                    }
                                }
                            }
                        }
                    } else {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(18.dp))
                                .background(palette.background)
                                .padding(16.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = "Belum ada nilai untuk ${subjectsById[activeSubjectId]?.name ?: "mapel ini"}. Catat hasil ulangan untuk melihat grafik naik/turun.",
                                style = MaterialTheme.typography.bodySmall,
                                color = palette.mutedText
                            )
                        }
                    }
                }
            }
        }

        // 3. Target Nilai
        item {
            ClayCard(
                modifier = Modifier.fillMaxWidth(),
                color = palette.card,
                cornerRadius = 28.dp,
                elevation = 7.dp
            ) {
                Column(
                    modifier = Modifier.padding(18.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        SectionOverline(text = "Target Nilai")
                        ClayButton(
                            onClick = {
                                editingTargetSubjectId = activeSubjectId
                                showTargetDialog = true
                            },
                            color = palette.peach,
                            contentColor = palette.inkOnPastel,
                            cornerRadius = 16.dp
                        ) {
                            Icon(Icons.Outlined.TrackChanges, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.width(4.dp))
                            Text("Atur Target", style = MaterialTheme.typography.labelMedium)
                        }
                    }

                    if (state.targets.isEmpty()) {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(18.dp))
                                .background(palette.background)
                                .padding(16.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = "Belum ada target nilai. Contoh: Matematika minimal 85.",
                                style = MaterialTheme.typography.bodySmall,
                                color = palette.mutedText
                            )
                        }
                    } else {
                        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            state.targets.forEach { target ->
                                val sub = subjectsById[target.subjectId] ?: return@forEach
                                val subGrades = state.grades.filter { it.subjectId == target.subjectId }
                                val avg = if (subGrades.isEmpty()) null else subGrades.map { it.score }.average().toFloat()
                                val tier = avg?.let { classifyTargetTier(it, target.targetScore) }
                                val upcomingCount = state.upcomingExamCountsBySubject[target.subjectId] ?: 0
                                val diffPoints = avg?.let { it - target.targetScore }
                                val inlineFeedback = avg?.let {
                                    getTargetFeedback(
                                        subject = sub,
                                        score = it,
                                        targetScore = target.targetScore,
                                        variationSeed = target.subjectId.toInt() + it.toInt()
                                    )
                                }

                                Column(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .clip(RoundedCornerShape(18.dp))
                                        .background(palette.background)
                                        .padding(12.dp),
                                    verticalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.SpaceBetween
                                    ) {
                                        Row(
                                            verticalAlignment = Alignment.CenterVertically,
                                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                                            modifier = Modifier.weight(1f)
                                        ) {
                                            ClayTagBadge(
                                                text = sub.shortCode,
                                                backgroundColor = claySubjectColor(sub.id)
                                            )
                                            Column {
                                                Text(
                                                    text = sub.name,
                                                    style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.Bold),
                                                    color = palette.text
                                                )
                                                Text(
                                                    text = "Minimal ${formatScore(target.targetScore)} · ${avg?.let { "Rata-rata ${formatScore(it)}" } ?: "Belum ada nilai"}",
                                                    style = MaterialTheme.typography.bodySmall,
                                                    color = palette.mutedText
                                                )
                                            }
                                        }
                                        Row {
                                            IconButton(
                                                onClick = {
                                                    editingTargetSubjectId = target.subjectId
                                                    showTargetDialog = true
                                                },
                                                modifier = Modifier.size(32.dp)
                                            ) {
                                                Icon(Icons.Outlined.Edit, contentDescription = "Ubah target", tint = palette.mutedText, modifier = Modifier.size(16.dp))
                                            }
                                            IconButton(
                                                onClick = { viewModel.deleteTarget(target.subjectId) },
                                                modifier = Modifier.size(32.dp)
                                            ) {
                                                Icon(Icons.Outlined.DeleteOutline, contentDescription = "Hapus target", tint = palette.mutedText, modifier = Modifier.size(16.dp))
                                            }
                                        }
                                    }
                                    when {
                                        tier == TargetFeedbackTier.EXCEEDED && avg != null && inlineFeedback != null -> {
                                            Column(
                                                modifier = Modifier
                                                    .fillMaxWidth()
                                                    .clip(RoundedCornerShape(14.dp))
                                                    .background(Color(0xFFF7E59D))
                                                    .border(1.dp, Color(0xFFD4A017).copy(alpha = 0.4f), RoundedCornerShape(14.dp))
                                                    .clickable {
                                                        openTargetFeedback(target.subjectId, avg, target.targetScore, "Rata-rata ${sub.name}")
                                                    }
                                                    .padding(horizontal = 12.dp, vertical = 10.dp),
                                                verticalArrangement = Arrangement.spacedBy(3.dp)
                                            ) {
                                                Row(
                                                    verticalAlignment = Alignment.CenterVertically,
                                                    horizontalArrangement = Arrangement.spacedBy(5.dp)
                                                ) {
                                                    Icon(
                                                        imageVector = Icons.Outlined.AutoAwesome,
                                                        contentDescription = null,
                                                        tint = Color(0xFFA8780A),
                                                        modifier = Modifier.size(14.dp)
                                                    )
                                                    Text(
                                                        text = "Melampaui target! (+${formatScore(diffPoints ?: 0f)} poin)",
                                                        style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.ExtraBold),
                                                        color = Color(0xFF21352A)
                                                    )
                                                }
                                                Text(
                                                    text = inlineFeedback.message,
                                                    style = MaterialTheme.typography.bodySmall.copy(fontWeight = FontWeight.SemiBold),
                                                    color = Color(0xFF21352A).copy(alpha = 0.9f)
                                                )
                                            }
                                        }
                                        tier == TargetFeedbackTier.MET && avg != null && inlineFeedback != null -> {
                                            Column(
                                                modifier = Modifier
                                                    .fillMaxWidth()
                                                    .clip(RoundedCornerShape(14.dp))
                                                    .background(palette.matcha)
                                                    .clickable {
                                                        openTargetFeedback(target.subjectId, avg, target.targetScore, "Rata-rata ${sub.name}")
                                                    }
                                                    .padding(horizontal = 12.dp, vertical = 10.dp),
                                                verticalArrangement = Arrangement.spacedBy(3.dp)
                                            ) {
                                                Row(
                                                    verticalAlignment = Alignment.CenterVertically,
                                                    horizontalArrangement = Arrangement.spacedBy(5.dp)
                                                ) {
                                                    Icon(
                                                        imageVector = Icons.Outlined.AutoAwesome,
                                                        contentDescription = null,
                                                        tint = Color(0xFF2E593F),
                                                        modifier = Modifier.size(14.dp)
                                                    )
                                                    Text(
                                                        text = "Target tercapai!",
                                                        style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.ExtraBold),
                                                        color = Color(0xFF21352A)
                                                    )
                                                }
                                                Text(
                                                    text = inlineFeedback.message,
                                                    style = MaterialTheme.typography.bodySmall.copy(fontWeight = FontWeight.SemiBold),
                                                    color = Color(0xFF21352A).copy(alpha = 0.9f)
                                                )
                                            }
                                        }
                                        avg != null && inlineFeedback != null -> {
                                            Column(
                                                modifier = Modifier
                                                    .fillMaxWidth()
                                                    .clip(RoundedCornerShape(14.dp))
                                                    .background(palette.peach)
                                                    .clickable {
                                                        openTargetFeedback(target.subjectId, avg, target.targetScore, "Rata-rata ${sub.name}")
                                                    }
                                                    .padding(horizontal = 12.dp, vertical = 10.dp),
                                                verticalArrangement = Arrangement.spacedBy(3.dp)
                                            ) {
                                                Text(
                                                    text = if (upcomingCount > 0) {
                                                        "Penting! $upcomingCount ulangan berikutnya bantu capai target ${formatScore(target.targetScore)}"
                                                    } else {
                                                        "Kurang ${formatScore(-(diffPoints ?: 0f))} poin dari target ${formatScore(target.targetScore)}"
                                                    },
                                                    style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.ExtraBold),
                                                    color = Color(0xFF21352A)
                                                )
                                                Text(
                                                    text = inlineFeedback.message,
                                                    style = MaterialTheme.typography.bodySmall.copy(fontWeight = FontWeight.SemiBold),
                                                    color = Color(0xFF21352A).copy(alpha = 0.9f)
                                                )
                                            }
                                        }
                                        else -> {
                                            ClayTagBadge(
                                                text = if (upcomingCount > 0) {
                                                    "Penting! $upcomingCount ulangan berikutnya bantu capai target ${formatScore(target.targetScore)}"
                                                } else {
                                                    "Belum ada nilai · target ${formatScore(target.targetScore)}"
                                                },
                                                backgroundColor = palette.peach
                                            )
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

    if (showGradeDialog) {
        GradeFormDialog(
            subjects = state.subjects,
            initialSubjectId = editingGrade?.subjectId ?: prefillExam?.subjectId ?: activeSubjectId,
            existing = editingGrade,
            prefillExam = prefillExam,
            onDismiss = { showGradeDialog = false },
            onSave = { subjectId, examId, title, score, date ->
                viewModel.saveGrade(
                    existingId = editingGrade?.id,
                    subjectId = subjectId,
                    examId = examId,
                    title = title,
                    score = score,
                    date = date
                )
                selectedSubjectId = subjectId
                showGradeDialog = false
                val matchedTarget = state.targets.firstOrNull { it.subjectId == subjectId }
                if (matchedTarget != null) {
                    openTargetFeedback(subjectId, score, matchedTarget.targetScore, title)
                }
            }
        )
    }

    if (showTargetDialog) {
        TargetFormDialog(
            subjects = state.subjects,
            initialSubjectId = if (editingTargetSubjectId > 0L) editingTargetSubjectId else activeSubjectId,
            existingTargets = state.targets.associate { it.subjectId to it.targetScore },
            onDismiss = { showTargetDialog = false },
            onSave = { subjectId, score ->
                viewModel.saveTarget(subjectId, score)
                showTargetDialog = false
                val subGrades = state.grades.filter { it.subjectId == subjectId }
                if (subGrades.isNotEmpty()) {
                    val avg = subGrades.map { it.score }.average().toFloat()
                    val subName = subjectsById[subjectId]?.name ?: "mapel ini"
                    openTargetFeedback(subjectId, avg, score, "Rata-rata $subName")
                }
            }
        )
    }

    feedbackState?.let { current ->
        TargetFeedbackDialog(
            subject = subjectsById[current.subjectId],
            score = current.score,
            targetScore = current.targetScore,
            label = current.label,
            seed = current.seed,
            onShuffle = { feedbackState = current.copy(seed = current.seed + 1) },
            onDismiss = { feedbackState = null }
        )
    }

    pendingDeleteGrade?.let { grade ->
        ConfirmDeleteDialog(
            title = "Hapus nilai?",
            message = "Nilai \"${grade.title}\" (${formatScore(grade.score)}) akan dihapus.",
            onConfirm = { viewModel.deleteGrade(grade); pendingDeleteGrade = null },
            onDismiss = { pendingDeleteGrade = null }
        )
    }

    pendingDeleteReflection?.let { ref ->
        ConfirmDeleteDialog(
            title = "Hapus refleksi?",
            message = "Catatan refleksi minggu ${DateTimeUtils.formatShortDate(LocalDate.ofEpochDay(ref.weekStartEpochDay))} akan dihapus.",
            onConfirm = { viewModel.deleteReflection(ref.id); pendingDeleteReflection = null },
            onDismiss = { pendingDeleteReflection = null }
        )
    }
}

@Composable
private fun GradeTrendCanvas(
    grades: List<ExamGradeEntity>,
    targetScore: Float?,
    lineColor: Color,
    pointOkColor: Color,
    pointLowColor: Color,
    targetColor: Color,
    gridColor: Color,
    containerColor: Color
) {
    val scores = grades.map { it.score }
    val minVal = (minOf(scores.minOrNull() ?: 60f, targetScore ?: 60f, 60f) - 5f).coerceAtLeast(0f)
    val maxVal = (maxOf(scores.maxOrNull() ?: 95f, targetScore ?: 95f, 95f) + 5f).coerceAtMost(100f)
    val range = (maxVal - minVal).coerceAtLeast(10f)

    Box(
        modifier = Modifier
            .fillMaxWidth()
            .height(140.dp)
            .clip(RoundedCornerShape(18.dp))
            .background(containerColor)
            .padding(horizontal = 14.dp, vertical = 12.dp)
    ) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            val w = size.width
            val h = size.height
            fun yFor(score: Float): Float = ((maxVal - score) / range) * h
            fun xFor(idx: Int): Float = if (grades.size <= 1) w / 2f else (idx.toFloat() / (grades.size - 1)) * w

            listOf(minVal, (minVal + maxVal) / 2f, maxVal).forEach { tick ->
                val y = yFor(tick)
                drawLine(color = gridColor, start = Offset(0f, y), end = Offset(w, y), strokeWidth = 2f)
            }

            if (targetScore != null) {
                val ty = yFor(targetScore)
                drawLine(
                    color = targetColor,
                    start = Offset(0f, ty),
                    end = Offset(w, ty),
                    strokeWidth = 3f,
                    pathEffect = PathEffect.dashPathEffect(floatArrayOf(12f, 10f))
                )
            }

            if (grades.size >= 2) {
                val path = Path().apply {
                    grades.forEachIndexed { idx, g ->
                        val x = xFor(idx)
                        val y = yFor(g.score)
                        if (idx == 0) moveTo(x, y) else lineTo(x, y)
                    }
                }
                drawPath(
                    path = path,
                    color = lineColor,
                    style = Stroke(width = 6f, cap = StrokeCap.Round, join = StrokeJoin.Round)
                )
            }

            grades.forEachIndexed { idx, g ->
                val center = Offset(xFor(idx), yFor(g.score))
                val fill = if (targetScore != null && g.score < targetScore) pointLowColor else pointOkColor
                drawCircle(color = fill, radius = 10f, center = center)
                drawCircle(color = lineColor, radius = 10f, center = center, style = Stroke(width = 4f))
            }
        }
    }
}

@Composable
private fun GradeFormDialog(
    subjects: List<SubjectEntity>,
    initialSubjectId: Long,
    existing: ExamGradeEntity?,
    prefillExam: ExamEntity?,
    onDismiss: () -> Unit,
    onSave: (subjectId: Long, examId: Long?, title: String, score: Float, date: LocalDate) -> Unit
) {
    val palette = ClayThemeTokens.colors
    var subjectId by remember(initialSubjectId) { mutableLongStateOf(initialSubjectId) }
    var title by remember(existing, prefillExam) { mutableStateOf(existing?.title ?: prefillExam?.title ?: "") }
    var scoreText by remember(existing) { mutableStateOf(existing?.let { formatScore(it.score) } ?: "") }
    var date by remember(existing, prefillExam) {
        mutableStateOf(
            when {
                existing != null -> LocalDate.ofEpochDay(existing.dateEpochDay)
                prefillExam != null -> LocalDate.ofEpochDay(prefillExam.examDateEpochDay)
                else -> LocalDate.now()
            }
        )
    }
    var errorMsg by remember { mutableStateOf<String?>(null) }
    val openDatePicker = rememberDatePickerOpener(date) { date = it }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = palette.card,
        shape = RoundedCornerShape(28.dp),
        title = {
            Text(
                text = if (existing == null) "Catat Nilai Ulangan" else "Ubah Nilai",
                style = MaterialTheme.typography.headlineMedium,
                color = palette.text
            )
        },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    subjects.forEach { s ->
                        AgendaSegmentChip(
                            text = s.shortCode,
                            selected = subjectId == s.id,
                            onClick = { subjectId = s.id }
                        )
                    }
                }
                AgendaTextField(
                    value = title,
                    onValueChange = { title = it },
                    label = "Nama Ulangan",
                    placeholder = "Contoh: UH Trigonometri"
                )
                AgendaTextField(
                    value = scoreText,
                    onValueChange = { scoreText = it },
                    label = "Nilai (0–100)",
                    placeholder = "85"
                )
                AgendaPickerField(
                    label = "Tanggal",
                    valueText = DateTimeUtils.formatFullDate(date),
                    onClick = openDatePicker,
                    isTime = false
                )
                if (!errorMsg.isNullOrBlank()) {
                    Text(errorMsg ?: "", style = MaterialTheme.typography.bodySmall, color = palette.peach)
                }
            }
        },
        confirmButton = {
            ClayButton(
                onClick = {
                    val numeric = scoreText.replace(',', '.').toFloatOrNull()
                    when {
                        subjectId <= 0L -> errorMsg = "Pilih mata pelajaran."
                        title.isBlank() -> errorMsg = "Nama ulangan wajib diisi."
                        numeric == null || numeric !in 0f..100f -> errorMsg = "Nilai harus antara 0–100."
                        else -> onSave(subjectId, existing?.examId ?: prefillExam?.id, title, numeric, date)
                    }
                },
                color = palette.primaryGreen,
                contentColor = palette.onPrimaryGreen
            ) {
                Text("Simpan", style = MaterialTheme.typography.labelLarge)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Batal", color = palette.mutedText) }
        }
    )
}

@Composable
private fun TargetFormDialog(
    subjects: List<SubjectEntity>,
    initialSubjectId: Long,
    existingTargets: Map<Long, Float>,
    onDismiss: () -> Unit,
    onSave: (subjectId: Long, targetScore: Float) -> Unit
) {
    val palette = ClayThemeTokens.colors
    var subjectId by remember(initialSubjectId) { mutableLongStateOf(initialSubjectId) }
    var targetText by remember(subjectId) {
        mutableStateOf(existingTargets[subjectId]?.let { formatScore(it) } ?: "85")
    }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = palette.card,
        shape = RoundedCornerShape(28.dp),
        title = {
            Text("Atur Target Nilai", style = MaterialTheme.typography.headlineMedium, color = palette.text)
        },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    subjects.forEach { s ->
                        AgendaSegmentChip(
                            text = s.shortCode,
                            selected = subjectId == s.id,
                            onClick = { subjectId = s.id }
                        )
                    }
                }
                AgendaTextField(
                    value = targetText,
                    onValueChange = { targetText = it },
                    label = "Target Minimal (0–100)",
                    placeholder = "85"
                )
                if (!errorMsg.isNullOrBlank()) {
                    Text(errorMsg ?: "", style = MaterialTheme.typography.bodySmall, color = palette.peach)
                }
            }
        },
        confirmButton = {
            ClayButton(
                onClick = {
                    val numeric = targetText.replace(',', '.').toFloatOrNull()
                    when {
                        subjectId <= 0L -> errorMsg = "Pilih mata pelajaran."
                        numeric == null || numeric !in 0f..100f -> errorMsg = "Target harus antara 0–100."
                        else -> onSave(subjectId, numeric)
                    }
                },
                color = palette.peach,
                contentColor = palette.inkOnPastel
            ) {
                Text("Simpan", style = MaterialTheme.typography.labelLarge)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Batal", color = palette.mutedText) }
        }
    )
}

private data class TargetFeedbackModalState(
    val subjectId: Long,
    val score: Float,
    val targetScore: Float,
    val label: String,
    val seed: Int
)

private fun DrawScopeSparkle(
    drawScope: androidx.compose.ui.graphics.drawscope.DrawScope,
    center: Offset,
    radius: Float,
    color: Color
) {
    val inner = radius * 0.28f
    val path = Path().apply {
        moveTo(center.x, center.y - radius)
        quadraticTo(center.x + inner, center.y - inner, center.x + radius, center.y)
        quadraticTo(center.x + inner, center.y + inner, center.x, center.y + radius)
        quadraticTo(center.x - inner, center.y + inner, center.x - radius, center.y)
        quadraticTo(center.x - inner, center.y - inner, center.x, center.y - radius)
        close()
    }
    drawScope.drawPath(path, color = color)
}

@Composable
private fun TargetFeedbackDialog(
    subject: SubjectEntity?,
    score: Float,
    targetScore: Float,
    label: String,
    seed: Int,
    onShuffle: () -> Unit,
    onDismiss: () -> Unit
) {
    val feedback = remember(subject, score, targetScore, seed) {
        getTargetFeedback(subject = subject, score = score, targetScore = targetScore, variationSeed = seed)
    }
    val diff = score - targetScore
    val isExceeded = feedback.tier == TargetFeedbackTier.EXCEEDED
    val isMet = feedback.tier == TargetFeedbackTier.MET

    val surfaceColor = when {
        isExceeded -> Color(0xFFFBF0BD)
        isMet -> Color(0xFFD6ECDA)
        else -> Color(0xFFFBE5DC)
    }
    val borderColor = when {
        isExceeded -> Color(0xFFD4A017).copy(alpha = 0.55f)
        isMet -> Color(0xFF74A57F).copy(alpha = 0.45f)
        else -> Color(0xFFF4B9A8)
    }
    val badgeColor = when {
        isExceeded -> Color(0xFFD4A017)
        isMet -> Color(0xFF315F4A)
        else -> Color(0xFFC86040)
    }
    val badgeText = when {
        isExceeded -> "MELAMPAUI TARGET (+${formatScore(diff)} poin)"
        isMet -> "TARGET TERCAPAI!"
        else -> "Kurang ${formatScore(-diff)} poin lagi"
    }
    val closeLabel = when {
        isExceeded -> "Yay, mantap!"
        isMet -> "Terima kasih!"
        else -> "Siap, semangat!"
    }
    val inkColor = Color(0xFF21352A)

    Dialog(onDismissRequest = onDismiss) {
        Surface(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(30.dp),
            color = surfaceColor,
            border = BorderStroke(2.dp, borderColor),
            tonalElevation = 0.dp
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 20.dp, vertical = 20.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(104.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Canvas(modifier = Modifier.fillMaxSize()) {
                        val w = size.width
                        val h = size.height
                        if (feedback.tier == TargetFeedbackTier.BELOW) {
                            drawCircle(Color(0xFFF4B9A8).copy(alpha = 0.85f), radius = 10f, center = Offset(w * 0.18f, h * 0.30f))
                            drawCircle(Color(0xFFD9E8AD).copy(alpha = 0.90f), radius = 11f, center = Offset(w * 0.82f, h * 0.28f))
                            drawCircle(Color(0xFFB9DFC2).copy(alpha = 0.90f), radius = 8f, center = Offset(w * 0.28f, h * 0.72f))
                            drawCircle(Color(0xFFF4B9A8).copy(alpha = 0.80f), radius = 8f, center = Offset(w * 0.74f, h * 0.74f))
                            DrawScopeSparkle(this, Offset(w * 0.22f, h * 0.50f), 14f, Color(0xFFD4A017).copy(alpha = 0.6f))
                            DrawScopeSparkle(this, Offset(w * 0.78f, h * 0.48f), 14f, Color(0xFF91B99A).copy(alpha = 0.7f))
                        } else {
                            rotate(-28f, pivot = Offset(w * 0.12f, h * 0.22f)) {
                                drawRoundRect(Color(0xFFD4A017), Offset(w * 0.08f, h * 0.19f), Size(26f, 11f), CornerRadius(6f, 6f))
                            }
                            rotate(24f, pivot = Offset(w * 0.22f, h * 0.12f)) {
                                drawRoundRect(Color(0xFFF4B9A8), Offset(w * 0.19f, h * 0.10f), Size(22f, 10f), CornerRadius(5f, 5f))
                            }
                            rotate(35f, pivot = Offset(w * 0.14f, h * 0.56f)) {
                                drawRoundRect(Color(0xFFB9DFC2), Offset(w * 0.10f, h * 0.53f), Size(24f, 10f), CornerRadius(5f, 5f))
                            }
                            rotate(-18f, pivot = Offset(w * 0.10f, h * 0.82f)) {
                                drawRoundRect(Color(0xFFD9E8AD), Offset(w * 0.06f, h * 0.79f), Size(22f, 10f), CornerRadius(5f, 5f))
                            }
                            rotate(28f, pivot = Offset(w * 0.86f, h * 0.18f)) {
                                drawRoundRect(Color(0xFFD4A017), Offset(w * 0.82f, h * 0.15f), Size(26f, 11f), CornerRadius(6f, 6f))
                            }
                            rotate(-22f, pivot = Offset(w * 0.78f, h * 0.10f)) {
                                drawRoundRect(Color(0xFFF4B9A8), Offset(w * 0.75f, h * 0.08f), Size(22f, 10f), CornerRadius(5f, 5f))
                            }
                            rotate(-32f, pivot = Offset(w * 0.86f, h * 0.58f)) {
                                drawRoundRect(Color(0xFFB9DFC2), Offset(w * 0.82f, h * 0.55f), Size(24f, 10f), CornerRadius(5f, 5f))
                            }
                            rotate(18f, pivot = Offset(w * 0.90f, h * 0.82f)) {
                                drawRoundRect(Color(0xFFD9E8AD), Offset(w * 0.86f, h * 0.79f), Size(22f, 10f), CornerRadius(5f, 5f))
                            }
                            DrawScopeSparkle(this, Offset(w * 0.25f, h * 0.50f), 18f, Color(0xFFD4A017))
                            DrawScopeSparkle(this, Offset(w * 0.75f, h * 0.48f), 18f, Color(0xFFD4A017))
                            drawCircle(Color(0xFFD4A017), radius = 9f, center = Offset(w * 0.28f, h * 0.24f))
                            drawCircle(Color(0xFFD4A017), radius = 9f, center = Offset(w * 0.72f, h * 0.25f))
                            if (isExceeded) {
                                DrawScopeSparkle(this, Offset(w * 0.34f, h * 0.16f), 16f, Color(0xFFF4B9A8))
                                DrawScopeSparkle(this, Offset(w * 0.66f, h * 0.16f), 16f, Color(0xFFF4B9A8))
                                DrawScopeSparkle(this, Offset(w * 0.50f, h * 0.08f), 15f, Color(0xFFD4A017))
                                drawCircle(Color(0xFF315F4A).copy(alpha = 0.4f), radius = 8f, center = Offset(w * 0.32f, h * 0.72f))
                                drawCircle(Color(0xFF315F4A).copy(alpha = 0.4f), radius = 8f, center = Offset(w * 0.68f, h * 0.72f))
                                drawCircle(Color(0xFFF4B9A8), radius = 8f, center = Offset(w * 0.06f, h * 0.62f))
                                drawCircle(Color(0xFFF4B9A8), radius = 8f, center = Offset(w * 0.94f, h * 0.62f))
                            }
                        }
                    }
                    MimiCanvasMark(
                        modifier = Modifier.size(if (isExceeded) 82.dp else 72.dp),
                        happyPose = isMet || isExceeded
                    )
                }

                Row(
                    modifier = Modifier
                        .clip(CircleShape)
                        .background(badgeColor)
                        .padding(horizontal = 12.dp, vertical = 5.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    if (isExceeded || isMet) {
                        Icon(
                            imageVector = Icons.Outlined.AutoAwesome,
                            contentDescription = null,
                            tint = Color.White,
                            modifier = Modifier.size(14.dp)
                        )
                    }
                    Text(
                        text = badgeText,
                        style = MaterialTheme.typography.labelSmall.copy(
                            fontWeight = FontWeight.ExtraBold,
                            letterSpacing = 0.4.sp
                        ),
                        color = Color.White
                    )
                }

                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    Text(
                        text = feedback.headline,
                        style = MaterialTheme.typography.headlineSmall.copy(
                            fontFamily = AgendaTabTitleFamily,
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 21.sp,
                            lineHeight = 26.sp
                        ),
                        color = inkColor,
                        textAlign = TextAlign.Center
                    )
                    Text(
                        text = "${subject?.let { "${it.name} · " } ?: ""}$label · Nilai ${formatScore(score)} / Target ${formatScore(targetScore)}",
                        style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                        color = inkColor.copy(alpha = 0.75f),
                        textAlign = TextAlign.Center
                    )
                }

                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(20.dp))
                        .background(Color.White.copy(alpha = 0.65f))
                        .padding(horizontal = 16.dp, vertical = 14.dp)
                ) {
                    Text(
                        text = feedback.message,
                        style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.SemiBold),
                        color = inkColor,
                        textAlign = TextAlign.Center,
                        modifier = Modifier.fillMaxWidth()
                    )
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.Center,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    ClayButton(
                        onClick = onShuffle,
                        color = Color.White.copy(alpha = 0.85f),
                        contentColor = inkColor,
                        cornerRadius = 18.dp
                    ) {
                        Icon(Icons.Outlined.Refresh, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(4.dp))
                        Text("Ucapan lain", style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.Bold))
                    }
                    Spacer(modifier = Modifier.width(10.dp))
                    ClayButton(
                        onClick = onDismiss,
                        color = if (isExceeded) Color(0xFFD4A017) else Color(0xFF315F4A),
                        contentColor = Color.White,
                        cornerRadius = 18.dp
                    ) {
                        Text(closeLabel, style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.ExtraBold))
                    }
                }
            }
        }
    }
}
