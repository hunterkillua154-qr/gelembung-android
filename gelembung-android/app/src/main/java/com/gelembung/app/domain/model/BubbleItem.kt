package com.gelembung.app.domain.model

data class BubbleItem(
    val id: Long = 0L,
    val name: String,
    val url: String,
    val icon: String = "chat",
    val packageName: String? = null,
    val positionX: Float = 0f,
    val positionY: Float = 240f,
    val isActive: Boolean = true,
    val orderIndex: Int = 0,
    val bubbleType: BubbleType = BubbleType.WEB,
    val createdAt: Long = System.currentTimeMillis(),
    val updatedAt: Long = System.currentTimeMillis()
)
