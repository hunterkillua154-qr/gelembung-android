import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { AgendaData, ScheduleItem } from './types';
import {
  DAY_NAMES,
  SHORT_DAY_NAMES,
  formatMinutes,
  parseTimeToMinutes,
} from './utils';
import {
  ClayTag,
  ConfirmModal,
  EmptyState,
  FieldLabel,
  ModalSheet,
  SectionTitle,
  SegmentChip,
  SubjectSelect,
  subjectClayStyle,
} from './components';

interface ScheduleViewProps {
  data: AgendaData;
  onSave: (item: Omit<ScheduleItem, 'id'>, existingId: number | null) => void;
  onDelete: (id: number) => void;
  onAddSubject: (name: string, shortCode: string) => number;
}

export const ScheduleView: React.FC<ScheduleViewProps> = ({
  data,
  onSave,
  onDelete,
  onAddSubject,
}) => {
  const [dayFilter, setDayFilter] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<ScheduleItem | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ScheduleItem | null>(null);

  const subjectsById = new Map(data.subjects.map((s) => [s.id, s]));
  const [todayDow, setTodayDow] = useState(() => {
    const jsDay = new Date().getDay();
    return jsDay === 0 ? 7 : jsDay;
  });

  useEffect(() => {
    const syncDow = () => {
      const jsDay = new Date().getDay();
      const next = jsDay === 0 ? 7 : jsDay;
      setTodayDow((prev) => (prev !== next ? next : prev));
    };
    const timer = window.setInterval(syncDow, 30_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') syncDow();
    };
    window.addEventListener('focus', syncDow);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', syncDow);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const filtered =
    dayFilter === null
      ? data.schedules
      : data.schedules.filter((item) => item.dayOfWeek === dayFilter);

  const days = Array.from(new Set(filtered.map((i) => i.dayOfWeek))).sort((a, b) => a - b);

  return (
    <div className="min-h-full px-5 pt-6 pb-32 space-y-4">
      <header className="clay-card-green p-5">
        <p className="text-[12px] font-bold text-white/80">Daftar Mingguan</p>
        <h1 className="mt-1 font-tab-title text-[28px] leading-tight font-semibold text-white">
          Jadwal Pelajaran
        </h1>
      </header>

      <div className="flex gap-2 overflow-x-auto agenda-scrollbar py-1 -mx-5 px-5">
        <SegmentChip
          label="Semua"
          selected={dayFilter === null}
          onClick={() => setDayFilter(null)}
        />
        {[1, 2, 3, 4, 5, 6, 7].map((day) => (
          <SegmentChip
            key={day}
            label={SHORT_DAY_NAMES[day]}
            selected={dayFilter === day}
            onClick={() => setDayFilter(day)}
          />
        ))}
      </div>

      {days.length === 0 ? (
        <EmptyState
          message="Belum ada mata pelajaran di hari ini."
          detail="Tambahkan sesi kelas lengkap dengan jam, ruang, dan nama guru."
          actionLabel="Tambah Jadwal"
          onAction={() => {
            setEditing(null);
            setShowForm(true);
          }}
        />
      ) : (
        <div className="space-y-5">
          {days.map((day) => {
            const items = filtered
              .filter((i) => i.dayOfWeek === day)
              .sort((a, b) => a.startMinutes - b.startMinutes);
            return (
              <section key={day} className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-[20px] font-semibold text-[var(--clay-text)]">
                      {DAY_NAMES[day]}
                    </h2>
                    {day === todayDow && <ClayTag variant="matcha">Hari ini</ClayTag>}
                  </div>
                  <SectionTitle>{items.length} sesi</SectionTitle>
                </div>

                <div className="space-y-3">
                  {items.map((item, idx) => {
                    const sub = subjectsById.get(item.subjectId);
                    const meta = [item.room, item.teacher].filter(Boolean).join(' · ');
                    const style = subjectClayStyle(item.subjectId);
                    return (
                      <div
                        key={item.id}
                        style={{ animationDelay: `${idx * 35}ms` }}
                        onClick={() => {
                          setEditing(item);
                          setShowForm(true);
                        }}
                        className="clay-card p-4 pr-2 flex items-center gap-3 cursor-pointer clay-press animate-card-rise"
                      >
                        <div className="clay-inset px-3 py-2 text-center shrink-0 tabular-nums min-w-[66px]" style={{ borderRadius: '18px' }}>
                          <p className="font-display text-[14px] font-bold text-[#315F4A] dark:text-[#B9DFC2] leading-tight">
                            {formatMinutes(item.startMinutes)}
                          </p>
                          <p className="text-[11px] font-bold text-[var(--clay-muted)] leading-tight mt-0.5">
                            {formatMinutes(item.endMinutes)}
                          </p>
                        </div>

                        <div className="flex-1 min-w-0">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold ${style.className}`}
                          >
                            {sub?.shortCode ?? 'MPL'}
                          </span>
                          <p className="mt-1 font-display text-[17px] font-semibold text-[var(--clay-text)] leading-snug truncate">
                            {sub?.name ?? 'Mata Pelajaran'}
                          </p>
                          {meta && (
                            <p className="mt-0.5 text-[12.5px] font-semibold text-[var(--clay-muted)] truncate">
                              {meta}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-col gap-1 shrink-0">
                          <button
                            type="button"
                            aria-label="Ubah jadwal"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditing(item);
                              setShowForm(true);
                            }}
                            className="w-10 h-10 rounded-[14px] flex items-center justify-center text-[var(--clay-muted)] hover:text-[var(--clay-text)] cursor-pointer clay-press-sm"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            aria-label="Hapus jadwal"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPendingDelete(item);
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
              </section>
            );
          })}
        </div>
      )}

      <button
        type="button"
        aria-label="Tambah jadwal pelajaran"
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
        <ScheduleFormModal
          subjects={data.subjects}
          defaultDay={dayFilter ?? todayDow}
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
          title="Hapus jadwal?"
          message={`Sesi ${subjectsById.get(pendingDelete.subjectId)?.name ?? 'Mata pelajaran'} hari ${DAY_NAMES[pendingDelete.dayOfWeek]} (${formatMinutes(pendingDelete.startMinutes)}–${formatMinutes(pendingDelete.endMinutes)}) akan dihapus.`}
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

const ScheduleFormModal: React.FC<{
  subjects: AgendaData['subjects'];
  defaultDay: number;
  existing: ScheduleItem | null;
  onAddSubject: (name: string, shortCode: string) => number;
  onSave: (item: Omit<ScheduleItem, 'id'>) => void;
  onClose: () => void;
}> = ({ subjects, defaultDay, existing, onAddSubject, onSave, onClose }) => {
  const [subjectId, setSubjectId] = useState<number | null>(
    existing?.subjectId ?? subjects[0]?.id ?? null
  );
  const [dayOfWeek, setDayOfWeek] = useState(existing?.dayOfWeek ?? defaultDay);
  const [startTime, setStartTime] = useState(
    existing ? formatMinutes(existing.startMinutes) : '07:30'
  );
  const [endTime, setEndTime] = useState(existing ? formatMinutes(existing.endMinutes) : '09:00');
  const [room, setRoom] = useState(existing?.room ?? '');
  const [teacher, setTeacher] = useState(existing?.teacher ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const startMinutes = parseTimeToMinutes(startTime);
    const endMinutes = parseTimeToMinutes(endTime);
    if (!subjectId) {
      setError('Pilih mata pelajaran terlebih dahulu.');
      return;
    }
    if (endMinutes <= startMinutes) {
      setError('Jam selesai harus lebih akhir dari jam mulai.');
      return;
    }
    onSave({
      subjectId,
      dayOfWeek,
      startMinutes,
      endMinutes,
      room: room.trim(),
      teacher: teacher.trim(),
      notes: notes.trim(),
    });
  };

  return (
    <ModalSheet title={existing ? 'Ubah Jadwal' : 'Tambah Jadwal'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <SubjectSelect
          subjects={subjects}
          value={subjectId}
          onChange={(id) => {
            setSubjectId(id);
            const found = subjects.find((s) => s.id === id);
            if (found) {
              if (!room && found.defaultRoom) setRoom(found.defaultRoom);
              if (!teacher && found.defaultTeacher) setTeacher(found.defaultTeacher);
            }
            setError(null);
          }}
          onAddSubject={onAddSubject}
        />

        <div>
          <FieldLabel>Hari</FieldLabel>
          <div className="flex gap-2 overflow-x-auto agenda-scrollbar py-1 px-0.5">
            {[1, 2, 3, 4, 5, 6, 7].map((d) => (
              <SegmentChip
                key={d}
                label={SHORT_DAY_NAMES[d]}
                selected={dayOfWeek === d}
                onClick={() => setDayOfWeek(d)}
              />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <FieldLabel>Mulai</FieldLabel>
            <input
              type="time"
              value={startTime}
              onChange={(e) => {
                setStartTime(e.target.value);
                setError(null);
              }}
              className="w-full min-h-[48px] px-3.5 clay-inset text-[15px] font-semibold text-[var(--clay-text)] dark:[color-scheme:dark] focus:outline-none focus:ring-2 focus:ring-[#315F4A]/40"
            />
          </div>
          <div>
            <FieldLabel>Selesai</FieldLabel>
            <input
              type="time"
              value={endTime}
              onChange={(e) => {
                setEndTime(e.target.value);
                setError(null);
              }}
              className="w-full min-h-[48px] px-3.5 clay-inset text-[15px] font-semibold text-[var(--clay-text)] dark:[color-scheme:dark] focus:outline-none focus:ring-2 focus:ring-[#315F4A]/40"
            />
          </div>
        </div>

        <div>
          <FieldLabel>Ruangan</FieldLabel>
          <input
            type="text"
            value={room}
            onChange={(e) => setRoom(e.target.value)}
            placeholder="Contoh: R. 204 / Lab Fisika"
            className="w-full min-h-[48px] px-4 clay-inset text-[15px] text-[var(--clay-text)] focus:outline-none focus:ring-2 focus:ring-[#315F4A]/40"
          />
        </div>

        <div>
          <FieldLabel>Guru (Opsional)</FieldLabel>
          <input
            type="text"
            value={teacher}
            onChange={(e) => setTeacher(e.target.value)}
            placeholder="Nama pengajar"
            className="w-full min-h-[48px] px-4 clay-inset text-[15px] text-[var(--clay-text)] focus:outline-none focus:ring-2 focus:ring-[#315F4A]/40"
          />
        </div>

        <div>
          <FieldLabel>Catatan (Opsional)</FieldLabel>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Contoh: Bawa buku praktikum"
            className="w-full min-h-[48px] px-4 clay-inset text-[15px] text-[var(--clay-text)] focus:outline-none focus:ring-2 focus:ring-[#315F4A]/40"
          />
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
