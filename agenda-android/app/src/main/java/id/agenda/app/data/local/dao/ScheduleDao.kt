package id.agenda.app.data.local.dao

import androidx.room.Dao
import androidx.room.Delete
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Transaction
import androidx.room.Update
import id.agenda.app.data.local.entity.ScheduleItemEntity
import id.agenda.app.data.local.relation.ScheduleItemWithSubject
import kotlinx.coroutines.flow.Flow

@Dao
interface ScheduleDao {

    @Transaction
    @Query("SELECT * FROM schedule_items ORDER BY day_of_week ASC, start_minutes ASC")
    fun observeAllWithSubject(): Flow<List<ScheduleItemWithSubject>>

    @Transaction
    @Query("SELECT * FROM schedule_items WHERE day_of_week = :dayOfWeek ORDER BY start_minutes ASC")
    fun observeByDayWithSubject(dayOfWeek: Int): Flow<List<ScheduleItemWithSubject>>

    @Query("SELECT * FROM schedule_items ORDER BY day_of_week ASC, start_minutes ASC")
    suspend fun getAllOnce(): List<ScheduleItemEntity>

    @Query("SELECT * FROM schedule_items WHERE id = :id LIMIT 1")
    suspend fun getById(id: Long): ScheduleItemEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(item: ScheduleItemEntity): Long

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(items: List<ScheduleItemEntity>): List<Long>

    @Update
    suspend fun update(item: ScheduleItemEntity)

    @Delete
    suspend fun delete(item: ScheduleItemEntity)

    @Query("DELETE FROM schedule_items WHERE id = :id")
    suspend fun deleteById(id: Long)

    @Query("DELETE FROM schedule_items")
    suspend fun deleteAll()
}
