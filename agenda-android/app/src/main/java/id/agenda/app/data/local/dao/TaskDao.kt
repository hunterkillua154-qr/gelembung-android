package id.agenda.app.data.local.dao

import androidx.room.Dao
import androidx.room.Delete
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Transaction
import androidx.room.Update
import id.agenda.app.data.local.entity.TaskEntity
import id.agenda.app.data.local.relation.TaskWithSubject
import kotlinx.coroutines.flow.Flow

@Dao
interface TaskDao {

    @Transaction
    @Query("SELECT * FROM tasks ORDER BY is_completed ASC, due_at_millis ASC")
    fun observeAllWithSubject(): Flow<List<TaskWithSubject>>

    @Transaction
    @Query(
        "SELECT * FROM tasks " +
            "WHERE is_completed = 0 " +
            "ORDER BY due_at_millis ASC"
    )
    fun observePendingWithSubject(): Flow<List<TaskWithSubject>>

    @Transaction
    @Query(
        "SELECT * FROM tasks " +
            "WHERE due_date_epoch_day BETWEEN :startEpochDay AND :endEpochDay " +
            "ORDER BY due_at_millis ASC"
    )
    fun observeInDateRangeWithSubject(
        startEpochDay: Long,
        endEpochDay: Long
    ): Flow<List<TaskWithSubject>>

    @Transaction
    @Query(
        "SELECT * FROM tasks " +
            "WHERE due_date_epoch_day = :epochDay " +
            "ORDER BY is_completed ASC, due_time_minutes ASC"
    )
    fun observeByDateWithSubject(epochDay: Long): Flow<List<TaskWithSubject>>

    @Query("SELECT * FROM tasks ORDER BY due_at_millis ASC")
    suspend fun getAllOnce(): List<TaskEntity>

    @Query("SELECT * FROM tasks WHERE id = :id LIMIT 1")
    suspend fun getById(id: Long): TaskEntity?

    @Query("SELECT * FROM tasks WHERE is_completed = 0 AND reminder_enabled = 1 AND due_at_millis > :nowMillis")
    suspend fun getUpcomingWithReminders(nowMillis: Long): List<TaskEntity>

    @Query(
        "SELECT DISTINCT due_date_epoch_day FROM tasks " +
            "WHERE due_date_epoch_day BETWEEN :startEpochDay AND :endEpochDay"
    )
    fun observeDatesWithTasks(
        startEpochDay: Long,
        endEpochDay: Long
    ): Flow<List<Long>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(task: TaskEntity): Long

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(tasks: List<TaskEntity>): List<Long>

    @Update
    suspend fun update(task: TaskEntity)

    @Query(
        "UPDATE tasks SET is_completed = :completed, completed_at_millis = :completedAtMillis, " +
            "updated_at = :updatedAt WHERE id = :taskId"
    )
    suspend fun setCompleted(
        taskId: Long,
        completed: Boolean,
        completedAtMillis: Long?,
        updatedAt: Long = System.currentTimeMillis()
    )

    @Delete
    suspend fun delete(task: TaskEntity)

    @Query("DELETE FROM tasks WHERE id = :id")
    suspend fun deleteById(id: Long)

    @Query("DELETE FROM tasks")
    suspend fun deleteAll()
}
