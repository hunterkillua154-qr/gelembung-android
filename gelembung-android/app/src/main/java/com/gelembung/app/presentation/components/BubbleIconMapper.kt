package com.gelembung.app.presentation.components

import com.gelembung.app.R

object BubbleIconMapper {
    val ALL_ICON_KEYS: List<String> = listOf(
        "chat",
        "globe",
        "group",
        "mail",
        "forum",
        "camera",
        "megaphone",
        "shortcut"
    )

    fun drawableFor(key: String): Int {
        return when (key) {
            "chat" -> R.drawable.ic_bubble_chat
            "globe" -> R.drawable.ic_bubble_globe
            "group" -> R.drawable.ic_bubble_group
            "mail" -> R.drawable.ic_bubble_mail
            "forum" -> R.drawable.ic_bubble_forum
            "camera" -> R.drawable.ic_bubble_camera
            "megaphone" -> R.drawable.ic_bubble_megaphone
            "shortcut" -> R.drawable.ic_bubble_shortcut
            else -> R.drawable.ic_bubble_chat
        }
    }
}
