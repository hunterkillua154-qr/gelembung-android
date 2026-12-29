package id.agenda.app.ui.screens.settings

import android.content.ContentResolver
import android.net.Uri
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import id.agenda.app.core.AppContainer
import id.agenda.app.data.local.entity.SettingEntity
import id.agenda.app.data.local.model.ThemeMode
import id.agenda.app.data.repository.BackupRepository
import id.agenda.app.data.repository.SettingRepository
import id.agenda.app.reminder.ReminderScheduler
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

data class SettingsUiState(
    val setting: SettingEntity = SettingEntity(),
    val isBusy: Boolean = false,
    val statusMessage: String? = null
)

class SettingsViewModel(
    private val container: AppContainer,
    private val settingRepository: SettingRepository,
    private val backupRepository: BackupRepository,
    private val reminderScheduler: ReminderScheduler
) : ViewModel() {

    private val isBusyFlow = MutableStateFlow(false)
    private val statusMessageFlow = MutableStateFlow<String?>(null)

    val uiState: StateFlow<SettingsUiState> = combine(
        settingRepository.observeSetting(),
        isBusyFlow,
        statusMessageFlow
    ) { setting, isBusy, status ->
        SettingsUiState(
            setting = setting,
            isBusy = isBusy,
            statusMessage = status
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = SettingsUiState()
    )

    fun setThemeMode(mode: ThemeMode) {
        viewModelScope.launch {
            settingRepository.updateThemeMode(mode)
        }
    }

    fun setDefaultTaskReminder(minutes: Int) {
        viewModelScope.launch {
            settingRepository.updateDefaultTaskReminder(minutes)
            statusMessageFlow.value = "Pengingat tugas default diperbarui."
        }
    }

    fun setDefaultExamReminderTime(hour: Int, minute: Int) {
        viewModelScope.launch {
            settingRepository.updateDefaultExamReminderTime(hour, minute)
            reminderScheduler.rescheduleAll(container)
            statusMessageFlow.value = "Jam pengingat ulangan diperbarui dan dijadwalkan ulang."
        }
    }

    fun exportBackup(contentResolver: ContentResolver, uri: Uri) {
        viewModelScope.launch {
            isBusyFlow.value = true
            try {
                val summary = backupRepository.exportToUri(contentResolver, uri)
                statusMessageFlow.value =
                    "Cadangan tersimpan: ${summary.tasks} tugas, ${summary.exams} ulangan, ${summary.schedules} jadwal, ${summary.grades} nilai."
            } catch (e: Exception) {
                statusMessageFlow.value = "Gagal mengekspor cadangan: ${e.message ?: "berkas tidak dapat ditulis"}"
            } finally {
                isBusyFlow.value = false
            }
        }
    }

    fun importBackup(contentResolver: ContentResolver, uri: Uri) {
        viewModelScope.launch {
            isBusyFlow.value = true
            try {
                val summary = backupRepository.importFromUri(contentResolver, uri)
                reminderScheduler.rescheduleAll(container)
                statusMessageFlow.value =
                    "Data dipulihkan: ${summary.tasks} tugas, ${summary.exams} ulangan, ${summary.schedules} jadwal, ${summary.grades} nilai."
            } catch (e: Exception) {
                statusMessageFlow.value = "Gagal memulihkan cadangan: ${e.message ?: "format tidak valid"}"
            } finally {
                isBusyFlow.value = false
            }
        }
    }

    fun resetAllData() {
        viewModelScope.launch {
            isBusyFlow.value = true
            try {
                val tasks = container.database.taskDao().getAllOnce()
                tasks.forEach { reminderScheduler.cancelTaskReminder(it.id) }
                val exams = container.database.examDao().getAllExamsOnce()
                exams.forEach { reminderScheduler.cancelExamReminders(it.id) }

                settingRepository.resetAllData()
                statusMessageFlow.value = "Seluruh data telah direset."
            } finally {
                isBusyFlow.value = false
            }
        }
    }

    fun clearStatusMessage() {
        statusMessageFlow.value = null
    }

    class Factory(
        private val container: AppContainer
    ) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            if (modelClass.isAssignableFrom(SettingsViewModel::class.java)) {
                return SettingsViewModel(
                    container = container,
                    settingRepository = container.settingRepository,
                    backupRepository = container.backupRepository,
                    reminderScheduler = container.reminderScheduler
                ) as T
            }
            throw IllegalArgumentException("Unknown ViewModel class: ${modelClass.name}")
        }
    }
}
