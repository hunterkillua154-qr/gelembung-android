package id.agenda.app.data.local.entity

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.PrimaryKey
import id.agenda.app.data.local.model.ThemeMode

@Entity(tableName = "settings")
data class SettingEntity(
    @PrimaryKey
    val id: Int = SINGLETON_ID,

    @ColumnInfo(name = "theme_mode")
    val themeMode: ThemeMode = ThemeMode.SYSTEM,

    /** Offset pengingat PR default dalam menit (1440 = 1 hari sebelum) */
    @ColumnInfo(name = "default_task_reminder_minutes")
    val defaultTaskReminderMinutes: Int = 1440,

    /** Jam pengingat default untuk ulangan (0..23) */
    @ColumnInfo(name = "default_exam_reminder_hour")
    val defaultExamReminderHour: Int = 19,

    /** Menit pengingat default untuk ulangan (0..59) */
    @ColumnInfo(name = "default_exam_reminder_minute")
    val defaultExamReminderMinute: Int = 0,

    @ColumnInfo(name = "last_backup_at_millis")
    val lastBackupAtMillis: Long? = null,

    @ColumnInfo(name = "updated_at")
    val updatedAt: Long = System.currentTimeMillis()
) {
    companion object {
        const val SINGLETON_ID: Int = 1
    }
}
