package com.arthaku.app.data.local.entity

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "settings")
data class SettingEntity(
    @PrimaryKey
    @ColumnInfo(name = "id")
    val id: Int = 1,
    @ColumnInfo(name = "is_dark_theme")
    val isDarkTheme: Boolean = true,
    @ColumnInfo(name = "hide_balances")
    val hideBalances: Boolean = false,
    @ColumnInfo(name = "app_lock_enabled")
    val appLockEnabled: Boolean = false,
    @ColumnInfo(name = "pin_hash")
    val pinHash: String = "",
    @ColumnInfo(name = "biometric_enabled")
    val biometricEnabled: Boolean = false,
    @ColumnInfo(name = "is_sample_data_loaded")
    val isSampleDataLoaded: Boolean = false,
    @ColumnInfo(name = "celebration_effects_enabled")
    val celebrationEffectsEnabled: Boolean = true
)
