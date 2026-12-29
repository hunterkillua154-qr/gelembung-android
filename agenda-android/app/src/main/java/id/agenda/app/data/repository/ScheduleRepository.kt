package id.agenda.app.data.repository

import id.agenda.app.data.local.dao.ScheduleDao
import id.agenda.app.data.local.entity.ScheduleItemEntity
import id.agenda.app.data.local.relation.ScheduleItemWithSubject
import kotlinx.coroutines.flow.Flow

class ScheduleRepository(
    private val scheduleDao: ScheduleDao
) {
    fun observeAllWithSubject(): Flow<List<ScheduleItemWithSubject>> =
        scheduleDao.observeAllWithSubject()

    fun observeByDayWithSubject(dayOfWeek: Int): Flow<List<ScheduleItemWithSubject>> =
        scheduleDao.observeByDayWithSubject(dayOfWeek)

    suspend fun getById(id: Long): ScheduleItemEntity? = scheduleDao.getById(id)

    suspend fun insert(item: ScheduleItemEntity): Long = scheduleDao.insert(item)

    suspend fun update(item: ScheduleItemEntity) = scheduleDao.update(item)

    suspend fun delete(item: ScheduleItemEntity) = scheduleDao.delete(item)

    suspend fun deleteById(id: Long) = scheduleDao.deleteById(id)
}
