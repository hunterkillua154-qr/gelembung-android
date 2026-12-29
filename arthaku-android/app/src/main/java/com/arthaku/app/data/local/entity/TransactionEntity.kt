package com.arthaku.app.data.local.entity

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(
    tableName = "transactions",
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
        Index(value = ["timestamp"]),
        Index(value = ["asset_id", "timestamp"])
    ]
)
data class TransactionEntity(
    @PrimaryKey(autoGenerate = true)
    @ColumnInfo(name = "id")
    val id: Long = 0L,
    @ColumnInfo(name = "asset_id")
    val assetId: String,
    @ColumnInfo(name = "type")
    val type: TransactionType,
    @ColumnInfo(name = "amount_idr")
    val amountIdr: Double,
    @ColumnInfo(name = "price_per_unit")
    val pricePerUnit: Double,
    @ColumnInfo(name = "units")
    val units: Double,
    @ColumnInfo(name = "fee_idr")
    val feeIdr: Double = 0.0,
    @ColumnInfo(name = "note")
    val note: String = "",
    @ColumnInfo(name = "timestamp")
    val timestamp: Long
)
