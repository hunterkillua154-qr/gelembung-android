package com.arthaku.app.data.local.entity

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(
    tableName = "goals",
    indices = [
        Index(value = ["target_date_epoch_millis"])
    ]
)
data class GoalEntity(
    @PrimaryKey(autoGenerate = true)
    @ColumnInfo(name = "id")
    val id: Long = 0L,
    @ColumnInfo(name = "name")
    val name: String,
    @ColumnInfo(name = "target_amount_idr")
    val targetAmountIdr: Double,
    @ColumnInfo(name = "current_saved_idr")
    val currentSavedIdr: Double = 0.0,
    @ColumnInfo(name = "target_date_epoch_millis")
    val targetDateEpochMillis: Long,
    @ColumnInfo(name = "is_linked_to_portfolio")
    val isLinkedToPortfolio: Boolean = true,
    @ColumnInfo(name = "created_at")
    val createdAt: Long
)
