package com.gelembung.app.domain.model

enum class BubbleType(val raw: String) {
    WEB("WEB"),
    APP_SHORTCUT("APP_SHORTCUT");

    companion object {
        fun fromRaw(value: String): BubbleType {
            return entries.firstOrNull { it.raw.equals(value, ignoreCase = true) } ?: WEB
        }
    }
}
