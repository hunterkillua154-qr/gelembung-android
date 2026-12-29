package id.agenda.app.data.repository

import id.agenda.app.data.local.dao.BackupDao
import id.agenda.app.data.local.dao.SettingDao
import id.agenda.app.data.local.entity.SettingEntity
import id.agenda.app.data.local.model.ThemeMode
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

class SettingRepository(
    private val settingDao: SettingDao,
    private val backupDao: BackupDao
) {
    fun observeSetting(): Flow<SettingEntity> =
        settingDao.observeSetting().map { it ?: SettingEntity() }

    suspend fun getSettingOnce(): SettingEntity =
        settingDao.getSettingOnce() ?: SettingEntity().also { settingDao.upsert(it) }

    suspend fun updateThemeMode(mode: ThemeMode) {
        ensureExists()
        settingDao.updateThemeMode(mode)
    }

    suspend fun updateDefaultTaskReminder(minutes: Int) {
        ensureExists()
        settingDao.updateDefaultTaskReminder(minutes)
    }

    suspend fun updateDefaultExamReminderTime(hour: Int, minute: Int) {
        ensureExists()
        settingDao.updateDefaultExamReminderTime(hour, minute)
    }

    suspend fun updateLastBackupTimestamp(timestamp: Long) {
        ensureExists()
        settingDao.updateLastBackupTimestamp(timestamp)
    }

    suspend fun resetAllData() {
        backupDao.resetAllData()
    }

    private suspend fun ensureExists() {
        if (settingDao.getSettingOnce() == null) {
            settingDao.upsert(SettingEntity())
        }
    }
}
