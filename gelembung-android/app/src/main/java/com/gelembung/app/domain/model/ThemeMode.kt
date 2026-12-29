package com.gelembung.app.domain.model

enum class ThemeMode(val raw: String) {
    LIGHT("LIGHT"),
    DARK("DARK"),
    SYSTEM("SYSTEM");

    companion object {
        fun fromRaw(value: String): ThemeMode {
            return entries.firstOrNull { it.raw.equals(value, ignoreCase = true) } ?: SYSTEM
        }
    }
}
