package id.agenda.app.ui.screens.home

import androidx.compose.foundation.background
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
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.CalendarMonth
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material3.Icon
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
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.compose.ui.unit.sp
import id.agenda.app.core.DateTimeUtils
import id.agenda.app.ui.components.ClayButton
import id.agenda.app.ui.components.ClayCard
import id.agenda.app.ui.components.ClayCheckbox
import id.agenda.app.ui.components.ClayTagBadge
import id.agenda.app.ui.components.EmptyStateBlock
import id.agenda.app.ui.components.MimiHomeHeader
import id.agenda.app.ui.components.MimiPose
import id.agenda.app.ui.components.SectionOverline
import id.agenda.app.ui.theme.AgendaBrandFamily
import id.agenda.app.ui.theme.AgendaGreetingFamily
import id.agenda.app.ui.theme.ClayThemeTokens
import id.agenda.app.ui.theme.claySubjectColor
import java.time.LocalDate
import java.time.LocalTime
import java.util.Locale
import kotlinx.coroutines.delay

private val HOME_LOCALE = Locale("id", "ID")

private data class HomeGreeting(
    val title: String,
    val message: String
)

private val MORNING_GREETINGS = listOf(
    HomeGreeting("Selamat pagi", "Awali hari dengan tenang, langkah kecilmu sangat berarti."),
    HomeGreeting("Pagi yang cerah", "Semoga harimu berjalan lancar dan terasa ringan."),
    HomeGreeting("Hai, selamat pagi", "Jangan lupa sarapan ya. Tetap semangat belajar hari ini."),
    HomeGreeting("Selamat pagi", "Langkah kecil pagi ini akan sangat berarti nanti."),
    HomeGreeting("Semangat pagi", "Fokus satu hal dulu hari ini, kamu pasti bisa.")
)

private val AFTERNOON_GREETINGS = listOf(
    HomeGreeting("Selamat siang", "Sudah setengah jalan hari ini, jangan lupa minum air ya."),
    HomeGreeting("Hai, selamat siang", "Tetap semangat di kelas, istirahat sebentar kalau lelah."),
    HomeGreeting("Selamat siang", "Satu tugas selesai sudah jadi kemajuan yang bagus."),
    HomeGreeting("Semangat siang", "Tarik napas sebentar, lalu lanjutkan pelan-pelan."),
    HomeGreeting("Selamat siang", "Kamu sudah melewati banyak hal pagi ini, tetap tenang ya.")
)

private val EVENING_GREETINGS = listOf(
    HomeGreeting("Selamat sore", "Terima kasih sudah berjuang dengan baik hari ini."),
    HomeGreeting("Hai, selamat sore", "Saatnya merapikan sisa tugas pelan-pelan tanpa terburu-buru."),
    HomeGreeting("Selamat sore", "Jangan lupa luangkan waktu sejenak untuk melepas penat."),
    HomeGreeting("Sore yang tenang", "Yang sudah kamu kerjakan hari ini sudah sangat berarti."),
    HomeGreeting("Selamat sore", "Sedikit lagi menuju waktu istirahat, tetap jaga energi ya.")
)

private val NIGHT_GREETINGS = listOf(
    HomeGreeting("Selamat malam", "Kamu hebat sudah melewati hari ini. Semangat untuk esok, sekarang waktunya istirahat."),
    HomeGreeting("Malam yang tenang", "Hari ini mungkin melelahkan, tapi usahamu sangat berarti. Istirahatlah dengan nyaman."),
    HomeGreeting("Selamat malam", "Terima kasih sudah berjuang hari ini. Esok pasti lebih baik, yuk tidur lebih tenang."),
    HomeGreeting("Hai, selamat malam", "Kamu sudah melakukan yang terbaik. Simpan energimu untuk esok, selamat beristirahat."),
    HomeGreeting("Selamat malam", "Tutup hari ini dengan rasa bangga. Tetap semangat ya, tidur yang nyenyak malam ini.")
)

private fun resolveHomeGreeting(hour: Int, epochDay: Long): HomeGreeting {
    val (list, periodSlot) = when (hour) {
        in 4..10 -> MORNING_GREETINGS to 0L
        in 11..14 -> AFTERNOON_GREETINGS to 1L
        in 15..17 -> EVENING_GREETINGS to 2L
        else -> NIGHT_GREETINGS to 3L
    }
    // Berganti otomatis setiap pergantian waktu (pagi -> siang -> sore -> malam -> pagi).
    val safeDay = if (hour in 0..3) epochDay - 1L else epochDay
    val index = (((safeDay * 4L) + periodSlot) % list.size.toLong())
        .let { if (it < 0L) it + list.size.toLong() else it }
        .toInt()
    return list[index]
}

