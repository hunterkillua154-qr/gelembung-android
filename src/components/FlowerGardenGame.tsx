import React, { useEffect, useMemo, useState } from 'react';
import {
  CloudRain,
  Droplets,
  Flower2,
  Heart,
  Leaf,
  Moon,
  ScrollText,
  Snowflake,
  Sparkles,
  Sun,
  Trees,
  Trophy,
  X,
} from 'lucide-react';
import {
  DAILY_WATER_QUOTA,
  FLOWER_CATALOG,
  FlowerGardenState,
  FlowerKind,
  GardenSeasonWeather,
  LANTERN_COLORS,
  LanternWishEntry,
  MAX_GARDEN_SLOTS,
  MAX_GROWTH_STAGE,
  PlantedGardenFlower,
  getCurrentLanternCycleInfo,
  getFallbackSeasonWeather,
  getFlowerSpec,
  getLanternPlacedMonthKey,
  getLocalDateKey,
  getLocalMonthKey,
  getRealtimeTimePhase,
  loadGardenState,
  mapWmoCodeToGardenWeather,
  normalizeGardenForToday,
  saveGardenState,
  weatherDisplayLabel,
} from '../utils/flowerGarden';
import { PartnerId } from '../types/appTypes';
import { playGameTap, playGameWin, playLadderClimb } from '../utils/soundEffects';

interface FlowerGardenGameProps {
  activePartner: PartnerId;
  diraName: string;
  rakaName: string;
  myName: string;
  partnerName: string;
  lat: number;
  lon: number;
  syncedGardenState?: FlowerGardenState | null;
  onSyncGardenState?: (next: FlowerGardenState) => void;
}

function getStageLabel(stage: number): string {
  if (stage <= 0) return 'Benih Cinta di Tanah';
  if (stage <= 4) return 'Tunas Muda Segar';
  if (stage <= 9) return 'Batang Mulai Tumbuh';
  if (stage <= 14) return 'Batang & Daun Rimbun';
  if (stage < MAX_GROWTH_STAGE) return 'Kuncup Siap Mekar';
  return 'Mekar Sempurna 🌸';
}

// 14 graceful curved positions in SVG viewBox 0 0 640 360
const GARDEN_PLOT_COORDS: Array<{ x: number; y: number; scale: number }> = [
  { x: 78, y: 244, scale: 0.78 },
  { x: 152, y: 236, scale: 0.8 },
  { x: 228, y: 232, scale: 0.82 },
  { x: 318, y: 230, scale: 0.82 },
  { x: 408, y: 232, scale: 0.82 },
  { x: 486, y: 236, scale: 0.8 },
  { x: 562, y: 244, scale: 0.78 },
  { x: 96, y: 312, scale: 0.92 },
  { x: 174, y: 306, scale: 0.94 },
  { x: 254, y: 304, scale: 0.95 },
  { x: 386, y: 304, scale: 0.95 },
  { x: 466, y: 306, scale: 0.94 },
  { x: 544, y: 312, scale: 0.92 },
  { x: 320, y: 322, scale: 0.98 },
];

const LANTERN_HANG_X = [105, 190, 275, 365, 450, 535];

// Cute non-pixel botanical bloom illustration used in both Pot and Ruang Taman
const CuteBloomHead: React.FC<{ kind: FlowerKind; cx: number; cy: number; scale?: number }> = ({
  kind,
  cx,
  cy,
  scale = 1,
}) => {
  const spec = getFlowerSpec(kind);
  return (
    <g transform={`translate(${cx}, ${cy}) scale(${scale})`}>
      {kind === 'mawar' && (
        <g>
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <ellipse
              key={deg}
              cx={Math.cos((deg * Math.PI) / 180) * 14}
              cy={Math.sin((deg * Math.PI) / 180) * 12}
              rx={14}
              ry={12}
              fill={spec.petalPrimary}
              stroke="#B2354D"
              strokeWidth={1.1}
            />
          ))}
          {[30, 102, 174, 246, 318].map((deg) => (
            <ellipse
              key={deg}
              cx={Math.cos((deg * Math.PI) / 180) * 7}
              cy={Math.sin((deg * Math.PI) / 180) * 6}
              rx={9.5}
              ry={8}
              fill={spec.petalSecondary}
            />
          ))}
          <circle cx={0} cy={0} r={7} fill={spec.centerColor} />
          <path
            d="M -3 -1 Q 0 -5 3 -1 Q 1 3 -2 2"
            fill="none"
            stroke="#FFE3EA"
            strokeWidth={1.5}
            strokeLinecap="round"
          />
        </g>
      )}

      {kind === 'tulip' && (
        <g>
          <path
            d="M -17 -4 C -20 -20 -8 -28 -2 -16 C 0 -29 0 -29 2 -16 C 8 -28 20 -20 17 -4 C 15 11 -15 11 -17 -4 Z"
            fill={spec.petalPrimary}
            stroke="#CC584B"
            strokeWidth={1.2}
          />
          <path
            d="M -9 -3 C -9 -19 9 -19 9 -3 C 8 9 -8 9 -9 -3 Z"
            fill={spec.petalSecondary}
          />
          <ellipse cx={-5} cy={-8} rx={2.4} ry={5} fill="#FFF2E8" opacity={0.55} />
        </g>
      )}

      {kind === 'matahari' && (
        <g>
          {Array.from({ length: 12 }).map((_, i) => {
            const deg = i * 30;
            return (
              <ellipse
                key={deg}
                cx={0}
                cy={-19}
                rx={5.2}
                ry={11}
                fill={i % 2 === 0 ? spec.petalPrimary : spec.petalSecondary}
                stroke="#D48B1B"
                strokeWidth={0.8}
                transform={`rotate(${deg})`}
              />
            );
          })}
          <circle cx={0} cy={0} r={12} fill={spec.centerColor} stroke="#4C2E1A" strokeWidth={1.2} />
          <circle cx={-3.5} cy={-3} r={1.8} fill="#FFF4DC" opacity={0.85} />
          <circle cx={3.5} cy={-3} r={1.8} fill="#FFF4DC" opacity={0.85} />
          <path d="M -3.5 3 Q 0 6.5 3.5 3" fill="none" stroke="#FFE2B0" strokeWidth={1.5} strokeLinecap="round" />
        </g>
      )}

      {kind === 'lili' && (
        <g>
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <path
              key={deg}
              d="M 0 0 C -7 -10 -7 -24 0 -28 C 7 -24 7 -10 0 0 Z"
              fill={deg % 120 === 0 ? spec.petalPrimary : spec.petalSecondary}
              stroke="#D8B3AE"
              strokeWidth={1}
              transform={`rotate(${deg})`}
            />
          ))}
          <circle cx={0} cy={0} r={5.5} fill={spec.centerColor} />
          {[0, 72, 144, 216, 288].map((deg) => (
            <circle
              key={deg}
              cx={Math.cos((deg * Math.PI) / 180) * 8}
              cy={Math.sin((deg * Math.PI) / 180) * 8}
              r={1.7}
              fill="#B36B16"
            />
          ))}
        </g>
      )}

      {kind === 'anggrek' && (
        <g>
          <ellipse cx={0} cy={-16} rx={8} ry={13} fill={spec.petalPrimary} stroke="#8D4AB8" strokeWidth={1} />
          <ellipse cx={-16} cy={-2} rx={13} ry={8.5} fill={spec.petalSecondary} stroke="#8D4AB8" strokeWidth={1} />
          <ellipse cx={16} cy={-2} rx={13} ry={8.5} fill={spec.petalSecondary} stroke="#8D4AB8" strokeWidth={1} />
          <ellipse cx={-9} cy={12} rx={8} ry={10} fill={spec.petalPrimary} stroke="#8D4AB8" strokeWidth={1} />
          <ellipse cx={9} cy={12} rx={8} ry={10} fill={spec.petalPrimary} stroke="#8D4AB8" strokeWidth={1} />
          <ellipse cx={0} cy={4} rx={8.5} ry={7.5} fill={spec.centerColor} />
          <circle cx={0} cy={1} r={3.2} fill="#FFE27A" />
        </g>
      )}

      {kind === 'anyelir' && (
        <g>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <circle
              key={deg}
              cx={Math.cos((deg * Math.PI) / 180) * 12}
              cy={Math.sin((deg * Math.PI) / 180) * 10}
              r={9.5}
              fill={spec.petalPrimary}
              stroke="#C94B72"
              strokeWidth={1}
            />
          ))}
          {[22, 82, 142, 202, 262, 322].map((deg) => (
            <circle
              key={deg}
              cx={Math.cos((deg * Math.PI) / 180) * 6.5}
              cy={Math.sin((deg * Math.PI) / 180) * 6}
              r={6.5}
              fill={spec.petalSecondary}
            />
          ))}
          <circle cx={0} cy={0} r={5} fill={spec.centerColor} />
        </g>
      )}

      {kind === 'aster' && (
        <g>
          {Array.from({ length: 14 }).map((_, i) => {
            const deg = (i * 360) / 14;
            return (
              <ellipse
                key={deg}
                cx={0}
                cy={-16}
                rx={4.2}
                ry={10}
                fill={i % 2 === 0 ? spec.petalPrimary : spec.petalSecondary}
                stroke="#5F76D4"
                strokeWidth={0.75}
                transform={`rotate(${deg})`}
              />
            );
          })}
          <circle cx={0} cy={0} r={8} fill={spec.centerColor} stroke="#D49A1F" strokeWidth={1.1} />
          <circle cx={-2.5} cy={-2} r={1.6} fill="#FFFDF4" />
        </g>
      )}
    </g>
  );
};

