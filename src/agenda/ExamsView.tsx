import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Pencil, Plus, Trash2, X } from 'lucide-react';
import { AgendaData, ExamItem } from './types';
import {
  addDaysIso,
  countdownLabel,
  daysUntil,
  formatShortDate,
  isSubjectUrgentForTarget,
  todayIso,
} from './utils';
import {
  ClayTag,
  ConfirmModal,
  EmptyState,
  FieldLabel,
  ModalSheet,
  SectionTitle,
  SegmentChip,
  SquareCheckBox,
  SubjectSelect,
} from './components';

interface ExamsViewProps {
  data: AgendaData;
  onSave: (
    exam: Omit<ExamItem, 'id'>,
    checklistLines: string[],
    existingId: number | null
  ) => void;
  onToggleExam: (id: number, checked: boolean) => void;
  onDeleteExam: (id: number) => void;
  onToggleChecklist: (id: number, checked: boolean) => void;
  onAddChecklist: (examId: number, title: string) => void;
  onDeleteChecklist: (id: number) => void;
  onAddSubject: (name: string, shortCode: string) => number;
}

export const ExamsView: React.FC<ExamsViewProps> = ({
  data,
  onSave,
  onToggleExam,
  onDeleteExam,
  onToggleChecklist,
  onAddChecklist,
  onDeleteChecklist,
  onAddSubject,
}) => {
  const [expandedId, setExpandedId] = useState<number | null>(() => {
    const upcoming = [...data.exams]
      .filter((e) => !e.isCompleted)
      .sort((a, b) => `${a.examDate}T${a.examTime}`.localeCompare(`${b.examDate}T${b.examTime}`));
    return upcoming[0]?.id ?? data.exams[0]?.id ?? null;
  });
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<ExamItem | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ExamItem | null>(null);
  const [newTopicByExam, setNewTopicByExam] = useState<Record<number, string>>({});

  const subjectsById = new Map(data.subjects.map((s) => [s.id, s]));
  const [todayStr, setTodayStr] = useState<string>(() => todayIso());

  useEffect(() => {
    const syncDate = () => {
      const next = todayIso();
      setTodayStr((prev) => (prev !== next ? next : prev));
    };
    const timer = window.setInterval(syncDate, 30_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') syncDate();
    };
    window.addEventListener('focus', syncDate);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', syncDate);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const sortedExams = [...data.exams].sort((a, b) => {
    if (a.isCompleted !== b.isCompleted) return a.isCompleted ? 1 : -1;
    return `${a.examDate}T${a.examTime}`.localeCompare(`${b.examDate}T${b.examTime}`);
  });

  const upcomingCount = data.exams.filter((e) => !e.isCompleted).length;

  return (
    <div className="min-h-full px-5 pt-6 pb-32 space-y-4">
      <header className="clay-card-peach p-5">
        <p className="text-[12px] font-bold text-[#21352A]/80">
          {upcomingCount} mendatang · H-14 / H-7 / H-3 / H-2 / H-1 pukul {data.setting.defaultExamReminderTime}
        </p>
        <h1 className="mt-1 font-tab-title text-[28px] leading-tight font-semibold text-[#21352A]">
          Ulangan & Ujian
        </h1>
      </header>

      {sortedExams.length === 0 ? (
        <EmptyState
          message="Belum ada jadwal ulangan tercatat."
          detail="Catat bab materi, tanggal ujian, dan susun daftar materi belajar."
          actionLabel="Tambah Ulangan"
          onAction={() => {
            setEditing(null);
            setShowForm(true);
          }}
        />
      ) : (
        <div className="space-y-4">
          {sortedExams.map((exam, idx) => {
            const sub = subjectsById.get(exam.subjectId);
            const checklist = data.checklists.filter((c) => c.examId === exam.id);
            const checkedCount = checklist.filter((c) => c.isChecked).length;
            const ratio = checklist.length > 0 ? Math.round((checkedCount / checklist.length) * 100) : 0;
            const diff = daysUntil(exam.examDate, todayStr);
            const expanded = expandedId === exam.id;
            const stages = [
              exam.reminder14dEnabled ? 'H-14' : null,
              'H-7',
              exam.reminder3dEnabled ? 'H-3' : null,
              'H-2',
              exam.reminder1dEnabled ? 'H-1' : null,
            ].filter(Boolean);

            return (
              <div
                key={exam.id}
                style={{ animationDelay: `${idx * 40}ms` }}
                className={`clay-card p-4 animate-card-rise ${exam.isCompleted ? 'opacity-80' : ''}`}
              >
                <div
                  onClick={() => setExpandedId(expanded ? null : exam.id)}
                  className="flex items-start gap-3 -mr-2 cursor-pointer"
                >
                  <div
                    className={`w-14 h-14 rounded-[20px] shrink-0 flex flex-col items-center justify-center tabular-nums ${
                      exam.isCompleted ? 'clay-inset text-[var(--clay-muted)]' : 'clay-card-peach text-[#21352A]'
                    }`}
                    style={{ borderRadius: '20px' }}
                  >
                    <span className="font-display text-[17px] leading-none font-bold">
                      {exam.isCompleted ? 'OK' : diff >= 0 ? `H-${diff}` : `H+${Math.abs(diff)}`}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <ClayTag variant={exam.isCompleted ? 'neutral' : 'peach'}>
                        {sub?.shortCode ?? 'ULG'}
                      </ClayTag>
                      {!exam.isCompleted && stages.length > 0 && (
                        <ClayTag variant="yellow">{stages.join('/')}</ClayTag>
                      )}
                      {(() => {
                        if (exam.isCompleted) return null;
                        const status = isSubjectUrgentForTarget(
                          exam.subjectId,
                          data.grades,
                          data.gradeTargets
                        );
                        if (!status?.isUrgent) return null;
                        return (
                          <ClayTag variant="peach">
                            {`Penting · Target ≥ ${status.targetScore}`}
                          </ClayTag>
                        );
                      })()}
                    </div>
                    <p
                      className={`mt-1.5 font-display text-[17px] font-semibold leading-snug ${
                        exam.isCompleted
                          ? 'line-through text-[var(--clay-muted)]'
                          : 'text-[var(--clay-text)]'
                      }`}
                    >
                      {exam.title}
                    </p>
                    <p className="mt-0.5 text-[12.5px] font-semibold text-[var(--clay-muted)]">
                      Materi: {exam.topicScope}
                    </p>
                    <p
                      className={`mt-1 text-[12px] font-bold ${
                        exam.isCompleted
                          ? 'text-[var(--clay-muted)]'
                          : 'text-[#C86040] dark:text-[#FFC2A8]'
                      }`}
                    >
                      {exam.isCompleted ? 'Selesai' : countdownLabel(diff)} · {formatShortDate(exam.examDate)}, {exam.examTime}
                    </p>
                  </div>

                  <div className="flex flex-col items-center shrink-0">
                    <SquareCheckBox
                      checked={exam.isCompleted}
                      accent="rust"
                      label={exam.isCompleted ? 'Tandai ulangan belum selesai' : 'Tandai ulangan selesai'}
                      onChange={(checked) => onToggleExam(exam.id, checked)}
                    />
                    <button
                      type="button"
                      aria-label={expanded ? 'Tutup rincian' : 'Buka rencana belajar'}
                      onClick={(e) => {
                        e.stopPropagation();
                        setExpandedId(expanded ? null : exam.id);
                      }}
                      className="w-10 h-9 flex items-center justify-center text-[var(--clay-muted)] cursor-pointer clay-press-sm"
                    >
                      {expanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                {/* Progress bar mini */}
                {checklist.length > 0 && (
                  <div className="mt-3 flex items-center gap-2.5">
                    <div className="flex-1 h-2.5 rounded-full clay-inset overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#B9DFC2] to-[#315F4A] transition-all duration-300"
                        style={{ width: `${ratio}%` }}
                      />
                    </div>
                    <span className="text-[11.5px] font-extrabold text-[var(--clay-muted)] tabular-nums">
                      {checkedCount}/{checklist.length}
                    </span>
                  </div>
                )}

                {expanded && (
                  <div className="mt-4 clay-inset p-4 space-y-3">
                    {exam.studyNotes && (
                      <div>
                        <SectionTitle>Catatan Belajar</SectionTitle>
                        <p className="mt-1 text-[14px] text-[var(--clay-text)] leading-relaxed">
                          {exam.studyNotes}
                        </p>
                      </div>
                    )}

                    <div className="flex items-center justify-between">
                      <SectionTitle>Rencana Belajar</SectionTitle>
                      <span className="text-[12px] font-bold text-[#315F4A] dark:text-[#B9DFC2]">
                        {ratio}% siap
                      </span>
                    </div>

                    <div className="space-y-1">
                      {checklist.map((item) => (
                        <div key={item.id} className="flex items-center -ml-2.5">
                          <SquareCheckBox
                            checked={item.isChecked}
                            accent="rust"
                            label={item.isChecked ? `Batal centang ${item.itemTitle}` : `Centang ${item.itemTitle}`}
                            onChange={(checked) => onToggleChecklist(item.id, checked)}
                          />
                          <span
                            className={`flex-1 text-[14px] font-semibold ${
                              item.isChecked
                                ? 'line-through text-[var(--clay-muted)]'
                                : 'text-[var(--clay-text)]'
                            }`}
                          >
                            {item.itemTitle}
                          </span>
                          <button
                            type="button"
                            aria-label="Hapus item materi"
                            onClick={() => onDeleteChecklist(item.id)}
                            className="w-9 h-9 flex items-center justify-center text-[var(--clay-muted)] cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const val = (newTopicByExam[exam.id] ?? '').trim();
                        if (!val) return;
                        onAddChecklist(exam.id, val);
                        setNewTopicByExam((prev) => ({ ...prev, [exam.id]: '' }));
                      }}
                      className="flex gap-2"
                    >
                      <input
                        type="text"
                        value={newTopicByExam[exam.id] ?? ''}
                        onChange={(e) =>
                          setNewTopicByExam((prev) => ({ ...prev, [exam.id]: e.target.value }))
                        }
                        placeholder="Tambah materi belajar..."
                        className="flex-1 min-h-[44px] px-4 rounded-[18px] clay-card-sm text-[14px] text-[var(--clay-text)] focus:outline-none focus:ring-2 focus:ring-[#315F4A]/40"
                      />
                      <button
                        type="submit"
                        aria-label="Tambah materi"
                        className="w-11 h-11 shrink-0 clay-card-green flex items-center justify-center cursor-pointer clay-press"
                        style={{ borderRadius: '16px' }}
                      >
                        <Plus className="w-5 h-5" />
                      </button>
                    </form>

                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(exam);
                          setShowForm(true);
                        }}
                        className="min-h-[42px] px-4 rounded-[18px] clay-card-sm inline-flex items-center gap-1.5 text-[12px] font-bold text-[var(--clay-text)] cursor-pointer clay-press"
                      >
                        <Pencil className="w-3.5 h-3.5" /> Ubah
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDelete(exam)}
                        className="min-h-[42px] px-4 rounded-[18px] clay-card-peach inline-flex items-center gap-1.5 text-[12px] font-bold text-[#21352A] cursor-pointer clay-press"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Hapus
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <button
        type="button"
        aria-label="Tambah ulangan"
        onClick={() => {
          setEditing(null);
          setShowForm(true);
        }}
        className="fixed bottom-[94px] right-5 sm:right-[calc(50%-200px)] z-30 w-14 h-14 clay-card-peach flex items-center justify-center cursor-pointer clay-press"
        style={{ borderRadius: '22px' }}
      >
        <Plus className="w-6 h-6 text-[#21352A]" />
      </button>

      {showForm && (
        <ExamFormModal
          subjects={data.subjects}
          existing={editing}
          existingChecklist={
            editing ? data.checklists.filter((c) => c.examId === editing.id) : []
          }
          onAddSubject={onAddSubject}
          onSave={(payload, lines) => {
            onSave(payload, lines, editing?.id ?? null);
            setShowForm(false);
            setEditing(null);
          }}
          onClose={() => {
            setShowForm(false);
            setEditing(null);
          }}
        />
      )}

      {pendingDelete && (
        <ConfirmModal
          title="Hapus ulangan?"
          message={`"${pendingDelete.title}" beserta rencana belajar dan pengingat H-14/H-7/H-3/H-2/H-1 akan dihapus.`}
          onConfirm={() => {
            onDeleteExam(pendingDelete.id);
            setPendingDelete(null);
          }}
          onCancel={() => setPendingDelete(null)}
        />
      )}
    </div>
  );
};

const ExamFormModal: React.FC<{
  subjects: AgendaData['subjects'];
  existing: ExamItem | null;
  existingChecklist: AgendaData['checklists'];
  onAddSubject: (name: string, shortCode: string) => number;
  onSave: (exam: Omit<ExamItem, 'id'>, checklistLines: string[]) => void;
  onClose: () => void;
}> = ({ subjects, existing, existingChecklist, onAddSubject, onSave, onClose }) => {
  const [subjectId, setSubjectId] = useState<number | null>(
    existing?.subjectId ?? subjects[0]?.id ?? null
  );
  const [title, setTitle] = useState(existing?.title ?? '');
  const [topicScope, setTopicScope] = useState(existing?.topicScope ?? '');
  const [examDate, setExamDate] = useState(existing?.examDate ?? addDaysIso(todayIso(), 14));
  const [examTime, setExamTime] = useState(existing?.examTime ?? '07:30');
  const [studyNotes, setStudyNotes] = useState(existing?.studyNotes ?? '');
  const [checklistText, setChecklistText] = useState(
    existingChecklist.map((c) => c.itemTitle).join('\n')
  );
  const [r14, setR14] = useState(existing?.reminder14dEnabled ?? true);
  const [r3, setR3] = useState(existing?.reminder3dEnabled ?? true);
  const [r1, setR1] = useState(existing?.reminder1dEnabled ?? true);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectId) {
      setError('Pilih mata pelajaran terlebih dahulu.');
      return;
    }
    if (!title.trim()) {
      setError('Judul ulangan wajib diisi.');
      return;
    }
    if (!topicScope.trim()) {
      setError('Materi/bab wajib diisi.');
      return;
    }
    if (!examDate) {
      setError('Tanggal ulangan wajib diisi.');
      return;
    }
    const lines = checklistText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    onSave(
      {
        subjectId,
        title: title.trim(),
        topicScope: topicScope.trim(),
        examDate,
        examTime,
        studyNotes: studyNotes.trim(),
        reminder14dEnabled: r14,
        reminder3dEnabled: r3,
        reminder1dEnabled: r1,
        isCompleted: existing?.isCompleted ?? false,
      },
      lines
    );
  };

  return (
    <ModalSheet title={existing ? 'Ubah Ulangan' : 'Ulangan Baru'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <SubjectSelect
          subjects={subjects}
          value={subjectId}
          onChange={(id) => {
            setSubjectId(id);
            setError(null);
          }}
          onAddSubject={onAddSubject}
        />

        <div>
          <FieldLabel error={!title.trim() && !!error}>Judul Ulangan</FieldLabel>
          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setError(null);
            }}
            placeholder="Contoh: Ulangan Harian Bab 4"
            className="w-full min-h-[48px] px-4 clay-inset text-[15px] text-[var(--clay-text)] focus:outline-none focus:ring-2 focus:ring-[#315F4A]/40"
          />
        </div>

        <div>
          <FieldLabel error={!topicScope.trim() && !!error}>Materi / Bab</FieldLabel>
          <input
            type="text"
            value={topicScope}
            onChange={(e) => {
              setTopicScope(e.target.value);
              setError(null);
            }}
            placeholder="Contoh: Trigonometri & Identitas"
            className="w-full min-h-[48px] px-4 clay-inset text-[15px] text-[var(--clay-text)] focus:outline-none focus:ring-2 focus:ring-[#315F4A]/40"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <FieldLabel>Tanggal</FieldLabel>
            <input
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              className="w-full min-h-[48px] px-3.5 clay-inset text-[14px] font-semibold text-[var(--clay-text)] dark:[color-scheme:dark] focus:outline-none focus:ring-2 focus:ring-[#315F4A]/40"
            />
          </div>
          <div>
            <FieldLabel>Jam</FieldLabel>
            <input
              type="time"
              value={examTime}
              onChange={(e) => setExamTime(e.target.value)}
              className="w-full min-h-[48px] px-3.5 clay-inset text-[14px] font-semibold text-[var(--clay-text)] dark:[color-scheme:dark] focus:outline-none focus:ring-2 focus:ring-[#315F4A]/40"
            />
          </div>
        </div>

        <div>
          <FieldLabel>Catatan Belajar (Opsional)</FieldLabel>
          <textarea
            rows={2}
            value={studyNotes}
            onChange={(e) => setStudyNotes(e.target.value)}
            placeholder="Kisi-kisi atau rumus penting"
            className="w-full px-4 py-3 clay-inset text-[14px] text-[var(--clay-text)] focus:outline-none focus:ring-2 focus:ring-[#315F4A]/40"
          />
        </div>

        <div>
          <FieldLabel>Daftar Materi (Satu per baris)</FieldLabel>
          <textarea
            rows={3}
            value={checklistText}
            onChange={(e) => setChecklistText(e.target.value)}
            placeholder={'Ringkas bab 4\nKerjakan 10 soal latihan\nReview catatan kelas'}
            className="w-full px-4 py-3 clay-inset text-[14px] text-[var(--clay-text)] focus:outline-none focus:ring-2 focus:ring-[#315F4A]/40"
          />
        </div>

        <div>
          <FieldLabel>Pengingat Bertahap (Otomatis +H-7 &amp; H-2)</FieldLabel>
          <div className="grid grid-cols-3 gap-2">
            <SegmentChip
              label="H-14"
              selected={r14}
              accent="rust"
              onClick={() => setR14((v) => !v)}
            />
            <SegmentChip
              label="H-3"
              selected={r3}
              accent="rust"
              onClick={() => setR3((v) => !v)}
            />
            <SegmentChip
              label="H-1"
              selected={r1}
              accent="rust"
              onClick={() => setR1((v) => !v)}
            />
          </div>
        </div>

        {error && <p className="text-[13px] font-bold text-[#C86040] dark:text-[#FFC2A8]">{error}</p>}

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] px-5 rounded-[22px] clay-card-sm text-[13px] font-bold text-[var(--clay-text)] cursor-pointer clay-press"
          >
            Batal
          </button>
          <button
            type="submit"
            className="min-h-[48px] px-6 rounded-[22px] clay-card-peach font-display text-[14px] font-semibold text-[#21352A] cursor-pointer clay-press"
          >
            Simpan
          </button>
        </div>
      </form>
    </ModalSheet>
  );
};
