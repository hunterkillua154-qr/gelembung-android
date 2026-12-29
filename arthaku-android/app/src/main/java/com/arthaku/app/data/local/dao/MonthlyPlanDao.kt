package com.arthaku.app.data.local.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import com.arthaku.app.data.local.entity.MonthlyPlanEntity
import kotlinx.coroutines.flow.Flow

@Dao
interface MonthlyPlanDao {
    @Query("SELECT * FROM monthly_plan WHERE id = 1 LIMIT 1")
    fun observePlan(): Flow<MonthlyPlanEntity?>

    @Query("SELECT * FROM monthly_plan WHERE id = 1 LIMIT 1")
    suspend fun getPlanOnce(): MonthlyPlanEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(plan: MonthlyPlanEntity)
}
