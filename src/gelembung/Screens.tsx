import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BatteryCharging,
  Info,
  MessageCircle,
  Pencil,
  Plus,
  Power,
  RotateCw,
  Shield,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import {
  AppSetting,
  BatteryStatus,
  BubbleItem,
  BubbleType,
  IconKey,
  SERVICE_PRESETS,
  ThemeMode,
} from './types';
import { ALL_ICON_KEYS, BubbleIcon } from './BubbleIcons';
import { extractHostForDisplay, validateUrl } from './utils';

function SectionCard({
  title,
  children,
}: {
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-[#BCCAC0]/70 dark:border-[#3E4E44]/80 bg-white dark:bg-[#17201B] p-4 space-y-3">
      {title && (
        <h2 className="text-[14px] font-semibold text-[#1E7A4B] dark:text-[#7CD9A3]">
          {title}
        </h2>
      )}
      {children}
    </section>
  );
}

function KeyValRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 text-[13px]">
      <span className="text-[#415047] dark:text-[#B5C4BA]">{label}</span>
      <span className="font-medium text-[#16201A] dark:text-[#E2ECE5] tabular-nums text-right">
        {value}
      </span>
    </div>
  );
}

function ToggleRow({
  label,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span
        className={`text-[13.5px] ${
          disabled
            ? 'text-[#415047]/50 dark:text-[#B5C4BA]/40'
            : 'text-[#16201A] dark:text-[#E2ECE5]'
        }`}
      >
        {label}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0 ${
          checked ? 'bg-[#1E7A4B] dark:bg-[#7CD9A3]' : 'bg-[#BCCAC0] dark:bg-[#3E4E44]'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white dark:bg-[#101713] transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

export function SplashScreen({ onFinish }: { onFinish: () => void }) {
  useEffect(() => {
    const timer = window.setTimeout(onFinish, 750);
    return () => window.clearTimeout(timer);
  }, [onFinish]);

  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-3 p-6 bg-[#F6FBF7] dark:bg-[#101713]">
      <div className="w-16 h-16 rounded-full bg-[#1E7A4B] flex items-center justify-center">
        <MessageCircle className="w-8 h-8 text-white" />
      </div>
      <h1 className="text-xl font-semibold text-[#16201A] dark:text-[#E2ECE5]">Gelembung</h1>
      <p className="text-xs text-[#415047] dark:text-[#B5C4BA]">Menyiapkan aplikasi…</p>
    </div>
  );
}

export function OnboardingScreen({ onComplete }: { onComplete: () => void }) {
  const pages = [
    {
      icon: <MessageCircle className="w-8 h-8 text-[#1E7A4B] dark:text-[#7CD9A3]" />,
      title: 'Selamat datang di Gelembung',
      desc: 'Akses layanan komunikasi dan media sosial versi web resmi melalui balon mengambang yang ringan, hemat RAM, dan ramah baterai.',
    },
    {
      icon: <Shield className="w-8 h-8 text-[#1E7A4B] dark:text-[#7CD9A3]" />,
      title: 'Izin Overlay & Layanan Latar Depan',
      desc: 'Gelembung memerlukan izin "Tampilkan di atas aplikasi lain" dan satu Foreground Service dengan notifikasi wajib agar balon dikelola stabil. Tidak meminta izin kontak, SMS, telepon, lokasi, mikrofon, kamera, atau penyimpanan.',
    },
    {
      icon: <Info className="w-8 h-8 text-[#1E7A4B] dark:text-[#7CD9A3]" />,
      title: 'Keterbatasan WebView & WhatsApp Web',
      desc: 'Jendela mengambang menampilkan versi web resmi (bukan UI aplikasi asli). Maksimal 1 WebView aktif dan langsung dihancurkan saat ditutup/diminimalkan. WhatsApp Web memakai mekanisme perangkat tertaut tersendiri dan fitur dapat berbeda dari aplikasi asli.',
    },
  ];
  const [idx, setIdx] = useState(0);
  const page = pages[idx];
  const isLast = idx === pages.length - 1;

  return (
    <div className="flex-1 flex flex-col justify-between p-5 gap-4">
      <div className="flex justify-end">
        {!isLast && (
          <button
            type="button"
            onClick={onComplete}
            className="text-xs font-medium text-[#1E7A4B] dark:text-[#7CD9A3] px-2 py-1 cursor-pointer"
          >
            Lewati
          </button>
        )}
      </div>

      <div className="space-y-4 text-center">
        <div className="w-16 h-16 rounded-full bg-[#D7F0E1] dark:bg-[#125232] flex items-center justify-center mx-auto">
          {page.icon}
        </div>
        <h1 className="text-xl font-semibold text-[#16201A] dark:text-[#E2ECE5]">{page.title}</h1>
        <SectionCard>
          <p className="text-[13.5px] leading-relaxed text-[#415047] dark:text-[#B5C4BA] text-left">
            {page.desc}
          </p>
        </SectionCard>
        <p className="text-[11.5px] text-[#415047] dark:text-[#9CB0A2]">
          Layanan balon tidak akan berjalan otomatis sebelum Anda mengaktifkannya sendiri.
        </p>
        <div className="flex justify-center gap-2">
          {pages.map((_, i) => (
            <span
              key={i}
              className={`h-2 rounded-full transition-all ${
                i === idx
                  ? 'w-5 bg-[#1E7A4B] dark:bg-[#7CD9A3]'
                  : 'w-2 bg-[#BCCAC0] dark:bg-[#3E4E44]'
              }`}
            />
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <button
          type="button"
          onClick={() => (isLast ? onComplete() : setIdx((v) => v + 1))}
          className="w-full py-2.5 rounded-xl bg-[#1E7A4B] text-white text-sm font-medium hover:bg-[#145534] cursor-pointer"
        >
          {isLast ? 'Mulai Gunakan' : 'Lanjut'}
        </button>
        {idx > 0 && (
          <button
            type="button"
            onClick={() => setIdx((v) => v - 1)}
            className="w-full py-2 text-xs font-medium text-[#1E7A4B] dark:text-[#7CD9A3] cursor-pointer"
          >
            Kembali
          </button>
        )}
      </div>
    </div>
  );
}

export function HomeScreen({
  bubbles,
  setting,
  battery,
  isServiceRunning,
  isWebViewActive,
  hasOverlayPermission,
  showBatteryPrompt,
  onToggleOverlayPermission,
  onStartService,
  onStopService,
  onToggleGroup,
  onDisableAll,
  onEnableAll,
  onDismissBatteryPrompt,
  onSimulateBattery,
  onNavigateAdd,
  onNavigateBubbles,
}: {
  bubbles: BubbleItem[];
  setting: AppSetting;
  battery: BatteryStatus;
  isServiceRunning: boolean;
  isWebViewActive: boolean;
  hasOverlayPermission: boolean;
  showBatteryPrompt: boolean;
  onToggleOverlayPermission: () => void;
  onStartService: () => void;
  onStopService: () => void;
  onToggleGroup: (grouped: boolean) => void;
  onDisableAll: () => void;
  onEnableAll: () => void;
  onDismissBatteryPrompt: () => void;
  onSimulateBattery: (next: BatteryStatus) => void;
  onNavigateAdd: () => void;
  onNavigateBubbles: () => void;
}) {
  const activeCount = setting.allBubblesEnabled ? bubbles.filter((b) => b.isActive).length : 0;
  const estRamMb = isWebViewActive ? 86 : isServiceRunning ? 34 : 26;

  return (
    <div className="p-4 space-y-3">
      <div className="space-y-0.5">
        <h1 className="text-xl font-semibold text-[#16201A] dark:text-[#E2ECE5]">Gelembung</h1>
        <p className="text-xs text-[#415047] dark:text-[#B5C4BA]">
          Peluncur balon web ringan dan hemat daya
        </p>
      </div>

      {showBatteryPrompt && (
        <SectionCard title={`Baterai Rendah (${battery.levelPercent}%)`}>
          <p className="text-xs text-[#415047] dark:text-[#B5C4BA]">
            Baterai telah mencapai ambang {setting.batteryThreshold}%. Nonaktifkan semua balon untuk menghemat daya?
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onDisableAll}
              className="flex-1 py-2 rounded-lg bg-[#B3261E] text-white text-xs font-medium cursor-pointer"
            >
              Nonaktifkan Balon
            </button>
            <button
              type="button"
              onClick={onDismissBatteryPrompt}
              className="flex-1 py-2 rounded-lg border border-[#BCCAC0] dark:border-[#3E4E44] text-xs font-medium cursor-pointer"
            >
              Biarkan
            </button>
          </div>
        </SectionCard>
      )}

      {!hasOverlayPermission && (
        <SectionCard title="Izin overlay belum diberikan">
          <p className="text-xs text-[#415047] dark:text-[#B5C4BA]">
            Izin tampil di atas aplikasi lain diperlukan sebelum menjalankan layanan balon.
          </p>
          <button
            type="button"
            onClick={onToggleOverlayPermission}
            className="w-full py-2 rounded-lg bg-[#1E7A4B] text-white text-xs font-medium cursor-pointer"
          >
            Izinkan Overlay (Simulasi)
          </button>
        </SectionCard>
      )}

      <SectionCard title="Status Layanan">
        <KeyValRow
          label="Status layanan"
          value={isServiceRunning ? 'Aktif (1 Foreground Service)' : 'Berhenti'}
        />
        <KeyValRow
          label="Izin overlay"
          value={hasOverlayPermission ? 'Diberikan' : 'Belum diberikan'}
        />
        <div className="flex gap-2">
          {isServiceRunning ? (
            <button
              type="button"
              onClick={onStopService}
              className="flex-1 py-2 rounded-lg border border-[#BCCAC0] dark:border-[#3E4E44] text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer hover:bg-[#E5EEE8] dark:hover:bg-[#233028]"
            >
              <Power className="w-3.5 h-3.5" />
              Hentikan
            </button>
          ) : (
            <button
              type="button"
              onClick={onStartService}
              className="flex-1 py-2 rounded-lg bg-[#1E7A4B] text-white text-xs font-medium hover:bg-[#145534] cursor-pointer"
            >
              Aktifkan Balon
            </button>
          )}

          {setting.allBubblesEnabled ? (
            <button
              type="button"
              onClick={onDisableAll}
              className="flex-1 py-2 rounded-lg border border-[#BCCAC0] dark:border-[#3E4E44] text-xs font-medium cursor-pointer hover:bg-[#E5EEE8] dark:hover:bg-[#233028]"
            >
              Nonaktifkan Semua
            </button>
          ) : (
            <button
              type="button"
              onClick={onEnableAll}
              className="flex-1 py-2 rounded-lg bg-[#1E7A4B] text-white text-xs font-medium cursor-pointer"
            >
              Aktifkan Semua
            </button>
          )}
        </div>
        {isServiceRunning && activeCount > 1 && (
          <button
            type="button"
            onClick={() => onToggleGroup(!setting.bubblesGrouped)}
            className="w-full py-2 rounded-lg border border-[#BCCAC0] dark:border-[#3E4E44] text-xs font-medium cursor-pointer hover:bg-[#E5EEE8] dark:hover:bg-[#233028]"
          >
            {setting.bubblesGrouped ? 'Pisahkan Balon' : 'Tumpuk Balon'}
          </button>
        )}
      </SectionCard>

      <SectionCard title="Aksi Cepat">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onNavigateAdd}
            className="flex-1 py-2 rounded-lg bg-[#1E7A4B] text-white text-xs font-medium flex items-center justify-center gap-1.5 hover:bg-[#145534] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Balon
          </button>
          <button
            type="button"
            onClick={onNavigateBubbles}
            className="flex-1 py-2 rounded-lg border border-[#BCCAC0] dark:border-[#3E4E44] text-xs font-medium cursor-pointer hover:bg-[#E5EEE8] dark:hover:bg-[#233028]"
          >
            Kelola Daftar
          </button>
        </div>
      </SectionCard>

      <SectionCard title="Statistik Resource (Estimasi)">
        <KeyValRow label="Perkiraan RAM proses" value={`~${estRamMb} MB`} />
        <KeyValRow
          label="Status WebView"
          value={isWebViewActive ? 'Aktif (1 instance)' : 'Tidak aktif (0 instance)'}
        />
        <KeyValRow label="Balon aktif" value={`${activeCount} dari ${bubbles.length}`} />
        <KeyValRow
          label="Level baterai"
          value={`${battery.levelPercent}% · ${battery.isCharging ? 'Mengisi' : 'Baterai'}`}
        />
        <KeyValRow
          label="Mode hemat baterai"
          value={setting.batterySaverEnabled ? 'Aktif' : 'Nonaktif'}
        />

        <div className="pt-2 border-t border-[#BCCAC0]/50 dark:border-[#3E4E44]/50 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-[#415047] dark:text-[#9CB0A2]">
            <span>Simulasi level baterai:</span>
            <button
              type="button"
              onClick={() => onSimulateBattery({ ...battery, isCharging: !battery.isCharging })}
              className="flex items-center gap-1 text-[#1E7A4B] dark:text-[#7CD9A3] font-medium cursor-pointer"
            >
              <BatteryCharging className="w-3.5 h-3.5" />
              {battery.isCharging ? 'Lepas Charger' : 'Cas'}
            </button>
          </div>
          <input
            type="range"
            min={5}
            max={100}
            value={battery.levelPercent}
            onChange={(e) => onSimulateBattery({ ...battery, levelPercent: Number(e.target.value) })}
            className="w-full accent-[#1E7A4B]"
          />
        </div>
      </SectionCard>
    </div>
  );
}

export function BubbleListScreen({
  bubbles,
  bubblesGrouped,
  onAdd,
  onEdit,
  onDelete,
  onToggleActive,
  onMove,
  onToggleGrouped,
  onOpenNow,
}: {
  bubbles: BubbleItem[];
  bubblesGrouped: boolean;
  onAdd: () => void;
  onEdit: (id: number) => void;
  onDelete: (item: BubbleItem) => void;
  onToggleActive: (id: number, active: boolean) => void;
  onMove: (id: number, dir: 'up' | 'down') => void;
  onToggleGrouped: (grouped: boolean) => void;
  onOpenNow: (item: BubbleItem) => void;
}) {
  return (
    <div className="p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-semibold text-[#16201A] dark:text-[#E2ECE5]">Daftar Balon</h1>
        <button
          type="button"
          onClick={onAdd}
          className="px-3 py-1.5 rounded-lg bg-[#1E7A4B] text-white text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          Tambah
        </button>
      </div>

      {bubbles.length > 1 && (
        <SectionCard>
          <ToggleRow
            label="Kelompokkan balon"
            checked={bubblesGrouped}
            onChange={onToggleGrouped}
          />
        </SectionCard>
      )}

      {bubbles.length === 0 ? (
        <SectionCard title="Belum ada balon">
          <p className="text-xs text-[#415047] dark:text-[#B5C4BA]">
            Tambahkan layanan web atau pintasan aplikasi untuk menampilkannya sebagai balon mengambang.
          </p>
        </SectionCard>
      ) : (
        <div className="space-y-2.5">
          {bubbles.map((item, idx) => (
            <SectionCard key={item.id}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#1E7A4B] flex items-center justify-center shrink-0">
                  <BubbleIcon iconKey={item.icon} className="w-5 h-5 text-white" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#16201A] dark:text-[#E2ECE5] truncate">
                    {item.name}
                  </p>
                  <p className="text-[11.5px] text-[#415047] dark:text-[#B5C4BA] truncate">
                    {item.bubbleType === 'APP_SHORTCUT' ? 'Pintasan Aplikasi' : 'WebView'} ·{' '}
                    {item.packageName || extractHostForDisplay(item.url)}
                  </p>
                </div>
                <ToggleRow
                  label=""
                  checked={item.isActive}
                  onChange={(val) => onToggleActive(item.id, val)}
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#BCCAC0]/50 dark:border-[#3E4E44]/50">
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => onMove(item.id, 'up')}
                    title="Geser ke atas"
                    className="p-1.5 rounded hover:bg-[#E5EEE8] dark:hover:bg-[#233028] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === bubbles.length - 1}
                    onClick={() => onMove(item.id, 'down')}
                    title="Geser ke bawah"
                    className="p-1.5 rounded hover:bg-[#E5EEE8] dark:hover:bg-[#233028] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit(item.id)}
                    title="Ubah"
                    className="p-1.5 rounded text-[#1E7A4B] dark:text-[#7CD9A3] hover:bg-[#E5EEE8] dark:hover:bg-[#233028] cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(item)}
                    title="Hapus"
                    className="p-1.5 rounded text-[#B3261E] dark:text-[#F2B8B5] hover:bg-[#B3261E]/10 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenNow(item)}
                  className="px-3 py-1 rounded-lg border border-[#BCCAC0] dark:border-[#3E4E44] text-xs font-medium hover:bg-[#E5EEE8] dark:hover:bg-[#233028] cursor-pointer"
                >
                  Buka
                </button>
              </div>
            </SectionCard>
          ))}
        </div>
      )}
    </div>
  );
}

export function AddEditBubbleScreen({
  existing,
  allowHttp,
  onBack,
  onSave,
}: {
  existing: BubbleItem | null;
  allowHttp: boolean;
  onBack: () => void;
  onSave: (payload: Omit<BubbleItem, 'id' | 'positionX' | 'positionY' | 'orderIndex' | 'createdAt' | 'updatedAt'>) => void;
}) {
  const [name, setName] = useState(existing?.name ?? '');
  const [url, setUrl] = useState(existing?.url ?? '');
  const [packageName, setPackageName] = useState(existing?.packageName ?? '');
  const [icon, setIcon] = useState<IconKey>(existing?.icon ?? 'chat');
  const [bubbleType, setBubbleType] = useState<BubbleType>(existing?.bubbleType ?? 'WEB');
  const [isActive, setIsActive] = useState(existing?.isActive ?? true);
  const [error, setError] = useState<string | null>(null);
  const [presetNote, setPresetNote] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setError('Nama balon tidak boleh kosong.');
      return;
    }
    if (bubbleType === 'APP_SHORTCUT' && !packageName.trim() && !url.trim()) {
      setError('Masukkan nama paket aplikasi atau pilih jenis WebView.');
      return;
    }
    let finalUrl = url.trim();
    if (bubbleType === 'WEB' || finalUrl.length > 0) {
      const check = validateUrl(finalUrl, allowHttp);
      if (!check.ok) {
        setError(check.message);
        return;
      }
      finalUrl = check.normalizedUrl;
    }
    onSave({
      name: cleanName,
      url: finalUrl,
      icon,
      packageName: packageName.trim() || null,
      isActive,
      bubbleType,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="p-4 space-y-3">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          className="p-1.5 rounded-lg hover:bg-[#E5EEE8] dark:hover:bg-[#233028] cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-semibold text-[#16201A] dark:text-[#E2ECE5]">
          {existing ? 'Ubah Balon' : 'Tambah Balon'}
        </h1>
      </div>

      {!existing && (
        <SectionCard title="Preset Layanan">
          <div className="flex flex-wrap gap-1.5">
            {SERVICE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setName(preset.name);
                  setUrl(preset.url);
                  setIcon(preset.iconKey);
                  setPackageName(preset.suggestedPackageName);
                  setBubbleType(preset.defaultType);
                  setError(null);
                  setPresetNote(
                    preset.note === 'WHATSAPP_LINKED_DEVICE'
                      ? 'WhatsApp Web memakai penautan perangkat tertaut; fitur dapat berbeda dari aplikasi asli.'
                      : preset.note === 'MAY_LIMIT_WEBVIEW'
                        ? 'Layanan ini terkadang membatasi login di WebView. Jika gagal, gunakan pintasan aplikasi atau browser eksternal.'
                        : 'Membuka versi web resmi di dalam jendela mengambang tunggal.'
                  );
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer border ${
                  url === preset.url && name === preset.name
                    ? 'bg-[#1E7A4B] text-white border-[#1E7A4B]'
                    : 'border-[#BCCAC0] dark:border-[#3E4E44] text-[#16201A] dark:text-[#E2ECE5]'
                }`}
              >
                {preset.name}
              </button>
            ))}
          </div>
          {presetNote && (
            <p className="text-[11.5px] text-[#1E7A4B] dark:text-[#7CD9A3]">{presetNote}</p>
          )}
        </SectionCard>
      )}

      <SectionCard>
        <label className="block space-y-1">
          <span className="text-xs font-medium text-[#415047] dark:text-[#B5C4BA]">Nama balon</span>
          <input
            type="text"
            maxLength={40}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError(null);
            }}
            placeholder="Contoh: WhatsApp Web"
            className="w-full px-3 py-2 rounded-lg border border-[#BCCAC0] dark:border-[#3E4E44] bg-transparent text-sm focus:outline-none focus:border-[#1E7A4B]"
          />
        </label>

        <div className="space-y-1">
          <span className="text-xs font-medium text-[#415047] dark:text-[#B5C4BA]">Jenis balon</span>
          <div className="flex gap-2">
            {(['WEB', 'APP_SHORTCUT'] as BubbleType[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setBubbleType(t)}
                className={`flex-1 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                  bubbleType === t
                    ? 'bg-[#1E7A4B] text-white border-[#1E7A4B]'
                    : 'border-[#BCCAC0] dark:border-[#3E4E44]'
                }`}
              >
                {t === 'WEB' ? 'WebView' : 'Pintasan Aplikasi'}
              </button>
            ))}
          </div>
        </div>

        <label className="block space-y-1">
          <span className="text-xs font-medium text-[#415047] dark:text-[#B5C4BA]">URL layanan</span>
          <input
            type="text"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setError(null);
            }}
            placeholder="https://contoh.com"
            className="w-full px-3 py-2 rounded-lg border border-[#BCCAC0] dark:border-[#3E4E44] bg-transparent text-sm focus:outline-none focus:border-[#1E7A4B]"
          />
        </label>

        {bubbleType === 'APP_SHORTCUT' && (
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#415047] dark:text-[#B5C4BA]">
              Nama paket aplikasi
            </span>
            <input
              type="text"
              value={packageName}
              onChange={(e) => {
                setPackageName(e.target.value);
                setError(null);
              }}
              placeholder="Contoh: com.whatsapp"
              className="w-full px-3 py-2 rounded-lg border border-[#BCCAC0] dark:border-[#3E4E44] bg-transparent text-sm focus:outline-none focus:border-[#1E7A4B]"
            />
          </label>
        )}

        <div className="space-y-1.5">
          <span className="text-xs font-medium text-[#415047] dark:text-[#B5C4BA]">
            Ikon generik
          </span>
          <div className="flex flex-wrap gap-2">
            {ALL_ICON_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setIcon(key)}
                className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer ${
                  icon === key
                    ? 'bg-[#1E7A4B] text-white ring-2 ring-[#16201A]/30 dark:ring-white/40'
                    : 'bg-[#E5EEE8] dark:bg-[#233028] text-[#415047] dark:text-[#B5C4BA]'
                }`}
              >
                <BubbleIcon iconKey={key} className="w-4 h-4" />
              </button>
            ))}
          </div>
        </div>

        <ToggleRow label="Aktifkan segera" checked={isActive} onChange={setIsActive} />

        {error && (
          <div className="flex items-start gap-2 p-2.5 rounded-lg bg-[#B3261E]/10 text-[#B3261E] dark:text-[#F2B8B5] text-xs">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
      </SectionCard>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={onBack}
          className="flex-1 py-2.5 rounded-xl border border-[#BCCAC0] dark:border-[#3E4E44] text-sm font-medium cursor-pointer"
        >
          Batal
        </button>
        <button
          type="submit"
          className="flex-1 py-2.5 rounded-xl bg-[#1E7A4B] text-white text-sm font-medium hover:bg-[#145534] cursor-pointer"
        >
          Simpan
        </button>
      </div>
    </form>
  );
}

export function SettingsScreen({
  setting,
  hasOverlayPermission,
  onToggleOverlayPermission,
  onUpdateSetting,
  onDisableAllConfirmed,
  onClearCache,
}: {
  setting: AppSetting;
  hasOverlayPermission: boolean;
  onToggleOverlayPermission: () => void;
  onUpdateSetting: (patch: Partial<AppSetting>) => void;
  onDisableAllConfirmed: () => void;
  onClearCache: () => void;
}) {
  const [confirmDisable, setConfirmDisable] = useState(false);

  return (
    <div className="p-4 space-y-3">
      <h1 className="text-xl font-semibold text-[#16201A] dark:text-[#E2ECE5]">Pengaturan</h1>

      {confirmDisable && (
        <SectionCard title="Nonaktifkan semua balon?">
          <p className="text-xs text-[#415047] dark:text-[#B5C4BA]">
            Semua balon mengambang akan disembunyikan dan layanan dihentikan. Data balon tetap tersimpan aman.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setConfirmDisable(false)}
              className="flex-1 py-2 rounded-lg border border-[#BCCAC0] dark:border-[#3E4E44] text-xs font-medium cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmDisable(false);
                onDisableAllConfirmed();
              }}
              className="flex-1 py-2 rounded-lg bg-[#B3261E] text-white text-xs font-medium cursor-pointer"
            >
              Nonaktifkan
            </button>
          </div>
        </SectionCard>
      )}

      <SectionCard title="Izin & Layanan">
        <KeyValRow
          label="Izin overlay"
          value={hasOverlayPermission ? 'Diberikan' : 'Belum diberikan'}
        />
        <button
          type="button"
          onClick={onToggleOverlayPermission}
          className="w-full py-2 rounded-lg border border-[#BCCAC0] dark:border-[#3E4E44] text-xs font-medium cursor-pointer"
        >
          {hasOverlayPermission ? 'Cabut Izin Overlay (Simulasi)' : 'Berikan Izin Overlay (Simulasi)'}
        </button>
        <ToggleRow
          label="Aktifkan semua balon"
          checked={setting.allBubblesEnabled}
          onChange={(next) => {
            if (!next) setConfirmDisable(true);
            else onUpdateSetting({ allBubblesEnabled: true });
          }}
        />
      </SectionCard>

      <SectionCard title="Tampilan & Interaksi Balon">
        <div className="space-y-1">
          <div className="flex justify-between text-xs tabular-nums">
            <span>Ukuran balon</span>
            <span>{setting.bubbleSize} dp</span>
          </div>
          <input
            type="range"
            min={44}
            max={76}
            value={setting.bubbleSize}
            onChange={(e) => onUpdateSetting({ bubbleSize: Number(e.target.value) })}
            className="w-full accent-[#1E7A4B]"
          />
        </div>
        <div className="space-y-1">
          <div className="flex justify-between text-xs tabular-nums">
            <span>Transparansi balon</span>
            <span>{Math.round(setting.bubbleOpacity * 100)}%</span>
          </div>
          <input
            type="range"
            min={40}
            max={100}
            value={Math.round(setting.bubbleOpacity * 100)}
            onChange={(e) => onUpdateSetting({ bubbleOpacity: Number(e.target.value) / 100 })}
            className="w-full accent-[#1E7A4B]"
          />
        </div>
        <ToggleRow
          label="Menempel ke tepi layar (Edge Snap)"
          checked={setting.snapToEdge}
          onChange={(snapToEdge) => onUpdateSetting({ snapToEdge })}
        />
        <ToggleRow
          label="Tumpuk balon saat tidak digunakan"
          checked={setting.bubblesGrouped}
          onChange={(bubblesGrouped) => onUpdateSetting({ bubblesGrouped })}
        />
        <ToggleRow
          label="Badge belum dibaca (opsional)"
          checked={setting.badgeDetectionEnabled}
          onChange={(badgeDetectionEnabled) => onUpdateSetting({ badgeDetectionEnabled })}
        />
      </SectionCard>

      <SectionCard title="Mode Hemat Baterai">
        <ToggleRow
          label="Aktifkan mode hemat baterai"
          checked={setting.batterySaverEnabled}
          onChange={(batterySaverEnabled) => onUpdateSetting({ batterySaverEnabled })}
        />
        <div className="space-y-1">
          <div className="flex justify-between text-xs tabular-nums">
            <span>Ambang baterai rendah</span>
            <span>{setting.batteryThreshold}%</span>
          </div>
          <input
            type="range"
            min={5}
            max={50}
            disabled={!setting.batterySaverEnabled}
            value={setting.batteryThreshold}
            onChange={(e) => onUpdateSetting({ batteryThreshold: Number(e.target.value) })}
            className="w-full accent-[#1E7A4B]"
          />
        </div>
        <ToggleRow
          label="Nonaktifkan otomatis di ambang rendah"
          checked={setting.batteryAutoDisable}
          disabled={!setting.batterySaverEnabled}
          onChange={(batteryAutoDisable) => onUpdateSetting({ batteryAutoDisable })}
        />
      </SectionCard>

      <SectionCard title="Tema & Keamanan">
        <div className="flex gap-2">
          {([
            ['LIGHT', 'Terang'],
            ['DARK', 'Gelap'],
            ['SYSTEM', 'Sistem'],
          ] as [ThemeMode, string][]).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => onUpdateSetting({ themeMode: mode })}
              className={`flex-1 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                setting.themeMode === mode
                  ? 'bg-[#1E7A4B] text-white border-[#1E7A4B]'
                  : 'border-[#BCCAC0] dark:border-[#3E4E44]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <ToggleRow
          label="Izinkan URL kustom HTTP"
          checked={setting.allowHttpCustomUrl}
          onChange={(allowHttpCustomUrl) => onUpdateSetting({ allowHttpCustomUrl })}
        />
        <button
          type="button"
          onClick={onClearCache}
          className="w-full py-2 rounded-lg border border-[#BCCAC0] dark:border-[#3E4E44] text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <RotateCw className="w-3.5 h-3.5" />
          Bersihkan Cache (Simpan Login)
        </button>
      </SectionCard>
    </div>
  );
}

export function AboutScreen({ onOpenOnboarding }: { onOpenOnboarding: () => void }) {
  return (
    <div className="p-4 space-y-3">
      <h1 className="text-xl font-semibold text-[#16201A] dark:text-[#E2ECE5]">
        Informasi Aplikasi
      </h1>
      <p className="text-sm font-medium text-[#1E7A4B] dark:text-[#7CD9A3]">
        Gelembung · Versi 1.0.0
      </p>

      <SectionCard title="Arsitektur & Efisiensi">
        <ul className="text-xs leading-relaxed text-[#415047] dark:text-[#B5C4BA] space-y-1">
          <li>Kotlin, Jetpack Compose, Material 3, Room, MVVM, StateFlow.</li>
          <li>Maksimal satu instance WebView aktif; dihancurkan saat ditutup atau diminimalkan.</li>
          <li>Satu Foreground Service untuk mengelola seluruh balon.</li>
          <li>Tanpa Accessibility Service, tanpa root, tanpa polling baterai terus-menerus.</li>
        </ul>
      </SectionCard>

      <SectionCard title="Privasi & Izin">
        <p className="text-xs leading-relaxed text-[#415047] dark:text-[#B5C4BA]">
          Gelembung hanya meminta izin overlay, foreground service, notifikasi, internet, dan status jaringan. Data daftar balon disimpan lokal di SQLite (Room). Cookie dikelola Android CookieManager.
        </p>
      </SectionCard>

      <SectionCard title="Catatan Layanan Pihak Ketiga">
        <p className="text-xs leading-relaxed text-[#415047] dark:text-[#B5C4BA]">
          Ikon balon bersifat generik tanpa logo resmi pihak ketiga. Beberapa situs membatasi login WebView. Penggunaan foregroundServiceType="specialUse" perlu ditinjau sesuai kebijakan Google Play.
        </p>
      </SectionCard>

      <button
        type="button"
        onClick={onOpenOnboarding}
        className="w-full py-2.5 rounded-xl border border-[#BCCAC0] dark:border-[#3E4E44] text-xs font-medium cursor-pointer"
      >
        Lihat Panduan Awal
      </button>
    </div>
  );
}
