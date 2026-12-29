// Synthesized gentle botanical & playful game sound effects using Web Audio API

let audioCtx: AudioContext | null = null;
let alarmTimer: number | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freqStart: number,
  freqEnd: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.16,
  delaySec = 0
) {
  const ctx = getCtx();
  if (!ctx) return;
  const start = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, start);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), start + durationSec);
  }
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + durationSec + 0.02);
}

export function playGameTap() {
  playTone(520, 660, 0.075, 'triangle', 0.15);
}

export function playChessCapture() {
  playTone(250, 115, 0.11, 'triangle', 0.22);
}

export function playDiceRoll() {
  [340, 460, 390, 540].forEach((f, i) => {
    playTone(f, f * 1.08, 0.05, 'triangle', 0.12, i * 0.055);
  });
}

export function playStepHop(stepIdx = 0) {
  const base = 440 + (stepIdx % 6) * 42;
  playTone(base, base * 1.15, 0.075, 'sine', 0.16);
}

export function playLadderClimb() {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
    playTone(f, f * 1.02, 0.14, 'triangle', 0.16, i * 0.08);
  });
}

export function playSnakeSlide() {
  playTone(720, 210, 0.34, 'sine', 0.17);
  playTone(540, 170, 0.32, 'triangle', 0.08, 0.04);
}

export function playGameWin() {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
    playTone(f, f, i === 3 ? 0.35 : 0.14, 'triangle', 0.18, i * 0.1);
  });
}

export function playChatNotif() {
  playTone(680, 740, 0.08, 'sine', 0.14, 0);
  playTone(880, 960, 0.12, 'sine', 0.15, 0.09);
}

export function playKangenNotif() {
  [587.33, 783.99, 987.77].forEach((f, i) => {
    playTone(f, f * 1.03, 0.16, 'sine', 0.15, i * 0.09);
  });
}

export function playBirthdayFanfare() {
  const melody: Array<[number, number, number]> = [
    [523.25, 0.18, 0.0],
    [523.25, 0.16, 0.2],
    [587.33, 0.3, 0.38],
    [523.25, 0.3, 0.72],
    [698.46, 0.32, 1.06],
    [659.25, 0.5, 1.42],
    [523.25, 0.18, 2.02],
    [523.25, 0.16, 2.22],
    [587.33, 0.3, 2.4],
    [523.25, 0.3, 2.74],
    [783.99, 0.32, 3.08],
    [698.46, 0.55, 3.44],
  ];
  melody.forEach(([freq, dur, delay]) => {
    playTone(freq, freq * 1.01, dur, 'triangle', 0.17, delay);
  });
}

export function playMorningAlarmChimeOnce() {
  const notes = [523.25, 659.25, 783.99, 880, 783.99, 659.25];
  notes.forEach((f, i) => {
    playTone(f, f, 0.24, 'sine', 0.16, i * 0.19);
  });
}

export function startMorningAlarmLoop() {
  stopMorningAlarmLoop();
  playMorningAlarmChimeOnce();
  alarmTimer = window.setInterval(() => {
    playMorningAlarmChimeOnce();
  }, 2100);
}

export function stopMorningAlarmLoop() {
  if (alarmTimer !== null) {
    window.clearInterval(alarmTimer);
    alarmTimer = null;
  }
}

let callRingTimer: number | null = null;

export function playCallRingOnce() {
  playTone(587.33, 659.25, 0.14, 'sine', 0.14, 0);
  playTone(783.99, 880, 0.18, 'sine', 0.15, 0.16);
}

export function startCallRingLoop() {
  stopCallRingLoop();
  playCallRingOnce();
  callRingTimer = window.setInterval(() => {
    playCallRingOnce();
  }, 1500);
}

export function stopCallRingLoop() {
  if (callRingTimer !== null) {
    window.clearInterval(callRingTimer);
    callRingTimer = null;
  }
}

export function requestExternalNotifPermission() {
  if (typeof window !== 'undefined' && 'Notification' in window) {
    if (Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
  }
}

export function showExternalNotification(title: string, body: string, tag: string) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    try {
      new Notification(title, { body, tag });
    } catch {
      // Ignore browser notification constraints
    }
  }
}

export type WebGameMusicKey = 'catur' | 'ulartangga' | 'xo' | 'monopoli' | 'ludo' | 'tamanbunga';

const GAME_MUSIC_PREF_KEY = 'tumbuh_game_music_enabled_v1';

interface MusicPattern {
  stepMs: number;
  bassType: OscillatorType;
  leadType: OscillatorType;
  lead: number[];
  bass: number[];
}

