package id.agenda.app.data.local.entity

import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(
    tableName = "weekly_reflections",
    indices = [Index(value = ["weekStartEpochDay"], unique = true)]
)
data class WeeklyReflectionEntity(
    @PrimaryKey(autoGenerate = true)
    val id: Long = 0L,
    val weekStartEpochDay: Long,
    val learnedText: String,
    val improveText: String,
    val updatedAtMillis: Long = System.currentTimeMillis()
)

@Entity(
    tableName = "exam_grades",
    foreignKeys = [
        ForeignKey(
            entity = SubjectEntity::class,
            parentColumns = ["id"],
            childColumns = ["subjectId"],
            onDelete = ForeignKey.CASCADE
        )
    ],
    indices = [Index(value = ["subjectId"]), Index(value = ["examId"])]
)
data class ExamGradeEntity(
    @PrimaryKey(autoGenerate = true)
    val id: Long = 0L,
    val subjectId: Long,
    val examId: Long? = null,
    val title: String,
    val score: Float,
    val dateEpochDay: Long,
    val createdAtMillis: Long = System.currentTimeMillis()
)

@Entity(
    tableName = "grade_targets",
    foreignKeys = [
        ForeignKey(
            entity = SubjectEntity::class,
            parentColumns = ["id"],
            childColumns = ["subjectId"],
            onDelete = ForeignKey.CASCADE
        )
    ]
)
data class GradeTargetEntity(
    @PrimaryKey
    val subjectId: Long,
    val targetScore: Float,
    val updatedAtMillis: Long = System.currentTimeMillis()
)
