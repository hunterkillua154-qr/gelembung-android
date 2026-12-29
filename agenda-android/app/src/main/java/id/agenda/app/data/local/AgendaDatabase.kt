package id.agenda.app.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.TypeConverters
import androidx.room.migration.Migration
import androidx.sqlite.db.SupportSQLiteDatabase
import id.agenda.app.data.local.converter.AgendaConverters
import id.agenda.app.data.local.dao.BackupDao
import id.agenda.app.data.local.dao.ExamDao
import id.agenda.app.data.local.dao.ProgressDao
import id.agenda.app.data.local.dao.ScheduleDao
import id.agenda.app.data.local.dao.SettingDao
import id.agenda.app.data.local.dao.SubjectDao
import id.agenda.app.data.local.dao.TaskDao
import id.agenda.app.data.local.entity.ExamEntity
import id.agenda.app.data.local.entity.ExamGradeEntity
import id.agenda.app.data.local.entity.GradeTargetEntity
import id.agenda.app.data.local.entity.ScheduleItemEntity
import id.agenda.app.data.local.entity.SettingEntity
import id.agenda.app.data.local.entity.StudyChecklistEntity
import id.agenda.app.data.local.entity.SubjectEntity
import id.agenda.app.data.local.entity.TaskEntity
import id.agenda.app.data.local.entity.WeeklyReflectionEntity
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

@Database(
    entities = [
        SubjectEntity::class,
        ScheduleItemEntity::class,
        TaskEntity::class,
        ExamEntity::class,
        StudyChecklistEntity::class,
        SettingEntity::class,
        WeeklyReflectionEntity::class,
        ExamGradeEntity::class,
        GradeTargetEntity::class
    ],
    version = 2,
    exportSchema = true
)
@TypeConverters(AgendaConverters::class)
abstract class AgendaDatabase : RoomDatabase() {

    abstract fun subjectDao(): SubjectDao
    abstract fun scheduleDao(): ScheduleDao
    abstract fun taskDao(): TaskDao
    abstract fun examDao(): ExamDao
    abstract fun settingDao(): SettingDao
    abstract fun backupDao(): BackupDao
    abstract fun progressDao(): ProgressDao

    companion object {
        const val DATABASE_NAME: String = "agenda_database"

        val MIGRATION_1_2: Migration = object : Migration(1, 2) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL(
                    """
                    CREATE TABLE IF NOT EXISTS `weekly_reflections` (
                        `id` INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
                        `weekStartEpochDay` INTEGER NOT NULL,
                        `learnedText` TEXT NOT NULL,
                        `improveText` TEXT NOT NULL,
                        `updatedAtMillis` INTEGER NOT NULL
                    )
                    """.trimIndent()
                )
                db.execSQL(
                    "CREATE UNIQUE INDEX IF NOT EXISTS `index_weekly_reflections_weekStartEpochDay` ON `weekly_reflections` (`weekStartEpochDay`)"
                )
                db.execSQL(
                    """
                    CREATE TABLE IF NOT EXISTS `exam_grades` (
                        `id` INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
                        `subjectId` INTEGER NOT NULL,
                        `examId` INTEGER,
                        `title` TEXT NOT NULL,
                        `score` REAL NOT NULL,
                        `dateEpochDay` INTEGER NOT NULL,
                        `createdAtMillis` INTEGER NOT NULL,
                        FOREIGN KEY(`subjectId`) REFERENCES `subjects`(`id`) ON UPDATE NO ACTION ON DELETE CASCADE
                    )
                    """.trimIndent()
                )
                db.execSQL(
                    "CREATE INDEX IF NOT EXISTS `index_exam_grades_subjectId` ON `exam_grades` (`subjectId`)"
                )
                db.execSQL(
                    "CREATE INDEX IF NOT EXISTS `index_exam_grades_examId` ON `exam_grades` (`examId`)"
                )
                db.execSQL(
                    """
                    CREATE TABLE IF NOT EXISTS `grade_targets` (
                        `subjectId` INTEGER PRIMARY KEY NOT NULL,
                        `targetScore` REAL NOT NULL,
                        `updatedAtMillis` INTEGER NOT NULL,
                        FOREIGN KEY(`subjectId`) REFERENCES `subjects`(`id`) ON UPDATE NO ACTION ON DELETE CASCADE
                    )
                    """.trimIndent()
                )
            }
        }

        @Volatile
        private var INSTANCE: AgendaDatabase? = null

        fun getInstance(context: Context): AgendaDatabase {
            return INSTANCE ?: synchronized(this) {
                val instance = Room.databaseBuilder(
                    context.applicationContext,
                    AgendaDatabase::class.java,
                    DATABASE_NAME
                )
                    .addMigrations(MIGRATION_1_2)
                    .addCallback(AgendaDatabaseCallback())
                    .build()
                INSTANCE = instance
                instance
            }
        }
    }

    private class AgendaDatabaseCallback : Callback() {
        override fun onCreate(db: SupportSQLiteDatabase) {
            super.onCreate(db)
            CoroutineScope(SupervisorJob() + Dispatchers.IO).launch {
                INSTANCE?.let { database ->
                    database.settingDao().upsert(SettingEntity())
                    val initialSubjects = listOf(
                        SubjectEntity(name = "Matematika", shortCode = "MTK", colorHex = "#1E3A5F"),
                        SubjectEntity(name = "Bahasa Indonesia", shortCode = "IND", colorHex = "#2E4A62"),
                        SubjectEntity(name = "Bahasa Inggris", shortCode = "ING", colorHex = "#3A506B"),
                        SubjectEntity(name = "Fisika", shortCode = "FIS", colorHex = "#C1693A"),
                        SubjectEntity(name = "Kimia", shortCode = "KIM", colorHex = "#8C4D2D"),
                        SubjectEntity(name = "Biologi", shortCode = "BIO", colorHex = "#3F5948"),
                        SubjectEntity(name = "Sejarah", shortCode = "SEJ", colorHex = "#6A513B"),
                        SubjectEntity(name = "Informatika", shortCode = "INF", colorHex = "#22252B")
                    )
                    database.subjectDao().insertAll(initialSubjects)
                }
            }
        }
    }
}
