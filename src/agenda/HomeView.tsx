import React, { useEffect, useState } from 'react';
import { CalendarDays, Settings } from 'lucide-react';
import { AgendaData } from './types';
import {
  countdownLabel,
  daysUntil,
  formatDayName,
  formatMonthYear,
  formatShortDate,
  toIsoDate,
} from './utils';
import {
  ClayTag,
  EmptyState,
  SectionTitle,
  SquareCheckBox,
  subjectClayStyle,
} from './components';
import { MimiSvg } from './MimiMascot';

interface HomeViewProps {
  data: AgendaData;
  onOpenCalendar: () => void;
  onOpenSettings: () => void;
  onGoToTasks: () => void;
  onGoToExams: () => void;
  onToggleTask: (taskId: number, checked: boolean) => void;
  onToggleExam: (examId: number, checked: boolean) => void;
}

type HomeGreeting = { title: string; message: string };

const MORNING_GREETINGS: HomeGreeting[] = [
  { title: 'Selamat pagi', message: 'Awali hari dengan tenang, langkah kecilmu sangat berarti.' },
  { title: 'Pagi yang cerah', message: 'Semoga harimu berjalan lancar dan terasa ringan.' },
  { title: 'Hai, selamat pagi', message: 'Jangan lupa sarapan ya. Tetap semangat belajar hari ini.' },
  { title: 'Selamat pagi', message: 'Langkah kecil pagi ini akan sangat berarti nanti.' },
  { title: 'Semangat pagi', message: 'Fokus satu hal dulu hari ini, kamu pasti bisa.' },
];

const AFTERNOON_GREETINGS: HomeGreeting[] = [
  { title: 'Selamat siang', message: 'Sudah setengah jalan hari ini, jangan lupa minum air ya.' },
  { title: 'Hai, selamat siang', message: 'Tetap semangat di kelas, istirahat sebentar kalau lelah.' },
  { title: 'Selamat siang', message: 'Satu tugas selesai sudah jadi kemajuan yang bagus.' },
  { title: 'Semangat siang', message: 'Tarik napas sebentar, lalu lanjutkan pelan-pelan.' },
  { title: 'Selamat siang', message: 'Kamu sudah melewati banyak hal pagi ini, tetap tenang ya.' },
];

const EVENING_GREETINGS: HomeGreeting[] = [
  { title: 'Selamat sore', message: 'Terima kasih sudah berjuang dengan baik hari ini.' },
  { title: 'Hai, selamat sore', message: 'Saatnya merapikan sisa tugas pelan-pelan tanpa terburu-buru.' },
  { title: 'Selamat sore', message: 'Jangan lupa luangkan waktu sejenak untuk melepas penat.' },
  { title: 'Sore yang tenang', message: 'Yang sudah kamu kerjakan hari ini sudah sangat berarti.' },
  { title: 'Selamat sore', message: 'Sedikit lagi menuju waktu istirahat, tetap jaga energi ya.' },
];

const NIGHT_GREETINGS: HomeGreeting[] = [
  { title: 'Selamat malam', message: 'Kamu hebat sudah melewati hari ini. Semangat untuk esok, sekarang waktunya istirahat.' },
  { title: 'Malam yang tenang', message: 'Hari ini mungkin melelahkan, tapi usahamu sangat berarti. Istirahatlah dengan nyaman.' },
  { title: 'Selamat malam', message: 'Terima kasih sudah berjuang hari ini. Esok pasti lebih baik, yuk tidur lebih tenang.' },
  { title: 'Hai, selamat malam', message: 'Kamu sudah melakukan yang terbaik. Simpan energimu untuk esok, selamat beristirahat.' },
  { title: 'Selamat malam', message: 'Tutup hari ini dengan rasa bangga. Tetap semangat ya, tidur yang nyenyak malam ini.' },
];

function getGreeting(now: Date): HomeGreeting {
  const hour = now.getHours();
  let list: HomeGreeting[];
  let periodSlot: number;
  if (hour >= 4 && hour <= 10) {
    list = MORNING_GREETINGS;
    periodSlot = 0;
  } else if (hour >= 11 && hour <= 14) {
    list = AFTERNOON_GREETINGS;
    periodSlot = 1;
  } else if (hour >= 15 && hour <= 17) {
    list = EVENING_GREETINGS;
    periodSlot = 2;
  } else {
    list = NIGHT_GREETINGS;
    periodSlot = 3;
  }
  const epochDay = Math.floor(
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000,
  );
  const safeDay = hour <= 3 ? epochDay - 1 : epochDay;
  const idx = (((safeDay * 4 + periodSlot) % list.length) + list.length) % list.length;
  return list[idx];
}

