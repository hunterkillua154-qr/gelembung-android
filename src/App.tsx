import React, { useEffect, useState } from 'react';
import { BookOpen, ClipboardList, FileText, Home, TrendingUp } from 'lucide-react';
import {
  AgendaData,
  AgendaTab,
  ExamGrade,
  ExamItem,
  ScheduleItem,
  TaskItem,
  ThemeMode,
} from './agenda/types';
import { createEmptyData, loadAgendaData, saveAgendaData } from './agenda/utils';
import { HomeView } from './agenda/HomeView';
import { ScheduleView } from './agenda/ScheduleView';
import { TasksView } from './agenda/TasksView';
import { ProgressView } from './agenda/ProgressView';
import { ExamsView } from './agenda/ExamsView';
import { CalendarView } from './agenda/CalendarView';
import { SettingsView } from './agenda/SettingsView';
import { MimiSplashOverlay } from './agenda/MimiMascot';
import {
  registerAgendaBackButton,
  scheduleAgendaReminders,
  syncAgendaStatusBar,
} from './agenda/nativeBridge';

const NAV_ITEMS: Array<{
  id: Exclude<AgendaTab, 'pengaturan' | 'kalender'>;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'beranda', label: 'Beranda', icon: Home },
  { id: 'jadwal', label: 'Jadwal', icon: BookOpen },
  { id: 'pr', label: 'PR', icon: ClipboardList },
  { id: 'progres', label: 'Progres', icon: TrendingUp },
  { id: 'ulangan', label: 'Ulangan', icon: FileText },
];

class AgendaErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-[#FFF8E8] dark:bg-[#151C2B] text-[#315F4A] dark:text-[#EEF3F8] flex items-center justify-center p-6">
          <div className="w-full max-w-sm clay-card p-6 text-center space-y-3">
            <h1 className="font-display text-[22px] font-bold">Terjadi kendala tampilan</h1>
            <p className="text-[13.5px] text-[var(--clay-muted)]">
              Datamu tetap tersimpan aman di perangkat ini. Muat ulang halaman untuk melanjutkan.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[46px] px-5 rounded-[20px] clay-card-green text-[13.5px] font-bold text-white cursor-pointer"
            >
              Muat Ulang
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [data, setData] = useState<AgendaData>(() => loadAgendaData());
  const [activeTab, setActiveTab] = useState<AgendaTab>('beranda');
  const [showSplash, setShowSplash] = useState(true);
  const [isDarkResolved, setIsDarkResolved] = useState(false);

  useEffect(() => {
    saveAgendaData(data);
  }, [data]);

  useEffect(() => {
    const mode: ThemeMode = data.setting.themeMode;
    const apply = (isDark: boolean) => {
      document.documentElement.classList.toggle('dark', isDark);
      setIsDarkResolved(isDark);
    };

    if (mode === 'DARK') {
      apply(true);
      return;
    }
    if (mode === 'LIGHT') {
      apply(false);
      return;
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    apply(mq.matches);
    const handler = (e: MediaQueryListEvent) => apply(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [data.setting.themeMode]);

  useEffect(() => {
    void syncAgendaStatusBar(isDarkResolved);
  }, [isDarkResolved]);

  useEffect(() => {
    return registerAgendaBackButton(() => {
      const openDialog = document.querySelector('[role="dialog"]');
      if (openDialog) {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
        return true;
      }
      if (activeTab !== 'beranda') {
        setActiveTab('beranda');
        return true;
      }
      return false;
    });
  }, [activeTab]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void scheduleAgendaReminders(data);
    }, 500);
    return () => window.clearTimeout(timer);
  }, [data.tasks, data.exams, data.subjects, data.setting.defaultExamReminderTime]);

  const addSubject = (name: string, shortCode: string): number => {
    const existing = data.subjects.find(
      (s) => s.name.toLowerCase() === name.trim().toLowerCase()
    );
    if (existing) return existing.id;
    const nextId = data.subjects.reduce((max, s) => Math.max(max, s.id), 0) + 1;
    setData((prev) => ({
      ...prev,
      subjects: [
        ...prev.subjects,
        { id: nextId, name: name.trim(), shortCode: shortCode.trim(), defaultRoom: '', defaultTeacher: '' },
      ],
    }));
    return nextId;
  };

  const saveSchedule = (payload: Omit<ScheduleItem, 'id'>, existingId: number | null) => {
    setData((prev) => {
      if (existingId !== null) {
        return {
          ...prev,
          schedules: prev.schedules.map((s) =>
            s.id === existingId ? { ...payload, id: existingId } : s
          ),
        };
      }
      const nextId = prev.schedules.reduce((max, s) => Math.max(max, s.id), 0) + 1;
      return { ...prev, schedules: [...prev.schedules, { ...payload, id: nextId }] };
    });
  };

  const deleteSchedule = (id: number) => {
    setData((prev) => ({
      ...prev,
      schedules: prev.schedules.filter((s) => s.id !== id),
    }));
  };

  const saveTask = (payload: Omit<TaskItem, 'id'>, existingId: number | null) => {
    setData((prev) => {
      if (existingId !== null) {
        return {
          ...prev,
          tasks: prev.tasks.map((t) => (t.id === existingId ? { ...payload, id: existingId } : t)),
        };
      }
      const nextId = prev.tasks.reduce((max, t) => Math.max(max, t.id), 0) + 1;
      return { ...prev, tasks: [...prev.tasks, { ...payload, id: nextId }] };
    });
  };

  const toggleTask = (id: number, checked: boolean) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, isCompleted: checked } : t)),
    }));
  };

  const deleteTask = (id: number) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }));
  };

  const saveExam = (
    payload: Omit<ExamItem, 'id'>,
    checklistLines: string[],
    existingId: number | null
  ) => {
    setData((prev) => {
      const targetExamId =
        existingId !== null
          ? existingId
          : prev.exams.reduce((max, e) => Math.max(max, e.id), 0) + 1;

      const exams =
        existingId !== null
          ? prev.exams.map((e) => (e.id === existingId ? { ...payload, id: existingId } : e))
          : [...prev.exams, { ...payload, id: targetExamId }];

      const prevForExam = prev.checklists.filter((c) => c.examId === targetExamId);
      const checkedMap = new Map(
        prevForExam.map((c) => [c.itemTitle.trim().toLowerCase(), c.isChecked])
      );
      const others = prev.checklists.filter((c) => c.examId !== targetExamId);
      let nextCheckId = prev.checklists.reduce((max, c) => Math.max(max, c.id), 0) + 1;
      const rebuilt = checklistLines.map((line) => ({
        id: nextCheckId++,
        examId: targetExamId,
        itemTitle: line,
        isChecked: checkedMap.get(line.toLowerCase()) ?? false,
      }));

      return { ...prev, exams, checklists: [...others, ...rebuilt] };
    });
  };

  const toggleExam = (id: number, checked: boolean) => {
    setData((prev) => ({
      ...prev,
      exams: prev.exams.map((e) => (e.id === id ? { ...e, isCompleted: checked } : e)),
    }));
  };

  const deleteExam = (id: number) => {
    setData((prev) => ({
      ...prev,
      exams: prev.exams.filter((e) => e.id !== id),
      checklists: prev.checklists.filter((c) => c.examId !== id),
    }));
  };

  const toggleChecklist = (id: number, checked: boolean) => {
    setData((prev) => ({
      ...prev,
      checklists: prev.checklists.map((c) => (c.id === id ? { ...c, isChecked: checked } : c)),
    }));
  };

  const addChecklist = (examId: number, title: string) => {
    setData((prev) => {
      const nextId = prev.checklists.reduce((max, c) => Math.max(max, c.id), 0) + 1;
      return {
        ...prev,
        checklists: [...prev.checklists, { id: nextId, examId, itemTitle: title, isChecked: false }],
      };
    });
  };

  const deleteChecklist = (id: number) => {
    setData((prev) => ({
      ...prev,
      checklists: prev.checklists.filter((c) => c.id !== id),
    }));
  };

  const saveReflection = (weekStartIso: string, learnedText: string, improveText: string) => {
    setData((prev) => {
      const existing = prev.reflections.find((r) => r.weekStartIso === weekStartIso);
      const updatedAt = new Date().toISOString();
      if (existing) {
        return {
          ...prev,
          reflections: prev.reflections.map((r) =>
            r.id === existing.id ? { ...r, learnedText, improveText, updatedAt } : r
          ),
        };
      }
      const nextId = prev.reflections.reduce((max, r) => Math.max(max, r.id), 0) + 1;
      return {
        ...prev,
        reflections: [
          ...prev.reflections,
          { id: nextId, weekStartIso, learnedText, improveText, updatedAt },
        ],
      };
    });
  };

  const deleteReflection = (id: number) => {
    setData((prev) => ({
      ...prev,
      reflections: prev.reflections.filter((r) => r.id !== id),
    }));
  };

  const saveGrade = (payload: Omit<ExamGrade, 'id'>, existingId: number | null) => {
    setData((prev) => {
      if (existingId !== null) {
        return {
          ...prev,
          grades: prev.grades.map((g) => (g.id === existingId ? { ...payload, id: existingId } : g)),
        };
      }
      const nextId = prev.grades.reduce((max, g) => Math.max(max, g.id), 0) + 1;
      return { ...prev, grades: [...prev.grades, { ...payload, id: nextId }] };
    });
  };

  const deleteGrade = (id: number) => {
    setData((prev) => ({
      ...prev,
      grades: prev.grades.filter((g) => g.id !== id),
    }));
  };

  const saveTarget = (subjectId: number, targetScore: number) => {
    setData((prev) => {
      const exists = prev.gradeTargets.some((t) => t.subjectId === subjectId);
      return {
        ...prev,
        gradeTargets: exists
          ? prev.gradeTargets.map((t) =>
              t.subjectId === subjectId ? { subjectId, targetScore } : t
            )
          : [...prev.gradeTargets, { subjectId, targetScore }],
      };
    });
  };

  const deleteTarget = (subjectId: number) => {
    setData((prev) => ({
      ...prev,
      gradeTargets: prev.gradeTargets.filter((t) => t.subjectId !== subjectId),
    }));
  };

  const showBottomBar = activeTab !== 'pengaturan' && activeTab !== 'kalender';

  return (
    <AgendaErrorBoundary>
    <div className="min-h-screen w-full bg-[var(--clay-desk)] flex justify-center transition-colors duration-300">
      <div className="w-full max-w-[440px] min-h-screen bg-[var(--clay-bg)] text-[var(--clay-text)] flex flex-col relative shadow-[0_0_48px_rgba(42,89,59,0.12)] transition-colors duration-300">
        <main className="flex-1 overflow-y-auto agenda-scrollbar">
          {activeTab === 'beranda' && (
            <HomeView
              data={data}
              onOpenCalendar={() => setActiveTab('kalender')}
              onOpenSettings={() => setActiveTab('pengaturan')}
              onGoToTasks={() => setActiveTab('pr')}
              onGoToExams={() => setActiveTab('ulangan')}
              onToggleTask={toggleTask}
              onToggleExam={toggleExam}
            />
          )}

          {activeTab === 'jadwal' && (
            <ScheduleView
              data={data}
              onSave={saveSchedule}
              onDelete={deleteSchedule}
              onAddSubject={addSubject}
            />
          )}

          {activeTab === 'pr' && (
            <TasksView
              data={data}
              onSave={saveTask}
              onToggle={toggleTask}
              onDelete={deleteTask}
              onAddSubject={addSubject}
            />
          )}

          {activeTab === 'progres' && (
            <ProgressView
              data={data}
              onSaveReflection={saveReflection}
              onDeleteReflection={deleteReflection}
              onSaveGrade={saveGrade}
              onDeleteGrade={deleteGrade}
              onSaveTarget={saveTarget}
              onDeleteTarget={deleteTarget}
            />
          )}

          {activeTab === 'ulangan' && (
            <ExamsView
              data={data}
              onSave={saveExam}
              onToggleExam={toggleExam}
              onDeleteExam={deleteExam}
              onToggleChecklist={toggleChecklist}
              onAddChecklist={addChecklist}
              onDeleteChecklist={deleteChecklist}
              onAddSubject={addSubject}
            />
          )}

          {activeTab === 'kalender' && (
            <CalendarView data={data} onBack={() => setActiveTab('beranda')} />
          )}

          {activeTab === 'pengaturan' && (
            <SettingsView
              data={data}
              isDark={isDarkResolved}
              onReplaySplash={() => setShowSplash(true)}
              onBack={() => setActiveTab('beranda')}
              onChangeTheme={(themeMode) =>
                setData((prev) => ({ ...prev, setting: { ...prev.setting, themeMode } }))
              }
              onChangeDefaultTaskReminder={(defaultTaskReminderMinutes) =>
                setData((prev) => ({
                  ...prev,
                  setting: { ...prev.setting, defaultTaskReminderMinutes },
                }))
              }
              onChangeDefaultExamTime={(defaultExamReminderTime) =>
                setData((prev) => ({
                  ...prev,
                  setting: { ...prev.setting, defaultExamReminderTime },
                }))
              }
              onImportData={(imported) => setData(imported)}
              onMarkBackupDone={() => {
                const stamp = new Intl.DateTimeFormat('id-ID', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                }).format(new Date());
                setData((prev) => ({
                  ...prev,
                  setting: { ...prev.setting, lastBackupAt: stamp },
                }));
              }}
              onResetAll={() => setData(createEmptyData())}
            />
          )}
        </main>

        {/* Bottom navigation mengambang berbentuk clay */}
        {showBottomBar && (
          <div className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[416px] z-40 pointer-events-none">
            <nav
              aria-label="Navigasi utama"
              className="clay-nav pointer-events-auto grid grid-cols-5 p-1.5 gap-1"
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                const isExamTab = item.id === 'ulangan';
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setActiveTab(item.id)}
                    className={`min-h-[54px] rounded-[24px] flex flex-col items-center justify-center gap-0.5 cursor-pointer clay-press focus:outline-none ${
                      active
                        ? isExamTab
                          ? 'clay-card-peach text-[#21352A]'
                          : 'clay-card-matcha text-[#21352A]'
                        : 'text-[var(--clay-muted)] hover:text-[var(--clay-text)]'
                    }`}
                    style={{ borderRadius: '24px' }}
                  >
                    <Icon className="w-[19px] h-[19px]" />
                    <span
                      className={`text-[10.5px] leading-none tracking-[0.01em] ${
                        active ? 'font-extrabold' : 'font-semibold'
                      }`}
                    >
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>
        )}

        {showSplash && (
          <MimiSplashOverlay
            isDark={isDarkResolved}
            onFinish={() => setShowSplash(false)}
          />
        )}
      </div>
    </div>
    </AgendaErrorBoundary>
  );
}
