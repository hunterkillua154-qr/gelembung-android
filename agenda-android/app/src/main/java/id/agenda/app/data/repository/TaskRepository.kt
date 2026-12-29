package id.agenda.app.data.repository

import id.agenda.app.data.local.dao.TaskDao
import id.agenda.app.data.local.entity.TaskEntity
import id.agenda.app.data.local.relation.TaskWithSubject
import kotlinx.coroutines.flow.Flow

class TaskRepository(
    private val taskDao: TaskDao
) {
    fun observeAllWithSubject(): Flow<List<TaskWithSubject>> =
        taskDao.observeAllWithSubject()

    fun observePendingWithSubject(): Flow<List<TaskWithSubject>> =
        taskDao.observePendingWithSubject()

    fun observeInDateRangeWithSubject(
        startEpochDay: Long,
        endEpochDay: Long
    ): Flow<List<TaskWithSubject>> =
        taskDao.observeInDateRangeWithSubject(startEpochDay, endEpochDay)

    fun observeByDateWithSubject(epochDay: Long): Flow<List<TaskWithSubject>> =
        taskDao.observeByDateWithSubject(epochDay)

    fun observeDatesWithTasks(
        startEpochDay: Long,
        endEpochDay: Long
    ): Flow<List<Long>> =
        taskDao.observeDatesWithTasks(startEpochDay, endEpochDay)

    suspend fun getById(id: Long): TaskEntity? = taskDao.getById(id)

    suspend fun getUpcomingWithReminders(nowMillis: Long): List<TaskEntity> =
        taskDao.getUpcomingWithReminders(nowMillis)

    suspend fun insert(task: TaskEntity): Long = taskDao.insert(task)

    suspend fun update(task: TaskEntity) = taskDao.update(task)

    suspend fun toggleCompleted(taskId: Long, completed: Boolean) {
        val now = System.currentTimeMillis()
        taskDao.setCompleted(
            taskId = taskId,
            completed = completed,
            completedAtMillis = if (completed) now else null,
            updatedAt = now
        )
    }

    suspend fun delete(task: TaskEntity) = taskDao.delete(task)

    suspend fun deleteById(id: Long) = taskDao.deleteById(id)
}
