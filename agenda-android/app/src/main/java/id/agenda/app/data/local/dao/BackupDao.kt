package id.agenda.app.data.local.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Transaction
import id.agenda.app.data.local.entity.ExamEntity
import id.agenda.app.data.local.entity.ExamGradeEntity
import id.agenda.app.data.local.entity.GradeTargetEntity
import id.agenda.app.data.local.entity.ScheduleItemEntity
import id.agenda.app.data.local.entity.SettingEntity
import id.agenda.app.data.local.entity.StudyChecklistEntity
import id.agenda.app.data.local.entity.SubjectEntity
import id.agenda.app.data.local.entity.TaskEntity
import id.agenda.app.data.local.entity.WeeklyReflectionEntity

/**
 * Operasi lintas tabel atomik (@Transaction) untuk cadangan, pemulihan, dan reset data.
 */
@Dao
interface BackupDao {

    @Query("DELETE FROM study_checklists")
    suspend fun clearChecklists()

    @Query("DELETE FROM exams")
    suspend fun clearExams()

    @Query("DELETE FROM tasks")
    suspend fun clearTasks()

    @Query("DELETE FROM schedule_items")
    suspend fun clearSchedules()

    @Query("DELETE FROM subjects")
    suspend fun clearSubjects()

    @Query("DELETE FROM weekly_reflections")
    suspend fun clearReflections()

    @Query("DELETE FROM exam_grades")
    suspend fun clearGrades()

    @Query("DELETE FROM grade_targets")
    suspend fun clearTargets()

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertSubjects(items: List<SubjectEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertSchedules(items: List<ScheduleItemEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertTasks(items: List<TaskEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertExams(items: List<ExamEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertChecklists(items: List<StudyChecklistEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertReflections(items: List<WeeklyReflectionEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertGrades(items: List<ExamGradeEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertTargets(items: List<GradeTargetEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertSetting(setting: SettingEntity)

    @Transaction
    suspend fun resetAllData() {
        clearChecklists()
        clearGrades()
        clearTargets()
        clearReflections()
        clearExams()
        clearTasks()
        clearSchedules()
        clearSubjects()
        insertSetting(SettingEntity())
    }

    @Transaction
    suspend fun restoreSnapshot(
        subjects: List<SubjectEntity>,
        schedules: List<ScheduleItemEntity>,
        tasks: List<TaskEntity>,
        exams: List<ExamEntity>,
        checklists: List<StudyChecklistEntity>,
        reflections: List<WeeklyReflectionEntity> = emptyList(),
        grades: List<ExamGradeEntity> = emptyList(),
        gradeTargets: List<GradeTargetEntity> = emptyList(),
        setting: SettingEntity?
    ) {
        clearChecklists()
        clearGrades()
        clearTargets()
        clearReflections()
        clearExams()
        clearTasks()
        clearSchedules()
        clearSubjects()

        if (subjects.isNotEmpty()) insertSubjects(subjects)
        if (schedules.isNotEmpty()) insertSchedules(schedules)
        if (tasks.isNotEmpty()) insertTasks(tasks)
        if (exams.isNotEmpty()) insertExams(exams)
        if (checklists.isNotEmpty()) insertChecklists(checklists)
        if (reflections.isNotEmpty()) insertReflections(reflections)
        if (grades.isNotEmpty()) insertGrades(grades)
        if (gradeTargets.isNotEmpty()) insertTargets(gradeTargets)
        if (setting != null) insertSetting(setting.copy(id = SettingEntity.SINGLETON_ID))
    }
}
