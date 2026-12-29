import React, { useEffect, useState } from 'react';
import {
  CalendarHeart,
  CheckCircle2,
  Circle,
  Clock,
  CloudOff,
  Copy,
  Heart,
  Lock,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { ASSETS } from '../data/initialData';
import {
  CoupleSpace,
  CoupleTargetItem,
  MeetingCountdown,
  PartnerId,
  QuickStatusType,
} from '../types/appTypes';

interface HomeSectionProps {
  space: CoupleSpace;
  activePartner: PartnerId;
  countdown: MeetingCountdown;
  targets: CoupleTargetItem[];
  isOfflineSim: boolean;
  pendingSyncCount: number;
  lastPingNotice: string | null;
  onToggleOfflineSim: () => void;
  onSendKangen: () => void;
  onUpdateStatus: (status: QuickStatusType) => void;
  onToggleChecklist: (id: string) => void;
  onAddChecklist: (label: string) => void;
  onConvertMeetingToMemory: () => void;
  onUpdateCountdown: (next: MeetingCountdown) => void;
  onAddTarget: (scope: 'bersama' | 'pribadi', title: string) => void;
  onToggleTarget: (id: string) => void;
  onDeleteTarget: (id: string) => void;
  onUpdateSpace: (next: CoupleSpace) => void;
  onTogglePinLock: () => void;
}

const QUICK_STATUSES: QuickStatusType[] = [
  'Sekolah / Kuliah / Kerja',
  'Lagi Santai',
  'Lagi Capek',
  'Siap Telepon',
  'Lagi Kangen',
  'Sudah Tidur',
];

const NAME_EMOTES = ['💚', '🤍', '🌸', '🌙', '✨', '🐻', '🌿', '☁️'];

function formatZoneClock(now: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
      timeZone,
    }).format(now);
  } catch {
    return now.toTimeString().slice(0, 8);
  }
}

function getDaysBetween(fromIso: string, toDate: Date): number {
  const from = new Date(fromIso);
  if (Number.isNaN(from.getTime())) return 0;
  return Math.max(0, Math.floor((toDate.getTime() - from.getTime()) / 86400000));
}

function getDaysUntil(targetIso: string, now: Date): number {
  const target = new Date(targetIso);
  if (Number.isNaN(target.getTime())) return 0;
  return Math.max(0, Math.ceil((target.getTime() - now.getTime()) / 86400000));
}

