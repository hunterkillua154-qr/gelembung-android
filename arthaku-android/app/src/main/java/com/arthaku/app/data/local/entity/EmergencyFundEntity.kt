package com.arthaku.app.data.local.entity

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "emergency_fund")
data class EmergencyFundEntity(
    @PrimaryKey
    @ColumnInfo(name = "id")
    val id: Int = 1,
    @ColumnInfo(name = "target_amount_idr")
    val targetAmountIdr: Double = 3_000_000.0,
    @ColumnInfo(name = "collected_amount_idr")
    val collectedAmountIdr: Double = 0.0,
    @ColumnInfo(name = "updated_at")
    val updatedAt: Long = System.currentTimeMillis()
)
