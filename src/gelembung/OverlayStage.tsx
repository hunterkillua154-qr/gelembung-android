import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  GripVertical,
  MessagesSquare,
  Minus,
  Power,
  RotateCw,
  ShieldAlert,
  Smartphone,
  X,
} from 'lucide-react';
import { AppSetting, BatteryStatus, BubbleItem } from './types';
import { BubbleIcon } from './BubbleIcons';
import {
  clampBubblePosition,
  extractHostForDisplay,
  Point,
  resolveCollision,
  snapToEdge,
} from './utils';

type SimulatedWebViewMode = 'normal' | 'network_error' | 'ssl_error' | 'deep_link';

interface OverlayStageProps {
  bubbles: BubbleItem[];
  setting: AppSetting;
  battery: BatteryStatus;
  isServiceRunning: boolean;
  openWindowBubbleId: number | null;
  hasOverlayPermission: boolean;
  onStopService: () => void;
  onStartService: () => void;
  onTapBubble: (item: BubbleItem) => void;
  onCloseWindow: () => void;
  onMinimizeWindow: () => void;
  onCommitPosition: (id: number, x: number, y: number) => void;
  onNotice: (message: string) => void;
}

export function OverlayStage({
  bubbles,
  setting,
  battery,
  isServiceRunning,
  openWindowBubbleId,
  hasOverlayPermission,
  onStopService,
  onStartService,
  onTapBubble,
  onCloseWindow,
  onMinimizeWindow,
  onCommitPosition,
  onNotice,
}: OverlayStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState({ w: 420, h: 640 });
  const [previewLandscape, setPreviewLandscape] = useState(false);

  // Dragging state for bubbles
  const dragRef = useRef<{
    id: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);
  const [livePos, setLivePos] = useState<Record<number, Point>>({});
  const [pressedBubbleId, setPressedBubbleId] = useState<number | null>(null);
  const [isGroupMenuOpen, setIsGroupMenuOpen] = useState(false);
  const [tuckedIds, setTuckedIds] = useState<Record<number, boolean>>({});
  const peekTimersRef = useRef<Record<number, number>>({});
  const wasTuckedOnDownRef = useRef<Record<number, boolean>>({});
  const isDraggingRef = useRef(false);

  // Single floating window rect + drag/resize
  const [winRect, setWinRect] = useState({ x: 24, y: 92, w: 320, h: 380 });
  const winDragRef = useRef<{
    mode: 'drag' | 'resize';
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    originW: number;
    originH: number;
  } | null>(null);

  const [loadProgress, setLoadProgress] = useState(100);
  const [webMode, setWebMode] = useState<SimulatedWebViewMode>('normal');
  const [deepLinkVisible, setDeepLinkVisible] = useState(false);

  const activeBubbles = setting.allBubblesEnabled ? bubbles.filter((b) => b.isActive) : [];
  const openBubble = openWindowBubbleId
    ? activeBubbles.find((b) => b.id === openWindowBubbleId) ?? null
    : null;

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 120 && rect.height > 150) {
        setStageSize({ w: Math.round(rect.width), h: Math.round(rect.height) });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Close group menu automatically if service stops or grouped mode turns off
  useEffect(() => {
    if (!isServiceRunning || !setting.bubblesGrouped || activeBubbles.length <= 1) {
      setIsGroupMenuOpen(false);
    }
  }, [isServiceRunning, setting.bubblesGrouped, activeBubbles.length]);

  const clearPeekTimer = (id: number) => {
    const t = peekTimersRef.current[id];
    if (t !== undefined) {
      window.clearTimeout(t);
      delete peekTimersRef.current[id];
    }
  };

  const schedulePeek = (id: number, active: boolean) => {
    clearPeekTimer(id);
    if (active || !isServiceRunning) return;
    peekTimersRef.current[id] = window.setTimeout(() => {
      delete peekTimersRef.current[id];
      setTuckedIds((prev) => ({ ...prev, [id]: true }));
    }, 2200);
  };

  // Sync auto-peek timers when service, open window, menu, or grouped mode changes
  useEffect(() => {
    if (!isServiceRunning) {
      Object.values(peekTimersRef.current).forEach((t) => window.clearTimeout(t));
      peekTimersRef.current = {};
      setTuckedIds({});
      return;
    }
    if (setting.bubblesGrouped) {
      const main = activeBubbles[0];
      if (!main) return;
      const isActive = isGroupMenuOpen || openBubble !== null;
      if (isActive) {
        clearPeekTimer(main.id);
        setTuckedIds((prev) => ({ ...prev, [main.id]: false }));
      } else {
        schedulePeek(main.id, false);
      }
    } else {
      activeBubbles.forEach((b) => {
        const isActive = openBubble?.id === b.id;
        if (isActive) {
          clearPeekTimer(b.id);
          setTuckedIds((prev) => ({ ...prev, [b.id]: false }));
        } else {
          schedulePeek(b.id, false);
        }
      });
    }
    return () => {
      Object.values(peekTimersRef.current).forEach((t) => window.clearTimeout(t));
      peekTimersRef.current = {};
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isServiceRunning, setting.bubblesGrouped, isGroupMenuOpen, openBubble?.id, activeBubbles.length]);

  const getTuckedLeft = (edgeX: number): number => {
    const tuckOffset = Math.round(setting.bubbleSize * 0.45);
    const isLeftSide = edgeX + setting.bubbleSize / 2 < stageSize.w / 2;
    return isLeftSide ? edgeX - tuckOffset - 10 : edgeX + tuckOffset + 10;
  };

  // Reset simulated load bar when opening a different bubble
  useEffect(() => {
    if (!openBubble) {
      setWebMode('normal');
      setDeepLinkVisible(false);
      return;
    }
    setWebMode('normal');
    setDeepLinkVisible(false);
    setLoadProgress(25);
    const t1 = window.setTimeout(() => setLoadProgress(72), 140);
    const t2 = window.setTimeout(() => setLoadProgress(100), 320);
    const isLandscape = previewLandscape || stageSize.w > stageSize.h;
    setWinRect((prev) => {
      if (isLandscape) {
        const margin = 10;
        const topSafe = 44;
        const bottomSafe = 20;
        const usableH = Math.max(180, stageSize.h - topSafe - bottomSafe);
        const minW = Math.min(200, stageSize.w - margin * 2);
        const maxInitialW = Math.max(minW, Math.round(stageSize.w * 0.5));
        const w = Math.min(Math.max(Math.round(stageSize.w * 0.4), minW), maxInitialW);
        const h = Math.min(Math.max(Math.round(usableH * 0.78), 180), usableH);
        return {
          x: Math.max(margin, stageSize.w - w - margin),
          y: topSafe + Math.max(0, Math.round((usableH - h) / 2)),
          w,
          h,
        };
      }
      const maxW = Math.max(240, stageSize.w - 32);
      const maxH = Math.max(280, stageSize.h - 110);
      const w = Math.min(Math.max(prev.w, 280), maxW);
      const h = Math.min(Math.max(prev.h, 340), maxH);
      return {
        x: Math.round((stageSize.w - w) / 2),
        y: Math.max(66, Math.round((stageSize.h - h) / 2)),
        w,
        h,
      };
    });
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [openBubble?.id, stageSize.w, stageSize.h, previewLandscape]);

  const triggerReload = () => {
    setWebMode('normal');
    setDeepLinkVisible(false);
    setLoadProgress(20);
    window.setTimeout(() => setLoadProgress(65), 140);
    window.setTimeout(() => setLoadProgress(100), 320);
  };

  const getComputedBubblePos = (bubble: BubbleItem, index: number): Point => {
    if (livePos[bubble.id]) return livePos[bubble.id];
    if (setting.bubblesGrouped) {
      const anchor = activeBubbles[0]
        ? clampBubblePosition(activeBubbles[0].positionX, activeBubbles[0].positionY, setting.bubbleSize, stageSize.w, stageSize.h)
        : { x: 10, y: 72 };
      const isLeft = anchor.x < stageSize.w / 2;
      const offsetX = isLeft ? index * 10 : -index * 10;
      return clampBubblePosition(
        anchor.x + offsetX,
        anchor.y + index * 5,
        setting.bubbleSize,
        stageSize.w,
        stageSize.h
      );
    }
    return clampBubblePosition(
      bubble.positionX,
      bubble.positionY || 76 + index * (setting.bubbleSize + 12),
      setting.bubbleSize,
      stageSize.w,
      stageSize.h
    );
  };

  const handleBubblePointerDown = (e: React.PointerEvent, item: BubbleItem, index: number) => {
    e.stopPropagation();
    const pos = getComputedBubblePos(item, index);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const wasTucked = Boolean(tuckedIds[item.id]);
    wasTuckedOnDownRef.current[item.id] = wasTucked;
    clearPeekTimer(item.id);
    if (wasTucked) {
      setTuckedIds((prev) => ({ ...prev, [item.id]: false }));
    }
    isDraggingRef.current = false;
    setPressedBubbleId(item.id);
    dragRef.current = {
      id: item.id,
      startX: e.clientX,
      startY: e.clientY,
      originX: pos.x,
      originY: pos.y,
      moved: false,
    };
  };

  const handleBubblePointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      drag.moved = true;
      isDraggingRef.current = true;
    }
    if (!drag.moved) return;
    const clamped = clampBubblePosition(
      drag.originX + dx,
      drag.originY + dy,
      setting.bubbleSize,
      stageSize.w,
      stageSize.h
    );
    setLivePos((prev) => ({ ...prev, [drag.id]: clamped }));
  };

  const handleBubblePointerUp = (item: BubbleItem) => {
    setPressedBubbleId(null);
    isDraggingRef.current = false;
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag) return;

    const wasTucked = Boolean(wasTuckedOnDownRef.current[item.id]);
    delete wasTuckedOnDownRef.current[item.id];

    if (!drag.moved) {
      if (wasTucked) {
        // First tap while tucked only brings the bubble fully out
        schedulePeek(item.id, false);
        return;
      }
      if (setting.bubblesGrouped && activeBubbles.length > 1) {
        setIsGroupMenuOpen((prev) => !prev);
      } else {
        onTapBubble(item);
        schedulePeek(item.id, false);
      }
      return;
    }

    setIsGroupMenuOpen(false);

    const current = livePos[item.id] ?? { x: drag.originX, y: drag.originY };
    const others = new Map<number, Point>();
    activeBubbles.forEach((b, idx) => {
      if (b.id !== item.id) others.set(b.id, getComputedBubblePos(b, idx));
    });

    const snapped = setting.snapToEdge
      ? snapToEdge(current.x, current.y, setting.bubbleSize, stageSize.w, stageSize.h)
      : current;
    const resolved = setting.bubblesGrouped
      ? snapped
      : resolveCollision(item.id, snapped, others, setting.bubbleSize, stageSize.w, stageSize.h);

    setLivePos((prev) => {
      const next = { ...prev };
      delete next[item.id];
      return next;
    });
    onCommitPosition(item.id, resolved.x, resolved.y);
    schedulePeek(item.id, false);
  };

  const handleWinPointerDown = (e: React.PointerEvent, mode: 'drag' | 'resize') => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    winDragRef.current = {
      mode,
      startX: e.clientX,
      startY: e.clientY,
      originX: winRect.x,
      originY: winRect.y,
      originW: winRect.w,
      originH: winRect.h,
    };
  };

  const handleWinPointerMove = (e: React.PointerEvent) => {
    const drag = winDragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    const isLandscape = previewLandscape || stageSize.w > stageSize.h;
    const minTop = isLandscape ? 40 : 58;
    const minBottom = isLandscape ? 16 : 28;
    const minW = isLandscape ? 200 : 240;
    const minH = isLandscape ? 180 : 260;
    if (drag.mode === 'drag') {
      const maxX = Math.max(8, stageSize.w - drag.originW - 8);
      const maxY = Math.max(minTop, stageSize.h - drag.originH - minBottom);
      setWinRect((prev) => ({
        ...prev,
        x: Math.min(Math.max(8, drag.originX + dx), maxX),
        y: Math.min(Math.max(minTop, drag.originY + dy), maxY),
      }));
    } else {
      const maxW = Math.max(minW, stageSize.w - drag.originX - 8);
      const maxH = Math.max(minH, stageSize.h - drag.originY - minBottom);
      setWinRect((prev) => ({
        ...prev,
        w: Math.min(Math.max(minW, drag.originW + dx), maxW),
        h: Math.min(Math.max(minH, drag.originH + dy), maxH),
      }));
    }
  };

  const handleWinPointerUp = () => {
    winDragRef.current = null;
  };

  const timeString = '09:41';

  return (
    <div className="flex flex-col justify-center h-full min-h-[580px] rounded-2xl border border-[#BCCAC0] dark:border-[#3E4E44] bg-[#E8EFEA] dark:bg-[#141D17] overflow-hidden select-none">
      {/* Stage Canvas */}
      <div
        ref={stageRef}
        onClick={() => {
          if (isGroupMenuOpen) setIsGroupMenuOpen(false);
        }}
        className={`relative overflow-hidden transition-all duration-200 ${
          previewLandscape
            ? 'w-full h-[320px] my-auto border-y border-[#BCCAC0] dark:border-[#3E4E44]'
            : 'flex-1'
        }`}
      >
        {/* Android Status Bar Simulation */}
        <div className="absolute inset-x-0 top-0 h-8 px-4 flex items-center justify-between text-[11px] font-semibold text-[#16201A] dark:text-[#E2ECE5] bg-[#DCE7DF]/90 dark:bg-[#0E1510]/90 z-10 tabular-nums">
          <span>{timeString}</span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setPreviewLandscape((v) => !v);
              }}
              className="flex items-center gap-1 px-2 py-0.5 rounded bg-white/75 dark:bg-[#1C2720] text-[#16201A] dark:text-[#E2ECE5] text-[10px] font-medium cursor-pointer hover:bg-white dark:hover:bg-[#233028]"
              title="Ubah orientasi pratinjau"
            >
              <Smartphone className={`w-3 h-3 transition-transform ${previewLandscape ? 'rotate-90' : ''}`} />
              <span>{previewLandscape ? 'Miring' : 'Potret'}</span>
            </button>
            <span>
              {battery.levelPercent}% {battery.isCharging ? '· Mengisi' : ''}
            </span>
          </div>
        </div>

        {/* Simulated Wallpaper Backdrop Icons (shows bubbles floating above other apps) */}
        <div className="absolute inset-0 pt-16 px-6 flex flex-col justify-between pb-10 pointer-events-none">
          <div className="space-y-2 max-w-[280px] mx-auto text-center mt-8">
            <p className="text-xs font-medium text-[#415047] dark:text-[#9CB0A2]">
              Simulasi Layar Android
            </p>
            <h2 className="text-lg font-semibold text-[#16201A] dark:text-[#E2ECE5]">
              {isServiceRunning ? 'Balon Mengambang Aktif' : 'Layanan Balon Berhenti'}
            </h2>
            <p className="text-xs leading-relaxed text-[#415047] dark:text-[#B5C4BA]">
              {isServiceRunning
                ? setting.bubblesGrouped && activeBubbles.length > 1
                  ? 'Ketuk 1 balon utama untuk membuka menu vertikal ringkas berisi semua aplikasi. Seret untuk menempel ke tepi kiri/kanan.'
                  : 'Seret balon ke kiri/kanan untuk mencoba Edge Snap & Collision Detection. Ketuk balon untuk membuka jendela mengambang tunggal.'
                : hasOverlayPermission
                  ? 'Tekan Aktifkan Balon di panel Beranda atau tombol di bawah untuk menjalankan satu Foreground Service.'
                  : 'Izin overlay belum diberikan. Berikan izin overlay terlebih dahulu di panel Beranda.'}
            </p>
          </div>

          <div className="grid grid-cols-4 gap-3 max-w-[260px] mx-auto opacity-35">
            {['Catatan', 'Peta', 'Galeri', 'Jam', 'Musik', 'Kamera', 'Berkas', 'Kalender'].map(
              (label) => (
                <div key={label} className="flex flex-col items-center gap-1">
                  <div className="w-10 h-10 rounded-xl bg-[#1E7A4B]/20 dark:bg-[#7CD9A3]/20 border border-[#1E7A4B]/20" />
                  <span className="text-[10px] text-[#16201A] dark:text-[#E2ECE5]">{label}</span>
                </div>
              )
            )}
          </div>
        </div>

        {/* Persistent Foreground Service Notification Banner */}
        {isServiceRunning && (
          <div className="absolute top-9 inset-x-3 z-20 rounded-xl bg-white dark:bg-[#1C2720] border border-[#BCCAC0] dark:border-[#3E4E44] px-3 py-2 flex items-center justify-between gap-2 shadow-sm">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#16201A] dark:text-[#E2ECE5] truncate tabular-nums">
                Gelembung aktif ({activeBubbles.length} balon)
              </p>
              <p className="text-[10px] text-[#415047] dark:text-[#B5C4BA] truncate">
                {openBubble ? 'Jendela web aktif di atas layar.' : 'Notifikasi wajib Foreground Service.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onStopService}
              className="shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-[#B3261E] dark:text-[#F2B8B5] hover:bg-[#B3261E]/10 cursor-pointer whitespace-nowrap"
            >
              <Power className="w-3.5 h-3.5" />
              Hentikan
            </button>
          </div>
        )}

        {/* Quick Start Button when service stopped */}
        {!isServiceRunning && hasOverlayPermission && activeBubbles.length > 0 && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 mt-20">
            <button
              type="button"
              onClick={onStartService}
              className="px-4 py-2 rounded-xl bg-[#1E7A4B] text-white text-xs font-medium hover:bg-[#145534] cursor-pointer whitespace-nowrap shadow-sm"
            >
              Aktifkan Balon Sekarang
            </button>
          </div>
        )}

        {/* Draggable Floating Bubbles */}
        {isServiceRunning && setting.bubblesGrouped && activeBubbles.length > 0 && (() => {
          const mainItem = activeBubbles[0];
          const pos = livePos[mainItem.id]
            ? livePos[mainItem.id]
            : clampBubblePosition(
                mainItem.positionX,
                mainItem.positionY || 110,
                setting.bubbleSize,
                stageSize.w,
                stageSize.h
              );
          const safeTop = Math.max(pos.y, 92);
          const isPressed = pressedBubbleId === mainItem.id;
          const isActive = isGroupMenuOpen || openBubble !== null;
          const bubbleScale = isPressed ? 1.1 : isActive ? 1.0 : 0.84;
          const bubbleAlpha = isPressed
            ? 1
            : isActive
              ? setting.bubbleOpacity
              : Math.max(0.32, setting.bubbleOpacity * 0.82);

          const menuWidth = 168;
          const estimatedHeight = Math.min(activeBubbles.length * 38 + 12, 324);
          const isLeftSide = pos.x + setting.bubbleSize / 2 < stageSize.w / 2;
          const menuLeft = isLeftSide
            ? Math.min(Math.max(10, pos.x), Math.max(10, stageSize.w - menuWidth - 10))
            : Math.min(Math.max(10, pos.x + setting.bubbleSize - menuWidth), Math.max(10, stageSize.w - menuWidth - 10));
          const belowTop = safeTop + setting.bubbleSize + 8;
          const menuTop =
            belowTop + estimatedHeight <= stageSize.h - 28
              ? belowTop
              : Math.max(92, safeTop - estimatedHeight - 8);

          const isTucked = Boolean(tuckedIds[mainItem.id]) && !isDraggingRef.current && !isActive && !isPressed;
          const displayLeft = isTucked ? getTuckedLeft(pos.x) : pos.x;

          return (
            <>
              <div
                role="button"
                tabIndex={0}
                title={`Menu aplikasi (${activeBubbles.length}) — Ketuk untuk pilih atau seret`}
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => {
                  handleBubblePointerDown(e, mainItem, 0);
                }}
                onPointerMove={(e) => {
                  if (dragRef.current?.moved && isGroupMenuOpen) {
                    setIsGroupMenuOpen(false);
                  }
                  handleBubblePointerMove(e);
                }}
                onPointerUp={() => handleBubblePointerUp(mainItem)}
                onPointerCancel={() => {
                  setPressedBubbleId(null);
                  isDraggingRef.current = false;
                  dragRef.current = null;
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    if (tuckedIds[mainItem.id]) {
                      setTuckedIds((prev) => ({ ...prev, [mainItem.id]: false }));
                      schedulePeek(mainItem.id, false);
                    } else if (activeBubbles.length > 1) setIsGroupMenuOpen((v) => !v);
                    else onTapBubble(mainItem);
                  }
                }}
                style={{
                  width: setting.bubbleSize,
                  height: setting.bubbleSize,
                  left: displayLeft,
                  top: safeTop,
                  opacity: bubbleAlpha,
                  transform: `scale(${bubbleScale})`,
                }}
                className={`absolute z-30 rounded-full border-2 border-white flex items-center justify-center cursor-grab active:cursor-grabbing shadow-md touch-none ${
                  livePos[mainItem.id]
                    ? 'transition-[transform,opacity,background-color] duration-150 ease-out'
                    : 'transition-[left,transform,opacity,background-color] duration-150 ease-out'
                } ${
                  isActive ? 'bg-[#145534]' : 'bg-[#1E7A4B] hover:bg-[#18683F]'
                }`}
              >
                <MessagesSquare className="w-5 h-5 text-white pointer-events-none" />
                {activeBubbles.length > 1 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#16201A] dark:bg-white border border-white dark:border-[#101713] text-white dark:text-[#101713] text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {activeBubbles.length}
                  </span>
                )}
              </div>

              {isGroupMenuOpen && activeBubbles.length > 1 && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    left: menuLeft,
                    top: menuTop,
                    width: menuWidth,
                    maxHeight: 324,
                  }}
                  className="absolute z-40 rounded-xl bg-white dark:bg-[#17201B] border border-[#BCCAC0] dark:border-[#3E4E44] p-1.5 shadow-lg overflow-y-auto flex flex-col gap-0.5"
                >
                  {activeBubbles.map((app) => {
                    const selected = openBubble?.id === app.id;
                    return (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => {
                          setIsGroupMenuOpen(false);
                          onTapBubble(app);
                        }}
                        className={`h-[38px] px-1.5 rounded-lg flex items-center gap-2 text-left cursor-pointer transition-colors shrink-0 ${
                          selected
                            ? 'bg-[#D7F0E1] dark:bg-[#125232] text-[#0A2E1B] dark:text-[#D7F0E1]'
                            : 'hover:bg-[#E5EEE8] dark:hover:bg-[#233028] text-[#16201A] dark:text-[#E2ECE5]'
                        }`}
                      >
                        <span className="w-[26px] h-[26px] rounded-full bg-[#1E7A4B] flex items-center justify-center shrink-0">
                          <BubbleIcon iconKey={app.icon} className="w-3.5 h-3.5 text-white" />
                        </span>
                        <span className="text-[12.5px] leading-tight truncate flex-1 font-medium">
                          {app.name}
                        </span>
                        {app.bubbleType === 'APP_SHORTCUT' && (
                          <span className="text-[9.5px] text-[#415047] dark:text-[#9CB0A2] shrink-0">
                            App
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          );
        })()}

        {isServiceRunning &&
          !setting.bubblesGrouped &&
          activeBubbles.map((item, index) => {
            const pos = getComputedBubblePos(item, index);
            const isHighlighted = openBubble?.id === item.id;
            const isPressed = pressedBubbleId === item.id;
            const showSampleBadge = setting.badgeDetectionEnabled && item.bubbleType === 'WEB' && index === 0;
            const bubbleScale = isPressed ? 1.1 : isHighlighted ? 1.0 : 0.84;
            const bubbleAlpha = isPressed
              ? 1
              : isHighlighted
                ? setting.bubbleOpacity
                : Math.max(0.32, setting.bubbleOpacity * 0.82);

            const isTucked = Boolean(tuckedIds[item.id]) && !livePos[item.id] && !isHighlighted && !isPressed;
            const displayLeft = isTucked ? getTuckedLeft(pos.x) : pos.x;

            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                title={`${item.name} — Seret atau ketuk`}
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => handleBubblePointerDown(e, item, index)}
                onPointerMove={handleBubblePointerMove}
                onPointerUp={() => handleBubblePointerUp(item)}
                onPointerCancel={() => {
                  setPressedBubbleId(null);
                  isDraggingRef.current = false;
                  dragRef.current = null;
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    if (tuckedIds[item.id]) {
                      setTuckedIds((prev) => ({ ...prev, [item.id]: false }));
                      schedulePeek(item.id, false);
                    } else onTapBubble(item);
                  }
                }}
                style={{
                  width: setting.bubbleSize,
                  height: setting.bubbleSize,
                  left: displayLeft,
                  top: Math.max(pos.y, 90),
                  opacity: bubbleAlpha,
                  transform: `scale(${bubbleScale})`,
                }}
                className={`absolute z-30 rounded-full border-2 border-white flex items-center justify-center cursor-grab active:cursor-grabbing shadow-md touch-none ${
                  livePos[item.id]
                    ? 'transition-[transform,opacity,background-color] duration-150 ease-out'
                    : 'transition-[left,transform,opacity,background-color] duration-150 ease-out'
                } ${
                  isHighlighted ? 'bg-[#145534]' : 'bg-[#1E7A4B] hover:bg-[#18683F]'
                }`}
              >
                <BubbleIcon iconKey={item.icon} className="w-5 h-5 text-white pointer-events-none" />
                {showSampleBadge && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#B3261E] border border-white text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    2
                  </span>
                )}
              </div>
            );
          })}

        {/* Single Floating WebView Window */}
        {isServiceRunning && openBubble && (
          <div
            style={{
              left: winRect.x,
              top: winRect.y,
              width: winRect.w,
              height: winRect.h,
            }}
            className="absolute z-40 rounded-2xl bg-white dark:bg-[#17201B] border border-[#1E7A4B]/30 shadow-xl flex flex-col overflow-hidden"
          >
            {/* Drag Header */}
            <div
              onPointerDown={(e) => handleWinPointerDown(e, 'drag')}
              onPointerMove={handleWinPointerMove}
              onPointerUp={handleWinPointerUp}
              className="h-10 px-2 bg-[#1E7A4B] text-white flex items-center justify-between gap-1 cursor-move touch-none shrink-0"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <GripVertical className="w-4 h-4 shrink-0 opacity-80" />
                <span className="text-xs font-semibold truncate">
                  {openBubble.name} · {extractHostForDisplay(openBubble.url)}
                </span>
              </div>
              <div className="flex items-center shrink-0">
                <button
                  type="button"
                  title="Muat ulang"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={triggerReload}
                  className="p-1.5 hover:bg-white/15 rounded-md cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Buka di browser eksternal"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => onNotice(`Membuka ${extractHostForDisplay(openBubble.url)} di browser eksternal.`)}
                  className="p-1.5 hover:bg-white/15 rounded-md cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Minimalkan (hancurkan WebView)"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={onMinimizeWindow}
                  className="p-1.5 hover:bg-white/15 rounded-md cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Tutup (hancurkan WebView)"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={onCloseWindow}
                  className="p-1.5 hover:bg-white/15 rounded-md cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Loading Bar */}
            {loadProgress < 100 && (
              <div className="h-[3px] w-full bg-[#D7F0E1] dark:bg-[#125232] shrink-0">
                <div
                  className="h-full bg-[#1E7A4B] dark:bg-[#7CD9A3] transition-all duration-150"
                  style={{ width: `${loadProgress}%` }}
                />
              </div>
            )}

            {/* Deep Link Confirmation Banner */}
            {deepLinkVisible && (
              <div className="px-3 py-2 bg-[#D7F0E1] dark:bg-[#125232] text-[#0A2E1B] dark:text-[#D7F0E1] flex items-center justify-between gap-2 text-[11px] shrink-0">
                <span className="leading-snug">Tautan ingin membuka aplikasi eksternal.</span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setDeepLinkVisible(false)}
                    className="px-2 py-1 rounded bg-white/70 dark:bg-black/20 font-medium cursor-pointer"
                  >
                    Tetap
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDeepLinkVisible(false);
                      onNotice('Mengalihkan tautan ke aplikasi eksternal atas izin pengguna.');
                    }}
                    className="px-2 py-1 rounded bg-[#1E7A4B] text-white font-medium cursor-pointer"
                  >
                    Buka
                  </button>
                </div>
              </div>
            )}

            {/* WebView State Content */}
            <div className="flex-1 p-4 overflow-y-auto flex flex-col justify-between bg-[#F6FBF7] dark:bg-[#101713] text-[#16201A] dark:text-[#E2ECE5]">
              {webMode === 'normal' && (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <p className="text-[11px] text-[#415047] dark:text-[#B5C4BA]">
                      Pratinjau WebView Tunggal · 1 instance aktif
                    </p>
                    <h3 className="text-sm font-semibold">{openBubble.name}</h3>
                    <p className="text-xs text-[#1E7A4B] dark:text-[#7CD9A3] break-all">
                      {openBubble.url}
                    </p>
                  </div>
                  <p className="text-xs leading-relaxed text-[#415047] dark:text-[#B5C4BA]">
                    Pada perangkat Android asli, area ini memuat halaman web resmi melalui Android WebView dengan Safe Browsing, blokir skema berbahaya, dan penyimpanan cookie via CookieManager. Saat ditutup atau diminimalkan, WebView langsung dihancurkan agar hemat RAM.
                  </p>
                  <p className="text-[11px] leading-relaxed text-[#415047] dark:text-[#9CB0A2] border-t border-[#BCCAC0]/50 dark:border-[#3E4E44]/50 pt-2.5">
                    Browser web membatasi embedding langsung layanan seperti WhatsApp/Telegram di dalam iframe, sehingga preview ini mensimulasikan alur antarmuka dan keamanannya.
                  </p>
                </div>
              )}

              {webMode === 'network_error' && (
                <div className="flex-1 flex flex-col items-center justify-center text-center gap-2.5">
                  <AlertTriangle className="w-8 h-8 text-[#B3261E] dark:text-[#F2B8B5]" />
                  <p className="text-xs font-medium">
                    Tidak ada koneksi internet atau server tidak dapat dijangkau.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={triggerReload}
                      className="px-3 py-1.5 rounded-lg bg-[#1E7A4B] text-white text-xs font-medium cursor-pointer"
                    >
                      Coba Lagi
                    </button>
                    <button
                      type="button"
                      onClick={() => onNotice(`Membuka ${extractHostForDisplay(openBubble.url)} di browser eksternal.`)}
                      className="px-3 py-1.5 rounded-lg border border-[#BCCAC0] dark:border-[#3E4E44] text-xs font-medium cursor-pointer"
                    >
                      Browser
                    </button>
                  </div>
                </div>
              )}

              {webMode === 'ssl_error' && (
                <div className="flex-1 flex flex-col items-center justify-center text-center gap-2.5">
                  <ShieldAlert className="w-8 h-8 text-[#B3261E] dark:text-[#F2B8B5]" />
                  <p className="text-xs font-medium">
                    Koneksi aman (SSL) gagal diverifikasi. Halaman diblokir demi keamanan data Anda.
                  </p>
                  <button
                    type="button"
                    onClick={triggerReload}
                    className="px-3 py-1.5 rounded-lg bg-[#1E7A4B] text-white text-xs font-medium cursor-pointer"
                  >
                    Kembali
                  </button>
                </div>
              )}

              {/* Quick State Tester */}
              <div className="pt-3 border-t border-[#BCCAC0]/50 dark:border-[#3E4E44]/50 flex flex-wrap gap-1.5">
                <span className="w-full text-[10px] text-[#415047] dark:text-[#9CB0A2]">
                  Uji kondisi WebView:
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setWebMode('normal');
                    setDeepLinkVisible(false);
                  }}
                  className={`px-2 py-1 rounded text-[10px] font-medium cursor-pointer ${
                    webMode === 'normal'
                      ? 'bg-[#1E7A4B] text-white'
                      : 'bg-[#E5EEE8] dark:bg-[#233028] text-[#16201A] dark:text-[#E2ECE5]'
                  }`}
                >
                  Normal
                </button>
                <button
                  type="button"
                  onClick={() => setWebMode('network_error')}
                  className={`px-2 py-1 rounded text-[10px] font-medium cursor-pointer ${
                    webMode === 'network_error'
                      ? 'bg-[#B3261E] text-white'
                      : 'bg-[#E5EEE8] dark:bg-[#233028] text-[#16201A] dark:text-[#E2ECE5]'
                  }`}
                >
                  Offline
                </button>
                <button
                  type="button"
                  onClick={() => setWebMode('ssl_error')}
                  className={`px-2 py-1 rounded text-[10px] font-medium cursor-pointer ${
                    webMode === 'ssl_error'
                      ? 'bg-[#B3261E] text-white'
                      : 'bg-[#E5EEE8] dark:bg-[#233028] text-[#16201A] dark:text-[#E2ECE5]'
                  }`}
                >
                  SSL Error
                </button>
                <button
                  type="button"
                  onClick={() => setDeepLinkVisible((v) => !v)}
                  className="px-2 py-1 rounded text-[10px] font-medium bg-[#E5EEE8] dark:bg-[#233028] text-[#16201A] dark:text-[#E2ECE5] cursor-pointer"
                >
                  Deep Link
                </button>
              </div>
            </div>

            {/* Resize Footer */}
            <div className="h-6 px-2.5 bg-[#D7F0E1] dark:bg-[#125232] flex items-center justify-between text-[10px] text-[#0A2E1B] dark:text-[#D7F0E1] shrink-0">
              <span className="tabular-nums">
                {Math.round(winRect.w)} × {Math.round(winRect.h)} px
              </span>
              <div
                onPointerDown={(e) => handleWinPointerDown(e, 'resize')}
                onPointerMove={handleWinPointerMove}
                onPointerUp={handleWinPointerUp}
                className="flex items-center gap-1 cursor-nwse-resize touch-none font-medium"
                title="Seret untuk mengubah ukuran"
              >
                <span>Ubah ukuran</span>
                <span className="inline-block w-2.5 h-2.5 border-r-2 border-b-2 border-current" />
              </div>
            </div>
          </div>
        )}

        {/* Gesture Nav Bar */}
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-28 h-1 rounded-full bg-[#16201A]/30 dark:bg-[#E2ECE5]/30 pointer-events-none" />
      </div>
    </div>
  );
}
