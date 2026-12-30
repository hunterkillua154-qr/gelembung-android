import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { LocalNotifications, LocalNotificationSchema } from '@capacitor/local-notifications';
import { Share } from '@capacitor/share';
import { StatusBar, Style } from '@capacitor/status-bar';
import { AgendaData } from './types';
import { addDaysIso, parseIsoDate, parseTimeToMinutes } from './utils';

const CHANNEL_ID = 'agenda-reminders';
const TASK_ID_BASE = 100_000;
const EXAM_ID_BASE = 500_000;

let channelReady = false;
let permissionPrompted = false;

export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export async function syncAgendaStatusBar(isDark: boolean): Promise<void> {
  const color = isDark ? '#151C2B' : '#FFF8E8';

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', color);
  }

  if (!Capacitor.isNativePlatform()) return;

  try {
    await StatusBar.setBackgroundColor({ color });
    await StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light });
  } catch {
    // Abaikan jika platform tidak mendukung kustomisasi status bar
  }
}

export function registerAgendaBackButton(onBack: () => boolean): () => void {
  if (!Capacitor.isNativePlatform()) return () => {};

  let active = true;
  let removeFn: (() => Promise<void>) | null = null;

  void CapApp.addListener('backButton', () => {
    const handled = onBack();
    if (!handled) {
      void CapApp.exitApp();
    }
  }).then((listener) => {
    if (!active) {
      void listener.remove();
      return;
    }
    removeFn = () => listener.remove();
  });

  return () => {
    active = false;
    if (removeFn) void removeFn();
  };
}

function buildLocalDate(dateIso: string, hhmm: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) return null;
  const base = parseIsoDate(dateIso);
  const mins = parseTimeToMinutes(hhmm || '07:30');
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const dt = new Date(base.getFullYear(), base.getMonth(), base.getDate(), h, m, 0, 0);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

async function ensureNotificationChannel(): Promise<void> {
  if (channelReady || !isNativeAndroid()) return;
  try {
    await LocalNotifications.createChannel({
      id: CHANNEL_ID,
      name: 'Pengingat Agenda',
      description: 'Pengingat otomatis untuk tenggat PR/tugas dan jadwal ulangan.',
      importance: 4,
      visibility: 1,
      vibration: true,
    });
    channelReady = true;
  } catch {
    // Abaikan jika kanal gagal dibuat
  }
}

export async function scheduleAgendaReminders(data: AgendaData): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;

  try {
    const hasActiveTarget =
      data.tasks.some((t) => !t.isCompleted && t.reminderEnabled) ||
      data.exams.some((e) => !e.isCompleted);

    let perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted' && hasActiveTarget && !permissionPrompted) {
      permissionPrompted = true;
      perm = await LocalNotifications.requestPermissions();
    }
    if (perm.display !== 'granted') return;

    await ensureNotificationChannel();

    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length > 0) {
      const toCancel = pending.notifications
        .filter((n) => n.id >= TASK_ID_BASE)
        .map((n) => ({ id: n.id }));
      if (toCancel.length > 0) {
        await LocalNotifications.cancel({ notifications: toCancel });
      }
    }

    const nowMs = Date.now() + 5_000;
    const subjectsById = new Map(data.subjects.map((s) => [s.id, s]));
    const notifications: LocalNotificationSchema[] = [];

    for (const task of data.tasks) {
      if (task.isCompleted || !task.reminderEnabled) continue;
      const dueAt = buildLocalDate(task.dueDate, task.dueTime);
      if (!dueAt) continue;
      const triggerAt = new Date(dueAt.getTime() - task.reminderOffsetMinutes * 60_000);
      if (triggerAt.getTime() <= nowMs) continue;

      const subName = subjectsById.get(task.subjectId)?.name ?? 'Tugas';
      notifications.push({
        id: TASK_ID_BASE + (Math.abs(task.id) % 300_000),
        title: `Pengingat PR · ${subName}`,
        body: `${task.title} (tenggat ${task.dueTime})`,
        channelId: CHANNEL_ID,
        smallIcon: 'ic_stat_mimi',
        iconColor: '#315F4A',
        schedule: {
          at: triggerAt,
          allowWhileIdle: true,
        },
        isExactNotification: false,
        isExactMandatory: false,
      });
    }

    const examReminderTime = data.setting.defaultExamReminderTime || '19:00';
    for (const exam of data.exams) {
      if (exam.isCompleted) continue;
      const subName = subjectsById.get(exam.subjectId)?.name ?? 'Ulangan';

      const stages: Array<{ daysBefore: number; enabled: boolean; code: number }> = [
        { daysBefore: 14, enabled: exam.reminder14dEnabled, code: 1 },
        { daysBefore: 7, enabled: true, code: 2 },
        { daysBefore: 3, enabled: exam.reminder3dEnabled, code: 3 },
        { daysBefore: 2, enabled: true, code: 4 },
        { daysBefore: 1, enabled: exam.reminder1dEnabled, code: 5 },
      ];

      for (const stage of stages) {
        if (!stage.enabled) continue;
        const triggerIso = addDaysIso(exam.examDate, -stage.daysBefore);
        const triggerAt = buildLocalDate(triggerIso, examReminderTime);
        if (!triggerAt || triggerAt.getTime() <= nowMs) continue;

        notifications.push({
          id: EXAM_ID_BASE + (Math.abs(exam.id) % 80_000) * 10 + stage.code,
          title: `H-${stage.daysBefore} Ulangan · ${subName}`,
          body: `${exam.title} — Materi: ${exam.topicScope}`,
          channelId: CHANNEL_ID,
          smallIcon: 'ic_stat_mimi',
          iconColor: '#315F4A',
          schedule: {
            at: triggerAt,
            allowWhileIdle: true,
          },
          isExactNotification: false,
          isExactMandatory: false,
        });
      }
    }

    if (notifications.length > 0) {
      await LocalNotifications.schedule({ notifications });
    }
  } catch {
    // Jangan ganggu antarmuka jika penjadwalan notifikasi perangkat gagal
  }
}

export async function exportAgendaBackupFile(
  jsonContent: string,
  filename: string
): Promise<'shared' | 'downloaded' | 'cancelled'> {
  if (Capacitor.isNativePlatform()) {
    try {
      const writeRes = await Filesystem.writeFile({
        path: filename,
        data: jsonContent,
        directory: Directory.Cache,
        encoding: Encoding.UTF8,
      });
      await Share.share({
        title: 'Cadangan Agenda',
        text: `Cadangan data aplikasi Agenda (${filename})`,
        url: writeRes.uri,
        dialogTitle: 'Simpan atau bagikan cadangan JSON',
      });
      return 'shared';
    } catch (err) {
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      if (msg.includes('cancel')) return 'cancelled';
      throw err;
    }
  }

  const blob = new Blob([jsonContent], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}
