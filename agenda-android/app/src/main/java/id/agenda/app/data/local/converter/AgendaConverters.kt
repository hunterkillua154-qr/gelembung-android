package id.agenda.app.data.local.converter

import androidx.room.TypeConverter
import id.agenda.app.data.local.model.TaskPriority
import id.agenda.app.data.local.model.ThemeMode

class AgendaConverters {

    @TypeConverter
    fun fromTaskPriority(priority: TaskPriority): Int = priority.level

    @TypeConverter
    fun toTaskPriority(level: Int): TaskPriority = TaskPriority.fromLevel(level)

    @TypeConverter
    fun fromThemeMode(mode: ThemeMode): String = mode.name

    @TypeConverter
    fun toThemeMode(name: String): ThemeMode {
        return ThemeMode.entries.firstOrNull { it.name == name } ?: ThemeMode.SYSTEM
    }
}
