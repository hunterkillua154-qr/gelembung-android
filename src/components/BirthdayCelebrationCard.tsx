import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Cake, CalendarHeart, Gift, Lock, PartyPopper, RotateCcw, Sparkles } from 'lucide-react';
import { BirthdayCelebrationState, PartnerId } from '../types/appTypes';
import { playBirthdayFanfare } from '../utils/soundEffects';

interface BirthdayCelebrationCardProps {
  diraName: string;
  rakaName: string;
  activePartner: PartnerId;
  birthdayState: BirthdayCelebrationState | null;
  onUpdateBirthday: (next: BirthdayCelebrationState | null) => void;
  onRewardPlant?: (pts: number) => void;
}

interface EvaluatedBirthday {
  valid: boolean;
  isArrived: boolean;
  targetDate: Date | null;
  targetLabel: string;
  inputLabel: string;
  turningAge: number | null;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

const CURATED_BIRTHDAY_WISHES = [
  'Di hari istimewamu ini, semoga langkahmu selalu dimudahkan, hatimu selalu hangat, dan setiap doa baik yang diam-diam kita panjatkan satu per satu terwujud. Selamat ulang tahun, kesayangan!',
  'Jarak boleh memisahkan kota kita hari ini, tapi rasa syukurku karena memilikimu selalu utuh. Semoga bertambahnya usiamu membawa kesehatan, ketenangan, dan lebih banyak tawa bersama.',
  'Terima kasih sudah bertahan, bertumbuh, dan tetap menjadi rumah terhangat di setiap hari-hariku. Mari rayakan lebih banyak ulang tahun berikutnya dengan genggaman tangan langsung!',
];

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

function formatDateId(year: number, month: number, day: number): string {
  return `${day} ${MONTH_NAMES_ID[month - 1] || ''} ${year}`.trim();
}

function evaluateBirthday(rawDate: string, nowMs: number): EvaluatedBirthday {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((rawDate || '').trim());
  if (!match) {
    return {
      valid: false,
      isArrived: false,
      targetDate: null,
      targetLabel: '',
      inputLabel: '',
      turningAge: null,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    };
  }
  const inYear = Number(match[1]);
  const inMonth = Number(match[2]);
  const inDay = Number(match[3]);
  const check = new Date(inYear, inMonth - 1, inDay);
  if (
    check.getFullYear() !== inYear ||
    check.getMonth() !== inMonth - 1 ||
    check.getDate() !== inDay
  ) {
    return {
      valid: false,
      isArrived: false,
      targetDate: null,
      targetLabel: '',
      inputLabel: '',
      turningAge: null,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    };
  }

  const now = new Date(nowMs);
  const todayYear = now.getFullYear();
  const todayMonth = now.getMonth() + 1;
  const todayDay = now.getDate();

  const inputLabel = formatDateId(inYear, inMonth, inDay);

  if (inYear <= todayYear && inMonth === todayMonth && inDay === todayDay) {
    const age = todayYear > inYear && todayYear - inYear <= 110 ? todayYear - inYear : null;
    return {
      valid: true,
      isArrived: true,
      targetDate: new Date(todayYear, inMonth - 1, inDay, 0, 0, 0),
      targetLabel: formatDateId(todayYear, inMonth, inDay),
      inputLabel,
      turningAge: age,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    };
  }

  let targetYear = inYear;
  if (inYear <= todayYear) {
    const thisYearCandidate = new Date(todayYear, inMonth - 1, inDay, 0, 0, 0);
    const todayStart = new Date(todayYear, todayMonth - 1, todayDay, 0, 0, 0);
    targetYear = thisYearCandidate.getTime() > todayStart.getTime() ? todayYear : todayYear + 1;
  }

  const targetDate = new Date(targetYear, inMonth - 1, inDay, 0, 0, 0);
  const diffMs = Math.max(0, targetDate.getTime() - nowMs);
  const totalSec = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  const age = targetYear > inYear && targetYear - inYear <= 110 ? targetYear - inYear : null;

  return {
    valid: true,
    isArrived: false,
    targetDate,
    targetLabel: formatDateId(targetYear, inMonth, inDay),
    inputLabel,
    turningAge: age,
    days,
    hours,
    minutes,
    seconds,
  };
}

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vr: number;
  color: string;
  shape: 'rect' | 'circle' | 'balloon';
}

