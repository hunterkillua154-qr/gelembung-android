package com.arthaku.app.data.local.entity

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(
    tableName = "price_history",
    foreignKeys = [
        ForeignKey(
            entity = AssetEntity::class,
            parentColumns = ["id"],
            childColumns = ["asset_id"],
            onDelete = ForeignKey.CASCADE
        )
    ],
    indices = [
        Index(value = ["asset_id"]),
        Index(value = ["recorded_at"]),
        Index(value = ["asset_id", "recorded_at"])
    ]
)
data class PriceHistoryEntity(
    @PrimaryKey(autoGenerate = true)
    @ColumnInfo(name = "id")
    val id: Long = 0L,
    @ColumnInfo(name = "asset_id")
    val assetId: String,
    @ColumnInfo(name = "price_per_unit")
    val pricePerUnit: Double,
    @ColumnInfo(name = "recorded_at")
    val recordedAt: Long
)
