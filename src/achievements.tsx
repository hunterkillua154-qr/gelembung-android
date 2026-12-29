import React, { useEffect, useMemo, useState } from 'react';
import { Award, Flame, Lock, Settings, Trophy, X } from 'lucide-react';

export type AchievementAssetId = 'REKSADANA' | 'ETF' | 'BTC';
export type AchievementTxType = 'BUY' | 'SELL' | 'INITIAL_TOP_UP';

export interface AchievementTx {
  id: number;
  assetId: AchievementAssetId;
  type: AchievementTxType;
  amountIdr: number;
  pricePerUnit: number;
  units: number;
  feeIdr: number;
  note: string;
  date: string;
}

export interface AchievementPriceEntry {
  id: number;
  assetId: AchievementAssetId;
  price: number;
  date: string;
}

export interface AchievementGoal {
  id: number;
  name: string;
  targetIdr: number;
  savedIdr: number;
  targetDate: string;
  linkedToPortfolio: boolean;
}

export interface AchievementAssetSummary {
  asset: { id: AchievementAssetId; categoryName: string; targetPct: number };
  actualPct: number;
}

export interface LevelTierDef {
  levelNumber: number;
  title: string;
  minXp: number;
  primaryColor: string;
  secondaryColor: string;
  description: string;
}

export type BadgeCategoryId = 'KONSISTENSI' | 'MODAL' | 'DIVERSIFIKASI' | 'DISIPLIN' | 'TARGET';

export interface BadgeDef {
  id: string;
  name: string;
  description: string;
  requirementText: string;
  categoryLabel: string;
  categoryColor: string;
  shapeIndex: number;
}

export interface BadgeStatusItem {
  def: BadgeDef;
  unlocked: boolean;
  unlockedAt: number | null;
  progressText: string;
  progressFraction: number;
}

export interface AchievementSnapshot {
  totalXp: number;
  currentLevel: LevelTierDef;
  nextLevel: LevelTierDef | null;
  levelProgressFraction: number;
  xpIntoLevel: number;
  xpNeededForNext: number;
  currentStreakMonths: number;
  bestStreakMonths: number;
  totalSavingMonths: number;
  unlockedCount: number;
  totalBadgeCount: number;
  badges: BadgeStatusItem[];
  latestUnlocked: BadgeStatusItem[];
}

export type CelebrationItem =
  | { kind: 'badge'; badge: BadgeDef }
  | { kind: 'level'; level: LevelTierDef; totalXp: number };

export const LEVEL_TIERS: LevelTierDef[] = [
  { levelNumber: 1, title: 'Pemula', minXp: 0, primaryColor: '#CD7F32', secondaryColor: '#8C5220', description: 'Langkah awal membangun kebiasaan menabung rutin.' },
  { levelNumber: 2, title: 'Penabung', minXp: 100, primaryColor: '#C0C7D6', secondaryColor: '#7D879C', description: 'Ritme menabung bulanan mulai terbentuk dengan mantap.' },
  { levelNumber: 3, title: 'Konsisten', minXp: 300, primaryColor: '#D4AF37', secondaryColor: '#947214', description: 'Setia menjalankan rencana tanpa terpengaruh naik-turun pasar.' },
  { levelNumber: 4, title: 'Disiplin', minXp: 600, primaryColor: '#2ECC8F', secondaryColor: '#188C5E', description: 'Konsistensi teruji di berbagai kondisi portofolio.' },
  { levelNumber: 5, title: 'Strategis', minXp: 1000, primaryColor: '#4F8CFF', secondaryColor: '#2858C4', description: 'Mengelola diversifikasi dan porsi aset dengan kepala dingin.' },
  { levelNumber: 6, title: 'Veteran', minXp: 1600, primaryColor: '#A855F7', secondaryColor: '#D4AF37', description: 'Pengalaman panjang menjaga komitmen investasi jangka panjang.' },
  { levelNumber: 7, title: 'Legenda', minXp: 2500, primaryColor: '#7CE8FF', secondaryColor: '#D4AF37', description: 'Puncak ketekunan penabung jangka panjang Arthaku.' },
];

