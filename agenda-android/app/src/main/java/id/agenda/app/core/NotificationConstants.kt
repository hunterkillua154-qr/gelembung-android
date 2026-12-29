package id.agenda.app.core

object NotificationConstants {
    // Versi channel baru agar perangkat menerapkan pengaturan nada & getar terbaru.
    const val CHANNEL_TASK_ID: String = "agenda_task_reminders_v2"
    const val CHANNEL_EXAM_ID: String = "agenda_exam_reminders_v2"
    const val LEGACY_CHANNEL_TASK_ID: String = "agenda_task_reminders"
    const val LEGACY_CHANNEL_EXAM_ID: String = "agenda_exam_reminders"

    const val EXTRA_REMINDER_ID: String = "extra_reminder_id"
    const val EXTRA_REMINDER_KIND: String = "extra_reminder_kind"
    const val EXTRA_TITLE: String = "extra_title"
    const val EXTRA_BODY: String = "extra_body"

    // Pola getar singkat total 1.610 ms (di bawah batas 2 detik).
    val REMINDER_VIBRATION_PATTERN: LongArray = longArrayOf(0L, 400L, 180L, 400L, 180L, 450L)

    const val DEFAULT_TASK_REMINDER_MINUTES: Int = 1440 // 1 hari sebelum
    const val TASK_STAGE_5_DAYS_MINUTES: Int = 7200 // 5 hari sebelum
    const val EXAM_STAGE_14_DAYS_OFFSET: Int = 14
    const val EXAM_STAGE_7_DAYS_OFFSET: Int = 7
    const val EXAM_STAGE_3_DAYS_OFFSET: Int = 3
    const val EXAM_STAGE_2_DAYS_OFFSET: Int = 2
    const val EXAM_STAGE_1_DAY_OFFSET: Int = 1
}
