package com.arthaku.app.data.local.dao

import androidx.room.Dao
import androidx.room.Delete
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import com.arthaku.app.data.local.entity.PriceHistoryEntity
import kotlinx.coroutines.flow.Flow

@Dao
interface PriceHistoryDao {
    @Query("SELECT * FROM price_history ORDER BY recorded_at ASC, id ASC")
    fun observeAllPriceHistory(): Flow<List<PriceHistoryEntity>>

    @Query("SELECT * FROM price_history WHERE asset_id = :assetId ORDER BY recorded_at DESC, id DESC")
    fun observePriceHistoryForAsset(assetId: String): Flow<List<PriceHistoryEntity>>

    @Query("SELECT * FROM price_history WHERE asset_id = :assetId ORDER BY recorded_at DESC, id DESC LIMIT 1")
    suspend fun getLatestPriceForAsset(assetId: String): PriceHistoryEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(entry: PriceHistoryEntity): Long

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(entries: List<PriceHistoryEntity>)

    @Delete
    suspend fun delete(entry: PriceHistoryEntity)

    @Query("DELETE FROM price_history")
    suspend fun deleteAll()
}
