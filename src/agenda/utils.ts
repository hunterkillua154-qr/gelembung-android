import { AgendaData, TaskPriority } from './types';

export const STORAGE_KEY = 'agenda_offline_preview_v1';

export const DAY_NAMES: Record<number, string> = {
  1: 'Senin',
  2: 'Selasa',
  3: 'Rabu',
  4: 'Kamis',
  5: 'Jumat',
  6: 'Sabtu',
  7: 'Minggu',
};

export const SHORT_DAY_NAMES: Record<number, string> = {
  1: 'SEN',
  2: 'SEL',
  3: 'RAB',
  4: 'KAM',
  5: 'JUM',
  6: 'SAB',
  7: 'MIN',
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  LOW: 'RENDAH',
  MEDIUM: 'SEDANG',
  HIGH: 'TINGGI',
};

export const TASK_REMINDER_OPTIONS: Array<{ minutes: number; label: string }> = [
  { minutes: 60, label: '1 jam' },
  { minutes: 180, label: '3 jam' },
  { minutes: 720, label: '12 jam' },
  { minutes: 1440, label: '1 hari' },
  { minutes: 2880, label: '2 hari' },
  { minutes: 4320, label: '3 hari' },
  { minutes: 7200, label: '5 hari' },
];

export function reminderOffsetLabel(minutes: number): string {
  const match = TASK_REMINDER_OPTIONS.find((o) => o.minutes === minutes);
  if (match) return `${match.label} sebelum`;
  if (minutes >= 1440 && minutes % 1440 === 0) return `${minutes / 1440} hari sebelum`;
  if (minutes >= 60 && minutes % 60 === 0) return `${minutes / 60} jam sebelum`;
  return `${minutes} menit sebelum`;
}

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseIsoDate(iso: string): Date {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const fallback = new Date();
    return new Date(fallback.getFullYear(), fallback.getMonth(), fallback.getDate());
  }
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDaysIso(baseIso: string, delta: number): string {
  const dt = parseIsoDate(baseIso);
  dt.setDate(dt.getDate() + delta);
  return toIsoDate(dt);
}

export function todayIso(): string {
  return toIsoDate(new Date());
}

export function isoDayOfWeek(iso: string): number {
  const d = parseIsoDate(iso).getDay();
  return d === 0 ? 7 : d;
}

export function daysUntil(targetIso: string, fromIso: string = todayIso()): number {
  const a = parseIsoDate(fromIso);
  const b = parseIsoDate(targetIso);
  const diffMs = b.getTime() - a.getTime();
  return Math.round(diffMs / 86_400_000);
}

export function countdownLabel(days: number): string {
  if (days < 0) return `Terlambat ${Math.abs(days)} hari`;
  if (days === 0) return 'Hari ini';
  if (days === 1) return 'Besok';
  return `${days} hari lagi`;
}

export function formatMinutes(total: number): string {
  const safe = Math.max(0, Math.min(1439, total));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 450;
  return Math.max(0, Math.min(1439, h * 60 + m));
}

export function formatDayName(date: Date): string {
  return new Intl.DateTimeFormat('id-ID', { weekday: 'long' }).format(date);
}

export function formatMonthYear(year: number, monthIndex: number): string {
  return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(
    new Date(year, monthIndex, 1)
  );
}

export function formatShortDate(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(
    parseIsoDate(iso)
  );
}

export function formatFullDate(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parseIsoDate(iso));
}