const GAME_MUSIC_THEMES: Record<WebGameMusicKey, MusicPattern> = {
  // Catur: Calm classical botanical waltz (Am - F - C - G)
  catur: {
    stepMs: 360,
    bassType: 'sine',
    leadType: 'triangle',
    lead: [440.0, 523.25, 659.25, 523.25, 349.23, 440.0, 523.25, 440.0, 523.25, 659.25, 783.99, 659.25, 392.0, 493.88, 587.33, 493.88],
    bass: [220.0, 0, 0, 0, 174.61, 0, 0, 0, 261.63, 0, 0, 0, 196.0, 0, 0, 0],
  },
  // Ular Tangga: Cheerful playful garden marimba (C - G - Am - F)
  ulartangga: {
    stepMs: 250,
    bassType: 'triangle',
    leadType: 'sine',
    lead: [523.25, 659.25, 783.99, 659.25, 587.33, 783.99, 880.0, 783.99, 659.25, 523.25, 587.33, 659.25, 523.25, 440.0, 392.0, 523.25],
    bass: [261.63, 0, 261.63, 0, 196.0, 0, 196.0, 0, 220.0, 0, 220.0, 0, 174.61, 0, 196.0, 0],
  },
  // XO: Cozy rhythmic pastel kalimba (F - G - Em - Am)
  xo: {
    stepMs: 290,
    bassType: 'sine',
    leadType: 'sine',
    lead: [698.46, 523.25, 587.33, 659.25, 783.99, 587.33, 659.25, 493.88, 659.25, 493.88, 523.25, 587.33, 523.25, 440.0, 392.0, 440.0],
    bass: [174.61, 0, 0, 174.61, 196.0, 0, 0, 196.0, 164.81, 0, 0, 164.81, 220.0, 0, 0, 220.0],
  },
  // Monopoli: Jaunty warm ragtime town stroll (G - D - Em - C)
  monopoli: {
    stepMs: 270,
    bassType: 'triangle',
    leadType: 'triangle',
    lead: [392.0, 493.88, 587.33, 783.99, 659.25, 587.33, 523.25, 440.0, 493.88, 587.33, 659.25, 587.33, 523.25, 493.88, 440.0, 392.0],
    bass: [196.0, 0, 293.66, 0, 220.0, 0, 164.81, 0, 196.0, 0, 261.63, 0, 146.83, 0, 196.0, 0],
  },
  // Ludo: Bouncy sunny dice march (C - F - G - C)
  ludo: {
    stepMs: 240,
    bassType: 'sine',
    leadType: 'triangle',
    lead: [523.25, 587.33, 659.25, 523.25, 698.46, 659.25, 587.33, 523.25, 783.99, 659.25, 587.33, 493.88, 523.25, 659.25, 523.25, 392.0],
    bass: [261.63, 0, 196.0, 0, 174.61, 0, 261.63, 0, 196.0, 0, 246.94, 0, 261.63, 0, 196.0, 0],
  },
  // Taman Bunga: Slow, dreamy romantic harp & music-box waltz (Fmaj7 - G6 - Em7 - Am7 - Dm7 - G7 - Cmaj7)
  tamanbunga: {
    stepMs: 390,
    bassType: 'sine',
    leadType: 'sine',
    lead: [
      523.25, 659.25, 698.46, 880.0,
      783.99, 659.25, 587.33, 493.88,
      659.25, 783.99, 880.0, 783.99,
      698.46, 659.25, 587.33, 523.25,
      440.0, 523.25, 659.25, 698.46,
      587.33, 659.25, 783.99, 659.25,
      523.25, 659.25, 783.99, 1046.5,
      783.99, 659.25, 587.33, 523.25,
    ],
    bass: [
      174.61, 0, 220.0, 0,
      196.0, 0, 246.94, 0,
      164.81, 0, 246.94, 0,
      220.0, 0, 261.63, 0,
      146.83, 0, 220.0, 0,
      196.0, 0, 246.94, 0,
      130.81, 0, 196.0, 0,
      196.0, 0, 164.81, 0,
    ],
  },
};

let bgMusicTimer: number | null = null;
let bgMusicStep = 0;
let activeBgGame: WebGameMusicKey | null = null;

export function getGameMusicEnabled(): boolean {
  try {
    const saved = localStorage.getItem(GAME_MUSIC_PREF_KEY);
    return saved === null ? true : saved === 'true';
  } catch {
    return true;
  }
}

export function setGameMusicEnabled(enabled: boolean) {
  try {
    localStorage.setItem(GAME_MUSIC_PREF_KEY, String(enabled));
  } catch {
    // Ignore storage error
  }
  if (!enabled) {
    stopGameMusic();
  }
}

export function resumeGameAudioIfSuspended() {
  const ctx = getCtx();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

export function startGameMusic(game: WebGameMusicKey) {
  if (typeof window === 'undefined') return;
  if (!getGameMusicEnabled()) {
    stopGameMusic();
    return;
  }
  if (activeBgGame === game && bgMusicTimer !== null) return;
  stopGameMusic();
  activeBgGame = game;
  bgMusicStep = 0;
  const pattern = GAME_MUSIC_THEMES[game];

  const tick = () => {
    if (activeBgGame !== game) return;
    const ctx = getCtx();
    if (!ctx || ctx.state !== 'running') return;
    const idx = bgMusicStep % pattern.lead.length;
    const leadFreq = pattern.lead[idx];
    const bassFreq = pattern.bass[idx];
    if (leadFreq > 0) {
      playTone(leadFreq, leadFreq, (pattern.stepMs * 0.92) / 1000, pattern.leadType, 0.042, 0);
    }
    if (bassFreq > 0) {
      playTone(bassFreq, bassFreq, (pattern.stepMs * 1.65) / 1000, pattern.bassType, 0.036, 0);
    }
    bgMusicStep += 1;
  };

  tick();
  bgMusicTimer = window.setInterval(tick, pattern.stepMs);
}

export function stopGameMusic() {
  if (bgMusicTimer !== null) {
    window.clearInterval(bgMusicTimer);
    bgMusicTimer = null;
  }
  activeBgGame = null;
}

