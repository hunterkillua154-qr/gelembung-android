package com.gelembung.app.data.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import com.gelembung.app.data.entity.AppSettingEntity
import com.gelembung.app.domain.model.AppSetting
import kotlinx.coroutines.flow.Flow

@Dao
interface AppSettingDao {

    @Query("SELECT * FROM app_settings WHERE id = ${AppSetting.SINGLETON_ID} LIMIT 1")
    fun observeSettings(): Flow<AppSettingEntity?>

    @Query("SELECT * FROM app_settings WHERE id = ${AppSetting.SINGLETON_ID} LIMIT 1")
    suspend fun getSettingsOnce(): AppSettingEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(entity: AppSettingEntity)
}
