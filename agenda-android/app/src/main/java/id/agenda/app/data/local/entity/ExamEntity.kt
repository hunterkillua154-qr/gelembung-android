package id.agenda.app.data.local.entity

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(
    tableName = "exams",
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
        Index(value = ["exam_date_epoch_day"]),
        Index(value = ["exam_at_millis"])
    ]
)
data class ExamEntity(
    @PrimaryKey(autoGenerate = true)
    val id: Long = 0L,

    @ColumnInfo(name = "subject_id")
    val subjectId: Long,

    @ColumnInfo(name = "title")
    val title: String,

    /** Materi atau bab yang diujikan */
    @ColumnInfo(name = "topic_scope")
    val topicScope: String,

    /** Tanggal ulangan sebagai LocalDate.toEpochDay() */
    @ColumnInfo(name = "exam_date_epoch_day")
    val examDateEpochDay: Long,

    /** Jam mulai ulangan dalam menit dari 00:00 (default 07:30 = 450) */
    @ColumnInfo(name = "exam_time_minutes")
    val examTimeMinutes: Int = 450,

    /** Epoch millis absolut waktu ulangan */
    @ColumnInfo(name = "exam_at_millis")
    val examAtMillis: Long,

    @ColumnInfo(name = "study_notes")
    val studyNotes: String = "",

    /** Pengingat bertahap: H-14, H-3, H-1 */
    @ColumnInfo(name = "reminder_14d_enabled")
    val reminder14dEnabled: Boolean = true,

    @ColumnInfo(name = "reminder_3d_enabled")
    val reminder3dEnabled: Boolean = true,

    @ColumnInfo(name = "reminder_1d_enabled")
    val reminder1dEnabled: Boolean = true,

    @ColumnInfo(name = "is_completed")
    val isCompleted: Boolean = false,

    @ColumnInfo(name = "created_at")
    val createdAt: Long = System.currentTimeMillis(),

    @ColumnInfo(name = "updated_at")
    val updatedAt: Long = System.currentTimeMillis()
)