const CELEBRATION_COLORS = ['#D97C8F', '#2F6F4F', '#F4B942', '#A8D5BA', '#E88D67', '#F2E2B6'];

export const BirthdayCelebrationCard: React.FC<BirthdayCelebrationCardProps> = ({
  diraName,
  rakaName,
  activePartner,
  birthdayState,
  onUpdateBirthday,
  onRewardPlant,
}) => {
  const myName = activePartner === 'dira' ? diraName : rakaName;
  const partnerName = activePartner === 'dira' ? rakaName : diraName;

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [nameInput, setNameInput] = useState(
    birthdayState?.celebrantName || partnerName
  );
  const [dateInput, setDateInput] = useState(birthdayState?.birthdayDate || '');
  const [wishInput, setWishInput] = useState(birthdayState?.wishMessage || '');
  const [formError, setFormError] = useState<string | null>(null);
  const [isEditingDate, setIsEditingDate] = useState(false);
  const [burstCount, setBurstCount] = useState(0);
  const [wishIndex, setWishIndex] = useState(0);
  const [candlesBlown, setCandlesBlown] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const playedArrivalRef = useRef(false);

  useEffect(() => {
    if (birthdayState) {
      setNameInput(birthdayState.celebrantName || partnerName);
      setDateInput(birthdayState.birthdayDate || '');
      setWishInput(birthdayState.wishMessage || '');
      if (birthdayState.locked) {
        setIsEditingDate(false);
      }
    }
  }, [birthdayState, partnerName]);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const evaluated = useMemo(
    () => evaluateBirthday(birthdayState?.birthdayDate || '', nowMs),
    [birthdayState?.birthdayDate, nowMs]
  );

  const isLockedMode = Boolean(birthdayState?.locked && birthdayState?.birthdayDate && !isEditingDate);
  const isCelebrating = isLockedMode && evaluated.valid && evaluated.isArrived;

  useEffect(() => {
    if (isCelebrating && !playedArrivalRef.current) {
      playedArrivalRef.current = true;
      setBurstCount((c) => c + 1);
      playBirthdayFanfare();
    } else if (!isCelebrating) {
      playedArrivalRef.current = false;
    }
  }, [isCelebrating]);

  useEffect(() => {
    if (!isCelebrating) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const width = () => canvas.getBoundingClientRect().width || 360;
    const height = () => canvas.getBoundingClientRect().height || 320;

    const pieces: ConfettiPiece[] = [];
    const spawnBatch = (count: number) => {
      const w = width();
      const h = height();
      for (let i = 0; i < count; i++) {
        const roll = Math.random();
        const shape: ConfettiPiece['shape'] =
          roll < 0.14 ? 'balloon' : roll < 0.45 ? 'circle' : 'rect';
        pieces.push({
          x: Math.random() * w,
          y: shape === 'balloon' ? h + 20 + Math.random() * 60 : -12 - Math.random() * h * 0.5,
          vx: (Math.random() - 0.5) * 1.4,
          vy: shape === 'balloon' ? -(0.9 + Math.random() * 1.1) : 1.3 + Math.random() * 2.1,
          size: shape === 'balloon' ? 10 + Math.random() * 6 : 5 + Math.random() * 5,
          rot: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 0.12,
          color: CELEBRATION_COLORS[i % CELEBRATION_COLORS.length],
          shape,
        });
      }
    };

    spawnBatch(68);

    const tick = () => {
      const w = width();
      const h = height();
      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < pieces.length; i++) {
        const p = pieces[i];
        p.x += p.vx + Math.sin(p.rot) * 0.35;
        p.y += p.vy;
        p.rot += p.vr;

        if (p.shape === 'balloon' && p.y < -30) {
          p.y = h + 25;
          p.x = Math.random() * w;
        } else if (p.shape !== 'balloon' && p.y > h + 20) {
          p.y = -15;
          p.x = Math.random() * w;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.fillStyle = p.color;
        if (p.shape === 'balloon') {
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 0.72, p.size, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.45)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, p.size);
          ctx.quadraticCurveTo(3, p.size + 8, -2, p.size + 15);
          ctx.stroke();
        } else if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.rotate(p.rot);
          ctx.fillRect(-p.size * 0.6, -p.size * 0.3, p.size * 1.2, p.size * 0.6);
        }
        ctx.restore();
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    window.addEventListener('resize', resize);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [isCelebrating, burstCount]);

  const handleLockBirthday = (e: React.FormEvent) => {
    e.preventDefault();
    const check = evaluateBirthday(dateInput, Date.now());
    if (!check.valid) {
      setFormError('Pilih tanggal ulang tahun yang valid terlebih dahulu ya.');
      return;
    }
    setFormError(null);
    setCandlesBlown(false);
    setIsEditingDate(false);
    onUpdateBirthday({
      celebrantName: nameInput.trim() || partnerName,
      birthdayDate: dateInput.trim(),
      wishMessage: wishInput.trim(),
      locked: true,
      updatedById: activePartner,
      updatedByName: myName,
      updatedAt: Date.now(),
    });
  };

  const celebrant = birthdayState?.celebrantName?.trim() || partnerName;

  if (isCelebrating) {
    const activeQuote =
      wishIndex === 0 && birthdayState?.wishMessage
        ? birthdayState.wishMessage
        : CURATED_BIRTHDAY_WISHES[wishIndex % CURATED_BIRTHDAY_WISHES.length];

    return (
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#234E38] via-[#2F6F4F] to-[#9E495D] text-white border border-[#A8D5BA]/40 p-6 sm:p-7 shadow-md">
        <canvas
          ref={canvasRef}
          className="pointer-events-none absolute inset-0 w-full h-full"
          aria-hidden="true"
        />

        <div className="relative z-10 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-[#FBE8BA] font-medium">
                <PartyPopper className="h-4 w-4 shrink-0" />
                <span>Hari Spesial Telah Tiba</span>
                <span aria-hidden="true">·</span>
                <span>{evaluated.targetLabel}</span>
              </div>
              <h3 className="font-display text-2xl sm:text-3xl font-semibold text-balance leading-tight">
                Selamat Ulang Tahun{evaluated.turningAge ? ` ke-${evaluated.turningAge}` : ''}, {celebrant}! 🎂
              </h3>
            </div>

            <button
              type="button"
              onClick={() => setIsEditingDate(true)}
              className="min-h-[40px] rounded-xl border border-white/25 bg-white/10 hover:bg-white/20 px-3.5 py-2 text-xs font-medium text-white cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              Ubah Tanggal
            </button>
          </div>

          <div className="rounded-2xl bg-black/25 backdrop-blur-sm border border-white/15 p-5 space-y-3">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-2xl bg-[#FBE8BA]/20 border border-[#FBE8BA]/40 flex items-center justify-center shrink-0">
                <Cake className="h-6 w-6 text-[#FBE8BA]" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#FBE8BA]">
                  Kejutan &amp; Doa Ulang Tahun Terbuka
                </p>
                <p className="text-xs text-white/80">
                  {candlesBlown
                    ? 'Lilin harapan sudah ditiup bersama · +5 poin untuk tanaman kita 🌱'
                    : 'Tiup lilin harapan bersama dan baca ucapan yang sudah disimpan.'}
                </p>
              </div>
            </div>

            <p className="text-sm sm:text-base leading-relaxed text-white/95">
              “{activeQuote}”
            </p>

            {birthdayState?.wishMessage && wishIndex > 0 && (
              <div className="pt-2 border-t border-white/15 text-xs text-[#FBE8BA]">
                Pesan tersimpan berdua: “{birthdayState.wishMessage}”
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setBurstCount((c) => c + 1);
                playBirthdayFanfare();
              }}
              className="min-h-[44px] rounded-xl bg-[#FBE8BA] hover:bg-[#f7dc97] text-[#1E3328] px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
            >
              <Sparkles className="h-4 w-4" />
              Putar Konfeti &amp; Lagu
            </button>

            <button
              type="button"
              onClick={() => {
                setBurstCount((c) => c + 1);
                playBirthdayFanfare();
                if (!candlesBlown) {
                  setCandlesBlown(true);
                  onRewardPlant?.(5);
                }
              }}
              className="min-h-[44px] rounded-xl bg-[#D97C8F] hover:bg-[#c86a7d] text-white px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
            >
              <Gift className="h-4 w-4" />
              {candlesBlown ? 'Rayakan Lagi 🎂' : 'Tiup Lilin Harapan 🕯️'}
            </button>

            <button
              type="button"
              onClick={() => setWishIndex((i) => i + 1)}
              className="min-h-[44px] rounded-xl border border-white/25 bg-white/10 hover:bg-white/20 text-white px-4 py-2 text-xs sm:text-sm font-medium cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              Ucapan Lainnya
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (isLockedMode && evaluated.valid) {
    return (
      <section className="rounded-3xl bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#E5DCC8] dark:border-[#2E3D34] p-6 space-y-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#B8576C] flex items-center gap-1.5">
              <Lock className="h-4 w-4 shrink-0" />
              Perayaan Ulang Tahun Terkunci
            </p>
            <h3 className="font-display text-xl font-semibold text-[#1E3328] dark:text-[#F2EDE4]">
              Ulang Tahun {celebrant}
              {evaluated.turningAge ? ` ke-${evaluated.turningAge}` : ''}
            </h3>
            <p className="text-xs text-[#5C7365] dark:text-[#A9BEB1]">
              Tanggal perayaan: {evaluated.targetLabel} · Disimpan oleh {birthdayState?.updatedByName || myName}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsEditingDate(true)}
            className="min-h-[40px] rounded-xl border border-[#DFD5BE] dark:border-[#34463B] px-3.5 py-2 text-xs font-medium text-[#1E3328] dark:text-[#F2EDE4] hover:bg-[#FAF3E3] dark:hover:bg-[#26332B] cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Ubah Tanggal
          </button>
        </div>

        <div className="rounded-2xl bg-[#FAF3E3] dark:bg-[#26332B] p-5 space-y-4">
          <div className="grid grid-cols-4 gap-2.5 text-center">
            {[
              { value: evaluated.days, label: 'Hari' },
              { value: evaluated.hours, label: 'Jam' },
              { value: evaluated.minutes, label: 'Menit' },
              { value: evaluated.seconds, label: 'Detik' },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#E5DCC8] dark:border-[#34463B] py-3 px-2"
              >
                <p className="font-mono-tabular text-xl sm:text-2xl font-bold text-[#2F6F4F] dark:text-[#8FC4A3]">
                  {String(item.value).padStart(2, '0')}
                </p>
                <p className="text-[11px] text-[#5C7365] dark:text-[#A9BEB1] mt-0.5">
                  {item.label}
                </p>
              </div>
            ))}
          </div>

          <div className="flex items-start gap-3 text-xs text-[#5C7365] dark:text-[#A9BEB1] pt-1">
            <Lock className="h-4 w-4 text-[#D97C8F] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Kejutan ucapan, lagu ulang tahun, dan animasi perayaan terkunci rapat sampai pukul 00:00 pada tanggal{' '}
              <span className="font-semibold text-[#1E3328] dark:text-[#F2EDE4]">{evaluated.targetLabel}</span>. Saat waktunya tiba, halaman ini otomatis terbuka meriah untuk kalian rayakan bersama!
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-3xl bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#E5DCC8] dark:border-[#2E3D34] p-6 space-y-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-lg font-semibold flex items-center gap-2">
            <CalendarHeart className="h-5 w-5 text-[#D97C8F]" />
            Perayaan Ulang Tahun Berdua
          </h3>
          <p className="text-xs text-[#5C7365] dark:text-[#A9BEB1] mt-0.5">
            Isi tanggal ulang tahun untuk dirayakan bersama, lalu kunci rapat sampai harinya tiba.
          </p>
        </div>
        {isEditingDate && birthdayState?.locked && (
          <button
            type="button"
            onClick={() => {
              setIsEditingDate(false);
              setDateInput(birthdayState.birthdayDate);
              setNameInput(birthdayState.celebrantName);
              setWishInput(birthdayState.wishMessage);
              setFormError(null);
            }}
            className="min-h-[40px] rounded-xl border border-[#DFD5BE] dark:border-[#34463B] px-3 py-1.5 text-xs font-medium cursor-pointer"
          >
            Batal
          </button>
        )}
      </div>

      <form onSubmit={handleLockBirthday} className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#5C7365] dark:text-[#A9BEB1]">
              Yang Berulang Tahun
            </label>
            <input
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder={`Contoh: ${partnerName}`}
              className="w-full min-h-[44px] rounded-xl border border-[#DFD5BE] dark:border-[#34463B] bg-[#FFF8EC] dark:bg-[#141C17] px-3.5 py-2 text-xs sm:text-sm"
            />
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {[diraName, rakaName].map((person) => (
                <button
                  key={person}
                  type="button"
                  onClick={() => setNameInput(person)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer border ${
                    nameInput === person
                      ? 'bg-[#2F6F4F] text-white border-[#2F6F4F] dark:bg-[#8FC4A3] dark:text-[#141C17]'
                      : 'bg-[#FAF3E3] dark:bg-[#26332B] border-[#DFD5BE] dark:border-[#34463B]'
                  }`}
                >
                  {person}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#5C7365] dark:text-[#A9BEB1]">
              Tanggal Ulang Tahun
            </label>
            <input
              type="date"
              value={dateInput}
              onChange={(e) => {
                setDateInput(e.target.value);
                setFormError(null);
              }}
              className="w-full min-h-[44px] rounded-xl border border-[#DFD5BE] dark:border-[#34463B] bg-[#FFF8EC] dark:bg-[#141C17] px-3.5 py-2 text-xs sm:text-sm font-mono-tabular"
            />
            <p className="text-[11px] text-[#5C7365] dark:text-[#A9BEB1]">
              Bisa isi tanggal lahir atau tanggal perayaan mendatang.
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[#5C7365] dark:text-[#A9BEB1]">
            Ucapan &amp; Doa Kejutan (terkunci sampai tanggal tiba)
          </label>
          <textarea
            rows={2}
            value={wishInput}
            onChange={(e) => setWishInput(e.target.value)}
            placeholder="Tulis kata-kata spesial yang baru boleh terbaca pas hari ulang tahun..."
            className="w-full rounded-xl border border-[#DFD5BE] dark:border-[#34463B] bg-[#FFF8EC] dark:bg-[#141C17] px-3.5 py-2.5 text-xs sm:text-sm resize-none"
          />
        </div>

        {formError && <p className="text-xs text-[#B8576C] font-medium">{formError}</p>}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="submit"
            className="min-h-[44px] rounded-xl bg-[#D97C8F] hover:bg-[#c86a7d] text-white px-5 py-2.5 text-xs sm:text-sm font-semibold cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
          >
            <Lock className="h-4 w-4" />
            Simpan &amp; Kunci Sampai Harinya Tiba
          </button>

          {birthdayState?.birthdayDate && (
            <button
              type="button"
              onClick={() => {
                setIsEditingDate(false);
                setDateInput('');
                setWishInput('');
                onUpdateBirthday(null);
              }}
              className="min-h-[44px] rounded-xl border border-[#DFD5BE] dark:border-[#34463B] px-4 py-2 text-xs font-medium cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </form>
    </section>
  );
};