export function createStarterData(): AgendaData {
  const base = todayIso();
  return {
    subjects: [
      { id: 1, name: 'Matematika', shortCode: 'MTK', defaultRoom: 'R. 204', defaultTeacher: 'Pak Hendra' },
      { id: 2, name: 'Bahasa Indonesia', shortCode: 'IND', defaultRoom: 'R. 201', defaultTeacher: 'Bu Ratna' },
      { id: 3, name: 'Bahasa Inggris', shortCode: 'ING', defaultRoom: 'R. 202', defaultTeacher: 'Ms. Nadia' },
      { id: 4, name: 'Fisika', shortCode: 'FIS', defaultRoom: 'Lab Fisika', defaultTeacher: 'Pak Bambang' },
      { id: 5, name: 'Kimia', shortCode: 'KIM', defaultRoom: 'Lab Kimia', defaultTeacher: 'Bu Sari' },
      { id: 6, name: 'Biologi', shortCode: 'BIO', defaultRoom: 'R. 206', defaultTeacher: 'Bu Dewi' },
      { id: 7, name: 'Sejarah', shortCode: 'SEJ', defaultRoom: 'R. 203', defaultTeacher: 'Pak Wahyu' },
      { id: 8, name: 'Informatika', shortCode: 'INF', defaultRoom: 'Lab Komputer', defaultTeacher: 'Pak Arif' },
    ],
    schedules: [
      { id: 1, subjectId: 1, dayOfWeek: 1, startMinutes: 450, endMinutes: 540, room: 'R. 204', teacher: 'Pak Hendra', notes: '' },
      { id: 2, subjectId: 4, dayOfWeek: 1, startMinutes: 555, endMinutes: 645, room: 'Lab Fisika', teacher: 'Pak Bambang', notes: 'Bawa jas lab' },
      { id: 3, subjectId: 2, dayOfWeek: 2, startMinutes: 450, endMinutes: 540, room: 'R. 201', teacher: 'Bu Ratna', notes: '' },
      { id: 4, subjectId: 8, dayOfWeek: 2, startMinutes: 600, endMinutes: 690, room: 'Lab Komputer', teacher: 'Pak Arif', notes: '' },
      { id: 5, subjectId: 5, dayOfWeek: 3, startMinutes: 450, endMinutes: 540, room: 'Lab Kimia', teacher: 'Bu Sari', notes: '' },
      { id: 6, subjectId: 3, dayOfWeek: 4, startMinutes: 495, endMinutes: 585, room: 'R. 202', teacher: 'Ms. Nadia', notes: '' },
      { id: 7, subjectId: 7, dayOfWeek: 5, startMinutes: 450, endMinutes: 525, room: 'R. 203', teacher: 'Pak Wahyu', notes: '' },
    ],
    tasks: [
      {
        id: 1,
        subjectId: 1,
        title: 'Latihan soal trigonometri no. 1–12',
        description: 'Kerjakan di buku tugas, cantumkan langkah lengkap.',
        dueDate: addDaysIso(base, 1),
        dueTime: '20:00',
        priority: 'HIGH',
        isCompleted: false,
        reminderEnabled: true,
        reminderOffsetMinutes: 1440,
      },
      {
        id: 2,
        subjectId: 2,
        title: 'Rangkuman teks argumentasi Bab 3',
        description: 'Maksimal 2 halaman folio bergaris.',
        dueDate: addDaysIso(base, 3),
        dueTime: '18:00',
        priority: 'MEDIUM',
        isCompleted: false,
        reminderEnabled: true,
        reminderOffsetMinutes: 1440,
      },
      {
        id: 3,
        subjectId: 8,
        title: 'Diagram alur algoritma pengurutan',
        description: 'Kumpulkan dalam format catatan cetak.',
        dueDate: addDaysIso(base, 5),
        dueTime: '21:00',
        priority: 'LOW',
        isCompleted: false,
        reminderEnabled: true,
        reminderOffsetMinutes: 720,
      },
    ],
    exams: [
      {
        id: 1,
        subjectId: 4,
        title: 'Ulangan Harian Hukum Newton',
        topicScope: 'Bab 4: Dinamika Partikel & Gaya Gesek',
        examDate: addDaysIso(base, 4),
        examTime: '07:30',
        studyNotes: 'Fokus pada penguraian gaya bidang miring dan sistem katrol.',
        reminder14dEnabled: true,
        reminder3dEnabled: true,
        reminder1dEnabled: true,
        isCompleted: false,
      },
      {
        id: 2,
        subjectId: 5,
        title: 'Ujian Praktik & Teori Stoikiometri',
        topicScope: 'Bab 5: Konsep Mol & Pereaksi Pembatas',
        examDate: addDaysIso(base, 12),
        examTime: '08:00',
        studyNotes: 'Hafalkan massa molar unsur utama dan langkah penyetaraan reaksi.',
        reminder14dEnabled: true,
        reminder3dEnabled: true,
        reminder1dEnabled: true,
        isCompleted: false,
      },
    ],
    checklists: [
      { id: 1, examId: 1, itemTitle: 'Baca ulang catatan Hukum I–III Newton', isChecked: true },
      { id: 2, examId: 1, itemTitle: 'Latihan 8 soal gaya gesek bidang miring', isChecked: true },
      { id: 3, examId: 1, itemTitle: 'Kerjakan paket latihan katrol', isChecked: false },
      { id: 4, examId: 1, itemTitle: 'Periksa kembali satuan SI', isChecked: false },
      { id: 5, examId: 2, itemTitle: 'Review konversi mol, gram, dan volume STP', isChecked: false },
      { id: 6, examId: 2, itemTitle: 'Latihan soal pereaksi pembatas', isChecked: false },
    ],
    reflections: [],
    grades: [
      { id: 1, subjectId: 1, examId: null, title: 'UH Aljabar', score: 78, dateIso: addDaysIso(base, -28) },
      { id: 2, subjectId: 1, examId: null, title: 'UH Fungsi', score: 82, dateIso: addDaysIso(base, -14) },
      { id: 3, subjectId: 4, examId: null, title: 'UH Kinematika', score: 76, dateIso: addDaysIso(base, -21) },
    ],
    gradeTargets: [
      { subjectId: 1, targetScore: 85 },
      { subjectId: 4, targetScore: 85 },
    ],
    setting: {
      themeMode: 'SYSTEM',
      defaultTaskReminderMinutes: 1440,
      defaultExamReminderTime: '19:00',
      lastBackupAt: null,
    },
  };
}

