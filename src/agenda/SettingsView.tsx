import React, { useRef, useState } from 'react';
import { ArrowLeft, Download, Play, Trash2, Upload } from 'lucide-react';
import { AgendaData, ThemeMode } from './types';
import { TASK_REMINDER_OPTIONS, sanitizeAgendaData, todayIso } from './utils';
import { ConfirmModal, FieldLabel, SectionTitle, SegmentChip } from './components';
import { MimiSvg } from './MimiMascot';
import { AnimatedThemeToggle } from './AnimatedThemeToggle';
import { exportAgendaBackupFile } from './nativeBridge';

interface SettingsViewProps {
  data: AgendaData;
  isDark: boolean;
  onReplaySplash: () => void;
  onBack: () => void;
  onChangeTheme: (mode: ThemeMode) => void;
  onChangeDefaultTaskReminder: (minutes: number) => void;
  onChangeDefaultExamTime: (hhmm: string) => void;
  onImportData: (imported: AgendaData) => void;
  onMarkBackupDone: () => void;
  onResetAll: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  data,
  isDark,
  onReplaySplash,
  onBack,
  onChangeTheme,
  onChangeDefaultTaskReminder,
  onChangeDefaultExamTime,
  onImportData,
  onMarkBackupDone,
  onResetAll,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const handleExport = async () => {
    const payload = {
      app: 'Agenda',
      schemaVersion: 2,
      exportedAt: new Date().toISOString(),
      ...data,
    };
    const json = JSON.stringify(payload, null, 2);
    const filename = `agenda-backup-${todayIso()}.json`;
    try {
      const result = await exportAgendaBackupFile(json, filename);
      if (result === 'cancelled') {
        setStatusMessage('Ekspor cadangan dibatalkan.');
        return;
      }
      onMarkBackupDone();
      setStatusMessage(
        `Cadangan tersimpan: ${data.tasks.length} tugas, ${data.exams.length} ulangan, ${data.schedules.length} jadwal, ${data.grades.length} nilai.`
      );
    } catch {
      setStatusMessage('Gagal mengekspor cadangan. Coba ulangi beberapa saat lagi.');
    }
  };

