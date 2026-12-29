package id.agenda.app.data.local.relation

import androidx.room.Embedded
import androidx.room.Relation
import id.agenda.app.data.local.entity.ExamEntity
import id.agenda.app.data.local.entity.StudyChecklistEntity
import id.agenda.app.data.local.entity.SubjectEntity

data class ExamWithDetails(
    @Embedded
    val exam: ExamEntity,

    @Relation(
        parentColumn = "subject_id",
        entityColumn = "id"
    )
    val subject: SubjectEntity,

    @Relation(
        parentColumn = "id",
        entityColumn = "exam_id"
    )
    val checklist: List<StudyChecklistEntity>
) {
    val completedChecklistCount: Int
        get() = checklist.count { it.isChecked }

    val sortedChecklist: List<StudyChecklistEntity>
        get() = checklist.sortedWith(compareBy<StudyChecklistEntity> { it.sortOrder }.thenBy { it.id })
}