export function getWeekStartIso(dateIso: string): string {
  const dt = parseIsoDate(dateIso);
  const jsDay = dt.getDay();
  const offset = jsDay === 0 ? -6 : 1 - jsDay;
  dt.setDate(dt.getDate() + offset);
  return toIsoDate(dt);
}

export function isSubjectUrgentForTarget(
  subjectId: number,
  grades: AgendaData['grades'],
  gradeTargets: AgendaData['gradeTargets']
): { targetScore: number; average: number | null; isUrgent: boolean } | null {
  const target = gradeTargets.find((t) => t.subjectId === subjectId);
  if (!target) return null;
  const subGrades = grades.filter((g) => g.subjectId === subjectId);
  if (subGrades.length === 0) {
    return { targetScore: target.targetScore, average: null, isUrgent: true };
  }
  const avg = subGrades.reduce((sum, g) => sum + g.score, 0) / subGrades.length;
  return {
    targetScore: target.targetScore,
    average: Math.round(avg * 10) / 10,
    isUrgent: avg < target.targetScore,
  };
}

export function createEmptyData(): AgendaData {
  return {
    subjects: [],
    schedules: [],
    tasks: [],
    exams: [],
    checklists: [],
    reflections: [],
    grades: [],
    gradeTargets: [],
    setting: {
      themeMode: 'SYSTEM',
      defaultTaskReminderMinutes: 1440,
      defaultExamReminderTime: '19:00',
      lastBackupAt: null,
    },
  };
}

const DEFAULT_SETTING: AgendaData['setting'] = {
  themeMode: 'SYSTEM',
  defaultTaskReminderMinutes: 1440,
  defaultExamReminderTime: '19:00',
  lastBackupAt: null,
};

function sanitizeSetting(raw: unknown, fallback: AgendaData['setting']): AgendaData['setting'] {
  if (!raw || typeof raw !== 'object') return { ...fallback };
  const s = raw as Record<string, unknown>;
  const themeMode =
    s.themeMode === 'LIGHT' || s.themeMode === 'DARK' || s.themeMode === 'SYSTEM'
      ? s.themeMode
      : fallback.themeMode;
  const rawMinutes = Number(s.defaultTaskReminderMinutes);
  const defaultTaskReminderMinutes =
    Number.isFinite(rawMinutes) && rawMinutes >= 0 && rawMinutes <= 43_200
      ? Math.round(rawMinutes)
      : fallback.defaultTaskReminderMinutes;
  const defaultExamReminderTime =
    typeof s.defaultExamReminderTime === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s.defaultExamReminderTime)
      ? s.defaultExamReminderTime
      : fallback.defaultExamReminderTime;
  const lastBackupAt = typeof s.lastBackupAt === 'string' ? s.lastBackupAt : null;

  return {
    themeMode,
    defaultTaskReminderMinutes,
    defaultExamReminderTime,
    lastBackupAt,
  };
}

