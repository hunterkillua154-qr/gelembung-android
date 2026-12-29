package id.agenda.app.ui.screens.calendar

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import id.agenda.app.data.local.relation.ExamWithDetails
import id.agenda.app.data.local.relation.ScheduleItemWithSubject
import id.agenda.app.data.local.relation.TaskWithSubject
import id.agenda.app.data.repository.ExamRepository
import id.agenda.app.data.repository.ScheduleRepository
import id.agenda.app.data.repository.TaskRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import java.time.LocalDate
import java.time.YearMonth

data class CalendarUiState(
    val displayedMonth: YearMonth = YearMonth.now(),
    val selectedDate: LocalDate = LocalDate.now(),
    val taskEpochDays: Set<Long> = emptySet(),
    val examEpochDays: Set<Long> = emptySet(),
    val selectedDayTasks: List<TaskWithSubject> = emptyList(),
    val selectedDayExams: List<ExamWithDetails> = emptyList(),
    val selectedDaySchedules: List<ScheduleItemWithSubject> = emptyList()
)

class CalendarViewModel(
    taskRepository: TaskRepository,
    examRepository: ExamRepository,
    scheduleRepository: ScheduleRepository
) : ViewModel() {

    private val displayedMonthFlow = MutableStateFlow(YearMonth.now())
    private val selectedDateFlow = MutableStateFlow(LocalDate.now())

    val uiState: StateFlow<CalendarUiState> = combine(
        displayedMonthFlow,
        selectedDateFlow,
        taskRepository.observeAllWithSubject(),
        examRepository.observeAllWithDetails(),
        scheduleRepository.observeAllWithSubject()
    ) { month, selectedDate, allTasks, allExams, allSchedules ->
        val startEpochDay = month.atDay(1).toEpochDay()
        val endEpochDay = month.atEndOfMonth().toEpochDay()
        val selectedEpochDay = selectedDate.toEpochDay()
        val selectedDayOfWeek = selectedDate.dayOfWeek.value

        val taskDays = allTasks
            .filter { !it.task.isCompleted && it.task.dueDateEpochDay in startEpochDay..endEpochDay }
            .map { it.task.dueDateEpochDay }
            .toSet()

        val examDays = allExams
            .filter { !it.exam.isCompleted && it.exam.examDateEpochDay in startEpochDay..endEpochDay }
            .map { it.exam.examDateEpochDay }
            .toSet()

        val dayTasks = allTasks.filter { it.task.dueDateEpochDay == selectedEpochDay }
            .sortedBy { it.task.dueTimeMinutes }
        val dayExams = allExams.filter { it.exam.examDateEpochDay == selectedEpochDay }
            .sortedBy { it.exam.examTimeMinutes }
        val daySchedules = allSchedules.filter { it.scheduleItem.dayOfWeek == selectedDayOfWeek }
            .sortedBy { it.scheduleItem.startMinutes }

        CalendarUiState(
            displayedMonth = month,
            selectedDate = selectedDate,
            taskEpochDays = taskDays,
            examEpochDays = examDays,
            selectedDayTasks = dayTasks,
            selectedDayExams = dayExams,
            selectedDaySchedules = daySchedules
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = CalendarUiState()
    )

    fun previousMonth() {
        displayedMonthFlow.value = displayedMonthFlow.value.minusMonths(1)
    }

    fun nextMonth() {
        displayedMonthFlow.value = displayedMonthFlow.value.plusMonths(1)
    }

    fun jumpToToday() {
        val today = LocalDate.now()
        displayedMonthFlow.value = YearMonth.from(today)
        selectedDateFlow.value = today
    }

    fun selectDate(date: LocalDate) {
        selectedDateFlow.value = date
        val targetMonth = YearMonth.from(date)
        if (targetMonth != displayedMonthFlow.value) {
            displayedMonthFlow.value = targetMonth
        }
    }

    class Factory(
        private val taskRepository: TaskRepository,
        private val examRepository: ExamRepository,
        private val scheduleRepository: ScheduleRepository
    ) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            if (modelClass.isAssignableFrom(CalendarViewModel::class.java)) {
                return CalendarViewModel(taskRepository, examRepository, scheduleRepository) as T
            }
            throw IllegalArgumentException("Unknown ViewModel class: ${modelClass.name}")
        }
    }
}
