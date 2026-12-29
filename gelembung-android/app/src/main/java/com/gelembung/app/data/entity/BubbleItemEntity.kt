package com.gelembung.app.data.entity

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.Index
import androidx.room.PrimaryKey
import com.gelembung.app.domain.model.BubbleItem
import com.gelembung.app.domain.model.BubbleType

@Entity(
    tableName = "bubbles",
    indices = [
        Index(value = ["order_index"]),
        Index(value = ["is_active"])
    ]
)
data class BubbleItemEntity(
    @PrimaryKey(autoGenerate = true)
    val id: Long = 0L,
    val name: String,
    val url: String,
    val icon: String,
    @ColumnInfo(name = "package_name")
    val packageName: String?,
    @ColumnInfo(name = "position_x")
    val positionX: Float,
    @ColumnInfo(name = "position_y")
    val positionY: Float,
    @ColumnInfo(name = "is_active")
    val isActive: Boolean,
    @ColumnInfo(name = "order_index")
    val orderIndex: Int,
    @ColumnInfo(name = "bubble_type")
    val bubbleType: String,
    @ColumnInfo(name = "created_at")
    val createdAt: Long,
    @ColumnInfo(name = "updated_at")
    val updatedAt: Long
) {
    fun toDomain(): BubbleItem = BubbleItem(
        id = id,
        name = name,
        url = url,
        icon = icon,
        packageName = packageName,
        positionX = positionX,
        positionY = positionY,
        isActive = isActive,
        orderIndex = orderIndex,
        bubbleType = BubbleType.fromRaw(bubbleType),
        createdAt = createdAt,
        updatedAt = updatedAt
    )

    companion object {
        fun fromDomain(item: BubbleItem): BubbleItemEntity = BubbleItemEntity(
            id = item.id,
            name = item.name,
            url = item.url,
            icon = item.icon,
            packageName = item.packageName,
            positionX = item.positionX,
            positionY = item.positionY,
            isActive = item.isActive,
            orderIndex = item.orderIndex,
            bubbleType = item.bubbleType.raw,
            createdAt = item.createdAt,
            updatedAt = item.updatedAt
        )
    }
}
