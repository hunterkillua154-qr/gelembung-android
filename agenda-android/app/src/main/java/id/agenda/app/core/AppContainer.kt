package id.agenda.app.core

import android.content.Context
import id.agenda.app.data.local.AgendaDatabase
import id.agenda.app.data.repository.BackupRepository
import id.agenda.app.data.repository.ExamRepository
import id.agenda.app.data.repository.ProgressRepository
import id.agenda.app.data.repository.ScheduleRepository
import id.agenda.app.data.repository.SettingRepository
import id.agenda.app.data.repository.SubjectRepository
import id.agenda.app.data.repository.TaskRepository
import id.agenda.app.reminder.ReminderScheduler

/**
 * Kontainer dependensi manual ringan untuk arsitektur offline tanpa library eksternal berlebih.
 */
class AppContainer(context: Context) {

    val database: AgendaDatabase = AgendaDatabase.getInstance(context)

    val subjectRepository: SubjectRepository by lazy {
        SubjectRepository(database.subjectDao())
    }

    val scheduleRepository: ScheduleRepository by lazy {
        ScheduleRepository(database.scheduleDao())
    }

    val taskRepository: TaskRepository by lazy {
        TaskRepository(database.taskDao())
    }

    val examRepository: ExamRepository by lazy {
        ExamRepository(database.examDao())
    }

    val progressRepository: ProgressRepository by lazy {
        ProgressRepository(database.progressDao())
    }

    val settingRepository: SettingRepository by lazy {
        SettingRepository(database.settingDao(), database.backupDao())
    }

    val backupRepository: BackupRepository by lazy {
        BackupRepository(database)
    }

    val reminderScheduler: ReminderScheduler by lazy {
        ReminderScheduler(context.applicationContext)
    }
}
