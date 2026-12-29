package id.agenda.app.data.local.entity

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(
    tableName = "schedule_items",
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
        Index(value = ["day_of_week"]),
        Index(value = ["day_of_week", "start_minutes"])
    ]
)
data class ScheduleItemEntity(
    @PrimaryKey(autoGenerate = true)
    val id: Long = 0L,

    @ColumnInfo(name = "subject_id")
    val subjectId: Long,

    /** ISO day of week: 1 = Senin ... 7 = Minggu */
    @ColumnInfo(name = "day_of_week")
    val dayOfWeek: Int,

    /** Menit dari pukul 00:00 (contoh 07:30 = 450) */
    @ColumnInfo(name = "start_minutes")
    val startMinutes: Int,

    /** Menit dari pukul 00:00 (contoh 09:00 = 540) */
    @ColumnInfo(name = "end_minutes")
    val endMinutes: Int,

    @ColumnInfo(name = "room")
    val room: String = "",

    @ColumnInfo(name = "teacher")
    val teacher: String = "",

    @ColumnInfo(name = "notes")
    val notes: String = ""
)
