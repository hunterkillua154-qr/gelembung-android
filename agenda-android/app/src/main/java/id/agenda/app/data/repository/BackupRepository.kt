package id.agenda.app.data.repository

import android.content.ContentResolver
import android.net.Uri
import id.agenda.app.data.local.AgendaDatabase
import id.agenda.app.data.local.entity.ExamEntity
import id.agenda.app.data.local.entity.ExamGradeEntity
import id.agenda.app.data.local.entity.GradeTargetEntity
import id.agenda.app.data.local.entity.ScheduleItemEntity
import id.agenda.app.data.local.entity.SettingEntity
import id.agenda.app.data.local.entity.StudyChecklistEntity
import id.agenda.app.data.local.entity.SubjectEntity
import id.agenda.app.data.local.entity.TaskEntity
import id.agenda.app.data.local.entity.WeeklyReflectionEntity
import id.agenda.app.data.local.model.TaskPriority
import id.agenda.app.data.local.model.ThemeMode
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject

data class BackupSummary(
    val subjects: Int,
    val schedules: Int,
    val tasks: Int,
    val exams: Int,
    val checklists: Int,
    val reflections: Int = 0,
    val grades: Int = 0,
    val gradeTargets: Int = 0
)

private const val MAX_BACKUP_BYTES = 5 * 1024 * 1024

/**
 * Ekspor & impor seluruh data Agenda dalam format JSON 100% offline
 * lewat Storage Access Framework (tanpa internet, tanpa server).
 */
