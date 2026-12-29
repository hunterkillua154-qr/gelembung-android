import {
  AppSetting,
  BatteryStatus,
  DEFAULT_SETTING,
  GelembungStorageState,
  INITIAL_DEMO_BUBBLES,
} from './types';

const STORAGE_KEY = 'gelembung_preview_v1';

export type UrlValidationError =
  | 'EMPTY'
  | 'INVALID_FORMAT'
  | 'SCHEME_BLOCKED'
  | 'HTTP_DISABLED'
  | 'LOCAL_HOST_BLOCKED';

export type UrlValidationResult =
  | { ok: true; normalizedUrl: string; isHttpWarning: boolean }
  | { ok: false; error: UrlValidationError; message: string };

const BLOCKED_SCHEMES = new Set([
  'javascript',
  'file',
  'content',
  'data',
  'intent',
  'about',
  'blob',
  'vbscript',
  'market',
  'tel',
  'sms',
  'mailto',
  'geo',
]);

const ERROR_MESSAGES: Record<UrlValidationError, string> = {
  EMPTY: 'URL tidak boleh kosong.',
  INVALID_FORMAT: 'Format URL tidak valid atau mengandung karakter yang tidak diizinkan.',
  SCHEME_BLOCKED: 'Skema URL ini diblokir demi keamanan. Hanya HTTPS yang diizinkan secara default.',
  HTTP_DISABLED: 'Skema HTTP tidak diizinkan secara default. Gunakan HTTPS atau aktifkan HTTP kustom di Pengaturan.',
  LOCAL_HOST_BLOCKED: 'Alamat jaringan lokal atau file internal tidak diizinkan sebagai URL balon.',
};

function isLocalOrPrivateHost(host: string): boolean {
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '[::1]'
  ) {
    return true;
  }
  const parts = host.split('.');
  if (parts.length === 4 && parts.every((p) => /^\d+$/.test(p) && Number(p) >= 0 && Number(p) <= 255)) {
    const a = Number(parts[0]);
    const b = Number(parts[1]);
    if (a === 127 || a === 10 || a === 0) return true;
    if (a === 192 && b === 168) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 169 && b === 254) return true;
  }
  return false;
}

export function validateUrl(rawInput: string, allowHttp = false): UrlValidationResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, error: 'EMPTY', message: ERROR_MESSAGES.EMPTY };
  }
  if (/[\x00-\x1f\x7f\s]/.test(trimmed)) {
    return { ok: false, error: 'INVALID_FORMAT', message: ERROR_MESSAGES.INVALID_FORMAT };
  }

  const schemeSep = trimmed.indexOf('://');
  const colonIdx = trimmed.indexOf(':');
  let candidate = trimmed;

  if (colonIdx > 0 && (schemeSep === -1 || colonIdx < schemeSep)) {
    const potentialScheme = trimmed.slice(0, colonIdx).toLowerCase();
    if (BLOCKED_SCHEMES.has(potentialScheme)) {
      return { ok: false, error: 'SCHEME_BLOCKED', message: ERROR_MESSAGES.SCHEME_BLOCKED };
    }
    if (potentialScheme !== 'https' && potentialScheme !== 'http') {
      if (potentialScheme.includes('.')) {
        candidate = `https://${trimmed}`;
      } else {
        return { ok: false, error: 'SCHEME_BLOCKED', message: ERROR_MESSAGES.SCHEME_BLOCKED };
      }
    }
  } else if (schemeSep === -1) {
    candidate = `https://${trimmed}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return { ok: false, error: 'INVALID_FORMAT', message: ERROR_MESSAGES.INVALID_FORMAT };
  }

  const scheme = parsed.protocol.replace(':', '').toLowerCase();
  if (BLOCKED_SCHEMES.has(scheme) || (scheme !== 'https' && scheme !== 'http')) {
    return { ok: false, error: 'SCHEME_BLOCKED', message: ERROR_MESSAGES.SCHEME_BLOCKED };
  }
  if (scheme === 'http' && !allowHttp) {
    return { ok: false, error: 'HTTP_DISABLED', message: ERROR_MESSAGES.HTTP_DISABLED };
  }

  const host = parsed.hostname.toLowerCase();
  if (!host || !host.includes('.') || host.startsWith('.') || host.endsWith('.') || host.includes('..')) {
    return { ok: false, error: 'INVALID_FORMAT', message: ERROR_MESSAGES.INVALID_FORMAT };
  }
  if (isLocalOrPrivateHost(host)) {
    return { ok: false, error: 'LOCAL_HOST_BLOCKED', message: ERROR_MESSAGES.LOCAL_HOST_BLOCKED };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: 'INVALID_FORMAT', message: ERROR_MESSAGES.INVALID_FORMAT };
  }

  const normalizedUrl = parsed.toString().replace(/\/$/, parsed.pathname === '/' && !parsed.search && !parsed.hash ? '' : '/');
  return {
    ok: true,
    normalizedUrl: normalizedUrl || `${scheme}://${host}`,
    isHttpWarning: scheme === 'http',
  };
}

