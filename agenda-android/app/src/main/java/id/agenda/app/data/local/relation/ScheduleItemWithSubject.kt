package id.agenda.app.data.local.relation

import androidx.room.Embedded
import androidx.room.Relation
import id.agenda.app.data.local.entity.ScheduleItemEntity
import id.agenda.app.data.local.entity.SubjectEntity

data class ScheduleItemWithSubject(
    @Embedded
    val scheduleItem: ScheduleItemEntity,

    @Relation(
        parentColumn = "subject_id",
        entityColumn = "id"
    )
    val subject: SubjectEntity
)
