export type FlowerKind =
  | 'mawar'
  | 'tulip'
  | 'matahari'
  | 'lili'
  | 'anggrek'
  | 'anyelir'
  | 'aster';

export interface FlowerSpec {
  id: FlowerKind;
  name: string;
  meaning: string;
  petalPrimary: string;
  petalSecondary: string;
  centerColor: string;
  potTint: string;
}

export const FLOWER_CATALOG: FlowerSpec[] = [
  {
    id: 'mawar',
    name: 'Mawar',
    meaning: 'Kasih sayang yang hangat',
    petalPrimary: '#E85D75',
    petalSecondary: '#F69EB0',
    centerColor: '#B83350',
    potTint: '#F2B5B9',
  },
  {
    id: 'tulip',
    name: 'Tulip',
    meaning: 'Janji tulus berdua',
    petalPrimary: '#FF8577',
    petalSecondary: '#FFC1A6',
    centerColor: '#F5C451',
    potTint: '#F7C9AA',
  },
  {
    id: 'matahari',
    name: 'Bunga Matahari',
    meaning: 'Selalu menatapmu penuh rindu',
    petalPrimary: '#F7B733',
    petalSecondary: '#FFE17D',
    centerColor: '#6D452B',
    potTint: '#F4D58D',
  },
  {
    id: 'lili',
    name: 'Lili',
    meaning: 'Ketulusan dan ketenangan hati',
    petalPrimary: '#FFF9EE',
    petalSecondary: '#F8DFDC',
    centerColor: '#E8A838',
    potTint: '#CFE5D9',
  },
  {
    id: 'anggrek',
    name: 'Anggrek',
    meaning: 'Keindahan yang sabar bertumbuh',
    petalPrimary: '#BA7CE0',
    petalSecondary: '#E7C6FA',
    centerColor: '#DF488E',
    potTint: '#DFCCF2',
  },
  {
    id: 'anyelir',
    name: 'Anyelir',
    meaning: 'Pesona manis di setiap hari',
    petalPrimary: '#F0759A',
    petalSecondary: '#FDB6CA',
    centerColor: '#C4456C',
    potTint: '#F4C2D2',
  },
  {
    id: 'aster',
    name: 'Aster',
    meaning: 'Doa kecil untuk esok yang cerah',
    petalPrimary: '#869EF7',
    petalSecondary: '#C4D0FF',
    centerColor: '#F8C948',
    potTint: '#C8D6FA',
  },
];

export const DAILY_WATER_QUOTA = 4;
export const MAX_GROWTH_STAGE = 20;
export const MAX_GARDEN_SLOTS = 14;

export interface PlantedGardenFlower {
  id: string;
  kind: FlowerKind;
  slotIndex: number;
  plantedAt: string;
  grownBy: string;
}

export interface LanternWishEntry {
  slotIndex: number; // 0..5 within the 6-month cycle
  monthNumber: number; // 1..12
  monthLabel: string;
  colorHex: string;
  wishText: string;
  placedAt: string;
  placedBy: string;
}

export interface FlowerGardenState {
  activeKind: FlowerKind;
  growthStage: number; // 0..20
  wateredByLog: string[];
  dailyWaterDate: string; // YYYY-MM-DD
  diraDailyWater: number; // 0..4
  rakaDailyWater: number; // 0..4
  dailyWaterLeft: number; // legacy sum helper
  bonusWater: number;
  gardenFlowers: PlantedGardenFlower[];
  completedGardens: number;
  lanternCycleId: string; // e.g., "2026-H1" or "2026-H2"
  lanterns: LanternWishEntry[];
  yearlyWishes: Record<string, string>; // key = "2027", saved on New Year turn
  updatedAt?: number;
}

export const GARDEN_STORAGE_KEY = 'tumbuh_flower_garden_v1';

const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export const LANTERN_COLORS = [
  '#F2746B',
  '#F4A642',
  '#E86F92',
  '#76B98F',
  '#7D9BE8',
  '#E69A64',
];

export function getLocalDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentLanternCycleInfo(now: Date = new Date()): {
  cycleId: string;
  half: 1 | 2;
  year: number;
  monthIndex: number; // 0..11
  slotInHalf: number; // 0..5
  monthName: string;
  isNewYearMonth: boolean;
  isNewYearDay: boolean;
} {
  const year = now.getFullYear();
  const monthIndex = now.getMonth();
  const half: 1 | 2 = monthIndex < 6 ? 1 : 2;
  const slotInHalf = monthIndex % 6;
  return {
    cycleId: `${year}-H${half}`,
    half,
    year,
    monthIndex,
    slotInHalf,
    monthName: MONTH_NAMES_ID[monthIndex] || 'Bulan Ini',
    isNewYearMonth: monthIndex === 0,
    isNewYearDay: monthIndex === 0 && now.getDate() === 1,
  };
}

