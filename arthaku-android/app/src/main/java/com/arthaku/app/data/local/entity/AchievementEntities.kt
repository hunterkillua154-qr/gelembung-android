package com.arthaku.app.data.local.entity

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "badge_unlocks")
data class BadgeUnlockEntity(
    @PrimaryKey
    @ColumnInfo(name = "badge_id")
    val badgeId: String,
    @ColumnInfo(name = "unlocked_at")
    val unlockedAt: Long
)

@Entity(tableName = "user_progress")
data class UserProgressEntity(
    @PrimaryKey
    @ColumnInfo(name = "id")
    val id: Int = 1,
    @ColumnInfo(name = "total_xp")
    val totalXp: Int = 0,
    @ColumnInfo(name = "current_level_number")
    val currentLevelNumber: Int = 1,
    @ColumnInfo(name = "best_streak_months")
    val bestStreakMonths: Int = 0,
    @ColumnInfo(name = "last_updated_at")
    val lastUpdatedAt: Long = System.currentTimeMillis()
)