export const BADGE_CATALOG: BadgeDef[] = [
  { id: 'LANGKAH_PERTAMA', name: 'Langkah Pertama', description: 'Setiap portofolio besar selalu dimulai dari satu catatan pembelian pertama.', requirementText: 'Catat pembelian pertama', categoryLabel: 'Konsistensi', categoryColor: '#D4AF37', shapeIndex: 0 },
  { id: 'TIGA_BULAN_TEGUH', name: 'Tiga Bulan Teguh', description: 'Tiga bulan berturut-turut disiplin mengisi seluruh pos rencana bulanan.', requirementText: '3 bulan beruntun beli lengkap', categoryLabel: 'Konsistensi', categoryColor: '#D4AF37', shapeIndex: 1 },
  { id: 'SETENGAH_TAHUN', name: 'Setengah Tahun', description: 'Setengah tahun menjaga kebiasaan menabung rutin tanpa terputus.', requirementText: '6 bulan beruntun beli lengkap', categoryLabel: 'Konsistensi', categoryColor: '#D4AF37', shapeIndex: 2 },
  { id: 'SETAHUN_PENUH', name: 'Setahun Penuh', description: 'Dua belas bulan penuh ketekunan membangun aset masa depan.', requirementText: '12 bulan beruntun beli lengkap', categoryLabel: 'Konsistensi', categoryColor: '#D4AF37', shapeIndex: 3 },
  { id: 'TEPAT_WAKTU', name: 'Tepat Waktu', description: 'Sigap mengeksekusi rencana DCA dalam 24 jam setelah pengingat bulanan.', requirementText: 'Centang Sudah Beli <=24 jam setelah pengingat, 3 kali', categoryLabel: 'Konsistensi', categoryColor: '#D4AF37', shapeIndex: 4 },
  { id: 'MODAL_100K', name: 'Rp100 Ribu Pertama', description: 'Tonggak pertama modal investasi terkumpul dari tabungan rutinmu.', requirementText: 'Total modal masuk Rp100.000', categoryLabel: 'Modal', categoryColor: '#2ECC8F', shapeIndex: 5 },
  { id: 'MODAL_500K', name: 'Setengah Juta', description: 'Modal terus bertumbuh menuju setengah juta rupiah pertama.', requirementText: 'Total modal masuk Rp500.000', categoryLabel: 'Modal', categoryColor: '#2ECC8F', shapeIndex: 6 },
  { id: 'MODAL_1M', name: 'Juta Pertama', description: 'Pencapaian manis: satu juta rupiah modal investasi resmi terkumpul!', requirementText: 'Total modal masuk Rp1.000.000', categoryLabel: 'Modal', categoryColor: '#2ECC8F', shapeIndex: 7 },
  { id: 'MODAL_5M', name: 'Lima Juta', description: 'Ketekunan kecil setiap bulan akhirnya menembus angka lima juta rupiah.', requirementText: 'Total modal masuk Rp5.000.000', categoryLabel: 'Modal', categoryColor: '#2ECC8F', shapeIndex: 8 },
  { id: 'TIGA_SERANGKAI', name: 'Tiga Serangkai', description: 'Membeli Reksadana, ETF, dan Bitcoin dalam satu bulan yang sama.', requirementText: 'Beli ketiga aset dalam satu bulan', categoryLabel: 'Diversifikasi', categoryColor: '#4F8CFF', shapeIndex: 9 },
  { id: 'SEIMBANG', name: 'Seimbang', description: 'Semua pos aset terjaga rapi sesuai rencana alokasi targetmu.', requirementText: 'Porsi aktual semua aset dalam jarak 3 poin dari target', categoryLabel: 'Diversifikasi', categoryColor: '#4F8CFF', shapeIndex: 10 },
  { id: 'TAHAN_BANTING', name: 'Tahan Banting', description: 'Tetap tenang membeli saat harga portofolio sedang merah.', requirementText: 'Tetap membeli pada bulan ketika portofolio sedang rugi', categoryLabel: 'Disiplin & Mental', categoryColor: '#F7931A', shapeIndex: 11 },
  { id: 'PENULIS_ALASAN', name: 'Penulis Alasan', description: 'Mencatat alasan dan refleksi di balik keputusan investasimu.', requirementText: 'Isi kolom catatan pada 5 transaksi', categoryLabel: 'Disiplin & Mental', categoryColor: '#F7931A', shapeIndex: 12 },
  { id: 'TARGET_TERCAPAI', name: 'Target Tercapai', description: 'Berhasil mewujudkan satu tujuan tabungan hingga 100%.', requirementText: 'Selesaikan 1 target tabungan', categoryLabel: 'Target', categoryColor: '#A855F7', shapeIndex: 13 },
  { id: 'PERENCANA', name: 'Perencana', description: 'Punya arah yang jelas dimulai dengan menetapkan target pertamamu.', requirementText: 'Buat target tabungan pertama', categoryLabel: 'Target', categoryColor: '#A855F7', shapeIndex: 14 },
  { id: 'DANA_AMAN', name: 'Dana Aman', description: 'Fondasi keuangan kuat: dana darurat mencapai 100% target.', requirementText: 'Dana darurat mencapai 100% target', categoryLabel: 'Target', categoryColor: '#A855F7', shapeIndex: 15 },
];

function formatCompactRp(amount: number, hideBalance = false): string {
  if (hideBalance) return 'Rp ••••';
  const absVal = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (absVal >= 1_000_000_000) return `${sign}Rp ${(absVal / 1_000_000_000).toFixed(1).replace('.', ',')} M`;
  if (absVal >= 1_000_000) return `${sign}Rp ${(absVal / 1_000_000).toFixed(1).replace('.', ',')} jt`;
  if (absVal >= 1_000) return `${sign}Rp ${Math.round(absVal / 1_000).toLocaleString('id-ID')} rb`;
  return `${sign}Rp ${Math.round(absVal).toLocaleString('id-ID')}`;
}

