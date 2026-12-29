package id.agenda.app.data.repository

import id.agenda.app.data.local.dao.SubjectDao
import id.agenda.app.data.local.entity.SubjectEntity
import kotlinx.coroutines.flow.Flow

class SubjectRepository(
    private val subjectDao: SubjectDao
) {
    fun observeAll(): Flow<List<SubjectEntity>> = subjectDao.observeAll()

    suspend fun getAllOnce(): List<SubjectEntity> = subjectDao.getAllOnce()

    suspend fun getById(id: Long): SubjectEntity? = subjectDao.getById(id)

    suspend fun getByName(name: String): SubjectEntity? = subjectDao.getByName(name)

    suspend fun insert(subject: SubjectEntity): Long = subjectDao.insert(subject)

    suspend fun update(subject: SubjectEntity) = subjectDao.update(subject)

    suspend fun delete(subject: SubjectEntity) = subjectDao.delete(subject)
}
