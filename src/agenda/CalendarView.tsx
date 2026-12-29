import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { AgendaData } from './types';
import {
  formatDayName,
  formatFullDate,
  formatMinutes,
  formatMonthYear,
  isoDayOfWeek,
  parseIsoDate,
  todayIso,
  toIsoDate,
} from './utils';
import { ClayTag, EmptyState, SectionTitle } from './components';

const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

interface CalendarViewProps {
  data: AgendaData;
  onBack: () => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({ data, onBack }) => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const syncNow = () => {
      const next = new Date();
      setNow((prev) =>
        prev.getDate() !== next.getDate() ||
        prev.getMonth() !== next.getMonth() ||
        prev.getFullYear() !== next.getFullYear()
          ? next
          : prev,
      );
    };
    const timer = window.setInterval(syncNow, 15_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') syncNow();
    };
    window.addEventListener('focus', syncNow);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', syncNow);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const todayStr = toIsoDate(now);

  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedIso, setSelectedIso] = useState(todayStr);

  const subjectsById = new Map(data.subjects.map((s) => [s.id, s]));

  const taskDates = useMemo(
    () => new Set(data.tasks.filter((t) => !t.isCompleted).map((t) => t.dueDate)),
    [data.tasks]
  );
  const examDates = useMemo(
    () => new Set(data.exams.filter((e) => !e.isCompleted).map((e) => e.examDate)),
    [data.exams]
  );

  const cells = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1);
    const jsDow = first.getDay();
    const leadingBlanks = jsDow === 0 ? 6 : jsDow - 1;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const list: Array<string | null> = [];
    for (let i = 0; i < leadingBlanks; i++) list.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      list.push(toIsoDate(new Date(viewYear, viewMonth, d)));
    }
    while (list.length % 7 !== 0) list.push(null);
    return list;
  }, [viewYear, viewMonth]);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const jumpToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedIso(todayIso());
  };

  const dayTasks = data.tasks
    .filter((t) => t.dueDate === selectedIso)
    .sort((a, b) => a.dueTime.localeCompare(b.dueTime));
  const dayExams = data.exams
    .filter((e) => e.examDate === selectedIso)
    .sort((a, b) => a.examTime.localeCompare(b.examTime));
  const selectedDow = isoDayOfWeek(selectedIso);
  const daySchedules = data.schedules
    .filter((s) => s.dayOfWeek === selectedDow)
    .sort((a, b) => a.startMinutes - b.startMinutes);

  const hasAny = dayTasks.length > 0 || dayExams.length > 0 || daySchedules.length > 0;

  return (
    <div className="min-h-full px-5 pt-6 pb-12 space-y-5">
      <header className="clay-card-green p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              aria-label="Kembali"
              onClick={onBack}
              className="w-11 h-11 rounded-[16px] bg-white/20 flex items-center justify-center text-white cursor-pointer clay-press-sm"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <p className="text-[12px] font-bold text-white/85">Kalender Belajar</p>
          </div>
          <button
            type="button"
            onClick={jumpToday}
            className="min-h-[36px] px-3.5 rounded-full bg-white/20 text-[12px] font-bold text-white cursor-pointer clay-press-sm"
          >
            Hari ini
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <button
            type="button"
            aria-label="Bulan sebelumnya"
            onClick={prevMonth}
            className="w-11 h-11 shrink-0 rounded-[16px] bg-white/15 flex items-center justify-center text-white cursor-pointer clay-press-sm"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h1 className="font-display text-[22px] font-semibold capitalize text-white text-center min-w-0 truncate px-1">
            {formatMonthYear(viewYear, viewMonth)}
          </h1>
          <button
            type="button"
            aria-label="Bulan berikutnya"
            onClick={nextMonth}
            className="w-11 h-11 shrink-0 rounded-[16px] bg-white/15 flex items-center justify-center text-white cursor-pointer clay-press-sm"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </header>

      <div className="clay-card p-4 space-y-3">
        <div className="flex items-center gap-4 px-1">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#315F4A] dark:bg-[#B9DFC2]" />
            <span className="text-[12px] font-bold text-[var(--clay-muted)]">Tugas</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#F29C79] ring-1 ring-[#21352A]/10" />
            <span className="text-[12px] font-bold text-[var(--clay-muted)]">Ulangan</span>
          </div>
        </div>

        <div className="grid grid-cols-7">
          {WEEKDAYS.map((d) => (
            <span
              key={d}
              className="text-center text-[11.5px] font-extrabold text-[var(--clay-muted)] py-1"
            >
              {d}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {cells.map((iso, i) => {
            if (!iso) return <div key={`blank-${i}`} className="h-[48px]" />;
            const isSelected = iso === selectedIso;
            const isToday = iso === todayStr;
            const hasTask = taskDates.has(iso);
            const hasExam = examDates.has(iso);
            const dayNum = parseIsoDate(iso).getDate();

            return (
              <button
                key={iso}
                type="button"
                onClick={() => setSelectedIso(iso)}
                className={`h-[48px] rounded-[16px] flex flex-col items-center justify-center gap-1 cursor-pointer clay-press-sm ${
                  isSelected
                    ? 'clay-card-green text-white'
                    : isToday
                    ? 'clay-card-matcha text-[#21352A]'
                    : 'text-[var(--clay-text)] hover:bg-[var(--clay-bg)]'
                }`}
                style={{ borderRadius: '16px' }}
              >
                <span className="text-[13.5px] font-bold tabular-nums leading-none">{dayNum}</span>
                <span className="h-[7px] flex items-center gap-1">
                  {hasTask && (
                    <span
                      className={`w-[7px] h-[7px] rounded-full ${
                        isSelected
                          ? 'bg-white'
                          : isToday
                          ? 'bg-[#315F4A]'
                          : 'bg-[#315F4A] dark:bg-[#B9DFC2]'
                      }`}
                    />
                  )}
                  {hasExam && (
                    <span
                      className={`w-[7px] h-[7px] rounded-full ${
                        isSelected ? 'bg-[#FFE39A]' : 'bg-[#F29C79]'
                      }`}
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <section className="space-y-3">
        <div className="px-1">
          <SectionTitle>
            {formatDayName(parseIsoDate(selectedIso))}, {formatFullDate(selectedIso)}
          </SectionTitle>
        </div>

        {!hasAny ? (
          <EmptyState
            message="Tidak ada agenda pada tanggal ini."
            detail="Pilih tanggal lain yang punya penanda hijau atau persik."
          />
        ) : (
          <div className="space-y-3">
            {dayExams.map((e) => (
              <div key={`exam-${e.id}`} className="clay-card p-4 flex items-center gap-3">
                <div className="w-3 h-10 rounded-full bg-[#FFC2A8] shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <ClayTag variant="peach">
                      Ulangan · {subjectsById.get(e.subjectId)?.shortCode ?? 'ULG'}
                    </ClayTag>
                    <span className="text-[12px] font-bold text-[var(--clay-muted)]">
                      {e.examTime}
                    </span>
                  </div>
                  <p
                    className={`mt-1 font-display text-[16px] font-semibold ${
                      e.isCompleted
                        ? 'line-through text-[var(--clay-muted)]'
                        : 'text-[var(--clay-text)]'
                    }`}
                  >
                    {e.title}
                  </p>
                  <p className="text-[12.5px] font-semibold text-[var(--clay-muted)]">
                    Materi: {e.topicScope}
                  </p>
                </div>
              </div>
            ))}

            {dayTasks.map((t) => (
              <div key={`task-${t.id}`} className="clay-card p-4 flex items-center gap-3">
                <div className="w-3 h-10 rounded-full bg-[#B9DFC2] shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <ClayTag variant="matcha">
                      PR · {subjectsById.get(t.subjectId)?.shortCode ?? 'TGS'}
                    </ClayTag>
                    <span className="text-[12px] font-bold text-[var(--clay-muted)]">
                      {t.dueTime}
                    </span>
                  </div>
                  <p
                    className={`mt-1 font-display text-[16px] font-semibold ${
                      t.isCompleted
                        ? 'line-through text-[var(--clay-muted)]'
                        : 'text-[var(--clay-text)]'
                    }`}
                  >
                    {t.title}
                  </p>
                </div>
              </div>
            ))}

            {daySchedules.map((s) => (
              <div key={`sch-${s.id}`} className="clay-card p-4 flex items-center gap-3">
                <span className="clay-inset px-3 py-1.5 text-[12px] font-extrabold tabular-nums text-[#315F4A] dark:text-[#B9DFC2] shrink-0" style={{ borderRadius: '14px' }}>
                  {formatMinutes(s.startMinutes)}–{formatMinutes(s.endMinutes)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[15px] font-semibold text-[var(--clay-text)] truncate">
                    {subjectsById.get(s.subjectId)?.name ?? 'Mata Pelajaran'}
                  </p>
                  {s.room && (
                    <p className="text-[12px] font-semibold text-[var(--clay-muted)]">{s.room}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