export function evaluateAchievements(params: {
  transactions: AchievementTx[];
  priceHistory: AchievementPriceEntry[];
  goals: AchievementGoal[];
  efTarget: number;
  efCollected: number;
  totalPortfolioValue: number;
  totalInvestedCapital: number;
  summaries: AchievementAssetSummary[];
  checkedThisMonth: Record<AchievementAssetId, boolean>;
  onTimeCheckCount: number;
  existingUnlocks: Record<string, number>;
  savedBestStreak: number;
  nowMs?: number;
}): {
  snapshot: AchievementSnapshot;
  newlyUnlocked: BadgeDef[];
  nextUnlocksMap: Record<string, number>;
  nextBestStreak: number;
} {
  const nowMs = params.nowMs ?? Date.now();
  const buyTxs = params.transactions.filter((t) => t.type === 'BUY' || t.type === 'INITIAL_TOP_UP');
  const buyCount = buyTxs.length;
  const notedCount = params.transactions.filter((t) => t.note.trim().length > 0).length;

  // Hitung bulan-bulan lengkap (beli semua 3 aset atau checklist bulan ini 3/3)
  const monthAssets = new Map<string, Set<AchievementAssetId>>();
  for (const tx of buyTxs) {
    const ym = tx.date.slice(0, 7);
    if (!monthAssets.has(ym)) monthAssets.set(ym, new Set());
    monthAssets.get(ym)!.add(tx.assetId);
  }
  const currentYm = new Date(nowMs).toISOString().slice(0, 7);
  for (const aid of ['REKSADANA', 'ETF', 'BTC'] as AchievementAssetId[]) {
    if (params.checkedThisMonth[aid]) {
      if (!monthAssets.has(currentYm)) monthAssets.set(currentYm, new Set());
      monthAssets.get(currentYm)!.add(aid);
    }
  }

  const completeMonths = Array.from(monthAssets.entries())
    .filter(([, set]) => set.size >= 3)
    .map(([ym]) => ym)
    .sort();

  const completeSet = new Set(completeMonths);

  // Streak saat ini dengan toleransi bulan berjalan belum selesai
  let currentStreak = completeSet.has(currentYm) ? 1 : 0;
  const cursor = new Date(nowMs);
  for (let i = 0; i < 120; i++) {
    cursor.setMonth(cursor.getMonth() - 1);
    const key = cursor.toISOString().slice(0, 7);
    if (completeSet.has(key)) currentStreak++;
    else break;
  }

  // Rekor streak historis
  let maxHistorical = 0;
  let run = 0;
  let prevIdx: number | null = null;
  for (const ym of completeMonths) {
    const [y, m] = ym.split('-').map(Number);
    const idx = y * 12 + (m - 1);
    run = prevIdx !== null && idx === prevIdx + 1 ? run + 1 : 1;
    if (run > maxHistorical) maxHistorical = run;
    prevIdx = idx;
  }
  const bestStreak = Math.max(params.savedBestStreak, maxHistorical, currentStreak);
  const totalSavingMonths = monthAssets.size;

  // Evaluasi kondisi setiap lencana
  const maxAssetsSingleMonth = Array.from(monthAssets.values()).reduce((m, s) => Math.max(m, s.size), 0);
  const hasTrioMonth = completeMonths.length > 0 || maxAssetsSingleMonth >= 3;
  const isBalanced =
    params.totalPortfolioValue > 0 &&
    params.summaries.length > 0 &&
    params.summaries.every((s) => Math.abs(s.actualPct - s.asset.targetPct) <= 3);

  // Tahan Banting: cek kronologis apakah pernah beli saat nilai portofolio < total modal
  let boughtDuringLoss = false;
  const sortedChrono = [...params.transactions].sort((a, b) => a.date.localeCompare(b.date));
  const sortedPrices = [...params.priceHistory].sort((a, b) => a.date.localeCompare(b.date));
  const uMap: Record<AchievementAssetId, number> = { REKSADANA: 0, ETF: 0, BTC: 0 };
  const cMap: Record<AchievementAssetId, number> = { REKSADANA: 0, ETF: 0, BTC: 0 };
  const pMap: Record<AchievementAssetId, number> = { REKSADANA: 0, ETF: 0, BTC: 0 };
  let pIdx = 0;
  for (const tx of sortedChrono) {
    while (pIdx < sortedPrices.length && sortedPrices[pIdx].date <= tx.date) {
      pMap[sortedPrices[pIdx].assetId] = sortedPrices[pIdx].price;
      pIdx++;
    }
    if (tx.type !== 'SELL') {
      const totalC = cMap.REKSADANA + cMap.ETF + cMap.BTC;
      const totalV = uMap.REKSADANA * pMap.REKSADANA + uMap.ETF * pMap.ETF + uMap.BTC * pMap.BTC;
      if (totalC > 0 && totalV < totalC) {
        boughtDuringLoss = true;
        break;
      }
      uMap[tx.assetId] += tx.units;
      cMap[tx.assetId] += tx.amountIdr + tx.feeIdr;
    } else if (uMap[tx.assetId] > 0) {
      const avg = cMap[tx.assetId] / uMap[tx.assetId];
      const sold = Math.min(uMap[tx.assetId], tx.units);
      uMap[tx.assetId] -= sold;
      cMap[tx.assetId] = Math.max(0, cMap[tx.assetId] - avg * sold);
    }
    if (tx.pricePerUnit > 0) pMap[tx.assetId] = tx.pricePerUnit;
  }

  const completedGoalsCount = params.goals.filter((g) => {
    const cur = g.linkedToPortfolio ? params.totalPortfolioValue : g.savedIdr;
    return g.targetIdr > 0 && cur >= g.targetIdr;
  }).length;
  const efComplete = params.efTarget > 0 && params.efCollected >= params.efTarget;
  const efPct = params.efTarget > 0 ? Math.min(100, Math.round((params.efCollected / params.efTarget) * 100)) : 0;

  const evals: Record<string, { met: boolean; progressText: string; fraction: number }> = {
    LANGKAH_PERTAMA: { met: buyCount >= 1, progressText: `${Math.min(1, buyCount)}/1 beli`, fraction: buyCount >= 1 ? 1 : 0 },
    TIGA_BULAN_TEGUH: { met: bestStreak >= 3, progressText: `${Math.min(3, bestStreak)}/3 bulan`, fraction: Math.min(1, bestStreak / 3) },
    SETENGAH_TAHUN: { met: bestStreak >= 6, progressText: `${Math.min(6, bestStreak)}/6 bulan`, fraction: Math.min(1, bestStreak / 6) },
    SETAHUN_PENUH: { met: bestStreak >= 12, progressText: `${Math.min(12, bestStreak)}/12 bulan`, fraction: Math.min(1, bestStreak / 12) },
    TEPAT_WAKTU: { met: params.onTimeCheckCount >= 3, progressText: `${Math.min(3, params.onTimeCheckCount)}/3 tepat waktu`, fraction: Math.min(1, params.onTimeCheckCount / 3) },
    MODAL_100K: { met: params.totalInvestedCapital >= 100000, progressText: `${formatCompactRp(params.totalInvestedCapital)} / Rp 100 rb`, fraction: Math.min(1, params.totalInvestedCapital / 100000) },
    MODAL_500K: { met: params.totalInvestedCapital >= 500000, progressText: `${formatCompactRp(params.totalInvestedCapital)} / Rp 500 rb`, fraction: Math.min(1, params.totalInvestedCapital / 500000) },
    MODAL_1M: { met: params.totalInvestedCapital >= 1000000, progressText: `${formatCompactRp(params.totalInvestedCapital)} / Rp 1 jt`, fraction: Math.min(1, params.totalInvestedCapital / 1000000) },
    MODAL_5M: { met: params.totalInvestedCapital >= 5000000, progressText: `${formatCompactRp(params.totalInvestedCapital)} / Rp 5 jt`, fraction: Math.min(1, params.totalInvestedCapital / 5000000) },
    TIGA_SERANGKAI: { met: hasTrioMonth, progressText: `${Math.min(3, maxAssetsSingleMonth)}/3 aset sebulan`, fraction: Math.min(1, maxAssetsSingleMonth / 3) },
    SEIMBANG: { met: isBalanced, progressText: isBalanced ? 'Selisih <=3 poin' : 'Jaga selisih <=3 poin', fraction: isBalanced ? 1 : 0 },
    TAHAN_BANTING: { met: boughtDuringLoss, progressText: boughtDuringLoss ? '1/1 beli saat rugi' : '0/1 beli saat rugi', fraction: boughtDuringLoss ? 1 : 0 },
    PENULIS_ALASAN: { met: notedCount >= 5, progressText: `${Math.min(5, notedCount)}/5 catatan`, fraction: Math.min(1, notedCount / 5) },
    TARGET_TERCAPAI: { met: completedGoalsCount >= 1, progressText: `${Math.min(1, completedGoalsCount)}/1 target selesai`, fraction: completedGoalsCount >= 1 ? 1 : 0 },
    PERENCANA: { met: params.goals.length > 0, progressText: `${Math.min(1, params.goals.length)}/1 target dibuat`, fraction: params.goals.length > 0 ? 1 : 0 },
    DANA_AMAN: { met: efComplete, progressText: params.efTarget > 0 ? `${efPct}% dana darurat` : 'Belum ada target', fraction: efPct / 100 },
  };

  const nextUnlocksMap = { ...params.existingUnlocks };
  const newlyUnlocked: BadgeDef[] = [];

  const badges: BadgeStatusItem[] = BADGE_CATALOG.map((def, idx) => {
    const existingTs = nextUnlocksMap[def.id];
    const check = evals[def.id];
    if (existingTs) {
      return { def, unlocked: true, unlockedAt: existingTs, progressText: 'Tercapai', progressFraction: 1 };
    }
    if (check.met) {
      const ts = nowMs + idx;
      nextUnlocksMap[def.id] = ts;
      newlyUnlocked.push(def);
      return { def, unlocked: true, unlockedAt: ts, progressText: 'Tercapai', progressFraction: 1 };
    }
    return { def, unlocked: false, unlockedAt: null, progressText: check.progressText, progressFraction: check.fraction };
  });

  const unlockedCount = badges.filter((b) => b.unlocked).length;
  const totalXp =
    buyCount * 10 +
    completeMonths.length * 30 +
    currentStreak * 20 +
    unlockedCount * 25 +
    completedGoalsCount * 100;

  let currentLevel = LEVEL_TIERS[0];
  for (const tier of LEVEL_TIERS) {
    if (totalXp >= tier.minXp) currentLevel = tier;
  }
  const nextLevel = LEVEL_TIERS.find((t) => t.levelNumber === currentLevel.levelNumber + 1) ?? null;
  const xpIntoLevel = Math.max(0, totalXp - currentLevel.minXp);
  const xpSpan = nextLevel ? Math.max(1, nextLevel.minXp - currentLevel.minXp) : 1;
  const levelProgressFraction = nextLevel ? Math.min(1, xpIntoLevel / xpSpan) : 1;
  const xpNeededForNext = nextLevel ? Math.max(0, nextLevel.minXp - totalXp) : 0;

  const latestUnlocked = badges
    .filter((b) => b.unlocked)
    .sort((a, b) => (b.unlockedAt ?? 0) - (a.unlockedAt ?? 0))
    .slice(0, 2);

  return {
    snapshot: {
      totalXp,
      currentLevel,
      nextLevel,
      levelProgressFraction,
      xpIntoLevel,
      xpNeededForNext,
      currentStreakMonths: currentStreak,
      bestStreakMonths: bestStreak,
      totalSavingMonths,
      unlockedCount,
      totalBadgeCount: BADGE_CATALOG.length,
      badges,
      latestUnlocked,
    },
    newlyUnlocked,
    nextUnlocksMap,
    nextBestStreak: bestStreak,
  };
}