export function sanitizeAgendaData(
  raw: unknown,
  fallbackSetting: AgendaData['setting'] = DEFAULT_SETTING
): AgendaData | null {
  if (!raw || typeof raw !== 'object') return null;
  const parsed = raw as Record<string, unknown>;
  if (!Array.isArray(parsed.subjects) || !Array.isArray(parsed.tasks)) {
    return null;
  }

  const subjects = parsed.subjects.filter(
    (s): s is AgendaData['subjects'][number] =>
      Boolean(s && typeof s === 'object' && typeof (s as { id?: unknown }).id === 'number' && typeof (s as { name?: unknown }).name === 'string')
  );
  const schedules = Array.isArray(parsed.schedules)
    ? parsed.schedules.filter(
        (s): s is AgendaData['schedules'][number] =>
          Boolean(s && typeof s === 'object' && typeof (s as { id?: unknown }).id === 'number' && typeof (s as { subjectId?: unknown }).subjectId === 'number')
      )
    : [];
  const tasks = parsed.tasks.filter(
    (t): t is AgendaData['tasks'][number] =>
      Boolean(t && typeof t === 'object' && typeof (t as { id?: unknown }).id === 'number' && typeof (t as { title?: unknown }).title === 'string')
  );
  const exams = Array.isArray(parsed.exams)
    ? parsed.exams.filter(
        (e): e is AgendaData['exams'][number] =>
          Boolean(e && typeof e === 'object' && typeof (e as { id?: unknown }).id === 'number' && typeof (e as { title?: unknown }).title === 'string')
      )
    : [];
  const checklists = Array.isArray(parsed.checklists)
    ? parsed.checklists.filter(
        (c): c is AgendaData['checklists'][number] =>
          Boolean(c && typeof c === 'object' && typeof (c as { id?: unknown }).id === 'number' && typeof (c as { examId?: unknown }).examId === 'number')
      )
    : [];
  const reflections = Array.isArray(parsed.reflections)
    ? parsed.reflections.filter(
        (r): r is AgendaData['reflections'][number] =>
          Boolean(r && typeof r === 'object' && typeof (r as { id?: unknown }).id === 'number' && typeof (r as { weekStartIso?: unknown }).weekStartIso === 'string')
      )
    : [];
  const grades = Array.isArray(parsed.grades)
    ? parsed.grades
        .filter(
          (g): g is AgendaData['grades'][number] =>
            Boolean(g && typeof g === 'object' && typeof (g as { id?: unknown }).id === 'number' && Number.isFinite(Number((g as { score?: unknown }).score)))
        )
        .map((g) => ({ ...g, score: Math.max(0, Math.min(100, Number(g.score))) }))
    : [];
  const gradeTargets = Array.isArray(parsed.gradeTargets)
    ? parsed.gradeTargets
        .filter(
          (t): t is AgendaData['gradeTargets'][number] =>
            Boolean(t && typeof t === 'object' && typeof (t as { subjectId?: unknown }).subjectId === 'number' && Number.isFinite(Number((t as { targetScore?: unknown }).targetScore)))
        )
        .map((t) => ({ ...t, targetScore: Math.max(0, Math.min(100, Number(t.targetScore))) }))
    : [];

  return {
    subjects,
    schedules,
    tasks,
    exams,
    checklists,
    reflections,
    grades,
    gradeTargets,
    setting: sanitizeSetting(parsed.setting, fallbackSetting),
  };
}

export function loadAgendaData(): AgendaData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createStarterData();
    const parsed = JSON.parse(raw) as unknown;
    return sanitizeAgendaData(parsed, DEFAULT_SETTING) ?? createStarterData();
  } catch {
    return createStarterData();
  }
}

export function saveAgendaData(data: AgendaData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Abaikan jika kuota penyimpanan penuh
  }
}
