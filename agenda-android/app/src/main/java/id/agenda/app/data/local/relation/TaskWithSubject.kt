package id.agenda.app.data.local.relation

import androidx.room.Embedded
import androidx.room.Relation
import id.agenda.app.data.local.entity.SubjectEntity
import id.agenda.app.data.local.entity.TaskEntity

data class TaskWithSubject(
    @Embedded
    val task: TaskEntity,

    @Relation(
        parentColumn = "subject_id",
        entityColumn = "id"
    )
    val subject: SubjectEntity
)
