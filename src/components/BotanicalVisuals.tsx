import React from 'react';
import { Droplets, Sprout, Sun } from 'lucide-react';
import { ASSETS } from '../data/initialData';
import { PlantState } from '../types/appTypes';

const LOVE_BUBBLES = [
  { left: '10%', delay: '0ms', dur: '1900ms', size: 22, sway: '14px', symbol: '💗' },
  { left: '24%', delay: '110ms', dur: '2100ms', size: 28, sway: '-16px', symbol: '❤️' },
  { left: '40%', delay: '210ms', dur: '1850ms', size: 20, sway: '12px', symbol: '💕' },
  { left: '58%', delay: '70ms', dur: '2200ms', size: 30, sway: '-14px', symbol: '💖' },
  { left: '74%', delay: '180ms', dur: '1950ms', size: 24, sway: '16px', symbol: '💚' },
  { left: '88%', delay: '290ms', dur: '2050ms', size: 22, sway: '-12px', symbol: '💗' },
  { left: '16%', delay: '360ms', dur: '2150ms', size: 26, sway: '15px', symbol: '❤️' },
  { left: '33%', delay: '450ms', dur: '1900ms', size: 19, sway: '-18px', symbol: '🌸' },
  { left: '50%', delay: '320ms', dur: '2250ms', size: 32, sway: '12px', symbol: '💖' },
  { left: '66%', delay: '520ms', dur: '1950ms', size: 24, sway: '-15px', symbol: '💕' },
  { left: '82%', delay: '430ms', dur: '2100ms', size: 27, sway: '14px', symbol: '❤️' },
  { left: '14%', delay: '630ms', dur: '2000ms', size: 21, sway: '-12px', symbol: '💗' },
  { left: '44%', delay: '710ms', dur: '2150ms', size: 29, sway: '16px', symbol: '❤️' },
  { left: '62%', delay: '600ms', dur: '1900ms', size: 22, sway: '-14px', symbol: '💚' },
  { left: '79%', delay: '790ms', dur: '2050ms', size: 26, sway: '12px', symbol: '💖' },
  { left: '29%', delay: '860ms', dur: '1950ms', size: 24, sway: '-16px', symbol: '💕' },
  { left: '53%', delay: '930ms', dur: '2150ms', size: 25, sway: '14px', symbol: '💗' },
  { left: '91%', delay: '680ms', dur: '2000ms', size: 20, sway: '-10px', symbol: '🌸' },
];

export const FlyingHeartOverlay: React.FC<{ triggerKey: number }> = ({ triggerKey }) => {
  if (triggerKey === 0) return null;
  return (
    <div
      key={triggerKey}
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
      aria-hidden="true"
    >
      {LOVE_BUBBLES.map((b, idx) => (
        <span
          key={idx}
          className="animate-love-bubble absolute -bottom-10 inline-flex items-center justify-center rounded-full bg-[#D97C8F]/15 border border-[#D97C8F]/35 shadow-sm"
          style={
            {
              left: b.left,
              width: `${b.size + 18}px`,
              height: `${b.size + 18}px`,
              fontSize: `${b.size}px`,
              animationDelay: b.delay,
              animationDuration: b.dur,
              '--sway': b.sway,
            } as React.CSSProperties
          }
        >
          {b.symbol}
        </span>
      ))}
    </div>
  );
};

interface PlantHealthCardProps {
  plant: PlantState;
  onWaterPlant: () => void;
  onSimulateWilt: () => void;
}

export const PlantHealthCard: React.FC<PlantHealthCardProps> = ({
  plant,
  onWaterPlant,
  onSimulateWilt,
}) => {
  const [waterBurst, setWaterBurst] = React.useState(0);
  const [nowMs, setNowMs] = React.useState(() => Date.now());
  React.useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const lastWateredMs = new Date(plant.lastWateredAt).getTime();
  const isAutoWilted = Number.isFinite(lastWateredMs) && nowMs - lastWateredMs >= 24 * 60 * 60 * 1000;
  const isWilted = plant.simulatedWilted || isAutoWilted;

  const level = Math.floor(plant.growthPoints / 25) + 1;
  const pct = Math.max(10, Math.min(100, ((plant.growthPoints % 25) / 25) * 100 || 100));

  const handleWaterClick = () => {
    setWaterBurst((v) => v + 1);
    onWaterPlant();
  };

  const waterDrops = [
    { left: '20%', delay: '0ms', dur: '760ms' },
    { left: '38%', delay: '110ms', dur: '820ms' },
    { left: '54%', delay: '55ms', dur: '780ms' },
    { left: '70%', delay: '160ms', dur: '840ms' },
    { left: '30%', delay: '230ms', dur: '790ms' },
    { left: '62%', delay: '280ms', dur: '750ms' },
  ];

  return (
    <div className="rounded-3xl bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#E5DCC8] dark:border-[#2E3D34] p-6 flex flex-col sm:flex-row items-center gap-6 shadow-sm h-full">
      <div className="relative w-32 h-32 rounded-2xl overflow-hidden bg-[#F5EDD8] dark:bg-[#26332B] shrink-0">
        <img
          src={ASSETS.plantBloom}
          alt="Tanaman Kita"
          referrerPolicy="no-referrer"
          className={`w-full h-full object-cover transition-all duration-700 ${
            isWilted ? 'animate-plant-wilt grayscale opacity-75' : 'animate-plant-sway'
          }`}
        />
        {waterBurst > 0 && (
          <div key={waterBurst} className="pointer-events-none absolute inset-0 overflow-hidden">
            {waterDrops.map((d, i) => (
              <span
                key={i}
                className="animate-water-drop absolute top-1 text-base leading-none"
                style={{ left: d.left, animationDelay: d.delay, animationDuration: d.dur }}
              >
                💧
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0 w-full">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-semibold flex items-center gap-2">
            <Sprout className="h-5 w-5 text-[#2F6F4F] dark:text-[#8FC4A3]" />
            Tanaman Kita · Level {level}
          </h3>
          <span className="font-mono-tabular text-xs font-semibold text-[#2F6F4F] dark:text-[#8FC4A3]">
            {plant.growthPoints} poin
          </span>
        </div>

        <p className="mt-1.5 text-sm text-[#5C7365] dark:text-[#B5C7BA]">
          {isWilted
            ? 'Daunnya layu karena belum disiram 1 hari. Siram atau tulis cerita biar segar kembali!'
            : 'Tumbuh subur dari rutinitas berdua, jurnal harian, balasan manis, dan permainan ringan.'}
        </p>

        <div className="mt-3 h-2.5 w-full rounded-full bg-[#EFE6D2] dark:bg-[#26332B] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${
              isWilted ? 'bg-[#8C7E4D]' : 'bg-[#2F6F4F] dark:bg-[#8FC4A3]'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleWaterClick}
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-[#2F6F4F] dark:bg-[#8FC4A3] text-white dark:text-[#141C17] px-3.5 py-1.5 text-xs font-semibold cursor-pointer active:scale-95 transition-transform"
          >
            <Droplets className="h-3.5 w-3.5" />
            Siram Tanaman (+5)
          </button>
          <button
            type="button"
            onClick={onSimulateWilt}
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-[#DFD5BE] dark:border-[#34463B] px-3 py-1.5 text-xs font-medium text-[#5C7365] dark:text-[#B5C7BA] cursor-pointer"
          >
            <Sun className="h-3.5 w-3.5" />
            {plant.simulatedWilted ? 'Segarkan Kembali' : 'Simulasi Layu 1 Hari'}
          </button>
        </div>
      </div>
    </div>
  );
};
