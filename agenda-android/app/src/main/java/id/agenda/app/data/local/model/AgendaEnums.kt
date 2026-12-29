package id.agenda.app.data.local.model

enum class TaskPriority(val level: Int, val label: String) {
    LOW(1, "RENDAH"),
    MEDIUM(2, "SEDANG"),
    HIGH(3, "TINGGI");

    companion object {
        fun fromLevel(level: Int): TaskPriority {
            return entries.firstOrNull { it.level == level } ?: MEDIUM
        }
    }
}

enum class ThemeMode(val label: String) {
    SYSTEM("Ikuti Sistem"),
    LIGHT("Terang"),
    DARK("Gelap")
}

enum class TaskFilter(val label: String) {
    ALL("Semua"),
    PENDING("Belum"),
    COMPLETED("Selesai")
}

enum class ReminderKind {
    TASK_DUE,
    TASK_5_DAYS,
    EXAM_14_DAYS,
    EXAM_7_DAYS,
    EXAM_3_DAYS,
    EXAM_2_DAYS,
    EXAM_1_DAY
}