const CutePotFlowerSvg: React.FC<{
  kind: FlowerKind;
  stage: number;
  waterBurst: number;
}> = ({ kind, stage, waterBurst }) => {
  const spec = getFlowerSpec(kind);
  return (
    <div className="relative flex items-center justify-center">
      <svg
        viewBox="0 0 220 230"
        className="w-48 h-48 sm:w-56 sm:h-56 drop-shadow-sm select-none"
        aria-label={`Pot ${spec.name} tahap ${stage}`}
      >
        <defs>
          <radialGradient id="potGlow" cx="50%" cy="40%" r="55%">
            <stop offset="0%" stopColor={spec.petalSecondary} stopOpacity="0.45" />
            <stop offset="100%" stopColor={spec.petalSecondary} stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx={110} cy={88} r={74} fill="url(#potGlow)" />

        {/* Plant above soil */}
        <g className={stage > 0 ? 'animate-plant-sway' : ''}>
          {stage === 0 && (
            <g>
              <ellipse cx={110} cy={147} rx={8} ry={5.5} fill="#8D5D3B" />
              <ellipse cx={108} cy={145.5} rx={3} ry={1.8} fill="#B7855E" />
              <circle cx={125} cy={135} r={2.2} fill="#F5C451" opacity={0.8} />
            </g>
          )}

          {stage >= 1 && (() => {
            const stemProg = Math.min(1, stage / 12);
            const tipY = 132 - stemProg * 58;
            const ctrlX = 110 - stemProg * 5;
            const ctrlY = (150 + tipY) / 2;
            return (
              <path
                d={`M 110 150 Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} 110 ${tipY.toFixed(1)}`}
                fill="none"
                stroke="#3B875B"
                strokeWidth={4.5 + stemProg * 2}
                strokeLinecap="round"
              />
            );
          })()}

          {stage >= 2 && (
            <g>
              <path d="M 109 131 Q 87 120 84 134 Q 95 142 109 134 Z" fill="#5CB176" stroke="#2F6F4F" strokeWidth={1.2} />
              <path d="M 111 126 Q 134 115 137 129 Q 125 137 111 129 Z" fill="#77C98F" stroke="#2F6F4F" strokeWidth={1.2} />
            </g>
          )}

          {stage >= 7 && (
            <g>
              <path d="M 109 108 Q 84 95 82 110 Q 95 118 109 110 Z" fill="#6EC287" stroke="#2F6F4F" strokeWidth={1.2} />
              <path d="M 111 103 Q 136 90 138 105 Q 125 114 111 106 Z" fill="#4FA36B" stroke="#2F6F4F" strokeWidth={1.2} />
            </g>
          )}

          {stage >= 13 && stage < MAX_GROWTH_STAGE && (() => {
            const budScale = 0.72 + ((stage - 13) / (MAX_GROWTH_STAGE - 13)) * 0.36;
            return (
              <g transform={`translate(110, 74) scale(${budScale.toFixed(2)})`}>
                <ellipse cx={0} cy={-6} rx={11} ry={14} fill={spec.petalPrimary} stroke="#2F6F4F" strokeWidth={1.2} />
                <path d="M -9 4 Q 0 11 9 4 Q 0 14 -9 4 Z" fill="#3B875B" />
                <ellipse cx={-3} cy={-9} rx={3} ry={5} fill={spec.petalSecondary} opacity={0.75} />
              </g>
            );
          })()}

          {stage >= MAX_GROWTH_STAGE && (
            <g>
              <CuteBloomHead kind={kind} cx={110} cy={66} scale={1.18} />
              <circle cx={68} cy={46} r={3} fill="#FFE082" />
              <circle cx={154} cy={52} r={2.5} fill="#FFE082" />
              <circle cx={146} cy={30} r={2} fill="#F9B4C4" />
            </g>
          )}
        </g>

        {/* Soil & Cute Pastel Ceramic Pot */}
        <ellipse cx={110} cy={150} rx={44} ry={9} fill="#6E4E37" />
        <path
          d="M 66 150 L 154 150 L 143 206 Q 141 214 132 214 L 88 214 Q 79 214 77 206 Z"
          fill={spec.potTint}
          stroke="#B58E7A"
          strokeWidth={2}
        />
        <rect
          x={60}
          y={144}
          width={100}
          height={15}
          rx={7.5}
          fill="#FFF4E4"
          stroke="#B58E7A"
          strokeWidth={2}
        />
        {/* Cute kawaii heart emblem on pot */}
        <path
          d="M 110 190 C 102 183 99 177 104 173 C 107 170.5 110 173.5 110 175.5 C 110 173.5 113 170.5 116 173 C 121 177 118 183 110 190 Z"
          fill="#E56B84"
        />
      </svg>

      {waterBurst > 0 && (
        <div key={waterBurst} className="pointer-events-none absolute inset-0 overflow-hidden">
          {[32, 46, 56, 66, 40].map((leftPct, idx) => (
            <span
              key={idx}
              style={{
                left: `${leftPct}%`,
                top: '14%',
                animationDelay: `${idx * 75}ms`,
                animationDuration: '850ms',
              }}
              className="animate-water-drop absolute text-base select-none"
            >
              💧
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

export const FlowerGardenGame: React.FC<FlowerGardenGameProps> = ({
  activePartner,
  diraName,
  rakaName,
  myName,
  partnerName,
  lat,
  lon,
  syncedGardenState,
  onSyncGardenState,
}) => {
  const [garden, setGarden] = useState<FlowerGardenState>(() => loadGardenState(new Date()));
  const [waterActorId, setWaterActorId] = useState<PartnerId>(activePartner);
  const [viewRoom, setViewRoom] = useState<'pot' | 'taman'>('pot');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [liveWeather, setLiveWeather] = useState<GardenSeasonWeather | null>(null);
  const [waterBurst, setWaterBurst] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  // Selected flower inspect chip in Ruang Taman
  const [selectedPlanted, setSelectedPlanted] = useState<PlantedGardenFlower | null>(null);

  // Lampion wish paper modal (create or inspect)
  const [lanternModalMode, setLanternModalMode] = useState<'write' | 'view' | null>(null);
  const [activeLanternSlot, setActiveLanternSlot] = useState<number>(0);
  const [viewingLantern, setViewingLantern] = useState<LanternWishEntry | null>(null);
  const [monthlyWishDraft, setMonthlyWishDraft] = useState('');
  const [yearlyWishDraft, setYearlyWishDraft] = useState('');

  useEffect(() => {
    setWaterActorId(activePartner);
  }, [activePartner]);

  const commitGarden = (next: FlowerGardenState) => {
    const stamped: FlowerGardenState = { ...next, updatedAt: Date.now() };
    saveGardenState(stamped);
    setGarden(stamped);
    onSyncGardenState?.(stamped);
  };

  useEffect(() => {
    if (!syncedGardenState) return;
    setGarden((prev) => {
      if ((syncedGardenState.updatedAt ?? 0) < (prev.updatedAt ?? 0)) return prev;
      const norm = normalizeGardenForToday(syncedGardenState, new Date());
      saveGardenState(norm);
      return norm;
    });
  }, [syncedGardenState]);

  // Keep synced when other games award bonus water
  useEffect(() => {
    const syncState = (ev?: Event) => {
      const custom = ev as CustomEvent<FlowerGardenState> | undefined;
      if (custom?.detail) {
        setGarden(normalizeGardenForToday(custom.detail, new Date()));
      } else {
        setGarden(loadGardenState(new Date()));
      }
    };
    const onStorage = () => syncState();
    window.addEventListener('tumbuh-garden-updated', syncState);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('tumbuh-garden-updated', syncState);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  // Real-time clock & automatic midnight reset check (every 15 seconds)
  useEffect(() => {
    const t = window.setInterval(() => {
      const d = new Date();
      setNowMs(d.getTime());
      setGarden((prev) => {
        const norm = normalizeGardenForToday(prev, d);
        if (norm !== prev) saveGardenState(norm);
        return norm;
      });
    }, 15_000);
    return () => window.clearInterval(t);
  }, []);

  // Optional lightweight real-time weather check (runs only when inside Ruang Taman; falls back smoothly offline)
  useEffect(() => {
    if (viewRoom !== 'taman') return;
    let cancelled = false;
    const ctrl = new AbortController();
    fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&current_weather=true`,
      { signal: ctrl.signal }
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { current_weather?: { weathercode?: number } } | null) => {
        if (!cancelled && typeof data?.current_weather?.weathercode === 'number') {
          setLiveWeather(mapWmoCodeToGardenWeather(data.current_weather.weathercode, new Date()));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      ctrl.abort();
    };
  }, [lat, lon, viewRoom]);

  const nowDate = useMemo(() => new Date(nowMs), [nowMs]);
  const timeInfo = useMemo(() => getRealtimeTimePhase(nowDate), [nowDate]);
  const weather = useMemo(
    () => (viewRoom === 'taman' ? liveWeather ?? getFallbackSeasonWeather(nowDate) : 'cerah'),
    [liveWeather, nowDate, viewRoom]
  );
  const cycleInfo = useMemo(() => getCurrentLanternCycleInfo(nowDate), [nowDate]);

  const activeSpec = getFlowerSpec(garden.activeKind);
  const actorName = waterActorId === 'dira' ? diraName : rakaName;
  const actorDailyLeft = waterActorId === 'dira' ? garden.diraDailyWater : garden.rakaDailyWater;
  const totalDailyLeft = garden.diraDailyWater + garden.rakaDailyWater;
  const totalWaterAvailable = actorDailyLeft + garden.bonusWater;
  const isGardenFull = garden.gardenFlowers.length >= MAX_GARDEN_SLOTS;

  const currentMonthKey = getLocalMonthKey(nowDate);
  const placedLanternSlots = new Set(garden.lanterns.map((l) => l.slotIndex));
  const currentHalfSlot = cycleInfo.slotInHalf;
  const alreadyPlacedThisMonth = garden.lanterns.some(
    (l) => l.slotIndex === currentHalfSlot || getLanternPlacedMonthKey(l) === currentMonthKey
  );
  const halfShortMonths =
    cycleInfo.half === 1
      ? ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun']
      : ['Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const yearKey = String(cycleInfo.year);
  const needsYearlyWishPaper = cycleInfo.isNewYearMonth && !garden.yearlyWishes[yearKey];

  const handleWaterFlower = () => {
    if (garden.growthStage >= MAX_GROWTH_STAGE) {
      setNotice('Bungamu sudah mekar penuh! Tekan "Taruh Bunga ke Ruang Taman 🌸" ya.');
      return;
    }
    if (totalWaterAvailable <= 0) {
      setNotice(
        `Jatah air ${actorName} (4/hari) & bonus habis! Minta pasanganmu menyiram, tunggu reset 00:00, atau menangkan game 💧`
      );
      return;
    }

    playLadderClimb();
    setWaterBurst((b) => b + 1);

    const nextStage = Math.min(MAX_GROWTH_STAGE, garden.growthStage + 1);
    const useDaily = actorDailyLeft > 0;
    const nextDira =
      useDaily && waterActorId === 'dira'
        ? Math.max(0, garden.diraDailyWater - 1)
        : garden.diraDailyWater;
    const nextRaka =
      useDaily && waterActorId === 'raka'
        ? Math.max(0, garden.rakaDailyWater - 1)
        : garden.rakaDailyWater;
    const next: FlowerGardenState = {
      ...garden,
      growthStage: nextStage,
      diraDailyWater: nextDira,
      rakaDailyWater: nextRaka,
      dailyWaterLeft: nextDira + nextRaka,
      bonusWater: useDaily ? garden.bonusWater : Math.max(0, garden.bonusWater - 1),
      wateredByLog: [...garden.wateredByLog, actorName].slice(-8),
    };
    commitGarden(next);

    if (nextStage === MAX_GROWTH_STAGE) {
      playGameWin();
      setNotice(`✨ ${activeSpec.name} mekar sempurna (20/20)! Siap ditaruh ke Ruang Taman.`);
    } else {
      setNotice(
        `💧 Disiram ${actorName}! ${activeSpec.name} bertumbuh ke tahap ${nextStage}/${MAX_GROWTH_STAGE}.`
      );
    }
  };

  const handleMoveToGarden = () => {
    if (garden.growthStage < MAX_GROWTH_STAGE) return;
    if (isGardenFull) {
      setNotice('Taman sudah penuh (14/14 bunga)! Buka Ruang Taman untuk melihat hasil penuhnya 🌸');
      return;
    }

    playGameWin();
    const nextSlot = garden.gardenFlowers.length;
    const newPlanted: PlantedGardenFlower = {
      id: `gf-${Date.now()}`,
      kind: garden.activeKind,
      slotIndex: nextSlot,
      plantedAt: new Date().toISOString(),
      grownBy: `${myName} & ${partnerName}`,
    };
    const nextGardenList = [...garden.gardenFlowers, newPlanted];

    // Suggest next flower type in rotation
    const curIdx = FLOWER_CATALOG.findIndex((f) => f.id === garden.activeKind);
    const nextKind = FLOWER_CATALOG[(curIdx + 1) % FLOWER_CATALOG.length].id;

    const next: FlowerGardenState = {
      ...garden,
      activeKind: nextKind,
      growthStage: 0,
      wateredByLog: [],
      gardenFlowers: nextGardenList,
    };
    commitGarden(next);
    setSelectedPlanted(newPlanted);
    setViewRoom('taman');
    setNotice(
      nextGardenList.length >= MAX_GARDEN_SLOTS
        ? `🎉 Selamat! Taman bunga kalian penuh ${MAX_GARDEN_SLOTS}/${MAX_GARDEN_SLOTS} bunga mekar!`
        : `🌸 ${activeSpec.name} berhasil ditaruh di Taman! Pilih/tumbuhkan ${getFlowerSpec(nextKind).name} selanjutnya.`
    );
  };

  const handleSelectFlowerSpecies = (kind: FlowerKind) => {
    if (garden.activeKind === kind) return;
    if (garden.growthStage > 0) {
      setNotice('Selesaikan menyiram bunga yang sedang tumbuh dulu sebelum ganti jenis baru ya 🌱');
      return;
    }
    playGameTap();
    const next: FlowerGardenState = { ...garden, activeKind: kind };
    commitGarden(next);
  };

  const handleOpenPlaceLantern = (slotIdx: number) => {
    if (placedLanternSlots.has(slotIdx)) {
      const found = garden.lanterns.find((l) => l.slotIndex === slotIdx) || null;
      setViewingLantern(found);
      setLanternModalMode('view');
      return;
    }
    if (alreadyPlacedThisMonth) {
      setNotice(`Lampion bulan ${cycleInfo.monthName} sudah terpasang (1 bulan 1 kali) 🏮`);
      return;
    }
    if (slotIdx < currentHalfSlot) {
      setNotice(
        `Lampion bulan ${halfShortMonths[slotIdx]} sudah terlewat (1 bulan 1 kali). Ketuk ${halfShortMonths[currentHalfSlot]} untuk bulan ini 🔒`
      );
      return;
    }
    if (slotIdx > currentHalfSlot) {
      setNotice(
        `Lampion bulan ${halfShortMonths[slotIdx]} terbuka otomatis saat masuk bulan tersebut (1 bulan 1 kali) 🔒`
      );
      return;
    }
    playGameTap();
    setActiveLanternSlot(slotIdx);
    setMonthlyWishDraft('');
    setYearlyWishDraft(garden.yearlyWishes[yearKey] || '');
    setLanternModalMode('write');
  };

  const handleConfirmPlaceLantern = (e: React.FormEvent) => {
    e.preventDefault();
    if (!monthlyWishDraft.trim()) return;
    if (needsYearlyWishPaper && !yearlyWishDraft.trim()) return;
    if (
      alreadyPlacedThisMonth ||
      activeLanternSlot !== currentHalfSlot ||
      garden.lanterns.length >= 6 ||
      placedLanternSlots.has(activeLanternSlot)
    ) {
      setNotice(`Lampion bulan ${cycleInfo.monthName} sudah terpasang (1 bulan 1 kali) 🏮`);
      setLanternModalMode(null);
      return;
    }

    playGameWin();
    const monthNames = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
    ];
    const nowMonthIdx = nowDate.getMonth();
    const newEntry: LanternWishEntry = {
      slotIndex: activeLanternSlot,
      monthNumber: nowMonthIdx + 1,
      monthLabel: `${monthNames[nowMonthIdx]} ${cycleInfo.year}`,
      colorHex: LANTERN_COLORS[activeLanternSlot % LANTERN_COLORS.length],
      wishText: monthlyWishDraft.trim(),
      placedAt: getLocalDateKey(nowDate),
      placedBy: `${myName} & ${partnerName}`,
    };

    const nextYearly = { ...garden.yearlyWishes };
    if (yearlyWishDraft.trim() && (cycleInfo.isNewYearMonth || !nextYearly[yearKey])) {
      nextYearly[yearKey] = yearlyWishDraft.trim();
    }

    const next: FlowerGardenState = {
      ...garden,
      lanterns: [...garden.lanterns.filter((l) => l.slotIndex !== activeLanternSlot), newEntry].sort(
        (a, b) => a.slotIndex - b.slotIndex
      ),
      yearlyWishes: nextYearly,
    };
    commitGarden(next);
    setLanternModalMode(null);
    setViewingLantern(newEntry);
    setNotice(`🏮 Lampion ${newEntry.monthLabel} & surat permohonan terpasang di Ruang Taman!`);
  };

  const handleResetFullGarden = () => {
    if (!isGardenFull) return;
    playGameTap();
    const next: FlowerGardenState = {
      ...garden,
      gardenFlowers: [],
      completedGardens: garden.completedGardens + 1,
    };
    commitGarden(next);
    setSelectedPlanted(null);
    setNotice('🌱 Taman siap ditanami babak baru bersama! Lampion & surat tetap terjaga.');
  };

  // Dynamic sky & lawn colors by real-time hour
  const skyPalette = useMemo(() => {
    if (timeInfo.phase === 'malam') {
      return { top: '#18223E', bottom: '#2B3A66', hillBack: '#213D34', hillFront: '#284C3E', grass: '#2F5C48' };
    }
    if (timeInfo.phase === 'senja') {
      return { top: '#EE9B82', bottom: '#FAD9A6', hillBack: '#6E9A74', hillFront: '#7EAD7C', grass: '#8DC083' };
    }
    if (timeInfo.phase === 'pagi') {
      return { top: '#9AD4EE', bottom: '#E9F6E8', hillBack: '#8AC592', hillFront: '#9ED69E', grass: '#AEDFA7' };
    }
    return { top: '#87CEEB', bottom: '#DFF4F6', hillBack: '#7DC085', hillFront: '#93D08E', grass: '#A4DA98' };
  }, [timeInfo.phase]);

  return (
    <section className="rounded-3xl bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#E5DCC8] dark:border-[#2E3D34] p-4 sm:p-6 space-y-5 shadow-sm">
      {/* Top Header & Navigation between Pot & Ruang Taman */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-xl font-semibold flex items-center gap-2 text-[#1E3328] dark:text-[#F2EDE4]">
            <Flower2 className="h-5 w-5 text-[#D97C8F]" />
            Tumbuh Bunga &amp; Ruang Taman Berdua
          </h3>
          <p className="text-xs text-[#5C7365] dark:text-[#A9BEB1] mt-0.5">
            {viewRoom === 'taman'
              ? 'Suasana Ruang Taman mengikuti siang/malam & musim nyata saat ini.'
              : 'Rawat & siram 7 jenis bunga bersama pasangan, lalu tanam ke Ruang Taman.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            playGameTap();
            setViewRoom((v) => (v === 'pot' ? 'taman' : 'pot'));
          }}
          className="relative min-h-[44px] inline-flex items-center gap-2 rounded-2xl bg-[#2F6F4F] hover:bg-[#25593F] dark:bg-[#8FC4A3] dark:text-[#141C17] text-white px-4 py-2 text-xs font-semibold shadow-sm cursor-pointer transition-colors"
        >
          <Trees className="h-4 w-4" />
          {viewRoom === 'pot'
            ? `🏡 Masuk Ruang Taman (${garden.gardenFlowers.length}/${MAX_GARDEN_SLOTS})`
            : '🪴 Kembali Tumbuh Bunga'}
          {viewRoom === 'pot' && !alreadyPlacedThisMonth && (
            <span className="h-2.5 w-2.5 rounded-full bg-[#F7B733] ring-2 ring-white" title="Lampion bulan ini siap dipasang!" />
          )}
        </button>
      </div>

      {/* Water Supply Strip & Partner Quota Selector */}
      <div className="rounded-2xl bg-[#FAF3E3] dark:bg-[#26332B] border border-[#E7DCC4] dark:border-[#34463B] px-4 py-3 text-xs space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#2B709E] dark:text-[#89CFF0]">
              <Droplets className="h-4 w-4" />
              Sedia Harian: {totalDailyLeft}/{DAILY_WATER_QUOTA * 2} (4+4)
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#B46A28] dark:text-[#F6C87A]">
              <Trophy className="h-4 w-4" />
              Bonus Game: +{garden.bonusWater} Air
            </span>
          </div>
          <span className="font-mono-tabular font-semibold text-[#2F6F4F] dark:text-[#A8D5BA]">
            Siap ({actorName}): {totalWaterAvailable} 💧
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-medium text-[#5C7365] dark:text-[#A9BEB1]">
            Yang nyiram sekarang:
          </span>
          {(
            [
              { id: 'dira' as PartnerId, label: diraName, left: garden.diraDailyWater },
              { id: 'raka' as PartnerId, label: rakaName, left: garden.rakaDailyWater },
            ]
          ).map((chip) => {
            const active = waterActorId === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => {
                  playGameTap();
                  setWaterActorId(chip.id);
                }}
                className={`rounded-xl px-3 py-1.5 text-[11px] font-semibold border cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#D97C8F] text-white border-[#D97C8F]'
                    : 'bg-[#FFFDF7] dark:bg-[#1D2721] text-[#1E3328] dark:text-[#E8EFE9] border-[#DFD5BE] dark:border-[#34463B]'
                }`}
              >
                {chip.label} ({chip.left}/{DAILY_WATER_QUOTA})
              </button>
            );
          })}
        </div>
      </div>

      {notice && (
        <div className="rounded-2xl bg-[#E8F4EC] dark:bg-[#22362B] border border-[#BFE0CA] dark:border-[#385745] px-4 py-2.5 text-xs text-[#1E3328] dark:text-[#E8EFE9] flex items-center justify-between gap-2">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="opacity-70 hover:opacity-100 cursor-pointer">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* VIEW 1: POT GROWING WORKSPACE */}
      {viewRoom === 'pot' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Cute Flower Pot Canvas */}
          <div className="lg:col-span-6 rounded-3xl bg-gradient-to-b from-[#FDF6E8] to-[#F4EBD7] dark:from-[#232F28] dark:to-[#19221D] border border-[#E5DCC8] dark:border-[#314137] p-5 flex flex-col items-center text-center space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#B8576C]">
              <Heart className="h-3.5 w-3.5 fill-current" />
              <span>Sedang Menumbuhkan: {activeSpec.name}</span>
            </div>
            <p className="text-[11px] text-[#5C7365] dark:text-[#A9BEB1] italic">
              “{activeSpec.meaning}”
            </p>

            <CutePotFlowerSvg
              kind={garden.activeKind}
              stage={garden.growthStage}
              waterBurst={waterBurst}
            />

            <div className="w-full max-w-xs space-y-1.5">
              <div className="flex justify-between text-[11px] font-medium text-[#5C7365] dark:text-[#A9BEB1]">
                <span>{getStageLabel(garden.growthStage)}</span>
                <span className="font-mono-tabular">
                  {garden.growthStage}/{MAX_GROWTH_STAGE}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-[#E5DCC8] dark:bg-[#2F3E35] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#5EB87A] to-[#E86F92] transition-all duration-500"
                  style={{ width: `${Math.max(5, (garden.growthStage / MAX_GROWTH_STAGE) * 100)}%` }}
                />
              </div>
            </div>

            <div className="w-full max-w-xs pt-1 flex flex-col gap-2">
              {garden.growthStage < MAX_GROWTH_STAGE ? (
                <button
                  type="button"
                  onClick={handleWaterFlower}
                  className="min-h-[46px] w-full rounded-2xl bg-[#3D91C7] hover:bg-[#317CAC] text-white font-semibold text-sm shadow-sm cursor-pointer inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Droplets className="h-4 w-4" />
                  Siram Bunga Berdua (-1 Air)
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleMoveToGarden}
                  className="min-h-[46px] w-full rounded-2xl bg-[#D97C8F] hover:bg-[#C6687C] text-white font-semibold text-sm shadow-sm cursor-pointer inline-flex items-center justify-center gap-2 transition-colors animate-pulse"
                >
                  <Sparkles className="h-4 w-4" />
                  Taruh Bunga ke Ruang Taman 🌸
                </button>
              )}

              <p className="text-[11px] text-[#5C7365] dark:text-[#A9BEB1]">
                Air harian otomatis terisi ulang jam 00:00 · Menang Catur, XO, Ular Tangga, Monopoli, atau Ludo memberi air tambahan!
              </p>
            </div>
          </div>

          {/* Right: 7 Aesthetic Flowers Collection Selector */}
          <div className="lg:col-span-6 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-display text-base font-semibold">Koleksi 7 Jenis Bunga Berdua</h4>
              <span className="text-xs text-[#5C7365] dark:text-[#A9BEB1]">
                Tertanam: {garden.gardenFlowers.length}/{MAX_GARDEN_SLOTS}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {FLOWER_CATALOG.map((spec) => {
                const countInGarden = garden.gardenFlowers.filter((f) => f.kind === spec.id).length;
                const isSelected = garden.activeKind === spec.id;
                return (
                  <button
                    key={spec.id}
                    type="button"
                    onClick={() => handleSelectFlowerSpecies(spec.id)}
                    className={`rounded-2xl p-3 border text-left flex items-center gap-3 transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#FBF0F3] dark:bg-[#2F2329] border-[#D97C8F] ring-1 ring-[#D97C8F]/50'
                        : 'bg-[#FAF3E3] dark:bg-[#26332B] border-[#E5DCC8] dark:border-[#34463B] hover:border-[#2F6F4F]'
                    }`}
                  >
                    <div className="h-12 w-12 rounded-xl bg-white/80 dark:bg-[#19221D] border border-[#E5DCC8] dark:border-[#34463B] flex items-center justify-center shrink-0">
                      <svg viewBox="-30 -30 60 60" className="w-10 h-10">
                        <CuteBloomHead kind={spec.id} cx={0} cy={2} scale={0.78} />
                      </svg>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-semibold text-xs text-[#1E3328] dark:text-[#F2EDE4] truncate">
                          {spec.name}
                        </span>
                        {countInGarden > 0 && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-[#2F6F4F]/15 text-[#2F6F4F] dark:text-[#A8D5BA] shrink-0">
                            {countInGarden} di taman
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#5C7365] dark:text-[#A9BEB1] truncate mt-0.5">
                        {spec.meaning}
                      </p>
                      {isSelected && (
                        <p className="text-[10px] font-semibold text-[#B8576C] mt-0.5">
                          ● Aktif di Pot ({garden.growthStage}/{MAX_GROWTH_STAGE})
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: RUANG TAMAN BUNGA (FULL SCENIC ROOM) */}
      {viewRoom === 'taman' && (
        <div className="space-y-4">
          {/* Real-time status & Lampion pergola controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#FAF3E3] dark:bg-[#26332B] border border-[#DFD5BE] dark:border-[#34463B] px-3 py-1.5 font-medium">
                {timeInfo.isNight ? <Moon className="h-3.5 w-3.5 text-[#7D9BE8]" /> : <Sun className="h-3.5 w-3.5 text-[#E8A838]" />}
                {timeInfo.label} ({String(nowDate.getHours()).padStart(2, '0')}:
                {String(nowDate.getMinutes()).padStart(2, '0')})
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#FAF3E3] dark:bg-[#26332B] border border-[#DFD5BE] dark:border-[#34463B] px-3 py-1.5 font-medium">
                {weather === 'salju' && <Snowflake className="h-3.5 w-3.5 text-[#66B2FF]" />}
                {weather === 'hujan' && <CloudRain className="h-3.5 w-3.5 text-[#4B90C8]" />}
                {weather === 'gugur_akhir' && <Leaf className="h-3.5 w-3.5 text-[#E07A3F]" />}
                {weather === 'cerah' && <Sun className="h-3.5 w-3.5 text-[#F4B942]" />}
                {weatherDisplayLabel(weather)}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#FAF3E3] dark:bg-[#26332B] border border-[#DFD5BE] dark:border-[#34463B] px-3 py-1.5 font-medium">
                {timeInfo.lanternLit ? '🏮 Lampion Nyala Otomatis' : '🏮 Lampion Mati (Pagi–Siang)'}
              </span>
            </div>

            {!alreadyPlacedThisMonth && (
              <button
                type="button"
                onClick={() => handleOpenPlaceLantern(currentHalfSlot)}
                className="min-h-[38px] rounded-xl bg-[#E86F52] hover:bg-[#D55E42] text-white px-3.5 py-1.5 text-xs font-semibold shadow-sm cursor-pointer inline-flex items-center gap-1.5"
              >
                🏮 Pasang Lampion {cycleInfo.monthName} (Posisi {currentHalfSlot + 1}/6)
                {cycleInfo.isNewYearMonth && !garden.yearlyWishes[yearKey] ? ' + Permohonan 1 Tahun' : ''}
              </button>
            )}
          </div>

          {/* Aesthetic Scenic Garden SVG */}
          <div className="relative rounded-3xl overflow-hidden border-2 border-[#DFD5BE] dark:border-[#34463B] shadow-inner">
            <svg
              viewBox="0 0 640 360"
              className="w-full h-auto block select-none"
              role="img"
              aria-label="Ruang Taman Bunga Berdua"
            >
              <defs>
                <linearGradient id="gardenSkyGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={skyPalette.top} />
                  <stop offset="100%" stopColor={skyPalette.bottom} />
                </linearGradient>
                <radialGradient id="sunMoonGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={timeInfo.isNight ? '#FFF7D6' : '#FFF4B8'} stopOpacity="0.9" />
                  <stop offset="100%" stopColor={timeInfo.isNight ? '#FFF7D6' : '#FFE082'} stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Sky */}
              <rect x={0} y={0} width={640} height={240} fill="url(#gardenSkyGrad)" />

              {/* Stars & Crescent Moon at Night OR Sun & Clouds during Day */}
              {timeInfo.isNight ? (
                <g>
                  {[
                    [62, 42, 1.5], [148, 28, 1.2], [220, 56, 1.8], [305, 34, 1.4],
                    [390, 52, 1.6], [465, 29, 1.2], [585, 48, 1.7], [115, 84, 1.3], [512, 82, 1.5],
                  ].map(([sx, sy, sr], idx) => (
                    <circle key={idx} cx={sx} cy={sy} r={sr} fill="#FFF8DC" opacity={0.85} />
                  ))}
                  <circle cx={550} cy={62} r={34} fill="url(#sunMoonGlow)" opacity={0.35} />
                  <path
                    d="M 556 42 A 20 20 0 1 0 568 78 A 16 16 0 1 1 556 42 Z"
                    fill="#FFF4BD"
                  />
                </g>
              ) : (
                <g>
                  <circle cx={542} cy={62} r={42} fill="url(#sunMoonGlow)" opacity={0.55} />
                  <circle cx={542} cy={62} r={21} fill="#FFE27A" />
                  {/* Fluffy pastel clouds */}
                  <g fill="#FFFFFF" opacity={0.78}>
                    <ellipse cx={120} cy={58} rx={28} ry={12} />
                    <ellipse cx={136} cy={52} rx={18} ry={11} />
                    <ellipse cx={340} cy={46} rx={24} ry={10} />
                    <ellipse cx={354} cy={41} rx={15} ry={9} />
                  </g>
                </g>
              )}

              {/* Pergola Arch & 6 Monthly Lantern Slots */}
              <path
                d="M 54 114 Q 320 74 586 114"
                fill="none"
                stroke={timeInfo.isNight ? '#7E6452' : '#9B765B'}
                strokeWidth={4}
                strokeLinecap="round"
              />
              {LANTERN_HANG_X.map((hx, idx) => {
                const entry = garden.lanterns.find((l) => l.slotIndex === idx);
                const arcY = 94 + Math.pow((hx - 320) / 266, 2) * 20;
                const unlocked = !entry && !alreadyPlacedThisMonth && idx === currentHalfSlot;
                return (
                  <g
                    key={idx}
                    transform={`translate(${hx}, ${arcY})`}
                    onClick={() => handleOpenPlaceLantern(idx)}
                    className="cursor-pointer"
                  >
                    <line x1={0} y1={0} x2={0} y2={14} stroke="#8D6E63" strokeWidth={1.6} />
                    {entry ? (
                      <g className="animate-lantern-sway">
                        {timeInfo.lanternLit && (
                          <>
                            <circle cx={0} cy={27} r={27} fill="#FFE28A" opacity={timeInfo.isNight ? 0.24 : 0.16} />
                            <circle cx={0} cy={27} r={20} fill={entry.colorHex} opacity={timeInfo.isNight ? 0.36 : 0.24} />
                          </>
                        )}
                        <rect
                          x={-9}
                          y={14}
                          width={18}
                          height={24}
                          rx={8}
                          fill={entry.colorHex}
                          fillOpacity={timeInfo.lanternLit ? 1 : 0.5}
                          stroke={timeInfo.lanternLit ? '#6E3B2B' : '#7E6452'}
                          strokeWidth={1.1}
                        />
                        {timeInfo.lanternLit && (
                          <ellipse cx={0} cy={26} rx={4.5} ry={7.5} fill="#FFF6C4" opacity={0.82} />
                        )}
                        <line
                          x1={-8}
                          y1={21}
                          x2={8}
                          y2={21}
                          stroke={timeInfo.lanternLit ? '#FFE9BA' : '#EDE2D0'}
                          strokeWidth={0.9}
                          opacity={timeInfo.lanternLit ? 0.85 : 0.45}
                        />
                        <line
                          x1={-8}
                          y1={29}
                          x2={8}
                          y2={29}
                          stroke={timeInfo.lanternLit ? '#FFE9BA' : '#EDE2D0'}
                          strokeWidth={0.9}
                          opacity={timeInfo.lanternLit ? 0.85 : 0.45}
                        />
                        <rect x={-5} y={12} width={10} height={3} rx={1.5} fill="#5C3D2E" />
                        <rect x={-5} y={37} width={10} height={3} rx={1.5} fill="#5C3D2E" />
                        <line
                          x1={0}
                          y1={40}
                          x2={0}
                          y2={48}
                          stroke={timeInfo.lanternLit ? '#F6C87A' : '#BFA88E'}
                          strokeWidth={1.5}
                        />
                      </g>
                    ) : (
                      <g opacity={unlocked ? 0.95 : 0.45}>
                        <circle
                          cx={0}
                          cy={21}
                          r={8}
                          fill={unlocked ? '#FFE6A8' : 'transparent'}
                          fillOpacity={unlocked ? 0.3 : 0}
                          stroke={unlocked ? '#F4B942' : '#B7A99A'}
                          strokeWidth={1.4}
                          strokeDasharray="3 2"
                        />
                        {unlocked && (
                          <text x={0} y={24.5} textAnchor="middle" fontSize="10" fill="#B45309">
                            +
                          </text>
                        )}
                      </g>
                    )}
                  </g>
                );
              })}

              {/* Soft Rolling Hills */}
              <path
                d="M 0 185 Q 165 142 330 182 T 640 176 L 640 245 L 0 245 Z"
                fill={skyPalette.hillBack}
              />
              <path
                d="M 0 205 Q 200 168 410 198 T 640 192 L 640 250 L 0 250 Z"
                fill={skyPalette.hillFront}
              />

              {/* Cozy White Wooden Fence */}
              <g opacity={timeInfo.isNight ? 0.72 : 0.96}>
                <rect x={0} y={196} width={640} height={5} fill="#F5EFE2" />
                <rect x={0} y={211} width={640} height={4} fill="#EDE4D2" />
                {Array.from({ length: 19 }).map((_, idx) => (
                  <path
                    key={idx}
                    d={`M ${12 + idx * 34} 224 L ${12 + idx * 34} 188 L ${20 + idx * 34} 181 L ${28 + idx * 34} 188 L ${28 + idx * 34} 224 Z`}
                    fill="#FFFDF7"
                    stroke="#D6C8B0"
                    strokeWidth={1}
                  />
                ))}
              </g>

              {/* Garden Lawn */}
              <rect x={0} y={214} width={640} height={146} fill={skyPalette.grass} />
              {/* Cozy Stone Footpath */}
              <path
                d="M 282 360 Q 305 292 320 220 Q 335 292 358 360 Z"
                fill={timeInfo.isNight ? '#5C5A62' : '#EADEC8'}
                opacity={0.78}
              />

              {/* Winter Snow Blanket Tint if Musim Salju */}
              {weather === 'salju' && (
                <path
                  d="M 0 215 Q 180 208 360 218 T 640 214 L 640 360 L 0 360 Z"
                  fill="#FFFFFF"
                  opacity={0.34}
                />
              )}

              {/* Late Autumn Resting Leaves & Petals on the Garden Yard */}
              {weather === 'gugur_akhir' && (
                <g>
                  {[
                    [58, 286, '#E87E45'], [128, 336, '#F4A259'], [216, 266, '#F08EA5'],
                    [292, 344, '#E87E45'], [422, 272, '#F4A259'], [498, 334, '#F08EA5'],
                    [582, 288, '#D96B38'], [360, 258, '#F6C270'],
                  ].map(([lx, ly, col], idx) => (
                    <ellipse
                      key={idx}
                      cx={Number(lx)}
                      cy={Number(ly)}
                      rx={6.5}
                      ry={3.2}
                      fill={String(col)}
                      transform={`rotate(${idx * 28}, ${lx}, ${ly})`}
                    />
                  ))}
                </g>
              )}

              {/* Rain Puddle Ripples if Musim Hujan */}
              {weather === 'hujan' && (
                <g stroke="#B8E1FF" strokeWidth={1.4} fill="none" opacity={0.65}>
                  <ellipse cx={210} cy={340} rx={22} ry={6} />
                  <ellipse cx={435} cy={278} rx={18} ry={5} />
                </g>
              )}

              {/* 14 Garden Flower Plots */}
              {GARDEN_PLOT_COORDS.map((slot, idx) => {
                const planted = garden.gardenFlowers[idx];
                return (
                  <g
                    key={idx}
                    transform={`translate(${slot.x}, ${slot.y})`}
                    onClick={() => planted && setSelectedPlanted(planted)}
                    className={planted ? 'cursor-pointer' : ''}
                  >
                    <ellipse cx={0} cy={14} rx={22} ry={8} fill="#76533A" opacity={0.62} />
                    {planted ? (
                      <g className="animate-plant-sway">
                        <path d="M 0 12 Q -2 -6 0 -22" stroke="#347D52" strokeWidth={4} strokeLinecap="round" fill="none" />
                        <path d="M -1 0 Q -14 -8 -15 2 Q -7 8 -1 2 Z" fill="#5CB176" />
                        <path d="M 1 -3 Q 14 -11 15 -1 Q 7 5 1 -1 Z" fill="#77C98F" />
                        <CuteBloomHead kind={planted.kind} cx={0} cy={-26} scale={slot.scale} />
                      </g>
                    ) : (
                      <circle cx={0} cy={10} r={3} fill="#D5C4A1" opacity={0.65} />
                    )}
                  </g>
                );
              })}

              {/* Gentle Butterflies on Clear Sunny Day */}
              {weather === 'cerah' && !timeInfo.isNight && (
                <g>
                  <g transform="translate(185, 162)">
                    <ellipse cx={-4} cy={0} rx={5} ry={3.5} fill="#F9B4C4" />
                    <ellipse cx={4} cy={0} rx={5} ry={3.5} fill="#F9B4C4" />
                  </g>
                  <g transform="translate(462, 152)">
                    <ellipse cx={-4} cy={0} rx={5} ry={3.5} fill="#FFE27A" />
                    <ellipse cx={4} cy={0} rx={5} ry={3.5} fill="#FFE27A" />
                  </g>
                </g>
              )}

              {/* Warm Fireflies at Night */}
              {timeInfo.isNight && (
                <g fill="#FFE885">
                  {[
                    [130, 215], [272, 188], [390, 245], [512, 208], [440, 175],
                  ].map(([fx, fy], idx) => (
                    <g key={idx} opacity={0.85}>
                      <circle cx={fx} cy={fy} r={5} opacity={0.25} />
                      <circle cx={fx} cy={fy} r={2.1} />
                    </g>
                  ))}
                </g>
              )}
            </svg>

            {/* Lightweight CSS Weather Overlay Particles (Max 18 items, zero JS loop) */}
            {weather === 'salju' && (
              <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
                {Array.from({ length: 18 }).map((_, i) => (
                  <span
                    key={i}
                    style={{
                      left: `${(i * 19 + 4) % 96}%`,
                      top: '-16px',
                      animationDuration: `${4.5 + (i % 4) * 0.9}s`,
                      animationDelay: `${(i * 0.35) % 4}s`,
                    }}
                    className="animate-garden-fall absolute text-white text-xs sm:text-sm drop-shadow"
                  >
                    ❄️
                  </span>
                ))}
              </div>
            )}

            {weather === 'gugur_akhir' && (
              <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
                {Array.from({ length: 14 }).map((_, i) => (
                  <span
                    key={i}
                    style={{
                      left: `${(i * 21 + 5) % 95}%`,
                      top: '-16px',
                      animationDuration: `${4.2 + (i % 3) * 1.0}s`,
                      animationDelay: `${(i * 0.45) % 4}s`,
                    }}
                    className="animate-garden-fall absolute text-xs sm:text-sm"
                  >
                    {i % 2 === 0 ? '🍂' : '🌸'}
                  </span>
                ))}
              </div>
            )}

            {weather === 'hujan' && (
              <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
                {Array.from({ length: 20 }).map((_, i) => (
                  <div
                    key={i}
                    style={{
                      left: `${(i * 17 + 3) % 97}%`,
                      top: '-24px',
                      animationDuration: `${0.9 + (i % 3) * 0.25}s`,
                      animationDelay: `${(i * 0.14) % 1.2}s`,
                    }}
                    className="animate-garden-rain absolute w-[1.5px] h-5 bg-[#BFE4FF]/80 rounded-full rotate-12"
                  />
                ))}
              </div>
            )}
          </div>

          {/* Info strip for selected flower / Garden progress */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#FAF3E3] dark:bg-[#26332B] px-4 py-3 text-xs">
            <div>
              {selectedPlanted ? (
                <p>
                  🌸 <b>{getFlowerSpec(selectedPlanted.kind).name}</b> · Dirawat oleh{' '}
                  {selectedPlanted.grownBy}
                </p>
              ) : (
                <p>
                  Taman terisi <b>{garden.gardenFlowers.length}/{MAX_GARDEN_SLOTS}</b> bunga · Ketuk lampion di atas untuk lihat/tulis surat permohonan!
                </p>
              )}
            </div>

            {isGardenFull && (
              <button
                type="button"
                onClick={handleResetFullGarden}
                className="rounded-xl bg-[#2F6F4F] text-white px-3.5 py-1.5 font-semibold cursor-pointer"
              >
                🎉 Taman Penuh! Mulai Babak Baru
              </button>
            )}
          </div>

          {/* 6-Month Lantern Wish Strip */}
          <div className="rounded-2xl bg-[#FAF3E3] dark:bg-[#26332B] border border-[#E5DCC8] dark:border-[#34463B] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-display text-sm font-semibold flex items-center gap-1.5">
                  🏮 Lampion Harapan 6 Bulanan ({garden.lanterns.length}/6)
                </h4>
                <p className="text-[11px] text-[#5C7365] dark:text-[#A9BEB1]">
                  Mulai 1 Jan 00:00: 1 bulan 1 lampion + kertas permohonan 1 bulan (plus kertas 1 tahun tiap pergantian tahun). Diulang baru tiap 6 bulan!
                </p>
                {cycleInfo.monthIndex === 11 && (
                  <p className="text-[11px] font-medium text-[#B8576C] dark:text-[#F2A6B5] mt-0.5">
                    ✨ Pergantian Tahun 1 Jan 00:00: 6 slot lampion &amp; surat bulanan direset baru + Kertas Permohonan 1 Tahun terbuka!
                  </p>
                )}
              </div>
              {garden.yearlyWishes[yearKey] && (
                <span className="inline-flex items-center gap-1 rounded-xl bg-[#FBE8BA] text-[#5B3E0B] px-2.5 py-1 text-[11px] font-semibold">
                  <ScrollText className="h-3.5 w-3.5" />
                  Permohonan {yearKey} Tersimpan
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {Array.from({ length: 6 }).map((_, idx) => {
                const placed = garden.lanterns.find((l) => l.slotIndex === idx);
                const unlocked = !placed && !alreadyPlacedThisMonth && idx === currentHalfSlot;
                const isPastMissed = !placed && idx < currentHalfSlot;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleOpenPlaceLantern(idx)}
                    className={`rounded-xl p-2.5 border text-center text-xs transition-all cursor-pointer ${
                      placed
                        ? 'bg-[#FFF5E9] dark:bg-[#2D2520] border-[#E89B6C]'
                        : unlocked
                        ? 'bg-[#FFFDF7] dark:bg-[#1D2721] border-dashed border-[#D97C8F] hover:bg-[#FAF0F2]'
                        : 'bg-black/5 dark:bg-white/5 border-transparent opacity-55'
                    }`}
                  >
                    <div className="text-lg">{placed ? '🏮' : unlocked ? '✨' : '🔒'}</div>
                    <p className="font-semibold text-[11px] mt-0.5">{halfShortMonths[idx]}</p>
                    <p className="text-[10px] text-[#5C7365] dark:text-[#A9BEB1]">
                      {placed ? 'Baca' : unlocked ? 'Pasang' : isPastMissed ? 'Lewat' : 'Nanti'}
                    </p>
                  </button>
                );
              })}
            </div>

            {garden.yearlyWishes[yearKey] && (
              <div className="rounded-xl bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#E5DCC8] dark:border-[#34463B] p-3 text-xs space-y-1">
                <p className="font-semibold text-[#B46A28] dark:text-[#F6C87A] flex items-center gap-1.5">
                  <ScrollText className="h-3.5 w-3.5" />
                  📜 Kertas Permohonan 1 Tahun ({yearKey})
                </p>
                <p className="leading-relaxed text-[#1E3328] dark:text-[#F2EDE4]">
                  “{garden.yearlyWishes[yearKey]}”
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal: Write or View Wish Paper before placing Lantern */}
      {lanternModalMode && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#E5DCC8] dark:border-[#2E3D34] p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h4 className="font-display text-lg font-semibold flex items-center gap-2">
                🏮 {lanternModalMode === 'write' ? 'Tulis Kertas Permohonan' : viewingLantern?.monthLabel}
              </h4>
              <button
                type="button"
                onClick={() => setLanternModalMode(null)}
                className="p-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {lanternModalMode === 'write' ? (
              <form onSubmit={handleConfirmPlaceLantern} className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#5C7365] dark:text-[#A9BEB1]">
                    📜 Kertas Permohonan 1 Bulan ({myName} &amp; {partnerName})
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={monthlyWishDraft}
                    onChange={(e) => setMonthlyWishDraft(e.target.value)}
                    placeholder="Tulis harapan dan doa kalian berdua untuk 1 bulan ke depan sebelum lampion digantung..."
                    className="w-full rounded-2xl border border-[#DFD5BE] dark:border-[#34463B] bg-[#FFF8EC] dark:bg-[#141C17] px-3.5 py-2.5 text-xs sm:text-sm resize-none"
                  />
                </div>

                {needsYearlyWishPaper && (
                  <div className="space-y-1.5 rounded-2xl bg-[#FFF5E1] dark:bg-[#2B251B] border border-[#F0D395] dark:border-[#5D4C29] p-3">
                    <label className="text-xs font-semibold text-[#9C5C14] dark:text-[#F6C87A]">
                      🎆 Kertas Tambahan Pergantian Tahun: Permohonan 1 Tahun ({yearKey})
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={yearlyWishDraft}
                      onChange={(e) => setYearlyWishDraft(e.target.value)}
                      placeholder={`Tulis permohonan besar kalian sepanjang tahun ${yearKey}...`}
                      className="w-full rounded-xl border border-[#E5C989] dark:border-[#5D4C29] bg-white dark:bg-[#141C17] px-3 py-2 text-xs resize-none"
                    />
                  </div>
                )}

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setLanternModalMode(null)}
                    className="flex-1 min-h-[44px] rounded-xl border border-[#DFD5BE] dark:border-[#34463B] text-xs font-medium cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="flex-1 min-h-[44px] rounded-xl bg-[#E86F52] hover:bg-[#D55E42] text-white text-xs font-semibold cursor-pointer"
                  >
                    🏮 Pasang Lampion di Taman
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="rounded-2xl bg-[#FAF3E3] dark:bg-[#26332B] p-4 space-y-2">
                  <p className="font-semibold text-[#B8576C]">📜 Permohonan 1 Bulan</p>
                  <p className="text-sm leading-relaxed">“{viewingLantern?.wishText}”</p>
                  <p className="text-[11px] opacity-75">Ditulis bersama: {viewingLantern?.placedBy}</p>
                </div>

                {garden.yearlyWishes[yearKey] && (
                  <div className="rounded-2xl bg-[#FFF5E1] dark:bg-[#2B251B] p-4 space-y-1.5">
                    <p className="font-semibold text-[#9C5C14] dark:text-[#F6C87A]">
                      🎆 Permohonan 1 Tahun ({yearKey})
                    </p>
                    <p className="text-sm leading-relaxed">“{garden.yearlyWishes[yearKey]}”</p>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setLanternModalMode(null)}
                  className="w-full min-h-[42px] rounded-xl bg-[#2F6F4F] text-white font-semibold cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
