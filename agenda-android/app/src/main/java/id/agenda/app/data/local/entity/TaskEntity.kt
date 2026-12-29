package id.agenda.app.data.local.entity

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import androidx.room.PrimaryKey
import id.agenda.app.data.local.model.TaskPriority

@Entity(
    tableName = "tasks",
    foreignKeys = [
        ForeignKey(
            entity = SubjectEntity::class,
            parentColumns = ["id"],
            childColumns = ["subject_id"],
            onDelete = ForeignKey.CASCADE
        )
    ],
    indices = [
        Index(value = ["subject_id"]),
        Index(value = ["due_date_epoch_day"]),
        Index(value = ["due_at_millis"]),
        Index(value = ["is_completed", "due_at_millis"])
    ]
)
data class TaskEntity(
    @PrimaryKey(autoGenerate = true)
    val id: Long = 0L,

    @ColumnInfo(name = "subject_id")
    val subjectId: Long,

    @ColumnInfo(name = "title")
    val title: String,

    @ColumnInfo(name = "description")
    val description: String = "",

    /** Tanggal tenggat sebagai LocalDate.toEpochDay() untuk filter kalender cepat */
    @ColumnInfo(name = "due_date_epoch_day")
    val dueDateEpochDay: Long,

    /** Jam tenggat dalam menit dari 00:00 (contoh 23:59 = 1439) */
    @ColumnInfo(name = "due_time_minutes")
    val dueTimeMinutes: Int = 1439,

    /** Epoch millis absolut tenggat untuk pengurutan dan alarm */
    @ColumnInfo(name = "due_at_millis")
    val dueAtMillis: Long,

    @ColumnInfo(name = "priority")
    val priority: TaskPriority = TaskPriority.MEDIUM,

    @ColumnInfo(name = "is_completed")
    val isCompleted: Boolean = false,

    @ColumnInfo(name = "completed_at_millis")
    val completedAtMillis: Long? = null,

    @ColumnInfo(name = "reminder_enabled")
    val reminderEnabled: Boolean = true,

    /** Berapa menit sebelum tenggat notifikasi dikirim (default 1 hari = 1440 menit) */
    @ColumnInfo(name = "reminder_offset_minutes")
    val reminderOffsetMinutes: Int = 1440,

    @ColumnInfo(name = "created_at")
    val createdAt: Long = System.currentTimeMillis(),

    @ColumnInfo(name = "updated_at")
    val updatedAt: Long = System.currentTimeMillis()
)
