package id.agenda.app.ui.screens.tasks

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import id.agenda.app.core.DateTimeUtils
import id.agenda.app.data.local.entity.SubjectEntity
import id.agenda.app.data.local.entity.TaskEntity
import id.agenda.app.data.local.model.TaskFilter
import id.agenda.app.data.local.model.TaskPriority
import id.agenda.app.data.local.relation.TaskWithSubject
import id.agenda.app.data.repository.SettingRepository
import id.agenda.app.data.repository.SubjectRepository
import id.agenda.app.data.repository.TaskRepository
import id.agenda.app.reminder.ReminderScheduler
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.time.LocalDate

data class TasksUiState(
    val filter: TaskFilter = TaskFilter.ALL,
    val selectedSubjectId: Long? = null,
    val subjects: List<SubjectEntity> = emptyList(),
    val tasks: List<TaskWithSubject> = emptyList(),
    val pendingCount: Int = 0,
    val defaultReminderMinutes: Int = 1440
)

class TasksViewModel(
    private val taskRepository: TaskRepository,
    private val subjectRepository: SubjectRepository,
    private val settingRepository: SettingRepository,
    private val reminderScheduler: ReminderScheduler
) : ViewModel() {

    private val filterFlow = MutableStateFlow(TaskFilter.ALL)
    private val selectedSubjectIdFlow = MutableStateFlow<Long?>(null)

    val uiState: StateFlow<TasksUiState> = combine(
        filterFlow,
        selectedSubjectIdFlow,
        subjectRepository.observeAll(),
        taskRepository.observeAllWithSubject(),
        settingRepository.observeSetting()
    ) { filter, subjectId, subjects, allTasks, setting ->
        val filtered = allTasks.filter { item ->
            val matchStatus = when (filter) {
                TaskFilter.ALL -> true
                TaskFilter.PENDING -> !item.task.isCompleted
                TaskFilter.COMPLETED -> item.task.isCompleted
            }
            val matchSubject = subjectId == null || item.task.subjectId == subjectId
            matchStatus && matchSubject
        }

        TasksUiState(
            filter = filter,
            selectedSubjectId = subjectId,
            subjects = subjects,
            tasks = filtered,
            pendingCount = allTasks.count { !it.task.isCompleted },
            defaultReminderMinutes = setting.defaultTaskReminderMinutes
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = TasksUiState()
    )

    fun setFilter(filter: TaskFilter) {
        filterFlow.value = filter
    }

    fun setSubjectFilter(subjectId: Long?) {
        selectedSubjectIdFlow.value = subjectId
    }

    fun saveTask(
        existing: TaskEntity?,
        subjectId: Long,
        title: String,
        description: String,
        dueDate: LocalDate,
        dueTimeMinutes: Int,
        priority: TaskPriority,
        reminderEnabled: Boolean,
        reminderOffsetMinutes: Int
    ) {
        viewModelScope.launch {
            val now = System.currentTimeMillis()
            val dueAtMillis = DateTimeUtils.toEpochMillis(dueDate, dueTimeMinutes)
            val entity = TaskEntity(
                id = existing?.id ?: 0L,
                subjectId = subjectId,
                title = title.trim(),
                description = description.trim(),
                dueDateEpochDay = dueDate.toEpochDay(),
                dueTimeMinutes = dueTimeMinutes.coerceIn(0, 1439),
                dueAtMillis = dueAtMillis,
                priority = priority,
                isCompleted = existing?.isCompleted ?: false,
                completedAtMillis = existing?.completedAtMillis,
                reminderEnabled = reminderEnabled,
                reminderOffsetMinutes = reminderOffsetMinutes,
                createdAt = existing?.createdAt ?: now,
                updatedAt = now
            )

            val savedId = if (existing == null) {
                taskRepository.insert(entity)
            } else {
                taskRepository.update(entity)
                existing.id
            }

            val subjectName = subjectRepository.getById(subjectId)?.name ?: "Tugas"
            val savedTask = entity.copy(id = savedId)
            if (savedTask.reminderEnabled && !savedTask.isCompleted) {
                reminderScheduler.scheduleTaskReminder(savedTask, subjectName)
            } else {
                reminderScheduler.cancelTaskReminder(savedId)
            }
        }
    }

    fun toggleCompleted(item: TaskWithSubject, completed: Boolean) {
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

    fun deleteTask(task: TaskEntity) {
        viewModelScope.launch {
            reminderScheduler.cancelTaskReminder(task.id)
            taskRepository.delete(task)
        }
    }

    fun addSubject(name: String, shortCode: String, onCreated: (Long) -> Unit = {}) {
        viewModelScope.launch {
            val existing = subjectRepository.getByName(name.trim())
            if (existing != null) {
                onCreated(existing.id)
                return@launch
            }
            val id = subjectRepository.insert(
                SubjectEntity(
                    name = name.trim(),
                    shortCode = shortCode.trim()
                )
            )
            onCreated(id)
        }
    }

    class Factory(
        private val taskRepository: TaskRepository,
        private val subjectRepository: SubjectRepository,
        private val settingRepository: SettingRepository,
        private val reminderScheduler: ReminderScheduler
    ) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            if (modelClass.isAssignableFrom(TasksViewModel::class.java)) {
                return TasksViewModel(
                    taskRepository = taskRepository,
                    subjectRepository = subjectRepository,
                    settingRepository = settingRepository,
                    reminderScheduler = reminderScheduler
                ) as T
            }
            throw IllegalArgumentException("Unknown ViewModel class: ${modelClass.name}")
        }
    }
}
