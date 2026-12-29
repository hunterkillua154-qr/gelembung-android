package id.agenda.app.data.local.dao

import androidx.room.Dao
import androidx.room.Delete
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Update
import id.agenda.app.data.local.entity.ExamGradeEntity
import id.agenda.app.data.local.entity.GradeTargetEntity
import id.agenda.app.data.local.entity.WeeklyReflectionEntity
import kotlinx.coroutines.flow.Flow

@Dao
interface ProgressDao {

    @Query("SELECT * FROM weekly_reflections ORDER BY weekStartEpochDay DESC")
    fun observeReflections(): Flow<List<WeeklyReflectionEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertReflection(entity: WeeklyReflectionEntity): Long

    @Query("DELETE FROM weekly_reflections WHERE id = :id")
    suspend fun deleteReflectionById(id: Long)

    @Query("SELECT * FROM exam_grades ORDER BY dateEpochDay ASC, id ASC")
    fun observeGrades(): Flow<List<ExamGradeEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertGrade(entity: ExamGradeEntity): Long

    @Update
    suspend fun updateGrade(entity: ExamGradeEntity)

    @Delete
    suspend fun deleteGrade(entity: ExamGradeEntity)

    @Query("SELECT * FROM grade_targets")
    fun observeTargets(): Flow<List<GradeTargetEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertTarget(entity: GradeTargetEntity)

    @Query("DELETE FROM grade_targets WHERE subjectId = :subjectId")
    suspend fun deleteTargetBySubject(subjectId: Long)

    @Query("SELECT * FROM weekly_reflections ORDER BY weekStartEpochDay DESC")
    suspend fun getAllReflectionsOnce(): List<WeeklyReflectionEntity>

    @Query("SELECT * FROM exam_grades ORDER BY dateEpochDay ASC, id ASC")
    suspend fun getAllGradesOnce(): List<ExamGradeEntity>

    @Query("SELECT * FROM grade_targets")
    suspend fun getAllTargetsOnce(): List<GradeTargetEntity>
}