@Composable
fun HomeScreen(
    viewModel: HomeViewModel,
    onOpenCalendar: () -> Unit,
    onOpenSettings: () -> Unit,
    onNavigateToTasks: () -> Unit,
    onNavigateToExams: () -> Unit,
    modifier: Modifier = Modifier
) {
    val state by viewModel.uiState.collectAsStateWithLifecycle()
    val palette = ClayThemeTokens.colors
    val lifecycleOwner = LocalLifecycleOwner.current
    var currentHour by remember { mutableStateOf(LocalTime.now().hour) }
    var currentEpochDay by remember { mutableStateOf(LocalDate.now().toEpochDay()) }

    fun syncClock() {
        val nowTime = LocalTime.now()
        val nowDate = LocalDate.now()
        if (nowTime.hour != currentHour) {
            currentHour = nowTime.hour
        }
        if (nowDate.toEpochDay() != currentEpochDay) {
            currentEpochDay = nowDate.toEpochDay()
        }
    }

    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) {
                syncClock()
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }

    LaunchedEffect(Unit) {
        while (true) {
            delay(30_000L)
            syncClock()
        }
    }

    val todayDate = remember(currentEpochDay) { LocalDate.ofEpochDay(currentEpochDay) }
    val greeting = remember(currentHour, currentEpochDay) {
        resolveHomeGreeting(currentHour, currentEpochDay)
    }

    LazyColumn(
        modifier = modifier
            .fillMaxSize()
            .background(palette.background),
        contentPadding = PaddingValues(start = 18.dp, end = 18.dp, top = 16.dp, bottom = 108.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // Header Beranda: Mimi + sapaan singkat + tombol Pengaturan
        item {
            Column(
                modifier = Modifier.fillMaxWidth(),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.End
                ) {
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        val topIconBg = if (palette.isDark) Color(0xFF29384A) else Color(0xFFDCE9D8)
                        val calendarIconColor = if (palette.isDark) Color(0xFFE7C36B) else Color(0xFF806126)
                        val settingsIconColor = if (palette.isDark) Color(0xFFF0B99B) else Color(0xFFA45F42)
                        ClayButton(
                            onClick = onOpenCalendar,
                            color = topIconBg,
                            contentColor = calendarIconColor,
                            cornerRadius = 20.dp
                        ) {
                            Icon(
                                imageVector = Icons.Outlined.CalendarMonth,
                                contentDescription = "Kalender",
                                tint = calendarIconColor,
                                modifier = Modifier.size(20.dp)
                            )
                        }
                        ClayButton(
                            onClick = onOpenSettings,
                            color = topIconBg,
                            contentColor = settingsIconColor,
                            cornerRadius = 20.dp
                        ) {
                            Icon(
                                imageVector = Icons.Outlined.Settings,
                                contentDescription = "Pengaturan",
                                tint = settingsIconColor,
                                modifier = Modifier.size(20.dp)
                            )
                        }
                    }
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        MimiHomeHeader(
                            size = 58.dp,
                            pose = if (state.upcomingItems.isEmpty()) MimiPose.HAPPY else MimiPose.DEFAULT
                        )
                        Spacer(modifier = Modifier.height(3.dp))
                        Text(
                            text = "AGENDA",
                            style = MaterialTheme.typography.labelSmall.copy(
                                fontFamily = AgendaBrandFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 11.5.sp,
                                lineHeight = 14.sp,
                                letterSpacing = 1.8.sp
                            ),
                            color = palette.text
                        )
                    }
                    Spacer(modifier = Modifier.width(12.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = greeting.title,
                            style = MaterialTheme.typography.headlineMedium.copy(
                                fontFamily = AgendaGreetingFamily,
                                fontWeight = FontWeight.SemiBold,
                                fontSize = 23.sp,
                                lineHeight = 28.sp
                            ),
                            color = palette.text
                        )
                        Text(
                            text = greeting.message,
                            style = MaterialTheme.typography.bodySmall,
                            color = palette.text.copy(alpha = 0.85f)
                        )
                        Spacer(modifier = Modifier.height(2.dp))
                        Text(
                            text = "${DateTimeUtils.formatDayName(todayDate)}, ${DateTimeUtils.formatFullDate(todayDate)}",
                            style = MaterialTheme.typography.bodySmall,
                            color = palette.mutedText
                        )
                    }
                }
            }
        }

        // Satu kartu hitung mundur besar selebar layar
        item {
            val highlight = state.nearestHighlight
            if (highlight != null) {
                val cardColor = if (highlight.isExam || highlight.daysRemaining <= 1L) {
                    palette.peach
                } else {
                    palette.primaryGreen
                }
                val contentColor = if (highlight.isExam || highlight.daysRemaining <= 1L) {
                    palette.inkOnPastel
                } else {
                    palette.onPrimaryGreen
                }
                val bigNumber = when {
                    highlight.daysRemaining < 0L -> "-${-highlight.daysRemaining}"
                    highlight.daysRemaining == 0L -> "0"
                    else -> String.format(HOME_LOCALE, "%d", highlight.daysRemaining)
                }
                val unitLabel = when {
                    highlight.daysRemaining < 0L -> "hari terlambat"
                    highlight.daysRemaining == 0L -> "hari ini"
                    highlight.daysRemaining == 1L -> "hari lagi (besok)"
                    else -> "hari lagi"
                }

                ClayCard(
                    modifier = Modifier.fillMaxWidth(),
                    color = cardColor,
                    cornerRadius = 32.dp,
                    elevation = 10.dp,
                    onClick = {
                        if (highlight.isExam) onNavigateToExams() else onNavigateToTasks()
                    }
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 24.dp, vertical = 22.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = if (highlight.isExam) "Ulangan terdekat" else "Tenggat terdekat",
                                style = MaterialTheme.typography.labelMedium,
                                color = contentColor.copy(alpha = 0.85f)
                            )
                            Spacer(modifier = Modifier.height(6.dp))
                            Text(
                                text = highlight.title,
                                style = MaterialTheme.typography.headlineSmall,
                                color = contentColor,
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis
                            )
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                text = highlight.subtitle,
                                style = MaterialTheme.typography.bodySmall,
                                color = contentColor.copy(alpha = 0.85f),
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                        Spacer(modifier = Modifier.width(16.dp))
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Text(
                                text = bigNumber,
                                style = MaterialTheme.typography.displayLarge,
                                color = contentColor
                            )
                            Text(
                                text = unitLabel,
                                style = MaterialTheme.typography.labelSmall,
                                color = contentColor.copy(alpha = 0.9f)
                            )
                        }
                    }
                }
            } else {
                ClayCard(
                    modifier = Modifier.fillMaxWidth(),
                    color = palette.primaryGreen,
                    cornerRadius = 32.dp,
                    elevation = 10.dp,
                    onClick = onNavigateToTasks
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 24.dp, vertical = 24.dp)
                    ) {
                        Text(
                            text = "Agenda minggu ini",
                            style = MaterialTheme.typography.labelMedium,
                            color = palette.onPrimaryGreen.copy(alpha = 0.85f)
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = "Belum ada tenggat mendesak",
                            style = MaterialTheme.typography.headlineSmall,
                            color = palette.onPrimaryGreen
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = "Ketuk untuk menambah tugas baru.",
                            style = MaterialTheme.typography.bodySmall,
                            color = palette.onPrimaryGreen.copy(alpha = 0.85f)
                        )
                    }
                }
            }
        }

        // Dua kotak kecil bergaya Bento: Tugas & Ulangan minggu ini
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                ClayCard(
                    modifier = Modifier.weight(1f),
                    color = palette.matcha,
                    cornerRadius = 26.dp,
                    elevation = 7.dp,
                    onClick = onNavigateToTasks
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 18.dp, vertical = 18.dp)
                    ) {
                        Text(
                            text = "Tugas minggu ini",
                            style = MaterialTheme.typography.labelMedium,
                            color = palette.inkOnPastel.copy(alpha = 0.85f)
                        )
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            text = "${state.tasksThisWeekCount}",
                            style = MaterialTheme.typography.displayMedium,
                            color = palette.inkOnPastel
                        )
                        Text(
                            text = "${state.completedTasksTodayCount} sudah selesai",
                            style = MaterialTheme.typography.bodySmall,
                            color = palette.inkOnPastel.copy(alpha = 0.8f)
                        )
                    }
                }

                ClayCard(
                    modifier = Modifier.weight(1f),
                    color = palette.yellow,
                    cornerRadius = 26.dp,
                    elevation = 7.dp,
                    onClick = onNavigateToExams
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 18.dp, vertical = 18.dp)
                    ) {
                        Text(
                            text = "Ulangan minggu ini",
                            style = MaterialTheme.typography.labelMedium,
                            color = palette.inkOnPastel.copy(alpha = 0.85f)
                        )
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            text = "${state.examsThisWeekCount}",
                            style = MaterialTheme.typography.displayMedium,
                            color = palette.inkOnPastel
                        )
                        Text(
                            text = "Siapkan sejak H-14",
                            style = MaterialTheme.typography.bodySmall,
                            color = palette.inkOnPastel.copy(alpha = 0.8f)
                        )
                    }
                }
            }
        }

        // Daftar tenggat terdekat
        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = 6.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                SectionOverline(text = "Tenggat terdekat")
                SectionOverline(text = "${state.upcomingItems.size} agenda")
            }
        }

        if (state.upcomingItems.isEmpty()) {
            item {
                EmptyStateBlock(
                    message = "Belum ada tugas. Waktunya santai sebentar!",
                    detail = "Tambahkan PR atau ulangan supaya Mimi bisa mengingatkanmu.",
                    actionLabel = "Tambah PR",
                    onActionClick = onNavigateToTasks
                )
            }
        } else {
            items(
                items = state.upcomingItems,
                key = { item ->
                    when (item) {
                        is HomeAgendaItem.TaskItem -> "task_${item.data.task.id}"
                        is HomeAgendaItem.ExamItem -> "exam_${item.data.exam.id}"
                    }
                }
            ) { item ->
                val isExam = item is HomeAgendaItem.ExamItem
                val daysRemaining = DateTimeUtils.daysUntil(item.epochDay, todayDate)
                val badgeBg = if (isExam) {
                    palette.peach
                } else {
                    when (item) {
                        is HomeAgendaItem.TaskItem -> claySubjectColor(item.data.subject.id)
                        is HomeAgendaItem.ExamItem -> palette.peach
                    }
                }
                val badgeText = when (item) {
                    is HomeAgendaItem.TaskItem -> item.data.subject.shortCode
                    is HomeAgendaItem.ExamItem -> "ULG · ${item.data.subject.shortCode}"
                }
                val title = when (item) {
                    is HomeAgendaItem.TaskItem -> item.data.task.title
                    is HomeAgendaItem.ExamItem -> item.data.exam.title
                }
                val dateLabel = when (item) {
                    is HomeAgendaItem.TaskItem -> {
                        "${DateTimeUtils.countdownLabel(daysRemaining)} · ${DateTimeUtils.formatEpochMillisDateTime(item.data.task.dueAtMillis)}"
                    }
                    is HomeAgendaItem.ExamItem -> {
                        val d = LocalDate.ofEpochDay(item.data.exam.examDateEpochDay)
                        "${DateTimeUtils.countdownLabel(daysRemaining)} · ${DateTimeUtils.formatShortDate(d)}, ${DateTimeUtils.formatMinutesOfDay(item.data.exam.examTimeMinutes)}"
                    }
                }
                val isChecked = when (item) {
                    is HomeAgendaItem.TaskItem -> item.data.task.isCompleted
                    is HomeAgendaItem.ExamItem -> item.data.exam.isCompleted
                }

                ClayCard(
                    modifier = Modifier.fillMaxWidth(),
                    color = palette.card,
                    cornerRadius = 26.dp,
                    elevation = 6.dp,
                    onClick = {
                        if (isExam) onNavigateToExams() else onNavigateToTasks()
                    }
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(start = 16.dp, end = 6.dp, top = 14.dp, bottom = 14.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            ClayTagBadge(text = badgeText, backgroundColor = badgeBg)
                            Spacer(modifier = Modifier.height(8.dp))
                            Text(
                                text = title,
                                style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                                color = palette.text,
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis
                            )
                            Spacer(modifier = Modifier.height(3.dp))
                            Text(
                                text = dateLabel,
                                style = MaterialTheme.typography.bodySmall,
                                color = if (isExam || daysRemaining <= 1L) {
                                    if (palette.isDark) palette.peach else MaterialTheme.colorScheme.primary
                                } else {
                                    palette.mutedText
                                }
                            )
                        }
                        ClayCheckbox(
                            checked = isChecked,
                            checkedColor = if (isExam) palette.peach else palette.matcha,
                            onCheckedChange = { checked ->
                                when (item) {
                                    is HomeAgendaItem.TaskItem -> viewModel.toggleTaskCompleted(item.data, checked)
                                    is HomeAgendaItem.ExamItem -> viewModel.markExamCompleted(item.data, checked)
                                }
                            }
                        )
                    }
                }
            }
        }
    }
}
