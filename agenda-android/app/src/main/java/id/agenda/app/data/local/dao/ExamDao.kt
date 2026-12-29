package id.agenda.app.data.local.dao

import androidx.room.Dao
import androidx.room.Delete
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Transaction
import androidx.room.Update
import id.agenda.app.data.local.entity.ExamEntity
import id.agenda.app.data.local.entity.StudyChecklistEntity
import id.agenda.app.data.local.relation.ExamWithDetails
import kotlinx.coroutines.flow.Flow

@Dao
interface ExamDao {

    @Transaction
    @Query("SELECT * FROM exams ORDER BY is_completed ASC, exam_at_millis ASC")
    fun observeAllWithDetails(): Flow<List<ExamWithDetails>>

    @Transaction
    @Query("SELECT * FROM exams WHERE id = :examId LIMIT 1")
    fun observeByIdWithDetails(examId: Long): Flow<ExamWithDetails?>

    @Transaction
    @Query(
        "SELECT * FROM exams " +
            "WHERE exam_date_epoch_day BETWEEN :startEpochDay AND :endEpochDay " +
            "ORDER BY exam_at_millis ASC"
    )
    fun observeInDateRangeWithDetails(
        startEpochDay: Long,
        endEpochDay: Long
    ): Flow<List<ExamWithDetails>>

    @Transaction
    @Query(
        "SELECT * FROM exams " +
            "WHERE exam_date_epoch_day = :epochDay " +
            "ORDER BY exam_time_minutes ASC"
    )
    fun observeByDateWithDetails(epochDay: Long): Flow<List<ExamWithDetails>>

    @Query("SELECT * FROM exams ORDER BY exam_at_millis ASC")
    suspend fun getAllExamsOnce(): List<ExamEntity>

    @Query("SELECT * FROM study_checklists ORDER BY exam_id ASC, sort_order ASC, id ASC")
    suspend fun getAllChecklistsOnce(): List<StudyChecklistEntity>

    @Query("SELECT * FROM exams WHERE id = :id LIMIT 1")
    suspend fun getById(id: Long): ExamEntity?

    @Query("SELECT * FROM exams WHERE is_completed = 0 AND exam_at_millis > :nowMillis")
    suspend fun getUpcomingExams(nowMillis: Long): List<ExamEntity>

    @Query(
        "SELECT DISTINCT exam_date_epoch_day FROM exams " +
            "WHERE exam_date_epoch_day BETWEEN :startEpochDay AND :endEpochDay"
    )
    fun observeDatesWithExams(
        startEpochDay: Long,
        endEpochDay: Long
    ): Flow<List<Long>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertExam(exam: ExamEntity): Long

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertExams(exams: List<ExamEntity>): List<Long>

    @Update
    suspend fun updateExam(exam: ExamEntity)

    @Delete
    suspend fun deleteExam(exam: ExamEntity)

    @Query("DELETE FROM exams WHERE id = :id")
    suspend fun deleteExamById(id: Long)

    @Query("DELETE FROM exams")
    suspend fun deleteAllExams()

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertChecklistItem(item: StudyChecklistEntity): Long

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertChecklistItems(items: List<StudyChecklistEntity>): List<Long>

    @Query("UPDATE study_checklists SET is_checked = :isChecked WHERE id = :itemId")
    suspend fun setChecklistItemChecked(itemId: Long, isChecked: Boolean)

    @Query("DELETE FROM study_checklists WHERE id = :itemId")
    suspend fun deleteChecklistItemById(itemId: Long)

    @Query("DELETE FROM study_checklists WHERE exam_id = :examId")
    suspend fun deleteChecklistByExamId(examId: Long)

    @Query("DELETE FROM study_checklists")
    suspend fun deleteAllChecklists()

    @Transaction
    suspend fun insertExamWithChecklist(
        exam: ExamEntity,
        checklistTitles: List<String>
    ): Long {
        val examId = insertExam(exam)
        val items = checklistTitles
            .map { it.trim() }
            .filter { it.isNotEmpty() }
            .mapIndexed { index, title ->
                StudyChecklistEntity(
                    examId = examId,
                    itemTitle = title,
                    isChecked = false,
                    sortOrder = index
                )
            }
        if (items.isNotEmpty()) {
            insertChecklistItems(items)
        }
        return examId
    }

    @Transaction
    suspend fun updateExamWithChecklist(
        exam: ExamEntity,
        checklistItems: List<StudyChecklistEntity>
    ) {
        updateExam(exam)
        deleteChecklistByExamId(exam.id)
        val normalized = checklistItems
            .filter { it.itemTitle.trim().isNotEmpty() }
            .mapIndexed { index, item ->
                item.copy(
                    id = 0L,
                    examId = exam.id,
                    itemTitle = item.itemTitle.trim(),
                    sortOrder = index
                )
            }
        if (normalized.isNotEmpty()) {
            insertChecklistItems(normalized)
        }
    }
}