export function createDefaultGardenState(now: Date = new Date()): FlowerGardenState {
  const cycle = getCurrentLanternCycleInfo(now);
  return {
    activeKind: 'mawar',
    growthStage: 0,
    wateredByLog: [],
    dailyWaterDate: getLocalDateKey(now),
    diraDailyWater: DAILY_WATER_QUOTA,
    rakaDailyWater: DAILY_WATER_QUOTA,
    dailyWaterLeft: DAILY_WATER_QUOTA * 2,
    bonusWater: 0,
    gardenFlowers: [],
    completedGardens: 0,
    lanternCycleId: cycle.cycleId,
    lanterns: [],
    yearlyWishes: {},
    updatedAt: 0,
  };
}

export function getLocalMonthKey(now: Date = new Date()): string {
  return getLocalDateKey(now).slice(0, 7);
}

export function getLanternPlacedMonthKey(entry: LanternWishEntry): string {
  const raw = (entry.placedAt || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return raw.slice(0, 7);
  }
  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) {
    return getLocalMonthKey(parsed);
  }
  return raw.slice(0, 7);
}

export function normalizeGardenForToday(
  state: FlowerGardenState,
  now: Date = new Date()
): FlowerGardenState {
  const todayKey = getLocalDateKey(now);
  const currentMonthKey = getLocalMonthKey(now);
  const cycle = getCurrentLanternCycleInfo(now);
  const clampStage = Math.max(0, Math.min(MAX_GROWTH_STAGE, state.growthStage || 0));
  const rawDira =
    typeof state.diraDailyWater === 'number'
      ? state.diraDailyWater
      : typeof state.dailyWaterLeft === 'number'
      ? Math.min(DAILY_WATER_QUOTA, Math.max(0, state.dailyWaterLeft))
      : DAILY_WATER_QUOTA;
  const rawRaka =
    typeof state.rakaDailyWater === 'number' ? state.rakaDailyWater : DAILY_WATER_QUOTA;

  let next: FlowerGardenState =
    clampStage !== state.growthStage ||
    typeof state.diraDailyWater !== 'number' ||
    typeof state.rakaDailyWater !== 'number'
      ? {
          ...state,
          growthStage: clampStage,
          diraDailyWater: Math.max(0, Math.min(DAILY_WATER_QUOTA, rawDira)),
          rakaDailyWater: Math.max(0, Math.min(DAILY_WATER_QUOTA, rawRaka)),
          dailyWaterLeft:
            Math.max(0, Math.min(DAILY_WATER_QUOTA, rawDira)) +
            Math.max(0, Math.min(DAILY_WATER_QUOTA, rawRaka)),
        }
      : state;

  if (state.dailyWaterDate !== todayKey) {
    next = {
      ...next,
      dailyWaterDate: todayKey,
      diraDailyWater: DAILY_WATER_QUOTA,
      rakaDailyWater: DAILY_WATER_QUOTA,
      dailyWaterLeft: DAILY_WATER_QUOTA * 2,
    };
  }

  // Reset lanterns automatically at each half-year boundary (1 Jan 00:00 / 1 Jul 00:00)
  if (next.lanternCycleId !== cycle.cycleId) {
    next = {
      ...next,
      lanternCycleId: cycle.cycleId,
      lanterns: [],
    };
  }

  return next;
}

