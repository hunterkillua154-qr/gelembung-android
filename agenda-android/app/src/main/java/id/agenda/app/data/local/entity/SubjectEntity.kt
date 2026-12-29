package id.agenda.app.data.local.entity

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(
    tableName = "subjects",
    indices = [
        Index(value = ["name"], unique = true)
    ]
)
data class SubjectEntity(
    @PrimaryKey(autoGenerate = true)
    val id: Long = 0L,

    @ColumnInfo(name = "name")
    val name: String,

    @ColumnInfo(name = "short_code")
    val shortCode: String,

    @ColumnInfo(name = "color_hex")
    val colorHex: String = "#1E3A5F",

    @ColumnInfo(name = "default_room")
    val defaultRoom: String = "",

    @ColumnInfo(name = "default_teacher")
    val defaultTeacher: String = "",

    @ColumnInfo(name = "created_at")
    val createdAt: Long = System.currentTimeMillis()
)