export function LevelShieldSvg({
  tier,
  size = 52,
  glow = true,
}: {
  tier: LevelTierDef;
  size?: number;
  glow?: boolean;
}) {
  const gradId = `shield-grad-${tier.levelNumber}`;
  const crown = tier.levelNumber >= 3;
  const topY = crown ? 22 : 12;

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={gradId} x1="20" y1={topY} x2="80" y2="92" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={tier.primaryColor} />
          <stop offset="100%" stopColor={tier.secondaryColor} />
        </linearGradient>
        <linearGradient id="shield-gold-rim" x1="15" y1="10" x2="85" y2="90" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF1B8" />
          <stop offset="50%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#947214" />
        </linearGradient>
      </defs>

      {glow && <circle cx="50" cy="50" r="46" fill="#D4AF37" fillOpacity="0.16" />}

      {crown && (
        <path
          d="M28 24 L33 11 L42 20 L50 6 L58 20 L67 11 L72 24 Z"
          fill="url(#shield-gold-rim)"
        />
      )}

      <path
        d={`M50 ${topY} L84 ${topY + 11} Q85 62 50 92 Q15 62 16 ${topY + 11} Z`}
        fill={`url(#${gradId})`}
        stroke="url(#shield-gold-rim)"
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <path
        d={`M50 ${topY + 5} L22 ${topY + 14} Q22 56 50 85 Z`}
        fill="#FFFFFF"
        fillOpacity="0.14"
      />

      {tier.levelNumber === 1 && (
        <path d="M36 59 L50 44 L64 59" stroke="#FFF1B8" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
      )}
      {tier.levelNumber === 2 && (
        <>
          <path d="M36 53 L50 42 L64 53" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M36 63 L50 52 L64 63" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {(tier.levelNumber === 3 || tier.levelNumber === 4) && (
        <polygon points="50,39 54,49 65,49 56,55 59,66 50,59 41,66 44,55 35,49 46,49" fill="#FFF1B8" />
      )}
      {tier.levelNumber === 5 && (
        <polygon points="50,39 63,54 50,69 37,54" fill="#FFFFFF" fillOpacity="0.92" />
      )}
      {tier.levelNumber === 6 && (
        <>
          <circle cx="50" cy="54" r="16" stroke="#FFF1B8" strokeWidth="3" />
          <polygon points="50,42 53,50 61,50 55,55 57,63 50,58 43,63 45,55 39,50 47,50" fill="#FFF1B8" />
        </>
      )}
      {tier.levelNumber >= 7 && (
        <>
          <circle cx="50" cy="55" r="18" stroke="#FFF1B8" strokeWidth="3.2" />
          <polygon points="41,47 59,47 64,54 50,69 36,54" fill="#FFFFFF" fillOpacity="0.95" />
        </>
      )}
    </svg>
  );
}

