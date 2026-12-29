package id.agenda.app.ui.screens.home

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import id.agenda.app.core.DateTimeUtils
import id.agenda.app.data.local.relation.ExamWithDetails
import id.agenda.app.data.local.relation.TaskWithSubject
import id.agenda.app.data.repository.ExamRepository
import id.agenda.app.data.repository.SettingRepository
import id.agenda.app.data.repository.TaskRepository
import id.agenda.app.reminder.ReminderScheduler
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.time.LocalDate

sealed interface HomeAgendaItem {
    val sortMillis: Long
    val epochDay: Long
    val isUrgent: Boolean

    data class TaskItem(val data: TaskWithSubject) : HomeAgendaItem {
        override val sortMillis: Long get() = data.task.dueAtMillis
        override val epochDay: Long get() = data.task.dueDateEpochDay
        override val isUrgent: Boolean
            get() = DateTimeUtils.daysUntil(data.task.dueDateEpochDay) <= 1L
    }

    data class ExamItem(val data: ExamWithDetails) : HomeAgendaItem {
        override val sortMillis: Long get() = data.exam.examAtMillis
        override val epochDay: Long get() = data.exam.examDateEpochDay
        override val isUrgent: Boolean get() = true
    }
}

data class NearestHighlight(
    val daysRemaining: Long,
    val title: String,
    val subtitle: String,
    val isExam: Boolean
)

data class HomeUiState(
    val today: LocalDate = LocalDate.now(),
    val tasksThisWeekCount: Int = 0,
    val examsThisWeekCount: Int = 0,
    val nearestHighlight: NearestHighlight? = null,
    val upcomingItems: List<HomeAgendaItem> = emptyList(),
    val completedTasksTodayCount: Int = 0
)

class HomeViewModel(
    private val taskRepository: TaskRepository,
    private val examRepository: ExamRepository,
    private val settingRepository: SettingRepository,
    private val reminderScheduler: ReminderScheduler
) : ViewModel() {

    private val todayFlow = flow {
        while (true) {
            emit(LocalDate.now())
            delay(30_000L)
        }
    }.distinctUntilChanged()

    val uiState: StateFlow<HomeUiState> = combine(
        taskRepository.observeAllWithSubject(),
        examRepository.observeAllWithDetails(),
        todayFlow
    ) { allTasks, allExams, today ->
        val startOfWeekEpoch = today.toEpochDay()
        val endOfWeekEpoch = today.plusDays(6).toEpochDay()

        val pendingTasks = allTasks.filter { !it.task.isCompleted }
        val pendingExams = allExams.filter { !it.exam.isCompleted }

        val tasksThisWeek = pendingTasks.count {
            it.task.dueDateEpochDay in startOfWeekEpoch..endOfWeekEpoch
        }
        val examsThisWeek = pendingExams.count {
            it.exam.examDateEpochDay in startOfWeekEpoch..endOfWeekEpoch
        }

        val combinedItems = buildList {
            pendingTasks.forEach { add(HomeAgendaItem.TaskItem(it)) }
            pendingExams.forEach { add(HomeAgendaItem.ExamItem(it)) }
        }.sortedBy { it.sortMillis }

        val nearest = combinedItems.firstOrNull()?.let { item ->
            val daysRemaining = DateTimeUtils.daysUntil(item.epochDay, today)
            when (item) {
                is HomeAgendaItem.TaskItem -> NearestHighlight(
                    daysRemaining = daysRemaining,
                    title = item.data.task.title,
                    subtitle = "${item.data.subject.name} · ${DateTimeUtils.formatEpochMillisDateTime(item.data.task.dueAtMillis)}",
                    isExam = false
                )
                is HomeAgendaItem.ExamItem -> NearestHighlight(
                    daysRemaining = daysRemaining,
                    title = item.data.exam.title,
                    subtitle = "${item.data.subject.name} · ${DateTimeUtils.formatShortDate(LocalDate.ofEpochDay(item.data.exam.examDateEpochDay))}",
                    isExam = true
                )
            }
        }

        val completedCount = allTasks.count { it.task.isCompleted }

        HomeUiState(
            today = today,
            tasksThisWeekCount = tasksThisWeek,
            examsThisWeekCount = examsThisWeek,
            nearestHighlight = nearest,
            upcomingItems = combinedItems.take(12),
            completedTasksTodayCount = completedCount
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = HomeUiState()
    )

    fun toggleTaskCompleted(item: TaskWithSubject, completed: Boolean) {
        viewModelScope.launch {
            taskRepository.toggleCompleted(item.task.id, completed)
            if (completed) {
                reminderScheduler.cancelTaskReminder(item.task.id)
            } else {
                reminderScheduler.scheduleTaskReminder(
                    task = item.task.copy(isCompleted = false),
                    subjectName = item.subject.name
                )
            }
        }
    }

    fun markExamCompleted(item: ExamWithDetails, completed: Boolean) {
        viewModelScope.launch {
            val updated = item.exam.copy(
                isCompleted = completed,
                updatedAt = System.currentTimeMillis()
            )
            examRepository.updateExam(updated)
            if (completed) {
                reminderScheduler.cancelExamReminders(updated.id)
            } else {
                val setting = settingRepository.getSettingOnce()
                reminderScheduler.scheduleExamReminders(
                    exam = updated,
                    subjectName = item.subject.name,
                    reminderHour = setting.defaultExamReminderHour,
                    reminderMinute = setting.defaultExamReminderMinute
                )
            }
        }
    }

    class Factory(
        private val taskRepository: TaskRepository,
        private val examRepository: ExamRepository,
        private val settingRepository: SettingRepository,
        private val reminderScheduler: ReminderScheduler
    ) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            if (modelClass.isAssignableFrom(HomeViewModel::class.java)) {
                return HomeViewModel(
                    taskRepository = taskRepository,
                    examRepository = examRepository,
                    settingRepository = settingRepository,
                    reminderScheduler = reminderScheduler
                ) as T
            }
            throw IllegalArgumentException("Unknown ViewModel class: ${modelClass.name}")
        }
    }
}