export function extractHostForDisplay(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.toLowerCase();
  } catch {
    return rawUrl.slice(0, 32);
  }
}

export interface Point {
  x: number;
  y: number;
}

export function clampBubblePosition(
  x: number,
  y: number,
  bubbleSize: number,
  stageW: number,
  stageH: number,
  margin = 10,
  topInset = 32,
  bottomInset = 24
): Point {
  const minX = margin;
  const maxX = Math.max(minX, stageW - bubbleSize - margin);
  const minY = topInset + margin;
  const maxY = Math.max(minY, stageH - bottomInset - bubbleSize - margin);
  return {
    x: Math.min(Math.max(Math.round(x), minX), maxX),
    y: Math.min(Math.max(Math.round(y), minY), maxY),
  };
}

export function snapToEdge(
  x: number,
  y: number,
  bubbleSize: number,
  stageW: number,
  stageH: number,
  margin = 10,
  topInset = 32,
  bottomInset = 24
): Point {
  const clamped = clampBubblePosition(x, y, bubbleSize, stageW, stageH, margin, topInset, bottomInset);
  const centerX = clamped.x + bubbleSize / 2;
  const snappedX = centerX < stageW / 2 ? margin : Math.max(margin, stageW - bubbleSize - margin);
  return { x: snappedX, y: clamped.y };
}

export function resolveCollision(
  targetId: number,
  proposed: Point,
  others: Map<number, Point>,
  bubbleSize: number,
  stageW: number,
  stageH: number,
  spacing = 12
): Point {
  let current = clampBubblePosition(proposed.x, proposed.y, bubbleSize, stageW, stageH);
  const minDist = bubbleSize + spacing;
  const minY = 42;
  const maxY = Math.max(minY, stageH - 24 - bubbleSize - 10);

  for (let pass = 0; pass < Math.min(others.size, 8) + 2; pass++) {
    let moved = false;
    others.forEach((other, id) => {
      if (id === targetId) return;
      const dx = Math.abs(current.x - other.x);
      const dy = Math.abs(current.y - other.y);
      if (dx < bubbleSize && dy < minDist) {
        const pushDown = current.y >= other.y;
        const cand = pushDown ? other.y + minDist : other.y - minDist;
        let nextY = current.y;
        if (cand >= minY && cand <= maxY) nextY = cand;
        else if (other.y + minDist <= maxY) nextY = other.y + minDist;
        else if (other.y - minDist >= minY) nextY = other.y - minDist;
        if (nextY !== current.y) {
          current = { x: current.x, y: nextY };
          moved = true;
        }
      }
    });
    if (!moved) break;
  }
  return current;
}

export type BatteryAction = 'NONE' | 'PROMPT_USER_DISABLE' | 'AUTO_DISABLE_BUBBLES';

export function evaluateBatteryPolicy(
  battery: BatteryStatus,
  setting: AppSetting,
  hasActive: boolean
): BatteryAction {
  if (!setting.batterySaverEnabled || battery.isCharging || !hasActive) return 'NONE';
  if (battery.levelPercent <= setting.batteryThreshold) {
    return setting.batteryAutoDisable ? 'AUTO_DISABLE_BUBBLES' : 'PROMPT_USER_DISABLE';
  }
  return 'NONE';
}

export function loadGelembungState(): GelembungStorageState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        bubbles: INITIAL_DEMO_BUBBLES,
        setting: DEFAULT_SETTING,
      };
    }
    const parsed = JSON.parse(raw) as Partial<GelembungStorageState>;
    return {
      bubbles: Array.isArray(parsed.bubbles) ? parsed.bubbles : INITIAL_DEMO_BUBBLES,
      setting: { ...DEFAULT_SETTING, ...(parsed.setting ?? {}) },
    };
  } catch {
    return {
      bubbles: INITIAL_DEMO_BUBBLES,
      setting: DEFAULT_SETTING,
    };
  }
}

export function saveGelembungState(state: GelembungStorageState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in preview
  }
}