export const HomeView: React.FC<HomeViewProps> = ({
  data,
  onOpenCalendar,
  onOpenSettings,
  onGoToTasks,
  onGoToExams,
  onToggleTask,
  onToggleExam,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const syncNow = () => {
      const next = new Date();
      setNow((prev) =>
        prev.getHours() !== next.getHours() ||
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

  const today = now;
  const greeting = getGreeting(now);
  const todayStr = toIsoDate(today);
  const subjectsById = new Map(data.subjects.map((s) => [s.id, s]));

  const pendingTasks = data.tasks.filter((t) => !t.isCompleted);
  const pendingExams = data.exams.filter((e) => !e.isCompleted);

  const tasksThisWeek = pendingTasks.filter((t) => {
    const diff = daysUntil(t.dueDate, todayStr);
    return diff >= 0 && diff <= 6;
  }).length;
  const examsThisWeek = pendingExams.filter((e) => {
    const diff = daysUntil(e.examDate, todayStr);
    return diff >= 0 && diff <= 6;
  }).length;

  const completedTasksCount = data.tasks.filter((t) => t.isCompleted).length;

  type CombinedItem = {
    kind: 'task' | 'exam';
    key: string;
    id: number;
    subjectId: number;
    sortKey: string;
    dateIso: string;
    time: string;
    title: string;
    subjectName: string;
    subjectCode: string;
    isUrgent: boolean;
    checked: boolean;
  };

  const combined: CombinedItem[] = [
    ...pendingTasks.map((t) => {
      const sub = subjectsById.get(t.subjectId);
      const diff = daysUntil(t.dueDate, todayStr);
      return {
        kind: 'task' as const,
        key: `task-${t.id}`,
        id: t.id,
        subjectId: t.subjectId,
        sortKey: `${t.dueDate}T${t.dueTime}`,
        dateIso: t.dueDate,
        time: t.dueTime,
        title: t.title,
        subjectName: sub?.name ?? 'Tugas',
        subjectCode: sub?.shortCode ?? 'TGS',
        isUrgent: diff <= 1,
        checked: t.isCompleted,
      };
    }),
    ...pendingExams.map((e) => {
      const sub = subjectsById.get(e.subjectId);
      return {
        kind: 'exam' as const,
        key: `exam-${e.id}`,
        id: e.id,
        subjectId: e.subjectId,
        sortKey: `${e.examDate}T${e.examTime}`,
        dateIso: e.examDate,
        time: e.examTime,
        title: e.title,
        subjectName: sub?.name ?? 'Ulangan',
        subjectCode: sub?.shortCode ?? 'ULG',
        isUrgent: true,
        checked: e.isCompleted,
      };
    }),
  ].sort((a, b) => a.sortKey.localeCompare(b.sortKey));

  const nearest = combined[0] ?? null;
  const nearestDays = nearest ? daysUntil(nearest.dateIso, todayStr) : 0;
  const isNearestWarm = nearest ? nearest.kind === 'exam' || nearestDays <= 1 : false;

  return (
    <div className="min-h-full px-5 pt-6 pb-28 space-y-5">
      {/* Header Beranda: tombol Kalender & Pengaturan, lalu Mimi + AGENDA dan sapaan */}
      <header className="space-y-3">
        <div className="flex items-center justify-end gap-3">
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenCalendar}
              aria-label="Kalender"
              className="w-11 h-11 shrink-0 clay-card-sm flex items-center justify-center cursor-pointer [--clay-card:#DCE9D8] dark:[--clay-card:#29384A] [--clay-text:#806126] dark:[--clay-text:#E7C36B]"
              style={{ borderRadius: '18px' }}
            >
              <CalendarDays className="w-5 h-5 text-[#806126] dark:text-[#E7C36B]" />
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Pengaturan"
              className="w-11 h-11 shrink-0 clay-card-sm flex items-center justify-center cursor-pointer [--clay-card:#DCE9D8] dark:[--clay-card:#29384A] [--clay-text:#A45F42] dark:[--clay-text:#F0B99B]"
              style={{ borderRadius: '18px' }}
            >
              <Settings className="w-5 h-5 text-[#A45F42] dark:text-[#F0B99B]" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3 min-w-0">
          <div className="shrink-0 flex flex-col items-center">
            <MimiSvg
              size={58}
              pose={combined.length === 0 ? 'happy' : 'default'}
              animateMode="home-once"
            />
            <span className="mt-1 font-brand text-[12px] leading-none font-bold tracking-[0.14em] pl-[0.14em] text-[var(--clay-text)] select-none">
              AGENDA
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-greeting text-[24px] leading-tight font-semibold text-[var(--clay-text)]">
              {greeting.title}
            </h1>
            <p className="mt-0.5 text-[12.5px] leading-snug font-semibold text-[var(--clay-text)]/85">
              {greeting.message}
            </p>
            <p className="mt-0.5 text-[11.5px] font-medium text-[var(--clay-muted)]">
              {formatDayName(today)}, {today.getDate()} {formatMonthYear(today.getFullYear(), today.getMonth())}
            </p>
          </div>
        </div>
      </header>

      {/* 1. Satu kartu hitung mundur besar selebar layar */}
      <section>
        {nearest ? (
          <button
            type="button"
            onClick={() => (nearest.kind === 'exam' ? onGoToExams() : onGoToTasks())}
            className={`w-full text-left p-5 cursor-pointer clay-press ${
              isNearestWarm ? 'clay-card-peach' : 'clay-card-green'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center px-3 py-1 rounded-full text-[11px] font-extrabold tracking-[0.03em] ${
                  isNearestWarm
                    ? 'bg-[#21352A]/12 text-[#21352A]'
                    : 'bg-white/20 text-white'
                }`}
              >
                {nearest.kind === 'exam' ? 'Ulangan Terdekat' : 'Tenggat Terdekat'}
              </span>
              <span
                className={`text-[12px] font-bold ${
                  isNearestWarm ? 'text-[#21352A]/80' : 'text-white/85'
                }`}
              >
                {nearest.subjectCode}
              </span>
            </div>

            <div className="mt-4 flex items-end gap-4">
              <span
                className={`font-display tabular-nums text-[58px] leading-[0.9] font-bold tracking-[-0.03em] shrink-0 ${
                  isNearestWarm ? 'text-[#21352A]' : 'text-white'
                }`}
              >
                {nearestDays < 0
                  ? `-${Math.abs(nearestDays)}`
                  : String(nearestDays).padStart(2, '0')}
              </span>
              <div className="min-w-0 pb-1">
                <p
                  className={`font-display text-[13px] font-semibold uppercase tracking-[0.06em] ${
                    isNearestWarm ? 'text-[#21352A]/80' : 'text-white/85'
                  }`}
                >
                  {nearestDays < 0
                    ? 'hari terlambat'
                    : nearestDays === 0
                    ? 'hari ini'
                    : nearestDays === 1
                    ? 'hari lagi (besok)'
                    : 'hari lagi'}
                </p>
                <p
                  className={`mt-0.5 font-display text-[19px] font-semibold leading-snug line-clamp-2 ${
                    isNearestWarm ? 'text-[#21352A]' : 'text-white'
                  }`}
                >
                  {nearest.title}
                </p>
              </div>
            </div>

            <p
              className={`mt-3 text-[13px] font-semibold ${
                isNearestWarm ? 'text-[#21352A]/80' : 'text-white/85'
              }`}
            >
              {nearest.subjectName} · {formatShortDate(nearest.dateIso)}, pukul {nearest.time}
            </p>
          </button>
        ) : (
          <div className="w-full p-5 clay-card-matcha flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="inline-flex px-3 py-1 rounded-full bg-[#21352A]/10 text-[11px] font-extrabold text-[#21352A]">
                Semua Terkendali
              </p>
              <p className="mt-2 font-display text-[22px] font-semibold text-[#21352A] leading-snug">
                Tidak ada tenggat mendesak
              </p>
              <p className="mt-1 text-[13px] font-semibold text-[#21352A]/80">
                {completedTasksCount > 0
                  ? `${completedTasksCount} tugas sudah kamu selesaikan.`
                  : 'Tambahkan PR atau ulangan kapan saja.'}
              </p>
            </div>
            <MimiSvg size={64} pose="happy" animateMode="none" className="shrink-0" />
          </div>
        )}
      </section>

      {/* 2. Dua kotak kecil bergaya Bento (Tugas & Ulangan minggu ini) */}
      <section className="grid grid-cols-2 gap-3.5">
        <button
          type="button"
          onClick={onGoToTasks}
          className="clay-card-matcha p-4 text-left cursor-pointer clay-press flex flex-col justify-between min-h-[124px]"
        >
          <span className="inline-flex self-start px-2.5 py-0.5 rounded-full bg-[#21352A]/10 text-[11px] font-extrabold text-[#21352A]">
            Minggu ini
          </span>
          <div className="mt-2">
            <p className="font-display tabular-nums text-[40px] leading-none font-bold text-[#21352A]">
              {tasksThisWeek}
            </p>
            <p className="mt-1 font-display text-[14px] font-semibold text-[#21352A]">
              Tugas aktif
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onGoToExams}
          className="clay-card-yellow p-4 text-left cursor-pointer clay-press flex flex-col justify-between min-h-[124px]"
        >
          <span className="inline-flex self-start px-2.5 py-0.5 rounded-full bg-[#21352A]/10 text-[11px] font-extrabold text-[#21352A]">
            Minggu ini
          </span>
          <div className="mt-2">
            <p className="font-display tabular-nums text-[40px] leading-none font-bold text-[#21352A]">
              {examsThisWeek}
            </p>
            <p className="mt-1 font-display text-[14px] font-semibold text-[#21352A]">
              Ulangan
            </p>
          </div>
        </button>
      </section>

      {/* 3. Daftar tenggat terdekat (satu kolom) */}
      <section className="space-y-3 pt-1">
        <div className="flex items-center justify-between px-1">
          <SectionTitle>Tenggat Terdekat</SectionTitle>
          {completedTasksCount > 0 && (
            <span className="text-[12px] font-bold text-[#315F4A] dark:text-[#B9DFC2]">
              {completedTasksCount} selesai
            </span>
          )}
        </div>

        {combined.length === 0 ? (
          <EmptyState
            message="Belum ada tugas. Waktunya santai sebentar!"
            detail="Tambahkan PR atau jadwal ulangan supaya Mimi bisa mengingatkanmu."
            actionLabel="Tambah PR"
            onAction={onGoToTasks}
          />
        ) : (
          <div className="space-y-3">
            {combined.map((item, idx) => {
              const diff = daysUntil(item.dateIso, todayStr);
              const isWarm = item.kind === 'exam' || item.isUrgent;
              const subjStyle = subjectClayStyle(item.subjectId);
              return (
                <div
                  key={item.key}
                  onClick={() => (item.kind === 'exam' ? onGoToExams() : onGoToTasks())}
                  style={{ animationDelay: `${idx * 40}ms` }}
                  className="clay-card p-4 pr-2 flex items-center gap-3 cursor-pointer clay-press animate-card-rise"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {item.kind === 'exam' ? (
                        <ClayTag variant="peach">Ulangan · {item.subjectCode}</ClayTag>
                      ) : (
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${subjStyle.className}`}
                        >
                          {item.subjectCode}
                        </span>
                      )}
                      <span
                        className={`text-[12px] font-bold ${
                          isWarm
                            ? 'text-[#C86040] dark:text-[#FFC2A8]'
                            : 'text-[var(--clay-muted)]'
                        }`}
                      >
                        {countdownLabel(diff)}
                      </span>
                    </div>
                    <p className="mt-1.5 font-display text-[17px] font-semibold text-[var(--clay-text)] leading-snug">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[12.5px] font-semibold text-[var(--clay-muted)]">
                      {item.subjectName} · {formatShortDate(item.dateIso)}, {item.time}
                    </p>
                  </div>
                  <SquareCheckBox
                    checked={item.checked}
                    accent={isWarm ? 'rust' : 'navy'}
                    label={item.kind === 'exam' ? 'Tandai ulangan selesai' : 'Tandai tugas selesai'}
                    onChange={(checked) =>
                      item.kind === 'exam'
                        ? onToggleExam(item.id, checked)
                        : onToggleTask(item.id, checked)
                    }
                  />
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
