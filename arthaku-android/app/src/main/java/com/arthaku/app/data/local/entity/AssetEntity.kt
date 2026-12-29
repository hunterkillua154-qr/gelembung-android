package com.arthaku.app.data.local.entity

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "assets")
data class AssetEntity(
    @PrimaryKey
    @ColumnInfo(name = "id")
    val id: String,
    @ColumnInfo(name = "category_name")
    val categoryName: String,
    @ColumnInfo(name = "product_name")
    val productName: String,
    @ColumnInfo(name = "target_allocation_pct")
    val targetAllocationPct: Double,
    @ColumnInfo(name = "annual_return_assumption_pct")
    val annualReturnAssumptionPct: Double,
    @ColumnInfo(name = "accent_color_hex")
    val accentColorHex: Long,
    @ColumnInfo(name = "sort_order")
    val sortOrder: Int
)
