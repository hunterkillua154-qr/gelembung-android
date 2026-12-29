package id.agenda.app.ui.screens.progress

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import id.agenda.app.data.local.entity.ExamEntity
import id.agenda.app.data.local.entity.ExamGradeEntity
import id.agenda.app.data.local.entity.GradeTargetEntity
import id.agenda.app.data.local.entity.SubjectEntity
import id.agenda.app.data.local.entity.WeeklyReflectionEntity
import id.agenda.app.data.repository.ExamRepository
import id.agenda.app.data.repository.ProgressRepository
import id.agenda.app.data.repository.SubjectRepository
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.time.LocalDate

data class ProgressUiState(
    val subjects: List<SubjectEntity> = emptyList(),
    val reflections: List<WeeklyReflectionEntity> = emptyList(),
    val grades: List<ExamGradeEntity> = emptyList(),
    val targets: List<GradeTargetEntity> = emptyList(),
    val ungradedCompletedExams: List<ExamEntity> = emptyList(),
    val upcomingExamCountsBySubject: Map<Long, Int> = emptyMap()
)

class ProgressViewModel(
    private val progressRepository: ProgressRepository,
    private val subjectRepository: SubjectRepository,
    private val examRepository: ExamRepository
) : ViewModel() {

    val uiState: StateFlow<ProgressUiState> = combine(
        subjectRepository.observeAll(),
        progressRepository.observeReflections(),
        progressRepository.observeGrades(),
        progressRepository.observeTargets(),
        examRepository.observeAllWithDetails()
    ) { subjects, reflections, grades, targets, examsWithDetails ->
        val gradedExamIds = grades.mapNotNull { it.examId }.toSet()
        val ungradedCompleted = examsWithDetails
            .map { it.exam }
            .filter { it.isCompleted && it.id !in gradedExamIds }
        val upcomingBySubject = examsWithDetails
            .map { it.exam }
            .filter { !it.isCompleted }
            .groupingBy { it.subjectId }
            .eachCount()

        ProgressUiState(
            subjects = subjects,
            reflections = reflections,
            grades = grades,
            targets = targets,
            ungradedCompletedExams = ungradedCompleted,
            upcomingExamCountsBySubject = upcomingBySubject
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = ProgressUiState()
    )

    fun saveReflection(
        existingId: Long,
        weekStartEpochDay: Long,
        learnedText: String,
        improveText: String
    ) {
        viewModelScope.launch {
            progressRepository.saveReflection(
                WeeklyReflectionEntity(
                    id = existingId,
                    weekStartEpochDay = weekStartEpochDay,
                    learnedText = learnedText.trim(),
                    improveText = improveText.trim(),
                    updatedAtMillis = System.currentTimeMillis()
                )
            )
        }
    }

    fun deleteReflection(id: Long) {
        viewModelScope.launch {
            progressRepository.deleteReflectionById(id)
        }
    }

    fun saveGrade(
        existingId: Long?,
        subjectId: Long,
        examId: Long?,
        title: String,
        score: Float,
        date: LocalDate
    ) {
        viewModelScope.launch {
            val safeScore = score.coerceIn(0f, 100f)
            if (existingId != null) {
                progressRepository.updateGrade(
                    ExamGradeEntity(
                        id = existingId,
                        subjectId = subjectId,
                        examId = examId,
                        title = title.trim(),
                        score = safeScore,
                        dateEpochDay = date.toEpochDay()
                    )
                )
            } else {
                progressRepository.insertGrade(
                    ExamGradeEntity(
                        subjectId = subjectId,
                        examId = examId,
                        title = title.trim(),
                        score = safeScore,
                        dateEpochDay = date.toEpochDay()
                    )
                )
            }
        }
    }

    fun deleteGrade(grade: ExamGradeEntity) {
        viewModelScope.launch {
            progressRepository.deleteGrade(grade)
        }
    }

    fun saveTarget(subjectId: Long, targetScore: Float) {
        viewModelScope.launch {
            progressRepository.upsertTarget(subjectId, targetScore)
        }
    }

    fun deleteTarget(subjectId: Long) {
        viewModelScope.launch {
            progressRepository.deleteTarget(subjectId)
        }
    }

    class Factory(
        private val progressRepository: ProgressRepository,
        private val subjectRepository: SubjectRepository,
        private val examRepository: ExamRepository
    ) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            return ProgressViewModel(
                progressRepository = progressRepository,
                subjectRepository = subjectRepository,
                examRepository = examRepository
            ) as T
        }
    }
}
