package com.gelembung.app.data.repository

import com.gelembung.app.data.dao.AppSettingDao
import com.gelembung.app.data.entity.AppSettingEntity
import com.gelembung.app.domain.model.AppSetting
import com.gelembung.app.utils.AppLogger
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.map

class SettingsRepository(
    private val appSettingDao: AppSettingDao
) {
    private val tag = "SettingsRepository"

    fun observeSettings(): Flow<AppSetting> {
        return appSettingDao.observeSettings()
            .map { entity -> entity?.toDomain() ?: AppSetting() }
            .catch { error ->
                AppLogger.e(tag, "Gagal mengobservasi pengaturan", error)
                emit(AppSetting())
            }
    }

    suspend fun getSettingsOnce(): AppSetting {
        return try {
            appSettingDao.getSettingsOnce()?.toDomain() ?: AppSetting()
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            AppLogger.e(tag, "Gagal membaca pengaturan", e)
            AppSetting()
        }
    }

    suspend fun updateSettings(transform: (AppSetting) -> AppSetting): Result<AppSetting> {
        return try {
            val current = getSettingsOnce()
            val candidate = transform(current)
            val updated = candidate.copy(
                id = AppSetting.SINGLETON_ID,
                bubbleSize = candidate.bubbleSize.coerceIn(
                    AppSetting.MIN_BUBBLE_SIZE_DP,
                    AppSetting.MAX_BUBBLE_SIZE_DP
                ),
                bubbleOpacity = candidate.bubbleOpacity.coerceIn(
                    AppSetting.MIN_BUBBLE_OPACITY,
                    AppSetting.MAX_BUBBLE_OPACITY
                ),
                batteryThreshold = candidate.batteryThreshold.coerceIn(
                    AppSetting.MIN_BATTERY_THRESHOLD,
                    AppSetting.MAX_BATTERY_THRESHOLD
                ),
                lastUpdated = System.currentTimeMillis()
            )
            appSettingDao.upsert(AppSettingEntity.fromDomain(updated))
            Result.success(updated)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            AppLogger.e(tag, "Gagal menyimpan pengaturan", e)
            Result.failure(e)
        }
    }
}