export function loadGardenState(now: Date = new Date()): FlowerGardenState {
  try {
    const raw = localStorage.getItem(GARDEN_STORAGE_KEY);
    if (!raw) {
      const fresh = createDefaultGardenState(now);
      saveGardenState(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw) as Partial<FlowerGardenState>;
    const base = createDefaultGardenState(now);
    const merged: FlowerGardenState = {
      ...base,
      ...parsed,
      diraDailyWater:
        typeof parsed.diraDailyWater === 'number'
          ? parsed.diraDailyWater
          : typeof parsed.dailyWaterLeft === 'number'
          ? Math.min(DAILY_WATER_QUOTA, Math.max(0, parsed.dailyWaterLeft))
          : DAILY_WATER_QUOTA,
      rakaDailyWater:
        typeof parsed.rakaDailyWater === 'number' ? parsed.rakaDailyWater : DAILY_WATER_QUOTA,
      wateredByLog: Array.isArray(parsed.wateredByLog) ? parsed.wateredByLog : [],
      gardenFlowers: Array.isArray(parsed.gardenFlowers) ? parsed.gardenFlowers : [],
      lanterns: Array.isArray(parsed.lanterns) ? parsed.lanterns : [],
      yearlyWishes:
        parsed.yearlyWishes && typeof parsed.yearlyWishes === 'object'
          ? parsed.yearlyWishes
          : {},
    };
    const normalized = normalizeGardenForToday(merged, now);
    if (normalized !== merged) saveGardenState(normalized);
    return normalized;
  } catch {
    return createDefaultGardenState(now);
  }
}

export function saveGardenState(state: FlowerGardenState): void {
  try {
    localStorage.setItem(GARDEN_STORAGE_KEY, JSON.stringify(state));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('tumbuh-garden-updated', { detail: state }));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function awardGardenWater(amount: number): FlowerGardenState | null {
  if (amount <= 0) return null;
  const current = loadGardenState(new Date());
  const next: FlowerGardenState = {
    ...current,
    bonusWater: Math.max(0, current.bonusWater + amount),
    updatedAt: Date.now(),
  };
  saveGardenState(next);
  return next;
}

export type GardenTimePhase = 'pagi' | 'siang' | 'senja' | 'malam';
export type GardenSeasonWeather = 'cerah' | 'hujan' | 'gugur_akhir' | 'salju';

export function getRealtimeTimePhase(now: Date = new Date()): {
  phase: GardenTimePhase;
  label: string;
  isNight: boolean;
  lanternLit: boolean;
} {
  const hour = now.getHours() + now.getMinutes() / 60;
  if (hour >= 5.5 && hour < 8.5) {
    return { phase: 'pagi', label: 'Pagi Hangat', isNight: false, lanternLit: false };
  }
  if (hour >= 8.5 && hour < 16.5) {
    return { phase: 'siang', label: 'Siang Cerah', isNight: false, lanternLit: false };
  }
  if (hour >= 16.5 && hour < 18.5) {
    return { phase: 'senja', label: 'Senja Lembut', isNight: false, lanternLit: true };
  }
  return { phase: 'malam', label: 'Malam Berbintang', isNight: true, lanternLit: true };
}

export function getFallbackSeasonWeather(now: Date = new Date()): GardenSeasonWeather {
  const month = now.getMonth() + 1;
  const day = now.getDate();

  // Akhir musim gugur saja (paruh kedua November) -> daun & bunga berguguran di halaman taman
  if (month === 11 && day >= 15) {
    return 'gugur_akhir';
  }
  // Musim salju real-time (Desember paruh akhir - Februari)
  if ((month === 12 && day >= 15) || month === 1 || (month === 2 && day <= 20)) {
    return 'salju';
  }
  // Awal Desember / musim penghujan tropis atau hari hujan berkala
  if (month === 12 || month === 3 || month === 10) {
    return day % 2 === 0 ? 'hujan' : 'cerah';
  }
  return 'cerah';
}

export function mapWmoCodeToGardenWeather(
  wmoCode: number,
  now: Date = new Date()
): GardenSeasonWeather {
  // WMO snow codes: 71-77, 85-86
  if ((wmoCode >= 71 && wmoCode <= 77) || wmoCode === 85 || wmoCode === 86) {
    return 'salju';
  }
  // WMO rain / drizzle / thunderstorm codes: 51-67, 80-82, 95-99
  if (
    (wmoCode >= 51 && wmoCode <= 67) ||
    (wmoCode >= 80 && wmoCode <= 82) ||
    wmoCode >= 95
  ) {
    return 'hujan';
  }
  // Late autumn still shows falling leaves & petals on clear/cloudy days
  const month = now.getMonth() + 1;
  const day = now.getDate();
  if (month === 11 && day >= 15) {
    return 'gugur_akhir';
  }
  return 'cerah';
}

export function weatherDisplayLabel(w: GardenSeasonWeather): string {
  switch (w) {
    case 'salju':
      return '❄️ Musim Salju';
    case 'gugur_akhir':
      return '🍂 Akhir Musim Gugur';
    case 'hujan':
      return '🌧️ Musim Hujan';
    case 'cerah':
    default:
      return '☀️ Cerah';
  }
}

export function getFlowerSpec(kind: FlowerKind): FlowerSpec {
  return FLOWER_CATALOG.find((f) => f.id === kind) || FLOWER_CATALOG[0];
}
