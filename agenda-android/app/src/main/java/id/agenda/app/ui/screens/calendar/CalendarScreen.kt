package id.agenda.app.ui.screens.calendar

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.outlined.ChevronLeft
import androidx.compose.material.icons.outlined.ChevronRight
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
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
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import id.agenda.app.core.DateTimeUtils
import id.agenda.app.ui.components.ClayButton
import id.agenda.app.ui.components.ClayCard
import id.agenda.app.ui.components.ClayTagBadge
import id.agenda.app.ui.components.EmptyStateBlock
import id.agenda.app.ui.components.SectionOverline
import id.agenda.app.ui.components.drawClaySurface
import id.agenda.app.ui.theme.ClayThemeTokens
import java.time.LocalDate
import java.time.YearMonth

private val WEEKDAY_HEADERS = listOf("Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min")

@Composable
fun CalendarScreen(
    viewModel: CalendarViewModel,
    onBack: () -> Unit,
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

    val cells = remember(state.displayedMonth) { buildMonthCells(state.displayedMonth) }

    LazyColumn(
        modifier = modifier
            .fillMaxSize()
            .background(palette.background),
        contentPadding = PaddingValues(start = 18.dp, end = 18.dp, top = 16.dp, bottom = 36.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    ClayButton(
                        onClick = onBack,
                        color = palette.card,
                        contentColor = palette.text,
                        cornerRadius = 20.dp
                    ) {
                        Icon(
                            imageVector = Icons.AutoMirrored.Outlined.ArrowBack,
                            contentDescription = "Kembali",
                            modifier = Modifier.size(20.dp)
                        )
                    }
                    Column {
                        SectionOverline(text = "Kalender")
                        Text(
                            text = DateTimeUtils.formatMonthYear(state.displayedMonth),
                            style = MaterialTheme.typography.headlineLarge,
                            color = palette.text
                        )
                    }
                }
                ClayButton(
                    onClick = viewModel::jumpToToday,
                    color = palette.matcha,
                    contentColor = palette.inkOnPastel,
                    cornerRadius = 22.dp
                ) {
                    Text(text = "Hari ini", style = MaterialTheme.typography.labelMedium)
                }
            }
        }

        // Kartu kalender clay empuk
        item {
            ClayCard(
                modifier = Modifier.fillMaxWidth(),
                color = palette.card,
                cornerRadius = 28.dp,
                elevation = 8.dp
            ) {
                Column(modifier = Modifier.padding(14.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        IconButton(onClick = viewModel::previousMonth) {
                            Icon(Icons.Outlined.ChevronLeft, contentDescription = "Bulan lalu", tint = palette.text)
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                                Box(Modifier.size(8.dp).background(palette.matcha, CircleShape))
                                Text("Tugas", style = MaterialTheme.typography.labelSmall, color = palette.mutedText)
                            }
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                                Box(Modifier.size(8.dp).background(palette.peach, CircleShape))
                                Text("Ulangan", style = MaterialTheme.typography.labelSmall, color = palette.mutedText)
                            }
                        }
                        IconButton(onClick = viewModel::nextMonth) {
                            Icon(Icons.Outlined.ChevronRight, contentDescription = "Bulan depan", tint = palette.text)
                        }
                    }

                    Row(modifier = Modifier.fillMaxWidth().padding(vertical = 6.dp)) {
                        WEEKDAY_HEADERS.forEach { d ->
                            Text(
                                text = d,
                                style = MaterialTheme.typography.labelSmall,
                                color = palette.mutedText,
                                textAlign = TextAlign.Center,
                                modifier = Modifier.weight(1f)
                            )
                        }
                    }

                    cells.chunked(7).forEach { week ->
                        Row(modifier = Modifier.fillMaxWidth()) {
                            week.forEach { date ->
                                if (date == null) {
                                    Box(modifier = Modifier.weight(1f).height(48.dp))
                                } else {
                                    val epochDay = date.toEpochDay()
                                    val hasTask = epochDay in state.taskEpochDays
                                    val hasExam = epochDay in state.examEpochDays
                                    val isSelected = date == state.selectedDate
                                    val isToday = date == today

                                    Column(
                                        modifier = Modifier
                                            .weight(1f)
                                            .height(48.dp)
                                            .padding(2.dp)
                                            .then(
                                                if (isSelected) {
                                                    Modifier.drawBehind {
                                                        drawClaySurface(
                                                            baseColor = palette.primaryGreen,
                                                            outerShadowColor = palette.primaryGreen,
                                                            innerHighlightColor = Color(0xFF79B38F),
                                                            innerShadowColor = Color(0xFF214A31),
                                                            cornerRadiusDp = 16.dp,
                                                            shadowElevationDp = 3.dp,
                                                            isDark = palette.isDark
                                                        )
                                                    }
                                                } else if (isToday) {
                                                    Modifier.background(palette.yellow, RoundedCornerShape(16.dp))
                                                } else {
                                                    Modifier
                                                }
                                            )
                                            .clip(RoundedCornerShape(16.dp))
                                            .clickable { viewModel.selectDate(date) },
                                        horizontalAlignment = Alignment.CenterHorizontally,
                                        verticalArrangement = Arrangement.Center
                                    ) {
                                        Text(
                                            text = date.dayOfMonth.toString(),
                                            style = MaterialTheme.typography.bodyMedium.copy(
                                                fontWeight = if (isSelected || isToday) FontWeight.Bold else FontWeight.Medium
                                            ),
                                            color = when {
                                                isSelected -> palette.onPrimaryGreen
                                                isToday -> palette.inkOnPastel
                                                else -> palette.text
                                            }
                                        )
                                        Row(
                                            modifier = Modifier.height(7.dp),
                                            horizontalArrangement = Arrangement.spacedBy(3.dp),
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            if (hasTask) Box(Modifier.size(6.dp).background(palette.matcha, CircleShape))
                                            if (hasExam) Box(Modifier.size(6.dp).background(palette.peach, CircleShape))
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        item {
            SectionOverline(
                text = "${DateTimeUtils.formatDayName(state.selectedDate)}, ${DateTimeUtils.formatFullDate(state.selectedDate)}"
            )
        }

        val hasAny = state.selectedDayExams.isNotEmpty() ||
            state.selectedDayTasks.isNotEmpty() ||
            state.selectedDaySchedules.isNotEmpty()

        if (!hasAny) {
            item {
                EmptyStateBlock(
                    message = "Belum ada agenda pada tanggal ini.",
                    detail = "Pilih tanggal lain yang memiliki penanda matcha atau persik."
                )
            }
        } else {
            state.selectedDayExams.forEach { examItem ->
                item(key = "cal_exam_${examItem.exam.id}") {
                    ClayCard(
                        modifier = Modifier.fillMaxWidth(),
                        color = palette.card,
                        cornerRadius = 24.dp,
                        elevation = 5.dp
                    ) {
                        Row(
                            modifier = Modifier.padding(16.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            ClayTagBadge("ULG", palette.peach)
                            Spacer(modifier = Modifier.width(12.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = examItem.exam.title,
                                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                                    color = palette.text,
                                    textDecoration = if (examItem.exam.isCompleted) TextDecoration.LineThrough else TextDecoration.None
                                )
                                Text(
                                    text = "${examItem.subject.name} · ${DateTimeUtils.formatMinutesOfDay(examItem.exam.examTimeMinutes)}",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = palette.mutedText
                                )
                            }
                        }
                    }
                }
            }

            state.selectedDayTasks.forEach { taskItem ->
                item(key = "cal_task_${taskItem.task.id}") {
                    ClayCard(
                        modifier = Modifier.fillMaxWidth(),
                        color = palette.card,
                        cornerRadius = 24.dp,
                        elevation = 5.dp
                    ) {
                        Row(
                            modifier = Modifier.padding(16.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            ClayTagBadge(taskItem.subject.shortCode, palette.matcha)
                            Spacer(modifier = Modifier.width(12.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = taskItem.task.title,
                                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                                    color = if (taskItem.task.isCompleted) palette.mutedText else palette.text,
                                    textDecoration = if (taskItem.task.isCompleted) TextDecoration.LineThrough else TextDecoration.None
                                )
                                Text(
                                    text = "${taskItem.subject.name} · ${DateTimeUtils.formatMinutesOfDay(taskItem.task.dueTimeMinutes)}",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = palette.mutedText
                                )
                            }
                        }
                    }
                }
            }

            state.selectedDaySchedules.forEach { sch ->
                item(key = "cal_sch_${sch.scheduleItem.id}") {
                    ClayCard(
                        modifier = Modifier.fillMaxWidth(),
                        color = palette.card,
                        cornerRadius = 24.dp,
                        elevation = 4.dp
                    ) {
                        Row(
                            modifier = Modifier.padding(16.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            ClayTagBadge(
                                text = DateTimeUtils.formatMinutesOfDay(sch.scheduleItem.startMinutes),
                                backgroundColor = palette.yellow
                            )
                            Spacer(modifier = Modifier.width(12.dp))
                            Column {
                                Text(
                                    text = sch.subject.name,
                                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                                    color = palette.text
                                )
                                Text(
                                    text = sch.scheduleItem.room.ifBlank { "Jadwal kelas" },
                                    style = MaterialTheme.typography.bodySmall,
                                    color = palette.mutedText
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

private fun buildMonthCells(month: YearMonth): List<LocalDate?> {
    val leadingBlanks = month.atDay(1).dayOfWeek.value - 1
    val cells = mutableListOf<LocalDate?>()
    repeat(leadingBlanks) { cells.add(null) }
    for (day in 1..month.lengthOfMonth()) cells.add(month.atDay(day))
    while (cells.size % 7 != 0) cells.add(null)
    return cells
}
