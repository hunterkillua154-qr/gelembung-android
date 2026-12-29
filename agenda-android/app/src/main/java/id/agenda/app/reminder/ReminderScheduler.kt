package id.agenda.app.reminder

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import id.agenda.app.core.AppContainer
import id.agenda.app.core.DateTimeUtils
import id.agenda.app.core.NotificationConstants
import id.agenda.app.data.local.entity.ExamEntity
import id.agenda.app.data.local.entity.TaskEntity
import id.agenda.app.data.local.model.ReminderKind
import java.time.LocalDate

/**
 * Penjadwal pengingat 100% offline berbasis AlarmManager.
 * - Tugas/PR: pengingat sesuai reminderOffsetMinutes + pengingat otomatis H-5 sebelum tenggat.
 * - Ulangan: pengingat bertahap H-14, H-7, H-3, H-2, dan H-1 pada jam belajar default.
 */
class ReminderScheduler(
    private val context: Context
) {
    private val alarmManager: AlarmManager? =
        context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager

    fun scheduleTaskReminder(task: TaskEntity, subjectName: String = "Tugas") {
        cancelTaskReminder(task.id)
        if (!task.reminderEnabled || task.isCompleted || task.id <= 0L) return

        val now = System.currentTimeMillis()
        val safeSubject = subjectName.ifBlank { "Tugas" }
        val safeTitle = task.title.ifBlank { "PR sekolah" }
        val dueLabel = DateTimeUtils.formatEpochMillisDateTime(task.dueAtMillis)
        val primaryBody =
            "$safeSubject — tenggat $dueLabel. Jangan ditunda lagi, segera kerjakan dan selesaikan sekarang. Tenang, kamu pasti bisa menuntaskannya dengan baik."

        val triggerAtMillis = task.dueAtMillis - task.reminderOffsetMinutes * 60_000L
        if (triggerAtMillis > now) {
            scheduleExactOrFallback(
                requestCode = taskRequestCode(task.id, slot = 1),
                triggerAtMillis = triggerAtMillis,
                kind = ReminderKind.TASK_DUE,
                title = "WAKTUNYA KERJAKAN PR: $safeTitle",
                body = primaryBody
            )
        }

        // Pengingat otomatis H-5 (5 hari sebelum tenggat) bila belum dipilih sebagai offset utama.
        if (task.reminderOffsetMinutes != NotificationConstants.TASK_STAGE_5_DAYS_MINUTES) {
            val trigger5dMillis = task.dueAtMillis - NotificationConstants.TASK_STAGE_5_DAYS_MINUTES * 60_000L
            if (trigger5dMillis > now) {
                scheduleExactOrFallback(
                    requestCode = taskRequestCode(task.id, slot = 6),
                    triggerAtMillis = trigger5dMillis,
                    kind = ReminderKind.TASK_5_DAYS,
                    title = "INGAT PR H-5: $safeSubject",
                    body = "\"$safeTitle\" wajib dikumpulkan $dueLabel (5 hari lagi). Mulai cicil dari sekarang agar tidak menumpuk. Kamu pasti bisa menyelesaikannya tepat waktu."
                )
            }
        }
    }

    fun cancelTaskReminder(taskId: Long) {
        if (taskId <= 0L) return
        cancelAlarm(taskRequestCode(taskId, slot = 1))
        cancelAlarm(taskRequestCode(taskId, slot = 6))
    }

    fun scheduleExamReminders(
        exam: ExamEntity,
        subjectName: String = "Ulangan",
        reminderHour: Int = 19,
        reminderMinute: Int = 0
    ) {
        cancelExamReminders(exam.id)
        if (exam.isCompleted || exam.id <= 0L) return

        val examDate = LocalDate.ofEpochDay(exam.examDateEpochDay)
        val safeMinutes = (reminderHour.coerceIn(0, 23) * 60) + reminderMinute.coerceIn(0, 59)
        val now = System.currentTimeMillis()
        val safeSubject = subjectName.ifBlank { "Ulangan" }
        val safeTitle = exam.title.ifBlank { "Ulangan" }
        val safeTopic = exam.topicScope.ifBlank { "sesuai catatan belajar" }
        val examDateText = DateTimeUtils.formatShortDate(examDate)

        if (exam.reminder14dEnabled) {
            val trigger14 = DateTimeUtils.toEpochMillis(
                examDate.minusDays(NotificationConstants.EXAM_STAGE_14_DAYS_OFFSET.toLong()),
                safeMinutes
            )
            if (trigger14 > now) {
                scheduleExactOrFallback(
                    requestCode = examRequestCode(exam.id, slot = 2),
                    triggerAtMillis = trigger14,
                    kind = ReminderKind.EXAM_14_DAYS,
                    title = "PERINGATAN ULANGAN H-14: $safeSubject",
                    body = "$safeTitle ($examDateText) — 2 minggu lagi. Jangan menunda belajar, mulai kuasai materi: $safeTopic. Langkah awalmu hari ini akan sangat membantu, semangat!"
                )
            }
        }

        // Pengingat otomatis H-7 (1 minggu sebelum ulangan).
        val trigger7 = DateTimeUtils.toEpochMillis(
            examDate.minusDays(NotificationConstants.EXAM_STAGE_7_DAYS_OFFSET.toLong()),
            safeMinutes
        )
        if (trigger7 > now) {
            scheduleExactOrFallback(
                requestCode = examRequestCode(exam.id, slot = 7),
                triggerAtMillis = trigger7,
                kind = ReminderKind.EXAM_7_DAYS,
                title = "PERINGATAN ULANGAN H-7: $safeSubject",
                body = "$safeTitle ($examDateText) — tinggal 1 minggu lagi. Wajib mulai fokus dan atur jadwal belajarmu untuk materi: $safeTopic. Kamu mampu menghadapinya dengan siap!"
            )
        }

        if (exam.reminder3dEnabled) {
            val trigger3 = DateTimeUtils.toEpochMillis(
                examDate.minusDays(NotificationConstants.EXAM_STAGE_3_DAYS_OFFSET.toLong()),
                safeMinutes
            )
            if (trigger3 > now) {
                scheduleExactOrFallback(
                    requestCode = examRequestCode(exam.id, slot = 3),
                    triggerAtMillis = trigger3,
                    kind = ReminderKind.EXAM_3_DAYS,
                    title = "ULANGAN H-3: SEGERA BELAJAR ($safeSubject)",
                    body = "$safeTitle ($examDateText) — tinggal 3 hari lagi. Pastikan seluruh checklist belajar selesai dan perkuat materi: $safeTopic. Tetap tenang dan fokus, kamu hebat!"
                )
            }
        }

        // Pengingat otomatis H-2 (2 hari sebelum ulangan).
        val trigger2 = DateTimeUtils.toEpochMillis(
            examDate.minusDays(NotificationConstants.EXAM_STAGE_2_DAYS_OFFSET.toLong()),
            safeMinutes
        )
        if (trigger2 > now) {
            scheduleExactOrFallback(
                requestCode = examRequestCode(exam.id, slot = 8),
                triggerAtMillis = trigger2,
                kind = ReminderKind.EXAM_2_DAYS,
                title = "ULANGAN H-2: WAKTU SEMAKIN DEKAT ($safeSubject)",
                body = "$safeTitle ($examDateText) — tinggal 2 hari lagi. Jangan lengah, ulangi catatan penting dan latihan soal hari ini. Percaya diri dengan usahamu, terus semangat!"
            )
        }

        if (exam.reminder1dEnabled) {
            val trigger1 = DateTimeUtils.toEpochMillis(
                examDate.minusDays(NotificationConstants.EXAM_STAGE_1_DAY_OFFSET.toLong()),
                safeMinutes
            )
            if (trigger1 > now) {
                scheduleExactOrFallback(
                    requestCode = examRequestCode(exam.id, slot = 4),
                    triggerAtMillis = trigger1,
                    kind = ReminderKind.EXAM_1_DAY,
                    title = "BESOK ULANGAN! ($safeSubject)",
                    body = "$safeTitle pukul ${DateTimeUtils.formatMinutesOfDay(exam.examTimeMinutes)}. Tinjau ulang ringkasan akhir sekarang, siapkan perlengkapan, lalu istirahat cukup. Kamu sudah berusaha dengan baik, semoga berhasil!"
                )
            }
        }
    }

    fun cancelExamReminders(examId: Long) {
        if (examId <= 0L) return
        cancelAlarm(examRequestCode(examId, slot = 2))
        cancelAlarm(examRequestCode(examId, slot = 7))
        cancelAlarm(examRequestCode(examId, slot = 3))
        cancelAlarm(examRequestCode(examId, slot = 8))
        cancelAlarm(examRequestCode(examId, slot = 4))
    }

    suspend fun rescheduleAll(container: AppContainer) {
        val now = System.currentTimeMillis()
        val settings = container.settingRepository.getSettingOnce()
        val subjectsById = container.subjectRepository.getAllOnce().associateBy { it.id }

        val upcomingTasks = container.taskRepository.getUpcomingWithReminders(now)
        upcomingTasks.forEach { task ->
            val subjectName = subjectsById[task.subjectId]?.name ?: "Tugas"
            scheduleTaskReminder(task, subjectName)
        }

        val upcomingExams = container.examRepository.getUpcomingExams(now)
        upcomingExams.forEach { exam ->
            val subjectName = subjectsById[exam.subjectId]?.name ?: "Ulangan"
            scheduleExamReminders(
                exam = exam,
                subjectName = subjectName,
                reminderHour = settings.defaultExamReminderHour,
                reminderMinute = settings.defaultExamReminderMinute
            )
        }
    }

    private fun scheduleExactOrFallback(
        requestCode: Int,
        triggerAtMillis: Long,
        kind: ReminderKind,
        title: String,
        body: String
    ) {
        val manager = alarmManager ?: return
        val intent = Intent(context, ReminderAlarmReceiver::class.java).apply {
            putExtra(NotificationConstants.EXTRA_REMINDER_ID, requestCode)
            putExtra(NotificationConstants.EXTRA_REMINDER_KIND, kind.name)
            putExtra(NotificationConstants.EXTRA_TITLE, title)
            putExtra(NotificationConstants.EXTRA_BODY, body)
        }
        val pendingIntent = PendingIntent.getBroadcast(
            context,
            requestCode,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val canUseExact = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            manager.canScheduleExactAlarms()
        } else {
            true
        }

        if (canUseExact) {
            try {
                manager.setExactAndAllowWhileIdle(
                    AlarmManager.RTC_WAKEUP,
                    triggerAtMillis,
                    pendingIntent
                )
                return
            } catch (_: SecurityException) {
                // Fallback ke alarm hemat daya jika izin exact alarm dicabut
            }
        }

        manager.setAndAllowWhileIdle(
            AlarmManager.RTC_WAKEUP,
            triggerAtMillis,
            pendingIntent
        )
    }

    private fun cancelAlarm(requestCode: Int) {
        val manager = alarmManager ?: return
        val intent = Intent(context, ReminderAlarmReceiver::class.java)
        val pendingIntent = PendingIntent.getBroadcast(
            context,
            requestCode,
            intent,
            PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
        )
        if (pendingIntent != null) {
            manager.cancel(pendingIntent)
            pendingIntent.cancel()
        }
    }

    private fun taskRequestCode(taskId: Long, slot: Int = 1): Int =
        ((taskId and 0x03FFFFFFL).toInt() * 10) + slot

    private fun examRequestCode(examId: Long, slot: Int): Int =
        ((examId and 0x03FFFFFFL).toInt() * 10) + slot
}
