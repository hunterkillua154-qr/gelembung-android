package com.arthaku.app.data.local.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import com.arthaku.app.data.local.entity.MonthlyCheckEntity
import kotlinx.coroutines.flow.Flow

@Dao
interface MonthlyCheckDao {
    @Query("SELECT * FROM monthly_checks ORDER BY year_month DESC, asset_id ASC")
    fun observeAllChecks(): Flow<List<MonthlyCheckEntity>>

    @Query("SELECT * FROM monthly_checks WHERE year_month = :yearMonth ORDER BY asset_id ASC")
    fun observeChecksForMonth(yearMonth: String): Flow<List<MonthlyCheckEntity>>

    @Query("SELECT * FROM monthly_checks WHERE year_month = :yearMonth AND asset_id = :assetId LIMIT 1")
    suspend fun getCheck(yearMonth: String, assetId: String): MonthlyCheckEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(check: MonthlyCheckEntity): Long

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertAll(checks: List<MonthlyCheckEntity>)

    @Query("DELETE FROM monthly_checks")
    suspend fun deleteAll()
}