export const HomeSection: React.FC<HomeSectionProps> = ({
  space,
  activePartner,
  countdown,
  targets,
  isOfflineSim,
  pendingSyncCount,
  lastPingNotice,
  onToggleOfflineSim,
  onSendKangen,
  onUpdateStatus,
  onToggleChecklist,
  onAddChecklist,
  onConvertMeetingToMemory,
  onUpdateCountdown,
  onAddTarget,
  onToggleTarget,
  onDeleteTarget,
  onUpdateSpace,
  onTogglePinLock,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const [newCheckLabel, setNewCheckLabel] = useState('');
  const [newSharedTarget, setNewSharedTarget] = useState('');
  const [newPersonalTarget, setNewPersonalTarget] = useState('');
  const [editingSettings, setEditingSettings] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const myName = activePartner === 'dira' ? space.diraName : space.rakaName;
  const partnerName = activePartner === 'dira' ? space.rakaName : space.diraName;
  const myStatus = activePartner === 'dira' ? space.diraStatus : space.rakaStatus;

  const daysTogether = getDaysBetween(space.anniversaryDate, now);
  const daysToMeet = getDaysUntil(countdown.targetDate, now);

  const sharedTargets = targets.filter((t) => t.scope === 'bersama');
  const personalTargets = targets.filter(
    (t) => t.scope === 'pribadi' && t.ownerId === activePartner
  );

  const appendEmoteToName = (target: 'dira' | 'raka', emote: string) => {
    if (target === 'dira') {
      onUpdateSpace({ ...space, diraName: `${space.diraName.trim()} ${emote}`.trim() });
    } else {
      onUpdateSpace({ ...space, rakaName: `${space.rakaName.trim()} ${emote}`.trim() });
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero Couple Card */}
      <section className="rounded-3xl bg-gradient-to-br from-[#FFFDF7] via-[#FAF3E3] to-[#F3E9D2] dark:from-[#1D2721] dark:via-[#19231D] dark:to-[#16201B] border border-[#E5DCC8] dark:border-[#2E3D34] p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <img
              src={ASSETS.mascot}
              alt="Maskot Dua Tunas"
              referrerPolicy="no-referrer"
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border border-[#DFD5BE] dark:border-[#34463B] shrink-0"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2F6F4F]/10 dark:bg-[#8FC4A3]/15 text-[#2F6F4F] dark:text-[#8FC4A3] px-3 py-1 text-xs font-semibold">
                  <Heart className="h-3.5 w-3.5 fill-current" />
                  {daysTogether} hari bersama
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(space.spaceCode).catch(() => {});
                    setCopiedCode(true);
                    setTimeout(() => setCopiedCode(false), 1800);
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-[#EFE6D2] dark:bg-[#26332B] px-3 py-1 text-xs font-mono-tabular text-[#475F51] dark:text-[#C5D5CA] cursor-pointer"
                >
                  <Copy className="h-3 w-3" />
                  {copiedCode ? 'Tersalin!' : space.spaceCode}
                </button>
              </div>
              <h1 className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-[#1E3328] dark:text-[#F2EDE4]">
                {space.diraName} &amp; {space.rakaName}
              </h1>
              <p className="mt-1 text-sm text-[#5C7365] dark:text-[#A9BEB1]">
                Aktif sebagai <strong>{myName}</strong> · Pasangan: {partnerName}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleOfflineSim}
              className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-2xl border px-3.5 py-2 text-xs font-medium cursor-pointer ${
                isOfflineSim
                  ? 'border-[#D97C8F] bg-[#D97C8F]/15 text-[#B8576C] dark:text-[#F2A6B5]'
                  : 'border-[#DFD5BE] dark:border-[#34463B] bg-[#FFFDF7] dark:bg-[#26332B] text-[#475F51] dark:text-[#C5D5CA]'
              }`}
            >
              {isOfflineSim ? <CloudOff className="h-3.5 w-3.5" /> : <RefreshCw className="h-3.5 w-3.5" />}
              {isOfflineSim ? `Offline (${pendingSyncCount} antre)` : 'Mode Online'}
            </button>

            <button
              type="button"
              onClick={onTogglePinLock}
              className="min-h-[42px] inline-flex items-center gap-1.5 rounded-2xl border border-[#DFD5BE] dark:border-[#34463B] bg-[#FFFDF7] dark:bg-[#26332B] px-3.5 py-2 text-xs font-medium text-[#475F51] dark:text-[#C5D5CA] cursor-pointer"
            >
              <Lock className="h-3.5 w-3.5" />
              {space.pinEnabled ? 'PIN Aktif' : 'Kunci PIN'}
            </button>

            <button
              type="button"
              onClick={() => setEditingSettings((v) => !v)}
              className="min-h-[42px] rounded-2xl border border-[#DFD5BE] dark:border-[#34463B] bg-[#FFFDF7] dark:bg-[#26332B] px-3.5 py-2 text-xs font-medium cursor-pointer"
            >
              {editingSettings ? 'Tutup Ubah Profil' : 'Ubah Nama & Emote'}
            </button>
          </div>
        </div>

        {editingSettings && (
          <div className="mt-5 pt-5 border-t border-[#E5DCC8] dark:border-[#2E3D34] grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-[#5C7365] dark:text-[#A9BEB1]">
                Nama Pasangan 1
              </label>
              <input
                value={space.diraName}
                onChange={(e) => onUpdateSpace({ ...space, diraName: e.target.value })}
                className="w-full rounded-xl border border-[#DFD5BE] dark:border-[#34463B] bg-[#FFFDF7] dark:bg-[#141C17] px-3.5 py-2 text-sm"
              />
              <div className="flex flex-wrap gap-1.5">
                {NAME_EMOTES.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => appendEmoteToName('dira', em)}
                    className="rounded-lg bg-[#EFE6D2] dark:bg-[#26332B] px-2.5 py-1 text-sm cursor-pointer hover:scale-105 transition-transform"
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-[#5C7365] dark:text-[#A9BEB1]">
                Nama Pasangan 2
              </label>
              <input
                value={space.rakaName}
                onChange={(e) => onUpdateSpace({ ...space, rakaName: e.target.value })}
                className="w-full rounded-xl border border-[#DFD5BE] dark:border-[#34463B] bg-[#FFFDF7] dark:bg-[#141C17] px-3.5 py-2 text-sm"
              />
              <div className="flex flex-wrap gap-1.5">
                {NAME_EMOTES.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => appendEmoteToName('raka', em)}
                    className="rounded-lg bg-[#EFE6D2] dark:bg-[#26332B] px-2.5 py-1 text-sm cursor-pointer hover:scale-105 transition-transform"
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Dual Clocks + Ping Kangen */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-[#FFFDF7] dark:bg-[#222D27] border border-[#E5DCC8] dark:border-[#2E3D34] p-4">
            <p className="text-xs text-[#5C7365] dark:text-[#A9BEB1] flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#2F6F4F] dark:text-[#8FC4A3]" />
              {space.diraName} · {space.diraCity}
            </p>
            <p className="mt-1 font-mono-tabular text-2xl font-semibold">
              {formatZoneClock(now, space.diraTimezone)}
            </p>
            <p className="mt-1 text-xs font-medium text-[#2F6F4F] dark:text-[#8FC4A3]">
              {space.diraStatus}
            </p>
          </div>

          <div className="rounded-2xl bg-[#FFFDF7] dark:bg-[#222D27] border border-[#E5DCC8] dark:border-[#2E3D34] p-4">
            <p className="text-xs text-[#5C7365] dark:text-[#A9BEB1] flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#D97C8F]" />
              {space.rakaName} · {space.rakaCity}
            </p>
            <p className="mt-1 font-mono-tabular text-2xl font-semibold">
              {formatZoneClock(now, space.rakaTimezone)}
            </p>
            <p className="mt-1 text-xs font-medium text-[#D97C8F]">{space.rakaStatus}</p>
          </div>

          <div className="rounded-2xl bg-[#D97C8F]/12 dark:bg-[#D97C8F]/15 border border-[#D97C8F]/30 p-4 flex flex-col justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#B8576C] dark:text-[#F2A6B5]">
                Sapaan Cepat LDR
              </p>
              <p className="text-xs text-[#5C7365] dark:text-[#C5D5CA] mt-0.5">
                {lastPingNotice ?? `Kirim pelukan virtual hangat ke ${partnerName}`}
              </p>
            </div>
            <button
              type="button"
              onClick={onSendKangen}
              className="min-h-[42px] w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#D97C8F] hover:bg-[#C76A7D] text-white px-4 py-2 text-xs font-semibold shadow-sm cursor-pointer active:scale-95 transition-transform"
            >
              <Send className="h-3.5 w-3.5" />
              Kirim Ping Kangen 💗
            </button>
          </div>
        </div>

        {/* Status Chips */}
        <div className="mt-5">
          <p className="text-xs font-semibold text-[#5C7365] dark:text-[#A9BEB1] mb-2">
            Update Status {myName}:
          </p>
          <div className="flex flex-wrap gap-2">
            {QUICK_STATUSES.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => onUpdateStatus(st)}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                  myStatus === st
                    ? 'bg-[#2F6F4F] text-white dark:bg-[#8FC4A3] dark:text-[#141C17]'
                    : 'bg-[#FFFDF7] dark:bg-[#222D27] border border-[#DFD5BE] dark:border-[#34463B] text-[#475F51] dark:text-[#C5D5CA]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Countdown Pertemuan Berikutnya */}
      <section className="rounded-3xl bg-[#2B3A55] text-white p-6 space-y-4 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs text-[#C7D3E8] flex items-center gap-1.5">
                <CalendarHeart className="h-4 w-4 text-[#F2A6B5]" />
                Countdown Pertemuan Berikutnya
              </p>
              <h2 className="mt-1 font-display text-xl font-semibold">{countdown.title}</h2>
            </div>
            <div className="rounded-2xl bg-white/10 px-4 py-2 text-center shrink-0">
              <span className="font-mono-tabular text-2xl font-bold block">{daysToMeet}</span>
              <span className="text-[11px] text-[#C7D3E8]">hari lagi</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-[#D8E1F0]">
            <span>Target tanggal:</span>
            <input
              type="date"
              value={countdown.targetDate}
              onChange={(e) => onUpdateCountdown({ ...countdown, targetDate: e.target.value })}
              className="rounded-lg bg-white/15 px-2.5 py-1 text-white text-xs"
            />
          </div>

          <div className="space-y-2">
            {countdown.checklist.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onToggleChecklist(item.id)}
                className="w-full flex items-center gap-2.5 text-left text-xs py-1 cursor-pointer"
              >
                {item.done ? (
                  <CheckCircle2 className="h-4 w-4 text-[#A8D5BA] shrink-0" />
                ) : (
                  <Circle className="h-4 w-4 text-[#B8C6DF] shrink-0" />
                )}
                <span className={item.done ? 'line-through opacity-70' : ''}>{item.label}</span>
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              value={newCheckLabel}
              onChange={(e) => setNewCheckLabel(e.target.value)}
              placeholder="Tambah persiapan ketemu..."
              className="flex-1 rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-xs text-white placeholder:text-white/50"
            />
            <button
              type="button"
              onClick={() => {
                if (newCheckLabel.trim()) {
                  onAddChecklist(newCheckLabel.trim());
                  setNewCheckLabel('');
                }
              }}
              className="rounded-xl bg-[#A8D5BA] text-[#1E3328] px-3 py-2 text-xs font-semibold cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={onConvertMeetingToMemory}
            disabled={countdown.convertedToMemory}
            className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/20 px-4 py-2 text-xs font-medium cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#FFE5B4]" />
            {countdown.convertedToMemory
              ? 'Sudah Tersimpan Jadi Kenangan di Jurnal'
              : 'Sudah Ketemu? Simpan Jadi Kenangan (+10 poin)'}
          </button>
      </section>

      {/* Shared & Personal Targets */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="rounded-3xl bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#E5DCC8] dark:border-[#2E3D34] p-6 space-y-4 shadow-sm">
          <h3 className="font-display text-lg font-semibold">
            Target Kita Bersama ({sharedTargets.filter((t) => t.done).length}/{sharedTargets.length})
          </h3>
          <div className="space-y-2">
            {sharedTargets.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-[#FAF3E3] dark:bg-[#26332B] px-3 py-2.5"
              >
                <button
                  type="button"
                  onClick={() => onToggleTarget(item.id)}
                  className="flex items-center gap-2.5 text-left text-sm flex-1 cursor-pointer"
                >
                  {item.done ? (
                    <CheckCircle2 className="h-4 w-4 text-[#2F6F4F] dark:text-[#8FC4A3] shrink-0" />
                  ) : (
                    <Circle className="h-4 w-4 text-[#8C9E92] shrink-0" />
                  )}
                  <span className={item.done ? 'line-through opacity-60' : ''}>
                    {item.title} <span className="text-xs opacity-70">({item.authorName})</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteTarget(item.id)}
                  className="text-[#B8576C] p-1 cursor-pointer"
                  aria-label="Hapus target"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              value={newSharedTarget}
              onChange={(e) => setNewSharedTarget(e.target.value)}
              placeholder="Tambah target bersama..."
              className="flex-1 rounded-xl border border-[#DFD5BE] dark:border-[#34463B] bg-[#FFF8EC] dark:bg-[#141C17] px-3.5 py-2 text-sm"
            />
            <button
              type="button"
              onClick={() => {
                if (newSharedTarget.trim()) {
                  onAddTarget('bersama', newSharedTarget.trim());
                  setNewSharedTarget('');
                }
              }}
              className="rounded-xl bg-[#2F6F4F] dark:bg-[#8FC4A3] text-white dark:text-[#141C17] px-3.5 py-2 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </section>

        <section className="rounded-3xl bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#E5DCC8] dark:border-[#2E3D34] p-6 space-y-4 shadow-sm">
          <h3 className="font-display text-lg font-semibold">
            Target Pribadi {myName} ({personalTargets.filter((t) => t.done).length}/
            {personalTargets.length})
          </h3>
          <div className="space-y-2">
            {personalTargets.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-[#FAF3E3] dark:bg-[#26332B] px-3 py-2.5"
              >
                <button
                  type="button"
                  onClick={() => onToggleTarget(item.id)}
                  className="flex items-center gap-2.5 text-left text-sm flex-1 cursor-pointer"
                >
                  {item.done ? (
                    <CheckCircle2 className="h-4 w-4 text-[#D97C8F] shrink-0" />
                  ) : (
                    <Circle className="h-4 w-4 text-[#8C9E92] shrink-0" />
                  )}
                  <span className={item.done ? 'line-through opacity-60' : ''}>{item.title}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteTarget(item.id)}
                  className="text-[#B8576C] p-1 cursor-pointer"
                  aria-label="Hapus target pribadi"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              value={newPersonalTarget}
              onChange={(e) => setNewPersonalTarget(e.target.value)}
              placeholder="Tambah target pribadi..."
              className="flex-1 rounded-xl border border-[#DFD5BE] dark:border-[#34463B] bg-[#FFF8EC] dark:bg-[#141C17] px-3.5 py-2 text-sm"
            />
            <button
              type="button"
              onClick={() => {
                if (newPersonalTarget.trim()) {
                  onAddTarget('pribadi', newPersonalTarget.trim());
                  setNewPersonalTarget('');
                }
              }}
              className="rounded-xl bg-[#D97C8F] text-white px-3.5 py-2 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
