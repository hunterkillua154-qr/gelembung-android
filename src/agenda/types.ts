export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';
export type ThemeMode = 'LIGHT' | 'DARK' | 'SYSTEM';
export type TaskFilter = 'ALL' | 'PENDING' | 'COMPLETED';
export type AgendaTab = 'beranda' | 'jadwal' | 'pr' | 'progres' | 'ulangan' | 'kalender' | 'pengaturan';

export interface Subject {
  id: number;
  name: string;
  shortCode: string;
  defaultRoom: string;
  defaultTeacher: string;
}

export interface ScheduleItem {
  id: number;
  subjectId: number;
  /** 1 = Senin ... 7 = Minggu */
  dayOfWeek: number;
  /** menit sejak 00:00 */
  startMinutes: number;
  endMinutes: number;
  room: string;
  teacher: string;
  notes: string;
}

export interface TaskItem {
  id: number;
  subjectId: number;
  title: string;
  description: string;
  /** format YYYY-MM-DD */
  dueDate: string;
  /** format HH:mm */
  dueTime: string;
  priority: TaskPriority;
  isCompleted: boolean;
  reminderEnabled: boolean;
  reminderOffsetMinutes: number;
}

export interface StudyChecklistItem {
  id: number;
  examId: number;
  itemTitle: string;
  isChecked: boolean;
}

export interface ExamItem {
  id: number;
  subjectId: number;
  title: string;
  topicScope: string;
  /** format YYYY-MM-DD */
  examDate: string;
  /** format HH:mm */
  examTime: string;
  studyNotes: string;
  reminder14dEnabled: boolean;
  reminder3dEnabled: boolean;
  reminder1dEnabled: boolean;
  isCompleted: boolean;
}

export interface WeeklyReflection {
  id: number;
  /** Tanggal Senin awal minggu, format YYYY-MM-DD */
  weekStartIso: string;
  learnedText: string;
  improveText: string;
  updatedAt: string;
}

export interface ExamGrade {
  id: number;
  subjectId: number;
  examId: number | null;
  title: string;
  /** Nilai 0–100 */
  score: number;
  /** format YYYY-MM-DD */
  dateIso: string;
}

export interface GradeTarget {
  subjectId: number;
  /** Target nilai minimum 0–100 */
  targetScore: number;
}

export interface AgendaSetting {
  themeMode: ThemeMode;
  defaultTaskReminderMinutes: number;
  defaultExamReminderTime: string; // HH:mm
  lastBackupAt: string | null;
}

export interface AgendaData {
  subjects: Subject[];
  schedules: ScheduleItem[];
  tasks: TaskItem[];
  exams: ExamItem[];
  checklists: StudyChecklistItem[];
  reflections: WeeklyReflection[];
  grades: ExamGrade[];
  gradeTargets: GradeTarget[];
  setting: AgendaSetting;
}
