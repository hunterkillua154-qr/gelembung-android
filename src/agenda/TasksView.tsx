import React, { useEffect, useState } from 'react';
import { Bell, Plus, Trash2 } from 'lucide-react';
import { AgendaData, TaskFilter, TaskItem, TaskPriority } from './types';
import {
  PRIORITY_LABELS,
  TASK_REMINDER_OPTIONS,
  addDaysIso,
  countdownLabel,
  daysUntil,
  formatShortDate,
  reminderOffsetLabel,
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
  subjectClayStyle,
} from './components';

interface TasksViewProps {
  data: AgendaData;
  onSave: (item: Omit<TaskItem, 'id'>, existingId: number | null) => void;
  onToggle: (id: number, checked: boolean) => void;
  onDelete: (id: number) => void;
  onAddSubject: (name: string, shortCode: string) => number;
}

export const TasksView: React.FC<TasksViewProps> = ({
  data,
  onSave,
  onToggle,
  onDelete,
  onAddSubject,
}) => {
  const [filter, setFilter] = useState<TaskFilter>('ALL');
  const [subjectFilter, setSubjectFilter] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<TaskItem | null>(null);
  const [pendingDelete, setPendingDelete] = useState<TaskItem | null>(null);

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

  const pendingCount = data.tasks.filter((t) => !t.isCompleted).length;

  const filtered = data.tasks
    .filter((t) => {
      const okStatus =
        filter === 'ALL' ? true : filter === 'PENDING' ? !t.isCompleted : t.isCompleted;
      const okSubject = subjectFilter === null || t.subjectId === subjectFilter;
      return okStatus && okSubject;
    })
    .sort((a, b) => {
      if (a.isCompleted !== b.isCompleted) return a.isCompleted ? 1 : -1;
      return `${a.dueDate}T${a.dueTime}`.localeCompare(`${b.dueDate}T${b.dueTime}`);
    });

  return (
    <div className="min-h-full px-5 pt-6 pb-32 space-y-4">
      <header className="clay-card-green p-5">
        <p className="text-[12px] font-bold text-white/80">{pendingCount} tugas belum selesai</p>
        <h1 className="mt-1 font-tab-title text-[28px] leading-tight font-semibold text-white">
          PR & Tugas
        </h1>
      </header>

      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { id: 'ALL', label: 'Semua' },
              { id: 'PENDING', label: 'Belum' },
              { id: 'COMPLETED', label: 'Selesai' },
            ] as Array<{ id: TaskFilter; label: string }>
          ).map((f) => (
            <SegmentChip
              key={f.id}
              label={f.label}
              selected={filter === f.id}
              onClick={() => setFilter(f.id)}
            />
          ))}
        </div>

        <div className="flex gap-2 overflow-x-auto agenda-scrollbar py-1 -mx-5 px-5">
          <SegmentChip
            label="Semua Mapel"
            selected={subjectFilter === null}
            onClick={() => setSubjectFilter(null)}
          />
          {data.subjects.map((s) => (
            <SegmentChip
              key={s.id}
              label={s.shortCode}
              selected={subjectFilter === s.id}
              onClick={() => setSubjectFilter(s.id)}
            />
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          message="Belum ada tugas. Waktunya santai sebentar!"
          detail={
            filter !== 'ALL' || subjectFilter !== null
              ? 'Tidak ada tugas yang cocok dengan filter aktif.'
              : 'Catat mata pelajaran, tenggat, prioritas, dan pengingat otomatis.'
          }
          actionLabel="Tambah PR"
          onAction={() => {
            setEditing(null);
            setShowForm(true);
          }}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((task, idx) => {
            const sub = subjectsById.get(task.subjectId);
            const diff = daysUntil(task.dueDate, todayStr);
            const isUrgent = !task.isCompleted && (diff <= 1 || task.priority === 'HIGH');
            const style = subjectClayStyle(task.subjectId);
            return (
              <div
                key={task.id}
                style={{ animationDelay: `${idx * 35}ms` }}
                onClick={() => {
                  setEditing(task);
                  setShowForm(true);
                }}
                className={`clay-card p-4 pr-2 flex items-start gap-2 cursor-pointer clay-press animate-card-rise ${
                  task.isCompleted ? 'opacity-75' : ''
                }`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold ${style.className}`}
                    >
                      {sub?.shortCode ?? 'TGS'}
                    </span>
                    <ClayTag
                      variant={
                        task.priority === 'HIGH'
                          ? 'peach'
                          : task.priority === 'MEDIUM'
                          ? 'yellow'
                          : 'neutral'
                      }
                    >
                      {PRIORITY_LABELS[task.priority]}
                    </ClayTag>
                    {task.reminderEnabled && !task.isCompleted && (
                      <Bell className="w-3.5 h-3.5 text-[var(--clay-muted)]" />
                    )}
                  </div>

                  <p
                    className={`mt-2 font-display text-[17px] font-semibold leading-snug ${
                      task.isCompleted
                        ? 'line-through text-[var(--clay-muted)]'
                        : 'text-[var(--clay-text)]'
                    }`}
                  >
                    {task.title}
                  </p>
                  {task.description && (
                    <p className="mt-0.5 text-[13px] text-[var(--clay-muted)] line-clamp-2">
                      {task.description}
                    </p>
                  )}
                  <p
                    className={`mt-1.5 text-[12.5px] font-bold ${
                      isUrgent
                        ? 'text-[#C86040] dark:text-[#FFC2A8]'
                        : 'text-[var(--clay-muted)]'
                    }`}
                  >
                    {task.isCompleted ? 'Selesai' : countdownLabel(diff)} · {formatShortDate(task.dueDate)}, {task.dueTime}
                  </p>
                </div>

                <div className="flex flex-col items-center shrink-0">
                  <SquareCheckBox
                    checked={task.isCompleted}
                    accent={isUrgent ? 'rust' : 'navy'}
                    label={task.isCompleted ? 'Tandai tugas belum selesai' : 'Tandai tugas selesai'}
                    onChange={(checked) => onToggle(task.id, checked)}
                  />
                  <button
                    type="button"
                    aria-label="Hapus tugas"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPendingDelete(task);
                    }}
                    className="w-10 h-10 rounded-[14px] flex items-center justify-center text-[#C86040] dark:text-[#FFC2A8] cursor-pointer clay-press-sm"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <button
        type="button"
        aria-label="Tambah tugas"
        onClick={() => {
          setEditing(null);
          setShowForm(true);
        }}
        className="fixed bottom-[94px] right-5 sm:right-[calc(50%-200px)] z-30 w-14 h-14 clay-card-green flex items-center justify-center cursor-pointer clay-press"
        style={{ borderRadius: '22px' }}
      >
        <Plus className="w-6 h-6" />
      </button>

      {showForm && (
        <TaskFormModal
          subjects={data.subjects}
          defaultReminderMinutes={data.setting.defaultTaskReminderMinutes}
          existing={editing}
          onAddSubject={onAddSubject}
          onSave={(payload) => {
            onSave(payload, editing?.id ?? null);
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
          title="Hapus tugas?"
          message={`"${pendingDelete.title}"${subjectsById.get(pendingDelete.subjectId)?.name ? ` (${subjectsById.get(pendingDelete.subjectId)?.name})` : ''} akan dihapus permanen.`}
          onConfirm={() => {
            onDelete(pendingDelete.id);
            setPendingDelete(null);
          }}
          onCancel={() => setPendingDelete(null)}
        />
      )}
    </div>
  );
};

const TaskFormModal: React.FC<{
  subjects: AgendaData['subjects'];
  defaultReminderMinutes: number;
  existing: TaskItem | null;
  onAddSubject: (name: string, shortCode: string) => number;
  onSave: (item: Omit<TaskItem, 'id'>) => void;
  onClose: () => void;
}> = ({ subjects, defaultReminderMinutes, existing, onAddSubject, onSave, onClose }) => {
  const [subjectId, setSubjectId] = useState<number | null>(
    existing?.subjectId ?? subjects[0]?.id ?? null
  );
  const [title, setTitle] = useState(existing?.title ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [dueDate, setDueDate] = useState(existing?.dueDate ?? addDaysIso(todayIso(), 1));
  const [dueTime, setDueTime] = useState(existing?.dueTime ?? '20:00');
  const [priority, setPriority] = useState<TaskPriority>(existing?.priority ?? 'MEDIUM');
  const [reminderEnabled, setReminderEnabled] = useState(existing?.reminderEnabled ?? true);
  const [reminderOffsetMinutes, setReminderOffsetMinutes] = useState(
    existing?.reminderOffsetMinutes ?? defaultReminderMinutes
  );
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectId) {
      setError('Pilih mata pelajaran terlebih dahulu.');
      return;
    }
    if (!title.trim()) {
      setError('Judul tugas wajib diisi.');
      return;
    }
    if (!dueDate) {
      setError('Tanggal tenggat wajib diisi.');
      return;
    }
    onSave({
      subjectId,
      title: title.trim(),
      description: description.trim(),
      dueDate,
      dueTime,
      priority,
      isCompleted: existing?.isCompleted ?? false,
      reminderEnabled,
      reminderOffsetMinutes,
    });
  };

  return (
    <ModalSheet title={existing ? 'Ubah Tugas' : 'Tugas Baru'} onClose={onClose}>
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
          <FieldLabel error={!title.trim() && !!error}>Judul Tugas</FieldLabel>
          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setError(null);
            }}
            placeholder="Contoh: Latihan soal halaman 42"
            className="w-full min-h-[48px] px-4 clay-inset text-[15px] text-[var(--clay-text)] focus:outline-none focus:ring-2 focus:ring-[#315F4A]/40"
          />
        </div>

        <div>
          <FieldLabel>Deskripsi (Opsional)</FieldLabel>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Detail atau catatan pengerjaan"
            className="w-full px-4 py-3 clay-inset text-[15px] text-[var(--clay-text)] focus:outline-none focus:ring-2 focus:ring-[#315F4A]/40"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <FieldLabel>Tanggal</FieldLabel>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => {
                setDueDate(e.target.value);
                setError(null);
              }}
              className="w-full min-h-[48px] px-3.5 clay-inset text-[14px] font-semibold text-[var(--clay-text)] dark:[color-scheme:dark] focus:outline-none focus:ring-2 focus:ring-[#315F4A]/40"
            />
          </div>
          <div>
            <FieldLabel>Jam</FieldLabel>
            <input
              type="time"
              value={dueTime}
              onChange={(e) => setDueTime(e.target.value)}
              className="w-full min-h-[48px] px-3.5 clay-inset text-[14px] font-semibold text-[var(--clay-text)] dark:[color-scheme:dark] focus:outline-none focus:ring-2 focus:ring-[#315F4A]/40"
            />
          </div>
        </div>

        <div>
          <FieldLabel>Prioritas</FieldLabel>
          <div className="grid grid-cols-3 gap-2">
            {(['LOW', 'MEDIUM', 'HIGH'] as TaskPriority[]).map((p) => (
              <SegmentChip
                key={p}
                label={PRIORITY_LABELS[p]}
                selected={priority === p}
                accent={p === 'HIGH' ? 'rust' : 'navy'}
                onClick={() => setPriority(p)}
              />
            ))}
          </div>
        </div>

        <div className="clay-inset p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <SectionTitle>Pengingat</SectionTitle>
              <p className="text-[12.5px] font-semibold text-[var(--clay-muted)] mt-0.5">
                {reminderEnabled ? reminderOffsetLabel(reminderOffsetMinutes) : 'Nonaktif'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setReminderEnabled((v) => !v)}
              className={`min-h-[40px] px-4 rounded-[18px] text-[12px] font-bold cursor-pointer clay-press ${
                reminderEnabled ? 'clay-card-green' : 'clay-card-sm text-[var(--clay-muted)]'
              }`}
              style={{ borderRadius: '18px' }}
            >
              {reminderEnabled ? 'Aktif' : 'Mati'}
            </button>
          </div>

          {reminderEnabled && (
            <div className="flex gap-2 overflow-x-auto agenda-scrollbar py-1 px-0.5">
              {TASK_REMINDER_OPTIONS.map((opt) => (
                <SegmentChip
                  key={opt.minutes}
                  label={opt.label}
                  selected={reminderOffsetMinutes === opt.minutes}
                  onClick={() => setReminderOffsetMinutes(opt.minutes)}
                />
              ))}
            </div>
          )}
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
            className="min-h-[48px] px-6 rounded-[22px] clay-card-green font-display text-[14px] font-semibold cursor-pointer clay-press"
          >
            Simpan
          </button>
        </div>
      </form>
    </ModalSheet>
  );
};