class BackupRepository(
    private val database: AgendaDatabase
) {
    suspend fun exportToUri(contentResolver: ContentResolver, uri: Uri): BackupSummary =
        withContext(Dispatchers.IO) {
            val subjects = database.subjectDao().getAllOnce()
            val schedules = database.scheduleDao().getAllOnce()
            val tasks = database.taskDao().getAllOnce()
            val exams = database.examDao().getAllExamsOnce()
            val checklists = database.examDao().getAllChecklistsOnce()
            val reflections = database.progressDao().getAllReflectionsOnce()
            val grades = database.progressDao().getAllGradesOnce()
            val gradeTargets = database.progressDao().getAllTargetsOnce()
            val setting = database.settingDao().getSettingOnce() ?: SettingEntity()

            val root = JSONObject().apply {
                put("app", "Agenda")
                put("schemaVersion", 2)
                put("exportedAt", System.currentTimeMillis())

                put("subjects", JSONArray().apply {
                    subjects.forEach { s ->
                        put(JSONObject().apply {
                            put("id", s.id)
                            put("name", s.name)
                            put("shortCode", s.shortCode)
                            put("colorHex", s.colorHex)
                            put("defaultRoom", s.defaultRoom)
                            put("defaultTeacher", s.defaultTeacher)
                            put("createdAt", s.createdAt)
                        })
                    }
                })

                put("schedules", JSONArray().apply {
                    schedules.forEach { item ->
                        put(JSONObject().apply {
                            put("id", item.id)
                            put("subjectId", item.subjectId)
                            put("dayOfWeek", item.dayOfWeek)
                            put("startMinutes", item.startMinutes)
                            put("endMinutes", item.endMinutes)
                            put("room", item.room)
                            put("teacher", item.teacher)
                            put("notes", item.notes)
                        })
                    }
                })

                put("tasks", JSONArray().apply {
                    tasks.forEach { t ->
                        put(JSONObject().apply {
                            put("id", t.id)
                            put("subjectId", t.subjectId)
                            put("title", t.title)
                            put("description", t.description)
                            put("dueDateEpochDay", t.dueDateEpochDay)
                            put("dueTimeMinutes", t.dueTimeMinutes)
                            put("dueAtMillis", t.dueAtMillis)
                            put("priority", t.priority.level)
                            put("isCompleted", t.isCompleted)
                            if (t.completedAtMillis != null) {
                                put("completedAtMillis", t.completedAtMillis)
                            } else {
                                put("completedAtMillis", JSONObject.NULL)
                            }
                            put("reminderEnabled", t.reminderEnabled)
                            put("reminderOffsetMinutes", t.reminderOffsetMinutes)
                            put("createdAt", t.createdAt)
                            put("updatedAt", t.updatedAt)
                        })
                    }
                })

                put("exams", JSONArray().apply {
                    exams.forEach { e ->
                        put(JSONObject().apply {
                            put("id", e.id)
                            put("subjectId", e.subjectId)
                            put("title", e.title)
                            put("topicScope", e.topicScope)
                            put("examDateEpochDay", e.examDateEpochDay)
                            put("examTimeMinutes", e.examTimeMinutes)
                            put("examAtMillis", e.examAtMillis)
                            put("studyNotes", e.studyNotes)
                            put("reminder14dEnabled", e.reminder14dEnabled)
                            put("reminder3dEnabled", e.reminder3dEnabled)
                            put("reminder1dEnabled", e.reminder1dEnabled)
                            put("isCompleted", e.isCompleted)
                            put("createdAt", e.createdAt)
                            put("updatedAt", e.updatedAt)
                        })
                    }
                })

                put("checklists", JSONArray().apply {
                    checklists.forEach { c ->
                        put(JSONObject().apply {
                            put("id", c.id)
                            put("examId", c.examId)
                            put("itemTitle", c.itemTitle)
                            put("isChecked", c.isChecked)
                            put("sortOrder", c.sortOrder)
                            put("createdAt", c.createdAt)
                        })
                    }
                })

                put("reflections", JSONArray().apply {
                    reflections.forEach { r ->
                        put(JSONObject().apply {
                            put("id", r.id)
                            put("weekStartEpochDay", r.weekStartEpochDay)
                            put("learnedText", r.learnedText)
                            put("improveText", r.improveText)
                            put("updatedAtMillis", r.updatedAtMillis)
                        })
                    }
                })

                put("grades", JSONArray().apply {
                    grades.forEach { g ->
                        put(JSONObject().apply {
                            put("id", g.id)
                            put("subjectId", g.subjectId)
                            if (g.examId != null) {
                                put("examId", g.examId)
                            } else {
                                put("examId", JSONObject.NULL)
                            }
                            put("title", g.title)
                            put("score", g.score.toDouble())
                            put("dateEpochDay", g.dateEpochDay)
                            put("createdAtMillis", g.createdAtMillis)
                        })
                    }
                })

                put("gradeTargets", JSONArray().apply {
                    gradeTargets.forEach { t ->
                        put(JSONObject().apply {
                            put("subjectId", t.subjectId)
                            put("targetScore", t.targetScore.toDouble())
                            put("updatedAtMillis", t.updatedAtMillis)
                        })
                    }
                })

                put("setting", JSONObject().apply {
                    put("themeMode", setting.themeMode.name)
                    put("defaultTaskReminderMinutes", setting.defaultTaskReminderMinutes)
                    put("defaultExamReminderHour", setting.defaultExamReminderHour)
                    put("defaultExamReminderMinute", setting.defaultExamReminderMinute)
                    put("updatedAt", setting.updatedAt)
                })
            }

            contentResolver.openOutputStream(uri)?.use { stream ->
                stream.write(root.toString(2).toByteArray(Charsets.UTF_8))
                stream.flush()
            } ?: throw IllegalStateException("Tidak dapat membuka berkas tujuan cadangan.")

            database.settingDao().updateLastBackupTimestamp(System.currentTimeMillis())

            BackupSummary(
                subjects = subjects.size,
                schedules = schedules.size,
                tasks = tasks.size,
                exams = exams.size,
                checklists = checklists.size,
                reflections = reflections.size,
                grades = grades.size,
                gradeTargets = gradeTargets.size
            )
        }

    suspend fun importFromUri(contentResolver: ContentResolver, uri: Uri): BackupSummary =
        withContext(Dispatchers.IO) {
            val rawBytes = contentResolver.openInputStream(uri)?.use { stream ->
                val buffer = ByteArray(8192)
                val out = java.io.ByteArrayOutputStream()
                var total = 0
                while (true) {
                    val read = stream.read(buffer)
                    if (read == -1) break
                    total += read
                    if (total > MAX_BACKUP_BYTES) {
                        throw IllegalArgumentException("Ukuran berkas cadangan terlalu besar (maksimal 5 MB).")
                    }
                    out.write(buffer, 0, read)
                }
                out.toByteArray()
            } ?: throw IllegalStateException("Tidak dapat membaca berkas cadangan.")

            val rawJson = rawBytes.toString(Charsets.UTF_8)
            val root = JSONObject(rawJson)
            if (root.optString("app") != "Agenda") {
                throw IllegalArgumentException("Format berkas tidak dikenali sebagai cadangan Agenda.")
            }

            val subjects = buildList {
                val arr = root.optJSONArray("subjects") ?: JSONArray()
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    add(
                        SubjectEntity(
                            id = o.getLong("id"),
                            name = o.getString("name"),
                            shortCode = o.optString(
                                "shortCode",
                                o.getString("name").take(3).uppercase(id.agenda.app.core.DateTimeUtils.LOCALE_ID)
                            ),
                            colorHex = o.optString("colorHex", "#1E3A5F"),
                            defaultRoom = o.optString("defaultRoom", ""),
                            defaultTeacher = o.optString("defaultTeacher", ""),
                            createdAt = o.optLong("createdAt", System.currentTimeMillis())
                        )
                    )
                }
            }

            val schedules = buildList {
                val arr = root.optJSONArray("schedules") ?: JSONArray()
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    add(
                        ScheduleItemEntity(
                            id = o.getLong("id"),
                            subjectId = o.getLong("subjectId"),
                            dayOfWeek = o.getInt("dayOfWeek").coerceIn(1, 7),
                            startMinutes = o.getInt("startMinutes").coerceIn(0, 1439),
                            endMinutes = o.getInt("endMinutes").coerceIn(0, 1439),
                            room = o.optString("room", ""),
                            teacher = o.optString("teacher", ""),
                            notes = o.optString("notes", "")
                        )
                    )
                }
            }

            val tasks = buildList {
                val arr = root.optJSONArray("tasks") ?: JSONArray()
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    val completedAt = if (o.isNull("completedAtMillis")) null else o.optLong("completedAtMillis")
                    add(
                        TaskEntity(
                            id = o.getLong("id"),
                            subjectId = o.getLong("subjectId"),
                            title = o.getString("title"),
                            description = o.optString("description", ""),
                            dueDateEpochDay = o.getLong("dueDateEpochDay"),
                            dueTimeMinutes = o.optInt("dueTimeMinutes", 1439),
                            dueAtMillis = o.getLong("dueAtMillis"),
                            priority = TaskPriority.fromLevel(o.optInt("priority", 2)),
                            isCompleted = o.optBoolean("isCompleted", false),
                            completedAtMillis = completedAt,
                            reminderEnabled = o.optBoolean("reminderEnabled", true),
                            reminderOffsetMinutes = o.optInt("reminderOffsetMinutes", 1440),
                            createdAt = o.optLong("createdAt", System.currentTimeMillis()),
                            updatedAt = o.optLong("updatedAt", System.currentTimeMillis())
                        )
                    )
                }
            }

            val exams = buildList {
                val arr = root.optJSONArray("exams") ?: JSONArray()
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    add(
                        ExamEntity(
                            id = o.getLong("id"),
                            subjectId = o.getLong("subjectId"),
                            title = o.getString("title"),
                            topicScope = o.optString("topicScope", ""),
                            examDateEpochDay = o.getLong("examDateEpochDay"),
                            examTimeMinutes = o.optInt("examTimeMinutes", 450),
                            examAtMillis = o.getLong("examAtMillis"),
                            studyNotes = o.optString("studyNotes", ""),
                            reminder14dEnabled = o.optBoolean("reminder14dEnabled", true),
                            reminder3dEnabled = o.optBoolean("reminder3dEnabled", true),
                            reminder1dEnabled = o.optBoolean("reminder1dEnabled", true),
                            isCompleted = o.optBoolean("isCompleted", false),
                            createdAt = o.optLong("createdAt", System.currentTimeMillis()),
                            updatedAt = o.optLong("updatedAt", System.currentTimeMillis())
                        )
                    )
                }
            }

            val checklists = buildList {
                val arr = root.optJSONArray("checklists") ?: JSONArray()
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    add(
                        StudyChecklistEntity(
                            id = o.getLong("id"),
                            examId = o.getLong("examId"),
                            itemTitle = o.getString("itemTitle"),
                            isChecked = o.optBoolean("isChecked", false),
                            sortOrder = o.optInt("sortOrder", i),
                            createdAt = o.optLong("createdAt", System.currentTimeMillis())
                        )
                    )
                }
            }

            val subjectIds = subjects.map { it.id }.toSet()
            val reflections = buildList {
                val arr = root.optJSONArray("reflections") ?: JSONArray()
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    add(
                        WeeklyReflectionEntity(
                            id = o.optLong("id", 0L),
                            weekStartEpochDay = o.getLong("weekStartEpochDay"),
                            learnedText = o.optString("learnedText", ""),
                            improveText = o.optString("improveText", ""),
                            updatedAtMillis = o.optLong("updatedAtMillis", System.currentTimeMillis())
                        )
                    )
                }
            }

            val grades = buildList {
                val arr = root.optJSONArray("grades") ?: JSONArray()
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    val subjectId = o.getLong("subjectId")
                    if (subjectId !in subjectIds) continue
                    val examId = if (o.isNull("examId")) null else o.optLong("examId")
                    add(
                        ExamGradeEntity(
                            id = o.optLong("id", 0L),
                            subjectId = subjectId,
                            examId = examId,
                            title = o.optString("title", "Ulangan"),
                            score = o.optDouble("score", 0.0).toFloat().coerceIn(0f, 100f),
                            dateEpochDay = o.getLong("dateEpochDay"),
                            createdAtMillis = o.optLong("createdAtMillis", System.currentTimeMillis())
                        )
                    )
                }
            }

            val gradeTargets = buildList {
                val arr = root.optJSONArray("gradeTargets") ?: JSONArray()
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    val subjectId = o.getLong("subjectId")
                    if (subjectId !in subjectIds) continue
                    add(
                        GradeTargetEntity(
                            subjectId = subjectId,
                            targetScore = o.optDouble("targetScore", 85.0).toFloat().coerceIn(0f, 100f),
                            updatedAtMillis = o.optLong("updatedAtMillis", System.currentTimeMillis())
                        )
                    )
                }
            }

            val settingObj = root.optJSONObject("setting")
            val setting = settingObj?.let { s ->
                val modeName = s.optString("themeMode", ThemeMode.SYSTEM.name)
                val themeMode = ThemeMode.entries.firstOrNull { it.name == modeName } ?: ThemeMode.SYSTEM
                SettingEntity(
                    id = SettingEntity.SINGLETON_ID,
                    themeMode = themeMode,
                    defaultTaskReminderMinutes = s.optInt("defaultTaskReminderMinutes", 1440),
                    defaultExamReminderHour = s.optInt("defaultExamReminderHour", 19).coerceIn(0, 23),
                    defaultExamReminderMinute = s.optInt("defaultExamReminderMinute", 0).coerceIn(0, 59),
                    lastBackupAtMillis = System.currentTimeMillis(),
                    updatedAt = System.currentTimeMillis()
                )
            }

            database.backupDao().restoreSnapshot(
                subjects = subjects,
                schedules = schedules,
                tasks = tasks,
                exams = exams,
                checklists = checklists,
                reflections = reflections,
                grades = grades,
                gradeTargets = gradeTargets,
                setting = setting
            )

            BackupSummary(
                subjects = subjects.size,
                schedules = schedules.size,
                tasks = tasks.size,
                exams = exams.size,
                checklists = checklists.size,
                reflections = reflections.size,
                grades = grades.size,
                gradeTargets = gradeTargets.size
            )
        }
}