export function BadgeMedalSvg({
  badge,
  unlocked,
  size = 54,
  isDark = true,
}: {
  badge: BadgeDef;
  unlocked: boolean;
  size?: number;
  isDark?: boolean;
}) {
  const rimStroke = unlocked ? '#D4AF37' : isDark ? '#475569' : '#94A3B8';
  const fillBg = unlocked ? '#161D30' : isDark ? '#121725' : '#E7E1D3';
  const glyph = unlocked ? '#FFF1B8' : isDark ? '#64748B' : '#94A3B8';
  const accent = unlocked ? badge.categoryColor : isDark ? '#475569' : '#94A3B8';

  const variant = badge.shapeIndex % 3;

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      {variant === 0 && (
        <polygon
          points="50,7 80,19 93,50 80,81 50,93 20,81 7,50 20,19"
          fill={fillBg}
          stroke={rimStroke}
          strokeWidth="5.5"
          strokeLinejoin="round"
        />
      )}
      {variant === 1 && (
        <circle cx="50" cy="50" r="43" fill={fillBg} stroke={rimStroke} strokeWidth="5.5" />
      )}
      {variant === 2 && (
        <path
          d="M50 7 L88 21 Q88 68 50 93 Q12 68 12 21 Z"
          fill={fillBg}
          stroke={rimStroke}
          strokeWidth="5.5"
          strokeLinejoin="round"
        />
      )}

      {unlocked && <circle cx="50" cy="50" r="30" fill={badge.categoryColor} fillOpacity="0.16" />}

      {badge.shapeIndex === 0 && (
        <>
          <circle cx="42" cy="58" r="9" fill={accent} />
          <circle cx="58" cy="41" r="10" fill={glyph} />
        </>
      )}
      {badge.shapeIndex === 1 && (
        <>
          <line x1="36" y1="65" x2="36" y2="48" stroke={glyph} strokeWidth="6" strokeLinecap="round" />
          <line x1="50" y1="65" x2="50" y2="39" stroke={accent} strokeWidth="6" strokeLinecap="round" />
          <line x1="64" y1="65" x2="64" y2="31" stroke={glyph} strokeWidth="6" strokeLinecap="round" />
        </>
      )}
      {badge.shapeIndex === 2 && (
        <path d="M56 30 A20 20 0 1 0 70 64 A16 16 0 1 1 56 30 Z" fill={glyph} />
      )}
      {badge.shapeIndex === 3 && (
        <polygon points="50,27 56,42 72,42 59,51 64,67 50,57 36,67 41,51 28,42 44,42" fill={glyph} />
      )}
      {badge.shapeIndex === 4 && (
        <>
          <circle cx="50" cy="50" r="19" stroke={glyph} strokeWidth="4.5" />
          <path d="M50 38 V50 L60 56" stroke={accent} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {badge.shapeIndex === 5 && (
        <>
          <rect x="33" y="34" width="34" height="7" rx="3.5" fill={glyph} />
          <rect x="33" y="46" width="34" height="7" rx="3.5" fill={accent} />
          <rect x="33" y="58" width="34" height="7" rx="3.5" fill={glyph} />
        </>
      )}
      {badge.shapeIndex === 6 && (
        <>
          <rect x="31" y="37" width="38" height="26" rx="5" stroke={glyph} strokeWidth="4.5" />
          <circle cx="59" cy="50" r="4.5" fill={accent} />
        </>
      )}
      {badge.shapeIndex === 7 && (
        <polygon points="39,36 61,36 70,48 50,70 30,48" fill={accent} stroke={glyph} strokeWidth="3.5" strokeLinejoin="round" />
      )}
      {badge.shapeIndex === 8 && (
        <>
          <rect x="33" y="33" width="34" height="34" rx="6" stroke={glyph} strokeWidth="4.5" />
          <circle cx="50" cy="50" r="7.5" fill={accent} />
        </>
      )}
      {badge.shapeIndex === 9 && (
        <>
          <polygon points="50,33 35,61 65,61" stroke={glyph} strokeWidth="3.5" fill="none" />
          <circle cx="50" cy="33" r="5.5" fill={unlocked ? '#2ECC8F' : accent} />
          <circle cx="35" cy="61" r="5.5" fill={unlocked ? '#4F8CFF' : accent} />
          <circle cx="65" cy="61" r="5.5" fill={unlocked ? '#F7931A' : accent} />
        </>
      )}
      {badge.shapeIndex === 10 && (
        <>
          <line x1="32" y1="43" x2="68" y2="43" stroke={glyph} strokeWidth="4.5" strokeLinecap="round" />
          <line x1="50" y1="35" x2="50" y2="65" stroke={glyph} strokeWidth="4.5" strokeLinecap="round" />
          <line x1="39" y1="65" x2="61" y2="65" stroke={accent} strokeWidth="4.5" strokeLinecap="round" />
        </>
      )}
      {badge.shapeIndex === 11 && (
        <>
          <path d="M50 28 Q68 47 61 63 Q50 72 39 63 Q32 47 50 28 Z" fill={accent} />
          <circle cx="50" cy="55" r="5.5" fill={glyph} />
        </>
      )}
      {badge.shapeIndex === 12 && (
        <>
          <path d="M35 64 Q38 38 66 34 Q61 60 35 64 Z" fill={glyph} />
          <line x1="33" y1="66" x2="58" y2="42" stroke={accent} strokeWidth="3.5" strokeLinecap="round" />
        </>
      )}
      {badge.shapeIndex === 13 && (
        <>
          <line x1="38" y1="32" x2="38" y2="68" stroke={glyph} strokeWidth="4.5" strokeLinecap="round" />
          <polygon points="38,33 67,42 38,51" fill={accent} />
        </>
      )}
      {badge.shapeIndex === 14 && (
        <>
          <circle cx="50" cy="50" r="19" stroke={glyph} strokeWidth="4.5" />
          <polygon points="60,40 53,53 40,60 47,47" fill={accent} />
        </>
      )}
      {badge.shapeIndex === 15 && (
        <>
          <circle cx="50" cy="50" r="18" stroke={glyph} strokeWidth="6" />
          <circle cx="50" cy="50" r="7.5" fill={accent} />
        </>
      )}
    </svg>
  );
}

export function CelebrationModal({
  event,
  isDark,
  onDismiss,
}: {
  event: CelebrationItem;
  isDark: boolean;
  onDismiss: () => void;
}) {
  const reducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  useEffect(() => {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(45);
    }
  }, [event]);

  const isLevel = event.kind === 'level';
  const cardBg = isDark ? 'bg-[#131826] text-[#F2F4F8] border-[#D4AF37]/60' : 'bg-white text-[#121826] border-[#B68E1E]/60';
  const subText = isDark ? 'text-[#8A93A8]' : 'text-[#5D667B]';

  const confetti = useMemo(() => {
    const count = isLevel ? 22 : 14;
    return Array.from({ length: count }, (_, i) => {
      const angle = (2 * Math.PI * i) / count;
      const dist = 82 + ((i * 23) % 48);
      return {
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist,
        color: ['#FFF1B8', '#D4AF37', '#2ECC8F', '#4F8CFF'][i % 4],
      };
    });
  }, [isLevel]);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-5">
      <div className={`relative w-full max-w-sm rounded-[24px] border p-6 text-center space-y-4 overflow-hidden ${cardBg}`}>
        {!reducedMotion && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            {confetti.map((c, idx) => (
              <span
                key={idx}
                className="absolute w-2 h-2 rounded-full opacity-75 animate-ping"
                style={{
                  transform: `translate(${c.x}px, ${c.y - 40}px)`,
                  backgroundColor: c.color,
                  animationDuration: '1.6s',
                }}
              />
            ))}
          </div>
        )}

        <div className="relative text-xs font-bold tracking-widest text-[#D4AF37]">
          {isLevel ? 'NAIK LEVEL!' : 'LENCANA TERBUKA!'}
        </div>

        <div className={`relative flex justify-center py-2 ${reducedMotion ? '' : 'animate-bounce'}`} style={{ animationIterationCount: 1, animationDuration: '0.6s' }}>
          {event.kind === 'badge' ? (
            <BadgeMedalSvg badge={event.badge} unlocked={true} size={108} isDark={isDark} />
          ) : (
            <LevelShieldSvg tier={event.level} size={118} glow={true} />
          )}
        </div>

        <div className="relative space-y-1.5">
          <h3 className="font-display font-bold text-xl">
            {event.kind === 'badge' ? event.badge.name : `Level ${event.level.levelNumber}: ${event.level.title}`}
          </h3>
          <div
            className="text-xs font-semibold"
            style={{ color: event.kind === 'badge' ? event.badge.categoryColor : '#D4AF37' }}
          >
            {event.kind === 'badge'
              ? `${event.badge.categoryLabel} • +25 XP`
              : `${event.totalXp.toLocaleString('id-ID')} XP Terkumpul`}
          </div>
          <p className={`text-xs leading-relaxed ${subText}`}>
            {event.kind === 'badge' ? event.badge.description : event.level.description}
          </p>
        </div>

        <button
          onClick={onDismiss}
          className="relative w-full min-h-[48px] rounded-xl bg-[#D4AF37] text-[#0A0E17] text-sm font-bold hover:brightness-105 transition"
        >
          Keren!
        </button>
      </div>
    </div>
  );
}

