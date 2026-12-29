package id.agenda.app.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import id.agenda.app.data.local.entity.SettingEntity
import id.agenda.app.data.repository.SettingRepository
import id.agenda.app.data.repository.SubjectRepository
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn

/**
 * ViewModel root aplikasi untuk memantau preferensi tema dan ringkasan awal dari Room.
 */
class AppViewModel(
    settingRepository: SettingRepository,
    subjectRepository: SubjectRepository
) : ViewModel() {

    val setting: StateFlow<SettingEntity> = settingRepository
        .observeSetting()
        .stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(5_000),
            initialValue = SettingEntity()
        )

    val subjectCount: StateFlow<Int> = subjectRepository
        .observeAll()
        .map { it.size }
        .stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(5_000),
            initialValue = 0
        )

    class Factory(
        private val settingRepository: SettingRepository,
        private val subjectRepository: SubjectRepository
    ) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            if (modelClass.isAssignableFrom(AppViewModel::class.java)) {
                return AppViewModel(settingRepository, subjectRepository) as T
            }
            throw IllegalArgumentException("Unknown ViewModel class: ${modelClass.name}")
        }
    }
}
