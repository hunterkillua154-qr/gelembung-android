package id.agenda.app.data.repository

import id.agenda.app.data.local.dao.ProgressDao
import id.agenda.app.data.local.entity.ExamGradeEntity
import id.agenda.app.data.local.entity.GradeTargetEntity
import id.agenda.app.data.local.entity.WeeklyReflectionEntity
import kotlinx.coroutines.flow.Flow

class ProgressRepository(
    private val progressDao: ProgressDao
) {
    fun observeReflections(): Flow<List<WeeklyReflectionEntity>> = progressDao.observeReflections()

    suspend fun saveReflection(entity: WeeklyReflectionEntity): Long =
        progressDao.upsertReflection(entity)

    suspend fun deleteReflectionById(id: Long) = progressDao.deleteReflectionById(id)

    fun observeGrades(): Flow<List<ExamGradeEntity>> = progressDao.observeGrades()

    suspend fun insertGrade(entity: ExamGradeEntity): Long = progressDao.insertGrade(entity)

    suspend fun updateGrade(entity: ExamGradeEntity) = progressDao.updateGrade(entity)

    suspend fun deleteGrade(entity: ExamGradeEntity) = progressDao.deleteGrade(entity)

    fun observeTargets(): Flow<List<GradeTargetEntity>> = progressDao.observeTargets()

    suspend fun upsertTarget(subjectId: Long, targetScore: Float) {
        progressDao.upsertTarget(
            GradeTargetEntity(
                subjectId = subjectId,
                targetScore = targetScore.coerceIn(0f, 100f),
                updatedAtMillis = System.currentTimeMillis()
            )
        )
    }

    suspend fun deleteTarget(subjectId: Long) = progressDao.deleteTargetBySubject(subjectId)
}
