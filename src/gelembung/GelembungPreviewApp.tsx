import React, { useEffect, useState } from 'react';
import { Home, Info, List, Settings } from 'lucide-react';
import { AppSetting, AppTab, BatteryStatus, BubbleItem, ThemeMode } from './types';
import {
  evaluateBatteryPolicy,
  loadGelembungState,
  saveGelembungState,
} from './utils';
import {
  AboutScreen,
  AddEditBubbleScreen,
  BubbleListScreen,
  HomeScreen,
  OnboardingScreen,
  SettingsScreen,
  SplashScreen,
} from './Screens';
import { OverlayStage } from './OverlayStage';

const NAV_TABS: Array<{ id: 'home' | 'bubbles' | 'settings' | 'about'; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'home', label: 'Beranda', icon: Home },
  { id: 'bubbles', label: 'Balon', icon: List },
  { id: 'settings', label: 'Pengaturan', icon: Settings },
  { id: 'about', label: 'Info', icon: Info },
];

export default function GelembungPreviewApp() {
  const [persisted, setPersisted] = useState(() => loadGelembungState());
  const [tab, setTab] = useState<AppTab>('splash');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [mobilePane, setMobilePane] = useState<'app' | 'overlay'>('app');

  const [hasOverlayPermission, setHasOverlayPermission] = useState(true);
  const [isServiceRunning, setIsServiceRunning] = useState(false);
  const [openWindowBubbleId, setOpenWindowBubbleId] = useState<number | null>(null);
  const [battery, setBattery] = useState<BatteryStatus>({ levelPercent: 68, isCharging: false });
  const [dismissedBatteryLevel, setDismissedBatteryLevel] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<BubbleItem | null>(null);

  const { bubbles, setting } = persisted;

  useEffect(() => {
    saveGelembungState(persisted);
  }, [persisted]);

  useEffect(() => {
    const mode: ThemeMode = setting.themeMode;
    const apply = (isDark: boolean) => {
      document.documentElement.classList.toggle('dark', isDark);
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
    const listener = (e: MediaQueryListEvent) => apply(e.matches);
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, [setting.themeMode]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 2800);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const showNotice = (msg: string) => setNotice(msg);

  const updateSetting = (patch: Partial<AppSetting>) => {
    setPersisted((prev) => ({
      ...prev,
      setting: { ...prev.setting, ...patch },
    }));
  };

  // Evaluate battery policy dynamically when battery level or settings change
  const activeCount = setting.allBubblesEnabled ? bubbles.filter((b) => b.isActive).length : 0;
  const batteryAction = evaluateBatteryPolicy(
    battery,
    setting,
    (isServiceRunning || activeCount > 0) && setting.allBubblesEnabled
  );

  useEffect(() => {
    if (batteryAction === 'AUTO_DISABLE_BUBBLES') {
      updateSetting({ allBubblesEnabled: false });
      setIsServiceRunning(false);
      setOpenWindowBubbleId(null);
      showNotice('Baterai rendah: semua balon dinonaktifkan otomatis.');
    }
    if (battery.isCharging || battery.levelPercent > setting.batteryThreshold) {
      setDismissedBatteryLevel(null);
    }
  }, [batteryAction, battery.isCharging, battery.levelPercent, setting.batteryThreshold]);

  const showBatteryPrompt =
    batteryAction === 'PROMPT_USER_DISABLE' && dismissedBatteryLevel !== battery.levelPercent;

  const handleToggleOverlayPermission = () => {
    setHasOverlayPermission((prev) => {
      const next = !prev;
      if (!next && isServiceRunning) {
        setIsServiceRunning(false);
        setOpenWindowBubbleId(null);
        showNotice('Izin overlay dicabut saat berjalan; layanan dihentikan aman.');
      } else if (next) {
        showNotice('Izin overlay diberikan.');
      }
      return next;
    });
  };

  const handleStartService = () => {
    if (!hasOverlayPermission) {
      showNotice('Izin tampil di atas aplikasi lain diperlukan.');
      return;
    }
    if (bubbles.filter((b) => b.isActive).length === 0) {
      showNotice('Tidak ada balon aktif. Aktifkan minimal satu balon terlebih dahulu.');
      return;
    }
    updateSetting({ allBubblesEnabled: true });
    setIsServiceRunning(true);
    showNotice('Foreground Service aktif (1 layanan untuk semua balon).');
  };

  const handleStopService = () => {
    setOpenWindowBubbleId(null);
    setIsServiceRunning(false);
    showNotice('Layanan dihentikan. Seluruh jendela & WebView dilepaskan.');
  };

  const handleDisableAll = () => {
    updateSetting({ allBubblesEnabled: false });
    setOpenWindowBubbleId(null);
    setIsServiceRunning(false);
    showNotice('Semua balon dinonaktifkan. Data tetap tersimpan.');
  };

  const handleEnableAll = () => {
    updateSetting({ allBubblesEnabled: true });
    if (hasOverlayPermission && bubbles.some((b) => b.isActive)) {
      setIsServiceRunning(true);
    }
  };

  const handleTapBubble = (item: BubbleItem) => {
    if (!hasOverlayPermission) {
      showNotice('Izin overlay belum diberikan.');
      return;
    }
    if (item.bubbleType === 'APP_SHORTCUT') {
      showNotice(`Membuka pintasan aplikasi asli: ${item.packageName || item.name} (tanpa WebView).`);
      return;
    }
    if (!isServiceRunning) {
      setIsServiceRunning(true);
    }
    setOpenWindowBubbleId((curr) => (curr === item.id ? null : item.id));
    setMobilePane('overlay');
  };

  const handleSaveBubble = (
    payload: Omit<BubbleItem, 'id' | 'positionX' | 'positionY' | 'orderIndex' | 'createdAt' | 'updatedAt'>
  ) => {
    const now = Date.now();
    setPersisted((prev) => {
      if (editingId !== null) {
        return {
          ...prev,
          bubbles: prev.bubbles.map((b) =>
            b.id === editingId ? { ...b, ...payload, updatedAt: now } : b
          ),
        };
      }
      const nextId = prev.bubbles.reduce((max, b) => Math.max(max, b.id), 0) + 1;
      const nextOrder = prev.bubbles.length;
      const newItem: BubbleItem = {
        ...payload,
        id: nextId,
        positionX: 12,
        positionY: 80 + (nextOrder % 6) * 72,
        orderIndex: nextOrder,
        createdAt: now,
        updatedAt: now,
      };
      return {
        ...prev,
        bubbles: [...prev.bubbles, newItem],
      };
    });
    setEditingId(null);
    setTab('bubbles');
    showNotice(editingId !== null ? 'Balon diperbarui.' : 'Balon ditambahkan.');
  };

  const handleMoveBubble = (id: number, dir: 'up' | 'down') => {
    setPersisted((prev) => {
      const idx = prev.bubbles.findIndex((b) => b.id === id);
      if (idx === -1) return prev;
      const target = dir === 'up' ? idx - 1 : idx + 1;
      if (target < 0 || target >= prev.bubbles.length) return prev;
      const copy = [...prev.bubbles];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return {
        ...prev,
        bubbles: copy.map((b, i) => ({ ...b, orderIndex: i })),
      };
    });
  };

  const handleCommitPosition = (id: number, x: number, y: number) => {
    setPersisted((prev) => ({
      ...prev,
      bubbles: prev.bubbles.map((b) => (b.id === id ? { ...b, positionX: x, positionY: y } : b)),
    }));
  };

  const confirmDeleteBubble = () => {
    if (!pendingDelete) return;
    const id = pendingDelete.id;
    setPersisted((prev) => ({
      ...prev,
      bubbles: prev.bubbles.filter((b) => b.id !== id),
    }));
    if (openWindowBubbleId === id) setOpenWindowBubbleId(null);
    setPendingDelete(null);
    showNotice('Balon dihapus. Cookie sesi layanan lain tetap aman.');
  };

  const showBottomBar = tab === 'home' || tab === 'bubbles' || tab === 'settings' || tab === 'about';
  const editingBubble = editingId !== null ? bubbles.find((b) => b.id === editingId) ?? null : null;

  return (
    <div className="min-h-screen w-full bg-[#E5EDE7] dark:bg-[#0B110D] text-[#16201A] dark:text-[#E2ECE5] transition-colors duration-200">
      {/* Compact Header */}
      <header className="sticky top-0 z-30 h-14 px-4 lg:px-8 border-b border-[#BCCAC0]/60 dark:border-[#3E4E44]/60 bg-[#F6FBF7]/95 dark:bg-[#101713]/95 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-base font-semibold tracking-tight text-[#1E7A4B] dark:text-[#7CD9A3] whitespace-nowrap">
            Gelembung
          </span>
          <span className="hidden sm:inline text-xs text-[#415047] dark:text-[#B5C4BA] truncate">
            Preview Interaktif Aplikasi Android · Mode Terpisah
          </span>
        </div>

        <div className="flex lg:hidden items-center gap-1 p-1 rounded-lg bg-[#E5EEE8] dark:bg-[#233028]">
          <button
            type="button"
            onClick={() => setMobilePane('app')}
            className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap ${
              mobilePane === 'app'
                ? 'bg-white dark:bg-[#17201B] text-[#16201A] dark:text-[#E2ECE5]'
                : 'text-[#415047] dark:text-[#B5C4BA]'
            }`}
          >
            Aplikasi
          </button>
          <button
            type="button"
            onClick={() => setMobilePane('overlay')}
            className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap ${
              mobilePane === 'overlay'
                ? 'bg-white dark:bg-[#17201B] text-[#16201A] dark:text-[#E2ECE5]'
                : 'text-[#415047] dark:text-[#B5C4BA]'
            }`}
          >
            Overlay
          </button>
        </div>

        <div className="hidden lg:flex items-center gap-4 text-xs text-[#415047] dark:text-[#B5C4BA] tabular-nums whitespace-nowrap">
          <span>Service: {isServiceRunning ? 'Aktif' : 'Berhenti'}</span>
          <span aria-hidden="true">·</span>
          <span>WebView: {openWindowBubbleId ? '1' : '0'} / 1</span>
          <span aria-hidden="true">·</span>
          <span>Balon aktif: {activeCount}</span>
        </div>
      </header>

      {/* Main Responsive Stage */}
      <main className="max-w-6xl mx-auto p-4 lg:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Phone App Frame */}
          <div
            className={`lg:col-span-5 flex flex-col h-[calc(100vh-110px)] min-h-[600px] max-h-[780px] rounded-2xl border border-[#BCCAC0] dark:border-[#3E4E44] bg-[#F6FBF7] dark:bg-[#101713] overflow-hidden ${
              mobilePane === 'app' ? 'flex' : 'hidden lg:flex'
            }`}
          >
            <div className="flex-1 overflow-y-auto flex flex-col">
              {tab === 'splash' && (
                <SplashScreen
                  onFinish={() => setTab(setting.onboardingCompleted ? 'home' : 'onboarding')}
                />
              )}

              {tab === 'onboarding' && (
                <OnboardingScreen
                  onComplete={() => {
                    updateSetting({ onboardingCompleted: true });
                    setTab('home');
                  }}
                />
              )}

              {tab === 'home' && (
                <HomeScreen
                  bubbles={bubbles}
                  setting={setting}
                  battery={battery}
                  isServiceRunning={isServiceRunning}
                  isWebViewActive={openWindowBubbleId !== null}
                  hasOverlayPermission={hasOverlayPermission}
                  showBatteryPrompt={showBatteryPrompt}
                  onToggleOverlayPermission={handleToggleOverlayPermission}
                  onStartService={handleStartService}
                  onStopService={handleStopService}
                  onToggleGroup={(bubblesGrouped) => updateSetting({ bubblesGrouped })}
                  onDisableAll={handleDisableAll}
                  onEnableAll={handleEnableAll}
                  onDismissBatteryPrompt={() => setDismissedBatteryLevel(battery.levelPercent)}
                  onSimulateBattery={setBattery}
                  onNavigateAdd={() => {
                    setEditingId(null);
                    setTab('add');
                  }}
                  onNavigateBubbles={() => setTab('bubbles')}
                />
              )}

              {tab === 'bubbles' && (
                <BubbleListScreen
                  bubbles={bubbles}
                  bubblesGrouped={setting.bubblesGrouped}
                  onAdd={() => {
                    setEditingId(null);
                    setTab('add');
                  }}
                  onEdit={(id) => {
                    setEditingId(id);
                    setTab('add');
                  }}
                  onDelete={(item) => setPendingDelete(item)}
                  onToggleActive={(id, isActive) => {
                    setPersisted((prev) => ({
                      ...prev,
                      bubbles: prev.bubbles.map((b) => (b.id === id ? { ...b, isActive } : b)),
                    }));
                    if (!isActive && openWindowBubbleId === id) {
                      setOpenWindowBubbleId(null);
                    }
                  }}
                  onMove={handleMoveBubble}
                  onToggleGrouped={(bubblesGrouped) => updateSetting({ bubblesGrouped })}
                  onOpenNow={handleTapBubble}
                />
              )}

              {tab === 'add' && (
                <AddEditBubbleScreen
                  existing={editingBubble}
                  allowHttp={setting.allowHttpCustomUrl}
                  onBack={() => {
                    setEditingId(null);
                    setTab('bubbles');
                  }}
                  onSave={handleSaveBubble}
                />
              )}

              {tab === 'settings' && (
                <SettingsScreen
                  setting={setting}
                  hasOverlayPermission={hasOverlayPermission}
                  onToggleOverlayPermission={handleToggleOverlayPermission}
                  onUpdateSetting={updateSetting}
                  onDisableAllConfirmed={handleDisableAll}
                  onClearCache={() => showNotice('Cache sementara dibersihkan. Cookie login tetap aman.')}
                />
              )}

              {tab === 'about' && <AboutScreen onOpenOnboarding={() => setTab('onboarding')} />}
            </div>

            {showBottomBar && (
              <nav
                aria-label="Navigasi Gelembung"
                className="h-16 border-t border-[#BCCAC0]/60 dark:border-[#3E4E44]/60 bg-white dark:bg-[#17201B] grid grid-cols-4 shrink-0"
              >
                {NAV_TABS.map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTab(item.id)}
                      className={`flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                        active
                          ? 'text-[#1E7A4B] dark:text-[#7CD9A3] font-semibold'
                          : 'text-[#415047] dark:text-[#B5C4BA] hover:text-[#16201A] dark:hover:text-[#E2ECE5]'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      <span className="text-[11px]">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            )}
          </div>

          {/* Interactive Overlay Simulator */}
          <div
            className={`lg:col-span-7 h-[calc(100vh-110px)] min-h-[600px] max-h-[780px] ${
              mobilePane === 'overlay' ? 'block' : 'hidden lg:block'
            }`}
          >
            <OverlayStage
              bubbles={bubbles}
              setting={setting}
              battery={battery}
              isServiceRunning={isServiceRunning}
              openWindowBubbleId={openWindowBubbleId}
              hasOverlayPermission={hasOverlayPermission}
              onStopService={handleStopService}
              onStartService={handleStartService}
              onTapBubble={handleTapBubble}
              onCloseWindow={() => {
                setOpenWindowBubbleId(null);
                showNotice('Jendela ditutup. Instance WebView dihancurkan (cookie disimpan).');
              }}
              onMinimizeWindow={() => {
                setOpenWindowBubbleId(null);
                showNotice('Jendela diminimalkan. Instance WebView dihancurkan (cookie disimpan).');
              }}
              onCommitPosition={handleCommitPosition}
              onNotice={showNotice}
            />
          </div>
        </div>
      </main>

      {/* Delete confirmation modal */}
      {pendingDelete && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#17201B] border border-[#BCCAC0] dark:border-[#3E4E44] p-5 space-y-3">
            <h2 className="text-base font-semibold">Hapus balon?</h2>
            <p className="text-xs leading-relaxed text-[#415047] dark:text-[#B5C4BA]">
              Balon "{pendingDelete.name}" akan dihapus. Cookie sesi layanan lain tidak akan dihapus.
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="px-4 py-2 rounded-lg text-xs font-medium border border-[#BCCAC0] dark:border-[#3E4E44] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={confirmDeleteBubble}
                className="px-4 py-2 rounded-lg text-xs font-medium bg-[#B3261E] text-white cursor-pointer"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notice */}
      {notice && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 max-w-[90vw] px-4 py-2.5 rounded-xl bg-[#16201A] dark:bg-[#E2ECE5] text-white dark:text-[#101713] text-xs font-medium shadow-lg">
          {notice}
        </div>
      )}
    </div>
  );
}
