package id.agenda.app.data.local.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import id.agenda.app.data.local.entity.SettingEntity
import id.agenda.app.data.local.model.ThemeMode
import kotlinx.coroutines.flow.Flow

@Dao
interface SettingDao {

    @Query("SELECT * FROM settings WHERE id = :id LIMIT 1")
    fun observeSetting(id: Int = SettingEntity.SINGLETON_ID): Flow<SettingEntity?>

    @Query("SELECT * FROM settings WHERE id = :id LIMIT 1")
    suspend fun getSettingOnce(id: Int = SettingEntity.SINGLETON_ID): SettingEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(setting: SettingEntity)

    @Query("UPDATE settings SET theme_mode = :themeMode, updated_at = :updatedAt WHERE id = :id")
    suspend fun updateThemeMode(
        themeMode: ThemeMode,
        updatedAt: Long = System.currentTimeMillis(),
        id: Int = SettingEntity.SINGLETON_ID
    )

    @Query(
        "UPDATE settings SET default_task_reminder_minutes = :minutes, updated_at = :updatedAt WHERE id = :id"
    )
    suspend fun updateDefaultTaskReminder(
        minutes: Int,
        updatedAt: Long = System.currentTimeMillis(),
        id: Int = SettingEntity.SINGLETON_ID
    )

    @Query(
        "UPDATE settings SET default_exam_reminder_hour = :hour, " +
            "default_exam_reminder_minute = :minute, updated_at = :updatedAt WHERE id = :id"
    )
    suspend fun updateDefaultExamReminderTime(
        hour: Int,
        minute: Int,
        updatedAt: Long = System.currentTimeMillis(),
        id: Int = SettingEntity.SINGLETON_ID
    )

    @Query("UPDATE settings SET last_backup_at_millis = :timestamp, updated_at = :updatedAt WHERE id = :id")
    suspend fun updateLastBackupTimestamp(
        timestamp: Long,
        updatedAt: Long = System.currentTimeMillis(),
        id: Int = SettingEntity.SINGLETON_ID
    )
}
