package com.gelembung.app.data.dao

import androidx.room.Dao
import androidx.room.Delete
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Transaction
import androidx.room.Update
import com.gelembung.app.data.entity.BubbleItemEntity
import kotlinx.coroutines.flow.Flow

@Dao
interface BubbleDao {

    @Query("SELECT * FROM bubbles ORDER BY order_index ASC, id ASC")
    fun observeAll(): Flow<List<BubbleItemEntity>>

    @Query("SELECT * FROM bubbles WHERE is_active = 1 ORDER BY order_index ASC, id ASC")
    fun observeActive(): Flow<List<BubbleItemEntity>>

    @Query("SELECT * FROM bubbles ORDER BY order_index ASC, id ASC")
    suspend fun getAllOnce(): List<BubbleItemEntity>

    @Query("SELECT * FROM bubbles WHERE is_active = 1 ORDER BY order_index ASC, id ASC")
    suspend fun getActiveOnce(): List<BubbleItemEntity>

    @Query("SELECT * FROM bubbles WHERE id = :id LIMIT 1")
    suspend fun getById(id: Long): BubbleItemEntity?

    @Query("SELECT COALESCE(MAX(order_index), -1) + 1 FROM bubbles")
    suspend fun getNextOrderIndex(): Int

    @Insert(onConflict = OnConflictStrategy.ABORT)
    suspend fun insert(entity: BubbleItemEntity): Long

    @Update
    suspend fun update(entity: BubbleItemEntity): Int

    @Delete
    suspend fun delete(entity: BubbleItemEntity): Int

    @Query("DELETE FROM bubbles WHERE id = :id")
    suspend fun deleteById(id: Long): Int

    @Query("UPDATE bubbles SET position_x = :x, position_y = :y, updated_at = :updatedAt WHERE id = :id")
    suspend fun updatePosition(id: Long, x: Float, y: Float, updatedAt: Long): Int

    @Query("UPDATE bubbles SET order_index = :orderIndex, updated_at = :updatedAt WHERE id = :id")
    suspend fun updateOrder(id: Long, orderIndex: Int, updatedAt: Long): Int

    @Query("UPDATE bubbles SET is_active = :isActive, updated_at = :updatedAt WHERE id = :id")
    suspend fun updateActiveStatus(id: Long, isActive: Boolean, updatedAt: Long): Int

    @Query("UPDATE bubbles SET is_active = :isActive, updated_at = :updatedAt")
    suspend fun setAllActive(isActive: Boolean, updatedAt: Long): Int

    @Transaction
    suspend fun updateOrdersBatch(orderedIds: List<Long>, updatedAt: Long) {
        orderedIds.forEachIndexed { index, id ->
            updateOrder(id = id, orderIndex = index, updatedAt = updatedAt)
        }
    }

    @Transaction
    suspend fun updatePositionsBatch(positions: Map<Long, Pair<Float, Float>>, updatedAt: Long) {
        positions.forEach { (id, pos) ->
            updatePosition(id = id, x = pos.first, y = pos.second, updatedAt = updatedAt)
        }
    }
}