export function ProfilPencapaianPage({
  snapshot,
  totalInvestedCapital,
  hideBalance,
  isDark,
  onOpenPengaturan,
}: {
  snapshot: AchievementSnapshot;
  totalInvestedCapital: number;
  hideBalance: boolean;
  isDark: boolean;
  onOpenPengaturan: () => void;
}) {
  const [filter, setFilter] = useState<'ALL' | 'UNLOCKED' | 'LOCKED'>('ALL');
  const [detailBadge, setDetailBadge] = useState<BadgeStatusItem | null>(null);
  const [displayXp, setDisplayXp] = useState(snapshot.totalXp);

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setDisplayXp(snapshot.totalXp);
      return;
    }
    const startVal = displayXp;
    const target = snapshot.totalXp;
    if (startVal === target) return;
    const startTime = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const p = Math.min(1, (now - startTime) / 550);
      setDisplayXp(Math.round(startVal + (target - startVal) * p));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshot.totalXp]);

  const cardCls = isDark ? 'bg-[#131826] border-[#D4AF37]/30' : 'bg-white border-[#B68E1E]/35 shadow-sm';
  const elevCls = isDark ? 'bg-[#1B2235] border-[#2A3350]' : 'bg-[#F2ECE0] border-[#E3DAC6]';
  const subText = isDark ? 'text-[#8A93A8]' : 'text-[#5D667B]';
  const goldText = isDark ? 'text-[#D4AF37]' : 'text-[#B68E1E]';

  const filteredBadges = snapshot.badges.filter((b) => {
    if (filter === 'UNLOCKED') return b.unlocked;
    if (filter === 'LOCKED') return !b.unlocked;
    return true;
  });

  const formatDate = (ts: number | null) => {
    if (!ts) return 'Belum terbuka';
    return new Date(ts).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  return (
    <div className="space-y-4">
      {/* Header Profil & Tombol Fitur Pengaturan */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-lg">Profil &amp; Pencapaian</h1>
          <p className={`text-xs ${subText}`}>Level dan lencana dihitung otomatis 100% offline</p>
        </div>
        <button
          type="button"
          onClick={onOpenPengaturan}
          className={`min-h-[48px] px-4 py-2 rounded-xl border border-[#D4AF37]/45 text-xs font-semibold inline-flex items-center gap-2 transition hover:brightness-110 ${elevCls} ${goldText}`}
        >
          <Settings className="w-4 h-4" />
          <span>Pengaturan</span>
        </button>
      </div>

      {/* Header Level */}
      <div className={`rounded-[22px] border p-5 sm:p-6 text-center space-y-3 ${cardCls}`}>
        <div className="mx-auto w-28 h-28 rounded-full bg-[#D4AF37]/12 flex items-center justify-center">
          <LevelShieldSvg tier={snapshot.currentLevel} size={92} glow={true} />
        </div>
        <div>
          <div className={`text-xs font-bold tracking-wider ${goldText}`}>
            LEVEL {snapshot.currentLevel.levelNumber}
          </div>
          <div className="font-display font-bold text-2xl mt-0.5">{snapshot.currentLevel.title}</div>
          <div className={`text-xs mt-1 ${subText}`}>Poin Pencapaian</div>
          <div className={`font-display font-bold text-xl tabular-nums ${goldText}`}>
            {displayXp.toLocaleString('id-ID')} XP
          </div>
        </div>

        <div className="space-y-2 pt-1">
          <div className={`h-2.5 rounded-full overflow-hidden ${isDark ? 'bg-[#0A0E17]/75' : 'bg-[#E3DAC6]'}`}>
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#D4AF37] to-[#FFF1B8] transition-all duration-500"
              style={{ width: `${Math.round(snapshot.levelProgressFraction * 100)}%` }}
            />
          </div>
          <div className={`flex flex-wrap justify-between gap-2 text-xs ${subText}`}>
            <span>{snapshot.currentLevel.description}</span>
            <span className={`font-semibold ${goldText}`}>
              {snapshot.nextLevel
                ? `${snapshot.xpNeededForNext.toLocaleString('id-ID')} XP ke ${snapshot.nextLevel.title}`
                : 'Level Tertinggi Tercapai'}
            </span>
          </div>
        </div>
      </div>

      {/* Statistik Bento Kecil */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className={`rounded-[20px] border p-4 ${cardCls}`}>
          <div className={`text-xs flex items-center gap-1.5 ${subText}`}>
            <Flame className="w-3.5 h-3.5 text-[#F7931A]" /> Streak Saat Ini
          </div>
          <div className="font-display font-bold text-lg mt-1 text-[#F7931A]">{snapshot.currentStreakMonths} bulan</div>
        </div>
        <div className={`rounded-[20px] border p-4 ${cardCls}`}>
          <div className={`text-xs flex items-center gap-1.5 ${subText}`}>
            <Trophy className="w-3.5 h-3.5 text-[#D4AF37]" /> Rekor Streak
          </div>
          <div className={`font-display font-bold text-lg mt-1 ${goldText}`}>{snapshot.bestStreakMonths} bulan</div>
        </div>
        <div className={`rounded-[20px] border p-4 ${cardCls}`}>
          <div className={`text-xs ${subText}`}>Total Bulan Menabung</div>
          <div className="font-display font-bold text-lg mt-1 text-[#2ECC8F]">{snapshot.totalSavingMonths} bulan</div>
        </div>
        <div className={`rounded-[20px] border p-4 ${cardCls}`}>
          <div className={`text-xs ${subText}`}>Total Modal Masuk</div>
          <div className="font-display font-bold text-lg mt-1 text-[#4F8CFF]">
            {formatCompactRp(totalInvestedCapital, hideBalance)}
          </div>
        </div>
        <div className={`col-span-2 sm:col-span-1 rounded-[20px] border p-4 ${cardCls}`}>
          <div className={`text-xs flex items-center gap-1.5 ${subText}`}>
            <Award className="w-3.5 h-3.5 text-[#D4AF37]" /> Lencana Terbuka
          </div>
          <div className={`font-display font-bold text-lg mt-1 ${goldText}`}>
            {snapshot.unlockedCount}/{snapshot.totalBadgeCount}
          </div>
        </div>
      </div>

      {/* Empty State jika 0 pencapaian */}
      {snapshot.unlockedCount === 0 && snapshot.totalXp === 0 && (
        <div className={`rounded-[20px] border p-5 text-center space-y-1 ${elevCls}`}>
          <div className={`font-display font-bold text-base ${goldText}`}>
            Perjalananmu dimulai dari satu pembelian.
          </div>
          <p className={`text-xs ${subText}`}>
            Catat pembelian pertamamu untuk membuka lencana Langkah Pertama dan mengumpulkan XP.
          </p>
        </div>
      )}

      {/* Koleksi Lencana + Filter Chip */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display font-bold text-base">Koleksi Lencana</h2>
          <div className="flex gap-1.5">
            {([
              { id: 'ALL', label: 'Semua' },
              { id: 'UNLOCKED', label: 'Terbuka' },
              { id: 'LOCKED', label: 'Terkunci' },
            ] as const).map((chip) => (
              <button
                key={chip.id}
                onClick={() => setFilter(chip.id)}
                className={`px-3.5 min-h-[38px] rounded-xl border text-xs font-semibold transition ${
                  filter === chip.id ? 'bg-[#D4AF37]/20 border-[#D4AF37] text-[#D4AF37]' : elevCls
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {filteredBadges.map((item) => (
            <button
              key={item.def.id}
              onClick={() => setDetailBadge(item)}
              className={`rounded-[20px] border p-4 text-center flex flex-col items-center justify-between gap-2 transition hover:-translate-y-0.5 ${
                item.unlocked ? `${elevCls} border-[#D4AF37]/45` : cardCls
              }`}
            >
              <div className="relative">
                <BadgeMedalSvg badge={item.def} unlocked={item.unlocked} size={62} isDark={isDark} />
                {!item.unlocked && (
                  <span className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full border flex items-center justify-center ${elevCls}`}>
                    <Lock className="w-3 h-3 text-[#8A93A8]" />
                  </span>
                )}
              </div>

              <div className="space-y-1 w-full">
                <div className={`text-xs font-bold line-clamp-2 ${item.unlocked ? goldText : ''}`}>
                  {item.def.name}
                </div>
                {item.unlocked ? (
                  <div className="text-[11px] font-medium text-[#2ECC8F]">{formatDate(item.unlockedAt)}</div>
                ) : (
                  <>
                    <div className={`text-[11px] line-clamp-2 ${subText}`}>{item.def.requirementText}</div>
                    <div className={`h-1 rounded-full overflow-hidden mt-1.5 ${isDark ? 'bg-[#0A0E17]/70' : 'bg-[#E3DAC6]'}`}>
                      <div
                        className="h-full bg-[#8A93A8]"
                        style={{ width: `${Math.round(item.progressFraction * 100)}%` }}
                      />
                    </div>
                    <div className={`text-[10px] font-semibold ${subText}`}>{item.progressText}</div>
                  </>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Sheet Detail Lencana */}
      {detailBadge && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setDetailBadge(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full sm:max-w-md rounded-t-[26px] sm:rounded-[24px] border p-6 space-y-4 ${cardCls}`}
          >
            <div className="flex justify-end">
              <button
                onClick={() => setDetailBadge(null)}
                className={`p-2 rounded-xl border ${elevCls}`}
                aria-label="Tutup detail lencana"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-col items-center text-center space-y-2">
              <BadgeMedalSvg badge={detailBadge.def} unlocked={detailBadge.unlocked} size={96} isDark={isDark} />
              <div
                className="text-[11px] font-bold tracking-wider uppercase"
                style={{ color: detailBadge.unlocked ? detailBadge.def.categoryColor : '#8A93A8' }}
              >
                {detailBadge.def.categoryLabel}
              </div>
              <h3 className="font-display font-bold text-xl">{detailBadge.def.name}</h3>
              <p className={`text-xs leading-relaxed ${subText}`}>{detailBadge.def.description}</p>
            </div>

            <div className={`rounded-2xl border p-4 space-y-2 text-xs ${elevCls}`}>
              <div className="flex justify-between gap-4">
                <span className={subText}>Syarat</span>
                <span className="font-semibold text-right">{detailBadge.def.requirementText}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className={subText}>Progres</span>
                <span className={`font-semibold ${detailBadge.unlocked ? goldText : ''}`}>
                  {detailBadge.unlocked ? 'Selesai (+25 XP)' : detailBadge.progressText}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className={subText}>Status</span>
                <span className={`font-semibold ${detailBadge.unlocked ? 'text-[#2ECC8F]' : subText}`}>
                  {detailBadge.unlocked ? `Didapat ${formatDate(detailBadge.unlockedAt)}` : 'Belum terbuka'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
