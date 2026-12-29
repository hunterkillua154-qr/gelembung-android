package id.agenda.app.ui.screens.schedule

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import id.agenda.app.data.local.entity.ScheduleItemEntity
import id.agenda.app.data.local.entity.SubjectEntity
import id.agenda.app.data.local.relation.ScheduleItemWithSubject
import id.agenda.app.data.repository.ScheduleRepository
import id.agenda.app.data.repository.SubjectRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

data class ScheduleUiState(
    /** null = tampilkan semua hari berurutan (Senin–Minggu) */
    val selectedDayFilter: Int? = null,
    val subjects: List<SubjectEntity> = emptyList(),
    val groupedByDay: Map<Int, List<ScheduleItemWithSubject>> = emptyMap(),
    val errorMessage: String? = null
)

class ScheduleViewModel(
    private val scheduleRepository: ScheduleRepository,
    private val subjectRepository: SubjectRepository
) : ViewModel() {

    private val selectedDayFilter = MutableStateFlow<Int?>(null)
    private val errorMessage = MutableStateFlow<String?>(null)

    val uiState: StateFlow<ScheduleUiState> = combine(
        selectedDayFilter,
        subjectRepository.observeAll(),
        scheduleRepository.observeAllWithSubject(),
        errorMessage
    ) { dayFilter, subjects, items, error ->
        val filtered = if (dayFilter == null) {
            items
        } else {
            items.filter { it.scheduleItem.dayOfWeek == dayFilter }
        }
        val grouped = filtered
            .groupBy { it.scheduleItem.dayOfWeek }
            .toSortedMap()
            .mapValues { (_, list) -> list.sortedBy { it.scheduleItem.startMinutes } }

        ScheduleUiState(
            selectedDayFilter = dayFilter,
            subjects = subjects,
            groupedByDay = grouped,
            errorMessage = error
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = ScheduleUiState()
    )

    fun setDayFilter(dayOfWeek: Int?) {
        selectedDayFilter.value = dayOfWeek
    }

    fun clearError() {
        errorMessage.value = null
    }

    fun saveScheduleItem(
        existingId: Long?,
        subjectId: Long,
        dayOfWeek: Int,
        startMinutes: Int,
        endMinutes: Int,
        room: String,
        teacher: String,
        notes: String
    ) {
        if (endMinutes <= startMinutes) {
            errorMessage.value = "Jam selesai harus lebih akhir dari jam mulai."
            return
        }
        viewModelScope.launch {
            val entity = ScheduleItemEntity(
                id = existingId ?: 0L,
                subjectId = subjectId,
                dayOfWeek = dayOfWeek.coerceIn(1, 7),
                startMinutes = startMinutes.coerceIn(0, 1439),
                endMinutes = endMinutes.coerceIn(0, 1439),
                room = room.trim(),
                teacher = teacher.trim(),
                notes = notes.trim()
            )
            if (existingId == null) {
                scheduleRepository.insert(entity)
            } else {
                scheduleRepository.update(entity)
            }
        }
    }

    fun deleteScheduleItem(item: ScheduleItemEntity) {
        viewModelScope.launch {
            scheduleRepository.delete(item)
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
        private val scheduleRepository: ScheduleRepository,
        private val subjectRepository: SubjectRepository
    ) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            if (modelClass.isAssignableFrom(ScheduleViewModel::class.java)) {
                return ScheduleViewModel(scheduleRepository, subjectRepository) as T
            }
            throw IllegalArgumentException("Unknown ViewModel class: ${modelClass.name}")
        }
    }
}
