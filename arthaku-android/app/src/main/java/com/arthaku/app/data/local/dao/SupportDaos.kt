package com.arthaku.app.data.local.dao

import androidx.room.Dao
import androidx.room.Delete
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Update
import com.arthaku.app.data.local.entity.EmergencyFundEntity
import com.arthaku.app.data.local.entity.GoalEntity
import com.arthaku.app.data.local.entity.SettingEntity
import kotlinx.coroutines.flow.Flow

@Dao
interface GoalDao {
    @Query("SELECT * FROM goals ORDER BY target_date_epoch_millis ASC, id ASC")
    fun observeAllGoals(): Flow<List<GoalEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(goal: GoalEntity): Long

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(goals: List<GoalEntity>)

    @Update
    suspend fun update(goal: GoalEntity)

    @Delete
    suspend fun delete(goal: GoalEntity)

    @Query("DELETE FROM goals")
    suspend fun deleteAll()
}

@Dao
interface EmergencyFundDao {
    @Query("SELECT * FROM emergency_fund WHERE id = 1 LIMIT 1")
    fun observeEmergencyFund(): Flow<EmergencyFundEntity?>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(emergencyFund: EmergencyFundEntity)
}

@Dao
interface SettingDao {
    @Query("SELECT * FROM settings WHERE id = 1 LIMIT 1")
    fun observeSettings(): Flow<SettingEntity?>

    @Query("SELECT * FROM settings WHERE id = 1 LIMIT 1")
    suspend fun getSettingsOnce(): SettingEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(setting: SettingEntity)
}
