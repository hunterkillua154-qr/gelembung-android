import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Film,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PartnerId, WatchPartyState } from '../types/appTypes';

interface WatchTogetherCardProps {
  activePartner: PartnerId;
  myName: string;
  watchState: WatchPartyState | null;
  onUpdateWatchState: (next: WatchPartyState | null) => void;
}

interface YTPlayerInstance {
  loadVideoById?: (videoId: string, startSeconds?: number) => void;
  cueVideoById?: (videoId: string, startSeconds?: number) => void;
  playVideo?: () => void;
  pauseVideo?: () => void;
  seekTo?: (seconds: number, allowSeekAhead?: boolean) => void;
  getCurrentTime?: () => number;
  getDuration?: () => number;
  setVolume?: (volume: number) => void;
  mute?: () => void;
  unMute?: () => void;
  getPlayerState?: () => number;
  destroy?: () => void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        options: {
          videoId?: string;
          width?: string | number;
          height?: string | number;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (ev: { target: YTPlayerInstance }) => void;
            onStateChange?: (ev: { data: number; target: YTPlayerInstance }) => void;
            onError?: (ev: { data: number }) => void;
          };
        }
      ) => YTPlayerInstance;
      PlayerState?: {
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
        BUFFERING: number;
        CUED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

export function cleanPastedVideoInput(rawInput: string): string {
  const trimmed = rawInput.trim().replace(/^['"<\s]+|['">\s]+$/g, '');
  const urlMatch = trimmed.match(/https?:\/\/[^\s'"]+/i);
  if (urlMatch) {
    return urlMatch[0].replace(/[),.;'"]+$/g, '');
  }
  return trimmed;
}

export function extractYouTubeId(rawUrl: string): string | null {
  const raw = cleanPastedVideoInput(rawUrl);
  if (!raw) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) return raw;
  try {
    const withProto = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    const u = new URL(withProto);
    const host = u.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = u.pathname.replace(/^\/+/, '').split('/')[0];
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      const v = u.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const segs = u.pathname.split('/').filter(Boolean);
      if (segs[0] === 'shorts' || segs[0] === 'embed' || segs[0] === 'live' || segs[0] === 'v') {
        return segs[1] && /^[a-zA-Z0-9_-]{11}$/.test(segs[1]) ? segs[1] : null;
      }
    }
  } catch {
    // Fallback regex
  }
  const m = raw.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/|v\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

function isDirectVideoUrl(rawUrl: string): boolean {
  const s = cleanPastedVideoInput(rawUrl).toLowerCase();
  return /\.(mp4|webm|ogg|m4v|mov|m3u8)(\?.*)?$/.test(s) || s.startsWith('blob:');
}

function isValidPlayableUrl(rawUrl: string): boolean {
  const cleaned = cleanPastedVideoInput(rawUrl);
  if (!cleaned) return false;
  if (extractYouTubeId(cleaned)) return true;
  if (cleaned.startsWith('blob:')) return true;
  try {
    const withProto = /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
    const u = new URL(withProto);
    return Boolean(u.hostname && u.hostname.includes('.'));
  } catch {
    return false;
  }
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const WatchTogetherCard: React.FC<WatchTogetherCardProps> = ({
  activePartner,
  myName,
  watchState,
  onUpdateWatchState,
}) => {
  const [urlInput, setUrlInput] = useState(watchState?.videoUrl ?? '');
  const [volume, setVolume] = useState(85);
  const [muted, setMuted] = useState(false);
  const [currentSec, setCurrentSec] = useState(0);
  const [durationSec, setDurationSec] = useState(0);
  const [isDraggingSlider, setIsDraggingSlider] = useState(false);
  const [dragPosSec, setDragPosSec] = useState(0);
  const [needsUnmuteTap, setNeedsUnmuteTap] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [playerError, setPlayerError] = useState<string | null>(null);
  const [useNocookieFallback, setUseNocookieFallback] = useState(false);

  const ytHostRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const ytLoadedIdRef = useRef<string | null>(null);
  const ytReadyRef = useRef<boolean>(false);
  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const ignoreNextPlayerEventRef = useRef<number>(0);
  const isDraggingRef = useRef<boolean>(false);
  const lastLocalPushAtRef = useRef<number>(0);
  const lastSyncedKeyRef = useRef<string>('');
  const lastEmittedYtStateRef = useRef<number>(-1);
  const seekLockUntilRef = useRef<number>(0);
  const seekLockTargetRef = useRef<number>(0);

  const activeUrl = watchState?.videoUrl?.trim() ?? '';
  const youtubeId = useMemo(() => extractYouTubeId(activeUrl), [activeUrl]);
  const directVideo = useMemo(() => Boolean(activeUrl && !youtubeId && isDirectVideoUrl(activeUrl)), [activeUrl, youtubeId]);

  useEffect(() => {
    setPlayerError(null);
    setUseNocookieFallback(false);
    if (watchState?.videoUrl && watchState.videoUrl !== urlInput) {
      setUrlInput(watchState.videoUrl);
    }
  }, [watchState?.videoUrl]);

  const computeTargetPosition = (ws: WatchPartyState): number => {
    if (!ws.isPlaying) return ws.positionSec;
    const elapsed = Math.max(0, (Date.now() - ws.updatedAt) / 1000);
    return ws.positionSec + elapsed;
  };

  const applyLocalPlayerControl = (playing: boolean, targetSec: number) => {
    ignoreNextPlayerEventRef.current = Date.now() + 3000;
    const clamped = Math.max(0, targetSec);
    seekLockTargetRef.current = clamped;
    seekLockUntilRef.current = Date.now() + 3000;
    if (youtubeId && ytPlayerRef.current) {
      const p = ytPlayerRef.current;
      const cur = p.getCurrentTime?.() ?? 0;
      if (Math.abs(cur - clamped) > 0.4) {
        p.seekTo?.(clamped, true);
      }
      const st = p.getPlayerState?.();
      if (playing && st !== 1 && st !== 3) {
        p.playVideo?.();
      } else if (!playing && (st === 1 || st === 3)) {
        p.pauseVideo?.();
      }
      lastEmittedYtStateRef.current = playing ? 1 : 2;
    } else if (directVideo && videoElRef.current) {
      const v = videoElRef.current;
      if (Math.abs(v.currentTime - clamped) > 0.4) {
        v.currentTime = clamped;
      }
      if (playing && v.paused) {
        v.play().catch(() => {});
      } else if (!playing && !v.paused) {
        v.pause();
      }
    }
    setCurrentSec(clamped);
  };

  const emitWatchChange = (
    isPlaying: boolean,
    positionSec: number,
    videoUrl = activeUrl,
    applyImmediately = false
  ) => {
    if (!videoUrl) return;
    const clamped = Math.max(0, positionSec);
    lastLocalPushAtRef.current = Date.now();
    if (applyImmediately) {
      applyLocalPlayerControl(isPlaying, clamped);
    }
    onUpdateWatchState({
      videoUrl,
      isPlaying,
      positionSec: clamped,
      updatedById: activePartner,
      updatedByName: myName,
      updatedAt: Date.now(),
    });
  };

  // Load & sync YouTube IFrame API when youtubeId is active
  useEffect(() => {
    if (!youtubeId || !ytHostRef.current) {
      ytReadyRef.current = false;
      lastEmittedYtStateRef.current = -1;
      if (ytPlayerRef.current) {
        ytPlayerRef.current.destroy?.();
        ytPlayerRef.current = null;
        ytLoadedIdRef.current = null;
      }
      return;
    }

    let cancelled = false;

    const setupPlayer = () => {
      if (cancelled || !ytHostRef.current || !window.YT?.Player) return;
      if (ytPlayerRef.current) {
        if (ytLoadedIdRef.current !== youtubeId) {
          ytLoadedIdRef.current = youtubeId;
          const targetSec = watchState ? computeTargetPosition(watchState) : 0;
          ignoreNextPlayerEventRef.current = Date.now() + 2400;
          lastEmittedYtStateRef.current = watchState?.isPlaying ? 1 : 2;
          if (watchState?.isPlaying) {
            ytPlayerRef.current.loadVideoById?.(youtubeId, targetSec);
          } else {
            ytPlayerRef.current.cueVideoById?.(youtubeId, targetSec);
          }
        }
        return;
      }

      ytLoadedIdRef.current = youtubeId;
      ytReadyRef.current = false;
      const startSec = watchState ? Math.floor(computeTargetPosition(watchState)) : 0;
      ytPlayerRef.current = new window.YT.Player(ytHostRef.current, {
        width: '100%',
        height: '100%',
        videoId: youtubeId,
        playerVars: {
          autoplay: watchState?.isPlaying ? 1 : 0,
          controls: 1,
          playsinline: 1,
          rel: 0,
          modestbranding: 1,
          enablejsapi: 1,
          origin: window.location.origin,
          start: startSec,
        },
        events: {
          onReady: (ev) => {
            if (cancelled) return;
            ytReadyRef.current = true;
            setPlayerError(null);
            const p = ev.target;
            p.setVolume?.(volume);
            if (muted) p.mute?.();
            else p.unMute?.();
            const d = p.getDuration?.() ?? 0;
            if (d > 0) setDurationSec(d);
            if (watchState) {
              const target = computeTargetPosition(watchState);
              ignoreNextPlayerEventRef.current = Date.now() + 2400;
              lastEmittedYtStateRef.current = watchState.isPlaying ? 1 : 2;
              p.seekTo?.(target, true);
              if (watchState.isPlaying) {
                p.playVideo?.();
              }
            }
          },
          onStateChange: (ev) => {
            if (!ytReadyRef.current || Date.now() < ignoreNextPlayerEventRef.current) return;
            const st = ev.data;
            const p = ev.target;
            const d = p.getDuration?.() ?? 0;
            if (d > 0) setDurationSec(d);
            const cur = p.getCurrentTime?.() ?? 0;
            if (st === 1 && lastEmittedYtStateRef.current !== 1) {
              lastEmittedYtStateRef.current = 1;
              emitWatchChange(true, cur);
            } else if (st === 2 && lastEmittedYtStateRef.current !== 2) {
              lastEmittedYtStateRef.current = 2;
              emitWatchChange(false, cur);
            }
          },
          onError: (ev) => {
            if (cancelled) return;
            const code = ev?.data;
            if (code === 101 || code === 150 || code === 153) {
              setUseNocookieFallback(true);
              setPlayerError('Video YouTube ini membatasi pemutaran embed atau sedang dimuat ulang lewat mode kompatibilitas.');
            } else {
              setPlayerError('Video YouTube gagal dimuat. Periksa apakah link video lengkap & masih tersedia.');
            }
          },
        },
      });
    };

    if (window.YT?.Player) {
      setupPlayer();
    } else {
      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prevReady?.();
        setupPlayer();
      };
      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        document.head.appendChild(tag);
      }
    }

    return () => {
      cancelled = true;
    };
  }, [youtubeId]);

  // Apply remote watchState updates to YouTube or HTML5 video
  useEffect(() => {
    if (!watchState || !watchState.videoUrl) return;
    const syncKey = `${watchState.videoUrl}|${watchState.isPlaying}|${watchState.updatedAt}|${watchState.updatedById}`;
    if (syncKey === lastSyncedKeyRef.current) return;
    lastSyncedKeyRef.current = syncKey;

    const isSelfEcho =
      watchState.updatedById === activePartner &&
      (lastLocalPushAtRef.current > 0 || Date.now() - lastLocalPushAtRef.current < 4500);
    if (isSelfEcho) return;

    const targetSec = computeTargetPosition(watchState);

    if (youtubeId && ytPlayerRef.current) {
      const p = ytPlayerRef.current;
      const cur = p.getCurrentTime?.() ?? 0;
      const pState = p.getPlayerState?.();
      ignoreNextPlayerEventRef.current = Date.now() + 3000;
      if (Math.abs(cur - targetSec) > 3.5) {
        seekLockTargetRef.current = targetSec;
        seekLockUntilRef.current = Date.now() + 3000;
        p.seekTo?.(targetSec, true);
      }
      if (watchState.isPlaying && pState !== 1 && pState !== 3) {
        p.playVideo?.();
      } else if (!watchState.isPlaying && (pState === 1 || pState === 3)) {
        p.pauseVideo?.();
      }
      lastEmittedYtStateRef.current = watchState.isPlaying ? 1 : 2;
      if (!isDraggingRef.current) setCurrentSec(targetSec);
      return;
    }

    if (directVideo && videoElRef.current) {
      const v = videoElRef.current;
      ignoreNextPlayerEventRef.current = Date.now() + 3000;
      if (Math.abs(v.currentTime - targetSec) > 3.5) {
        seekLockTargetRef.current = targetSec;
        seekLockUntilRef.current = Date.now() + 3000;
        v.currentTime = targetSec;
      }
      if (watchState.isPlaying && v.paused) {
        v.play().catch(() => {
          v.muted = true;
          setNeedsUnmuteTap(true);
          v.play().catch(() => {});
        });
      } else if (!watchState.isPlaying && !v.paused) {
        v.pause();
      }
      if (!isDraggingRef.current) setCurrentSec(targetSec);
    }
  }, [watchState, youtubeId, directVideo, activePartner]);

  // Sync volume & mute
  useEffect(() => {
    if (ytPlayerRef.current) {
      ytPlayerRef.current.setVolume?.(volume);
      if (muted) ytPlayerRef.current.mute?.();
      else ytPlayerRef.current.unMute?.();
    }
    if (videoElRef.current) {
      videoElRef.current.volume = volume / 100;
      videoElRef.current.muted = muted;
    }
  }, [volume, muted]);

  // Poll playback progress for slider display
  useEffect(() => {
    if (!activeUrl) return;
    const t = window.setInterval(() => {
      if (isDraggingRef.current) return;
      if (youtubeId && ytPlayerRef.current) {
        const cur = ytPlayerRef.current.getCurrentTime?.() ?? 0;
        const dur = ytPlayerRef.current.getDuration?.() ?? 0;
        if (Date.now() < seekLockUntilRef.current) {
          if (Math.abs(cur - seekLockTargetRef.current) <= 3.0) {
            seekLockUntilRef.current = 0;
            setCurrentSec(cur);
          }
        } else {
          setCurrentSec(cur);
        }
        if (dur > 0) setDurationSec(dur);
      } else if (directVideo && videoElRef.current) {
        const cur = videoElRef.current.currentTime || 0;
        if (Date.now() < seekLockUntilRef.current) {
          if (Math.abs(cur - seekLockTargetRef.current) <= 3.0) {
            seekLockUntilRef.current = 0;
            setCurrentSec(cur);
          }
        } else {
          setCurrentSec(cur);
        }
        if (videoElRef.current.duration) setDurationSec(videoElRef.current.duration);
      }
    }, 500);
    return () => window.clearInterval(t);
  }, [activeUrl, youtubeId, directVideo]);

  const handleLoadLink = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = cleanPastedVideoInput(urlInput);
    if (!cleaned || !isValidPlayableUrl(cleaned)) {
      setLinkError('Link video tidak lengkap atau tidak valid. Tempel link YouTube utuh (mis. https://youtu.be/...) atau link video .mp4.');
      return;
    }
    setLinkError(null);
    setPlayerError(null);
    setUseNocookieFallback(false);
    const yt = extractYouTubeId(cleaned);
    const normalized = yt && !/^https?:\/\//i.test(cleaned)
      ? `https://youtu.be/${yt}`
      : /^https?:\/\//i.test(cleaned) || cleaned.startsWith('blob:')
      ? cleaned
      : `https://${cleaned}`;
    setUrlInput(normalized);
    setCurrentSec(0);
    setDurationSec(0);
    lastLocalPushAtRef.current = Date.now();
    onUpdateWatchState({
      videoUrl: normalized,
      isPlaying: true,
      positionSec: 0,
      updatedById: activePartner,
      updatedByName: myName,
      updatedAt: Date.now(),
    });
  };

  const getNowPosition = (): number => {
    if (youtubeId && ytPlayerRef.current?.getCurrentTime) {
      return ytPlayerRef.current.getCurrentTime() || 0;
    }
    if (directVideo && videoElRef.current) {
      return videoElRef.current.currentTime || 0;
    }
    return currentSec;
  };

  const handleTogglePlay = () => {
    if (!watchState) return;
    const pos = getNowPosition();
    emitWatchChange(!watchState.isPlaying, pos, activeUrl, true);
  };

  const handleSeekOffset = (deltaSec: number) => {
    if (!watchState) return;
    const nextPos = Math.max(0, getNowPosition() + deltaSec);
    emitWatchChange(watchState.isPlaying, nextPos, activeUrl, true);
  };

  return (
    <section className="rounded-3xl bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#E5DCC8] dark:border-[#2E3D34] p-6 space-y-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-lg font-semibold flex items-center gap-2">
            <Film className="h-5 w-5 text-[#D97C8F]" />
            Nonton Bareng Berdua (YouTube &amp; Link Video)
          </h3>
          <p className="text-xs text-[#5C7365] dark:text-[#A9BEB1]">
            Tempel link YouTube atau video (.mp4) untuk ditonton bersamaan — waktu, play/pause &amp; suara tersinkron otomatis.
          </p>
        </div>
        {watchState?.videoUrl && (
          <span className="rounded-xl bg-[#FAF3E3] dark:bg-[#26332B] px-3 py-1.5 text-[11px] font-medium text-[#2F6F4F] dark:text-[#8FC4A3]">
            {watchState.isPlaying ? '▶ Diputar' : '⏸ Dijeda'} · {watchState.updatedByName}
          </span>
        )}
      </div>

      <form onSubmit={handleLoadLink} className="flex flex-wrap gap-2">
        <input
          value={urlInput}
          onChange={(e) => {
            setUrlInput(e.target.value);
            if (linkError) setLinkError(null);
          }}
          placeholder="Tempel link YouTube (youtu.be / youtube.com) atau link video .mp4..."
          className="flex-1 min-w-[220px] rounded-xl border border-[#DFD5BE] dark:border-[#34463B] bg-[#FFF8EC] dark:bg-[#141C17] px-3.5 py-2 text-xs"
        />
        <button
          type="submit"
          className="shrink-0 whitespace-nowrap rounded-xl bg-[#D97C8F] text-white px-4 py-2 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
        >
          <Play className="h-3.5 w-3.5" />
          Putar Berdua
        </button>
        {activeUrl && (
          <button
            type="button"
            onClick={() => {
              setUrlInput('');
              setLinkError(null);
              setPlayerError(null);
              setCurrentSec(0);
              setDurationSec(0);
              onUpdateWatchState(null);
            }}
            className="shrink-0 rounded-xl border border-[#DFD5BE] dark:border-[#34463B] px-3 py-2 text-xs font-medium cursor-pointer inline-flex items-center gap-1"
            title="Hapus tontonan"
          >
            <Trash2 className="h-3.5 w-3.5 text-[#B8576C]" />
          </button>
        )}
      </form>

      {linkError && (
        <div className="rounded-xl bg-[#FFE9EE] dark:bg-[#3A2229] border border-[#F3BCC8] dark:border-[#6A3846] px-3.5 py-2 text-xs text-[#9E3B52] dark:text-[#F6B4C2]">
          {linkError}
        </div>
      )}

      {activeUrl ? (
        <div className="space-y-3">
          {!isValidPlayableUrl(activeUrl) ? (
            <div className="rounded-2xl bg-[#FFE9EE] dark:bg-[#3A2229] border border-[#F3BCC8] dark:border-[#6A3846] p-4 text-xs text-[#9E3B52] dark:text-[#F6B4C2]">
              Link video tidak valid atau terpotong (<span className="font-mono break-all">{activeUrl}</span>). Tempel link YouTube yang lengkap lalu ketuk <strong>Putar Berdua</strong>.
            </div>
          ) : (
            <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-[#141C17] border border-[#2E3D34]">
              {youtubeId ? (
                useNocookieFallback ? (
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=${watchState?.isPlaying ? 1 : 0}&playsinline=1&rel=0`}
                    title="Nonton Bareng YouTube"
                    allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                ) : (
                  <div ref={ytHostRef} className="w-full h-full" />
                )
              ) : directVideo ? (
                <video
                  ref={videoElRef}
                  src={activeUrl}
                  controls
                  playsInline
                  onError={() => setPlayerError('Video langsung tidak bisa diputar (pastikan link .mp4 bisa diakses publik).')}
                  onPlay={() => {
                    if (Date.now() < ignoreNextPlayerEventRef.current) return;
                    emitWatchChange(true, videoElRef.current?.currentTime || 0);
                  }}
                  onPause={() => {
                    if (Date.now() < ignoreNextPlayerEventRef.current) return;
                    emitWatchChange(false, videoElRef.current?.currentTime || 0);
                  }}
                  onSeeked={() => {
                    if (Date.now() < ignoreNextPlayerEventRef.current) return;
                    emitWatchChange(
                      !videoElRef.current?.paused,
                      videoElRef.current?.currentTime || 0
                    );
                  }}
                  className="w-full h-full object-contain"
                />
              ) : (
                <iframe
                  src={activeUrl}
                  title="Nonton Bareng"
                  allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                  className="w-full h-full border-0"
                />
              )}

              {needsUnmuteTap && (
                <button
                  type="button"
                  onClick={() => {
                    setNeedsUnmuteTap(false);
                    setMuted(false);
                    if (videoElRef.current) {
                      videoElRef.current.muted = false;
                      videoElRef.current.play().catch(() => {});
                    }
                  }}
                  className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-[#2F6F4F] text-white px-4 py-1.5 text-xs font-semibold shadow-lg cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Volume2 className="h-4 w-4" /> Ketuk untuk nyalakan suara video
                </button>
              )}
            </div>
          )}

          {playerError && (
            <div className="rounded-xl bg-[#FAF3E3] dark:bg-[#26332B] border border-[#DFD5BE] dark:border-[#34463B] px-3.5 py-2 text-[11px] text-[#5C7365] dark:text-[#A9BEB1]">
              {playerError}
            </div>
          )}

          {(youtubeId || directVideo) && (
            <div className="rounded-2xl bg-[#FAF3E3] dark:bg-[#26332B] p-3.5 space-y-3">
              {durationSec > 0 && (
                <div className="flex items-center gap-2 text-[11px] font-mono-tabular">
                  <span>{formatClock(isDraggingSlider ? dragPosSec : currentSec)}</span>
                  <input
                    type="range"
                    min={0}
                    max={Math.floor(durationSec)}
                    value={Math.min(
                      Math.floor(isDraggingSlider ? dragPosSec : currentSec),
                      Math.floor(durationSec)
                    )}
                    onPointerDown={() => {
                      isDraggingRef.current = true;
                      setIsDraggingSlider(true);
                      setDragPosSec(currentSec);
                    }}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      isDraggingRef.current = true;
                      setIsDraggingSlider(true);
                      setDragPosSec(next);
                    }}
                    onPointerUp={() => {
                      if (!isDraggingRef.current) return;
                      isDraggingRef.current = false;
                      setIsDraggingSlider(false);
                      emitWatchChange(Boolean(watchState?.isPlaying), dragPosSec, activeUrl, true);
                    }}
                    onTouchEnd={() => {
                      if (!isDraggingRef.current) return;
                      isDraggingRef.current = false;
                      setIsDraggingSlider(false);
                      emitWatchChange(Boolean(watchState?.isPlaying), dragPosSec, activeUrl, true);
                    }}
                    onMouseUp={() => {
                      if (!isDraggingRef.current) return;
                      isDraggingRef.current = false;
                      setIsDraggingSlider(false);
                      emitWatchChange(Boolean(watchState?.isPlaying), dragPosSec, activeUrl, true);
                    }}
                    className="flex-1 accent-[#2F6F4F]"
                  />
                  <span>{formatClock(durationSec)}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    className="rounded-xl bg-[#2F6F4F] dark:bg-[#8FC4A3] text-white dark:text-[#141C17] px-3.5 py-2 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                  >
                    {watchState?.isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    {watchState?.isPlaying ? 'Pause Berdua' : 'Play Berdua'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSeekOffset(-10)}
                    className="rounded-xl border border-[#DFD5BE] dark:border-[#34463B] bg-[#FFFDF7] dark:bg-[#1D2721] px-2.5 py-2 text-xs font-medium cursor-pointer inline-flex items-center gap-1"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> -10s
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSeekOffset(10)}
                    className="rounded-xl border border-[#DFD5BE] dark:border-[#34463B] bg-[#FFFDF7] dark:bg-[#1D2721] px-2.5 py-2 text-xs font-medium cursor-pointer inline-flex items-center gap-1"
                  >
                    <RotateCw className="h-3.5 w-3.5" /> +10s
                  </button>
                  <button
                    type="button"
                    onClick={() => emitWatchChange(Boolean(watchState?.isPlaying), getNowPosition())}
                    className="rounded-xl border border-[#DFD5BE] dark:border-[#34463B] bg-[#FFFDF7] dark:bg-[#1D2721] px-3 py-2 text-xs font-medium cursor-pointer inline-flex items-center gap-1"
                    title="Samakan posisi waktu ke pasangan"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Samakan Waktu
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMuted((m) => !m)}
                    className="rounded-xl border border-[#DFD5BE] dark:border-[#34463B] bg-[#FFFDF7] dark:bg-[#1D2721] p-2 cursor-pointer"
                    aria-label="Suara video"
                  >
                    {muted || volume === 0 ? <VolumeX className="h-4 w-4 text-[#B8576C]" /> : <Volume2 className="h-4 w-4 text-[#2F6F4F] dark:text-[#8FC4A3]" />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={muted ? 0 : volume}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setVolume(v);
                      setMuted(v === 0);
                    }}
                    className="w-24 accent-[#2F6F4F]"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl bg-[#FAF3E3] dark:bg-[#26332B] p-4 text-xs text-[#5C7365] dark:text-[#A9BEB1]">
          Belum ada link video yang diputar. Tempel link YouTube atau video langsung di atas lalu ketuk <strong>Putar Berdua</strong> untuk menonton bersama.
        </div>
      )}
    </section>
  );
};
