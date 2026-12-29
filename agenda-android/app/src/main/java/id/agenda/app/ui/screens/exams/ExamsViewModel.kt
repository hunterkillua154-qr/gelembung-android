package id.agenda.app.ui.screens.exams

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import id.agenda.app.core.DateTimeUtils
import id.agenda.app.data.local.entity.ExamEntity
import id.agenda.app.data.local.entity.StudyChecklistEntity
import id.agenda.app.data.local.entity.SubjectEntity
import id.agenda.app.data.local.relation.ExamWithDetails
import id.agenda.app.data.repository.ExamRepository
import id.agenda.app.data.repository.ProgressRepository
import id.agenda.app.data.repository.SettingRepository
import id.agenda.app.data.repository.SubjectRepository
import id.agenda.app.reminder.ReminderScheduler
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.time.LocalDate

data class ExamsUiState(
    val subjects: List<SubjectEntity> = emptyList(),
    val exams: List<ExamWithDetails> = emptyList(),
    val upcomingCount: Int = 0,
    val reminderHour: Int = 19,
    val reminderMinute: Int = 0,
    val urgentTargetsBySubject: Map<Long, Float> = emptyMap()
)

class ExamsViewModel(
    private val examRepository: ExamRepository,
    private val subjectRepository: SubjectRepository,
    private val settingRepository: SettingRepository,
    private val reminderScheduler: ReminderScheduler,
    progressRepository: ProgressRepository
) : ViewModel() {

    val uiState: StateFlow<ExamsUiState> = combine(
        subjectRepository.observeAll(),
        examRepository.observeAllWithDetails(),
        settingRepository.observeSetting(),
        progressRepository.observeGrades(),
        progressRepository.observeTargets()
    ) { subjects, exams, setting, grades, targets ->
        val urgentTargets = buildMap<Long, Float> {
            targets.forEach { target ->
                val subGrades = grades.filter { it.subjectId == target.subjectId }
                val avg = if (subGrades.isEmpty()) null else subGrades.map { it.score }.average().toFloat()
                if (avg == null || avg < target.targetScore) {
                    put(target.subjectId, target.targetScore)
                }
            }
        }
        ExamsUiState(
            subjects = subjects,
            exams = exams,
            upcomingCount = exams.count { !it.exam.isCompleted },
            reminderHour = setting.defaultExamReminderHour,
            reminderMinute = setting.defaultExamReminderMinute,
            urgentTargetsBySubject = urgentTargets
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = ExamsUiState()
    )

    fun saveExam(
        existing: ExamEntity?,
        subjectId: Long,
        title: String,
        topicScope: String,
        examDate: LocalDate,
        examTimeMinutes: Int,
        studyNotes: String,
        reminder14d: Boolean,
        reminder3d: Boolean,
        reminder1d: Boolean,
        checklistLines: List<String>,
        existingChecklist: List<StudyChecklistEntity> = emptyList()
    ) {
        viewModelScope.launch {
            val now = System.currentTimeMillis()
            val examAtMillis = DateTimeUtils.toEpochMillis(examDate, examTimeMinutes)
            val entity = ExamEntity(
                id = existing?.id ?: 0L,
                subjectId = subjectId,
                title = title.trim(),
                topicScope = topicScope.trim(),
                examDateEpochDay = examDate.toEpochDay(),
                examTimeMinutes = examTimeMinutes.coerceIn(0, 1439),
                examAtMillis = examAtMillis,
                studyNotes = studyNotes.trim(),
                reminder14dEnabled = reminder14d,
                reminder3dEnabled = reminder3d,
                reminder1dEnabled = reminder1d,
                isCompleted = existing?.isCompleted ?: false,
                createdAt = existing?.createdAt ?: now,
                updatedAt = now
            )

            val savedId = if (existing == null) {
                examRepository.insertWithChecklist(entity, checklistLines)
            } else {
                val existingCheckedMap = existingChecklist.associate {
                    it.itemTitle.trim().lowercase(DateTimeUtils.LOCALE_ID) to it.isChecked
                }
                val mergedChecklist = checklistLines
                    .map { it.trim() }
                    .filter { it.isNotEmpty() }
                    .mapIndexed { index, label ->
                        StudyChecklistEntity(
                            examId = existing.id,
                            itemTitle = label,
                            isChecked = existingCheckedMap[label.lowercase(DateTimeUtils.LOCALE_ID)] ?: false,
                            sortOrder = index
                        )
                    }
                examRepository.updateWithChecklist(entity, mergedChecklist)
                existing.id
            }

            val subjectName = subjectRepository.getById(subjectId)?.name ?: "Ulangan"
            val setting = settingRepository.getSettingOnce()
            val savedExam = entity.copy(id = savedId)
            if (!savedExam.isCompleted) {
                reminderScheduler.scheduleExamReminders(
                    exam = savedExam,
                    subjectName = subjectName,
                    reminderHour = setting.defaultExamReminderHour,
                    reminderMinute = setting.defaultExamReminderMinute
                )
            } else {
                reminderScheduler.cancelExamReminders(savedId)
            }
        }
    }

    fun toggleExamCompleted(item: ExamWithDetails, completed: Boolean) {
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

    fun deleteExam(exam: ExamEntity) {
        viewModelScope.launch {
            reminderScheduler.cancelExamReminders(exam.id)
            examRepository.deleteExamById(exam.id)
        }
    }

    fun toggleChecklistItem(item: StudyChecklistEntity, checked: Boolean) {
        viewModelScope.launch {
            examRepository.setChecklistItemChecked(item.id, checked)
        }
    }

    fun addChecklistItem(examId: Long, title: String, nextOrder: Int) {
        val trimmed = title.trim()
        if (trimmed.isEmpty()) return
        viewModelScope.launch {
            examRepository.addChecklistItem(
                StudyChecklistEntity(
                    examId = examId,
                    itemTitle = trimmed,
                    isChecked = false,
                    sortOrder = nextOrder
                )
            )
        }
    }

    fun deleteChecklistItem(itemId: Long) {
        viewModelScope.launch {
            examRepository.deleteChecklistItemById(itemId)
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
        private val examRepository: ExamRepository,
        private val subjectRepository: SubjectRepository,
        private val settingRepository: SettingRepository,
        private val reminderScheduler: ReminderScheduler,
        private val progressRepository: ProgressRepository
    ) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            if (modelClass.isAssignableFrom(ExamsViewModel::class.java)) {
                return ExamsViewModel(
                    examRepository = examRepository,
                    subjectRepository = subjectRepository,
                    settingRepository = settingRepository,
                    reminderScheduler = reminderScheduler,
                    progressRepository = progressRepository
                ) as T
            }
            throw IllegalArgumentException("Unknown ViewModel class: ${modelClass.name}")
        }
    }
}
