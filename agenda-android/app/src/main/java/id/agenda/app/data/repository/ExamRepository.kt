package id.agenda.app.data.repository

import id.agenda.app.data.local.dao.ExamDao
import id.agenda.app.data.local.entity.ExamEntity
import id.agenda.app.data.local.entity.StudyChecklistEntity
import id.agenda.app.data.local.relation.ExamWithDetails
import kotlinx.coroutines.flow.Flow

class ExamRepository(
    private val examDao: ExamDao
) {
    fun observeAllWithDetails(): Flow<List<ExamWithDetails>> =
        examDao.observeAllWithDetails()

    fun observeByIdWithDetails(examId: Long): Flow<ExamWithDetails?> =
        examDao.observeByIdWithDetails(examId)

    fun observeInDateRangeWithDetails(
        startEpochDay: Long,
        endEpochDay: Long
    ): Flow<List<ExamWithDetails>> =
        examDao.observeInDateRangeWithDetails(startEpochDay, endEpochDay)

    fun observeByDateWithDetails(epochDay: Long): Flow<List<ExamWithDetails>> =
        examDao.observeByDateWithDetails(epochDay)

    fun observeDatesWithExams(
        startEpochDay: Long,
        endEpochDay: Long
    ): Flow<List<Long>> =
        examDao.observeDatesWithExams(startEpochDay, endEpochDay)

    suspend fun getById(id: Long): ExamEntity? = examDao.getById(id)

    suspend fun getUpcomingExams(nowMillis: Long): List<ExamEntity> =
        examDao.getUpcomingExams(nowMillis)

    suspend fun insertWithChecklist(
        exam: ExamEntity,
        checklistTitles: List<String>
    ): Long = examDao.insertExamWithChecklist(exam, checklistTitles)

    suspend fun updateWithChecklist(
        exam: ExamEntity,
        checklistItems: List<StudyChecklistEntity>
    ) = examDao.updateExamWithChecklist(exam, checklistItems)

    suspend fun updateExam(exam: ExamEntity) = examDao.updateExam(exam)

    suspend fun deleteExamById(id: Long) = examDao.deleteExamById(id)

    suspend fun addChecklistItem(item: StudyChecklistEntity): Long =
        examDao.insertChecklistItem(item)

    suspend fun setChecklistItemChecked(itemId: Long, isChecked: Boolean) =
        examDao.setChecklistItemChecked(itemId, isChecked)

    suspend fun deleteChecklistItemById(itemId: Long) =
        examDao.deleteChecklistItemById(itemId)
}