  const handleImportFile = (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      setStatusMessage('Ukuran berkas cadangan terlalu besar (maksimal 5 MB).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as { app?: unknown };
        if (!parsed || parsed.app !== 'Agenda') {
          setStatusMessage('Format berkas tidak dikenali sebagai cadangan Agenda.');
          return;
        }
        const sanitized = sanitizeAgendaData(parsed, data.setting);
        if (!sanitized) {
          setStatusMessage('Struktur berkas cadangan Agenda tidak lengkap atau tidak valid.');
          return;
        }
        onImportData(sanitized);
        setStatusMessage(
          `Data dipulihkan: ${sanitized.tasks.length} tugas, ${sanitized.exams.length} ulangan, ${sanitized.schedules.length} jadwal, ${sanitized.grades.length} nilai.`
        );
      } catch {
        setStatusMessage('Gagal memulihkan cadangan: berkas JSON tidak valid.');
      }
    };
    reader.onerror = () => {
      setStatusMessage('Gagal membaca berkas cadangan.');
    };
    reader.readAsText(file);
  };

  return (
    <div className="min-h-full px-5 pt-6 pb-12 space-y-5">
      <header className="clay-card-green p-4 flex items-center gap-3">
        <button
          type="button"
          aria-label="Kembali"
          onClick={onBack}
          className="w-11 h-11 rounded-[16px] bg-white/20 flex items-center justify-center text-white cursor-pointer clay-press-sm"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <p className="text-[12px] font-bold text-white/80">100% Offline</p>
          <h1 className="font-display text-[25px] leading-tight font-semibold text-white">
            Pengaturan
          </h1>
        </div>
      </header>

      {statusMessage && (
        <div className="clay-card-matcha p-4 text-[13.5px] font-bold text-[#21352A]">
          {statusMessage}
        </div>
      )}

      <section className="clay-card p-5 space-y-3">
        <SectionTitle>Tampilan</SectionTitle>
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="font-display text-[17px] font-semibold text-[var(--clay-text)]">
              Mode Tema
            </p>
            <p className="text-[12.5px] font-semibold text-[var(--clay-muted)]">
              {isDark ? 'Dark Mode aktif' : 'Light Mode aktif'}
            </p>
          </div>
          <AnimatedThemeToggle
            isDark={isDark}
            onToggle={() => onChangeTheme(isDark ? 'LIGHT' : 'DARK')}
          />
        </div>
      </section>

      <section className="clay-card p-5 space-y-4">
        <SectionTitle>Ikon Aplikasi & Maskot Mimi</SectionTitle>
        <div className="grid grid-cols-3 gap-2.5">
          <div className="flex flex-col items-center gap-1.5">
            <div
              className="w-[68px] h-[68px] rounded-[20px] flex items-center justify-center border border-[#315F4A]/10"
              style={{ backgroundColor: '#FFF8E8' }}
            >
              <MimiSvg size={48} pose="default" showEyeHighlight={false} />
            </div>
            <span className="text-[11px] font-medium text-[var(--clay-muted)]">Terang</span>
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <div
              className="w-[68px] h-[68px] rounded-[20px] flex items-center justify-center"
              style={{ backgroundColor: '#151C2B' }}
            >
              <MimiSvg size={48} pose="default" showEyeHighlight={false} />
            </div>
            <span className="text-[11px] font-medium text-[var(--clay-muted)]">Gelap</span>
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <div className="w-[68px] h-[68px] rounded-[20px] flex items-center justify-center bg-white border border-black/10">
              <MimiSvg size={44} monochrome monochromeColor="#000000" />
            </div>
            <span className="text-[11px] font-medium text-[var(--clay-muted)]">Monokrom</span>
          </div>
        </div>

        <div className="clay-inset px-3.5 py-2.5 flex items-center justify-between">
          <span className="text-[11.5px] font-medium text-[var(--clay-muted)]">Cek ukuran 24dp</span>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--clay-muted)]">
              <MimiSvg size={24} pose="default" showEyeHighlight={false} /> 24dp
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--clay-muted)]">
              <MimiSvg size={24} monochrome monochromeColor={isDark ? '#B9DFC2' : '#315F4A'} /> Mono
            </span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-1">
          <div className="clay-inset py-2.5 flex flex-col items-center gap-1">
            <MimiSvg size={42} pose="default" />
            <span className="text-[11px] font-medium text-[var(--clay-muted)]">Default</span>
          </div>
          <div className="clay-inset py-2.5 flex flex-col items-center gap-1">
            <MimiSvg size={42} pose="studying" />
            <span className="text-[11px] font-medium text-[var(--clay-muted)]">Belajar</span>
          </div>
          <div className="clay-inset py-2.5 flex flex-col items-center gap-1">
            <MimiSvg size={42} pose="happy" />
            <span className="text-[11px] font-medium text-[var(--clay-muted)]">Happy</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onReplaySplash}
          className="w-full min-h-[48px] px-5 rounded-[22px] clay-card-matcha inline-flex items-center justify-center gap-2 font-display text-[14px] font-semibold text-[#315F4A] cursor-pointer"
        >
          <Play className="w-4 h-4 fill-current" /> Putar Splash Screen
        </button>
      </section>

      <section className="clay-card p-5 space-y-3">
        <SectionTitle>Pengingat Default</SectionTitle>
        <p className="font-display text-[17px] font-semibold text-[var(--clay-text)]">
          Tenggat PR / Tugas
        </p>
        <div className="flex gap-2 overflow-x-auto agenda-scrollbar py-1 px-0.5">
          {TASK_REMINDER_OPTIONS.map((opt) => (
            <SegmentChip
              key={opt.minutes}
              label={opt.label}
              selected={data.setting.defaultTaskReminderMinutes === opt.minutes}
              onClick={() => {
                onChangeDefaultTaskReminder(opt.minutes);
                setStatusMessage('Pengingat tugas default diperbarui.');
              }}
            />
          ))}
        </div>

        <div className="pt-2">
          <FieldLabel>Jam Pengingat Ulangan (H-14, H-7, H-3, H-2, H-1)</FieldLabel>
          <input
            type="time"
            value={data.setting.defaultExamReminderTime}
            onChange={(e) => {
              onChangeDefaultExamTime(e.target.value);
              setStatusMessage('Jam pengingat ulangan diperbarui.');
            }}
            className="w-full min-h-[48px] px-4 clay-inset text-[15px] font-semibold text-[var(--clay-text)] dark:[color-scheme:dark] focus:outline-none focus:ring-2 focus:ring-[#315F4A]/40"
          />
        </div>
      </section>

      <section className="clay-card p-5 space-y-3">
        <SectionTitle>Cadangan & Pulihkan</SectionTitle>
        <p className="text-[13.5px] font-semibold text-[var(--clay-muted)]">
          {data.setting.lastBackupAt
            ? `Cadangan terakhir: ${data.setting.lastBackupAt}`
            : 'Belum pernah membuat cadangan lokal.'}
        </p>

        <button
          type="button"
          onClick={handleExport}
          className="w-full min-h-[52px] px-5 rounded-[24px] clay-card-green inline-flex items-center justify-center gap-2 font-display text-[14px] font-semibold cursor-pointer clay-press"
        >
          <Download className="w-4 h-4" /> Ekspor Cadangan (.JSON)
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full min-h-[52px] px-5 rounded-[24px] clay-card-matcha inline-flex items-center justify-center gap-2 font-display text-[14px] font-semibold text-[#21352A] cursor-pointer clay-press"
        >
          <Upload className="w-4 h-4" /> Pulihkan Dari Berkas
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleImportFile(file);
            e.target.value = '';
          }}
        />
      </section>

      <section className="clay-card p-5 space-y-3">
        <SectionTitle colorClass="text-[#C86040] dark:text-[#FFC2A8]">Reset Data</SectionTitle>
        <p className="text-[13.5px] font-semibold text-[var(--clay-muted)] leading-relaxed">
          Menghapus seluruh jadwal, tugas, ulangan, checklist belajar, refleksi, nilai, target nilai, dan mata pelajaran dari perangkat ini.
        </p>
        <button
          type="button"
          onClick={() => setShowResetConfirm(true)}
          className="w-full min-h-[52px] px-5 rounded-[24px] clay-card-peach inline-flex items-center justify-center gap-2 font-display text-[14px] font-semibold text-[#21352A] cursor-pointer clay-press"
        >
          <Trash2 className="w-4 h-4" /> Reset Semua Data
        </button>
      </section>

      {showResetConfirm && (
        <ConfirmModal
          title="Reset semua data?"
          message="Semua jadwal, PR, ulangan, checklist, refleksi, nilai, dan target nilai akan dihapus permanen. Pastikan kamu sudah mengekspor cadangan jika diperlukan."
          confirmLabel="Reset"
          onConfirm={() => {
            onResetAll();
            setShowResetConfirm(false);
            setStatusMessage('Seluruh data telah direset.');
          }}
          onCancel={() => setShowResetConfirm(false)}
        />
      )}
    </div>
  );
};
