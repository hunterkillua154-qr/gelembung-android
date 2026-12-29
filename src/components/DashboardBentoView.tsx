import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Code2,
  Package,
  Receipt,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import { PosPersistedState, PosTab } from '../types/posTypes';
import { formatRupiah, getLocalDateKey } from '../utils/posFormat';
import { CountUpValue, EmptyStateIllustration } from './BentoPrimitives';

interface DashboardBentoViewProps {
  state: PosPersistedState;
  onNavigate: (tab: PosTab) => void;
  onLoadSeedDemo: () => void;
}

function renderTextWithEditorialAmpersand(text: string): React.ReactNode {
  if (!text.includes('&')) return text;
  const parts = text.split('&');
  return parts.map((part, idx) => (
    <React.Fragment key={idx}>
      {part}
      {idx < parts.length - 1 && (
        <span className="font-display font-semibold">&amp;</span>
      )}
    </React.Fragment>
  ));
}

export const DashboardBentoView: React.FC<DashboardBentoViewProps> = ({
  state,
  onNavigate,
  onLoadSeedDemo,
}) => {
  const [hoveredDayKey, setHoveredDayKey] = useState<string | null>(null);
  const todayKey = getLocalDateKey();

  const metrics = useMemo(() => {
    const todayTxs = state.transactions.filter(
      (tx) => getLocalDateKey(new Date(tx.createdAt)) === todayKey
    );
    const todayRevenue = todayTxs.reduce((acc, tx) => acc + tx.totalAmount, 0);
    const todayGrossProfit = todayTxs.reduce((acc, tx) => acc + tx.grossProfit, 0);
    const todayCount = todayTxs.length;

    // Hitung 7 hari terakhir untuk grafik penjualan
    const chartDays: Array<{ key: string; label: string; total: number; count: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = getLocalDateKey(d);
      const label = new Intl.DateTimeFormat('id-ID', { weekday: 'short' }).format(d);
      const dayTxs = state.transactions.filter(
        (tx) => getLocalDateKey(new Date(tx.createdAt)) === key
      );
      chartDays.push({
        key,
        label,
        total: dayTxs.reduce((s, t) => s + t.totalAmount, 0),
        count: dayTxs.length,
      });
    }

    // Produk terlaris dari seluruh riwayat
    const qtyByProduct = new Map<string, { name: string; qty: number; revenue: number }>();
    for (const tx of state.transactions) {
      for (const item of tx.items) {
        const cur = qtyByProduct.get(item.productId) ?? {
          name: item.productName,
          qty: 0,
          revenue: 0,
        };
        cur.qty += item.quantity;
        cur.revenue += item.subtotal;
        qtyByProduct.set(item.productId, cur);
      }
    }
    const topProducts = Array.from(qtyByProduct.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 4);

    const lowOrEmptyProducts = state.products
      .filter((p) => p.stock <= p.minStock)
      .sort((a, b) => a.stock - b.stock);

    return {
      todayRevenue,
      todayGrossProfit,
      todayCount,
      chartDays,
      topProducts,
      lowOrEmptyProducts,
    };
  }, [state.transactions, state.products, todayKey]);

  const maxChartTotal = Math.max(
    1,
    ...metrics.chartDays.map((d) => d.total)
  );

  const activeChartDay =
    metrics.chartDays.find((d) => d.key === hoveredDayKey) ??
    metrics.chartDays[metrics.chartDays.length - 1];

  const todayFormatted = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  return (
    <div className="space-y-6">
      {/* Header sambutan */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#4A6555] dark:text-[#A8C3A0]">
            <span className="font-store-title text-sm tracking-wide">
              {renderTextWithEditorialAmpersand(state.profile.storeName)}
            </span>{' '}
            · {todayFormatted} · Mode Offline Lokal
          </p>
          <h1 className="font-greeting-warm text-2xl sm:text-3xl text-[#112A1E] dark:text-[#EDF3EE]">
            {renderTextWithEditorialAmpersand(`Halo, ${state.profile.ownerName}`)}
          </h1>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('kasir')}
            className="min-h-[44px] rounded-2xl bg-[#0F5132] hover:bg-[#14532D] text-[#FAF7F0] border border-[#C9A961]/60 px-5 py-2.5 text-sm font-semibold cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors shadow-sm"
          >
            <ShoppingBag className="h-4 w-4 text-[#C9A961]" />
            Mulai Transaksi Kasir
          </button>
        </div>
      </div>

      {state.products.length === 0 && state.transactions.length === 0 ? (
        <EmptyStateIllustration
          title="Toko Anda Siap Digunakan"
          description="Belum ada produk atau transaksi tersimpan. Tambahkan produk pertama Anda atau muat data contoh agar bisa langsung mencoba seluruh fitur kasir."
          actionLabel="Muat Data Contoh Demo"
          onAction={onLoadSeedDemo}
        />
      ) : (
        /* BENTO GRID UTAMA */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5">
          {/* Kartu 2x2 / 2x1: Omzet Hari Ini (Gradient Emerald & Champagne Gold) */}
          <div className="bento-card md:col-span-2 rounded-[26px] bg-gradient-to-br from-[#0F5132] via-[#14532D] to-[#0B3B24] text-[#FAF7F0] border border-[#C9A961]/55 p-6 sm:p-7 flex flex-col justify-between gap-6 shadow-md">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                {state.profile.logoUrl && (
                  <img
                    src={state.profile.logoUrl}
                    alt={state.profile.storeName}
                    referrerPolicy="no-referrer"
                    className="h-12 w-12 rounded-2xl object-cover border border-[#C9A961]/60 bg-[#FAF7F0]"
                  />
                )}
                <div>
                  <p className="font-store-title text-sm text-[#DDEBDD] opacity-95">
                    {renderTextWithEditorialAmpersand(state.profile.storeName)}
                  </p>
                  <p className="text-sm font-semibold text-[#F4E7C1]">Omzet Penjualan Hari Ini</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('laporan')}
                aria-label="Lihat laporan lengkap"
                className="min-h-[40px] min-w-[40px] rounded-xl border border-[#C9A961]/45 bg-white/10 hover:bg-white/20 flex items-center justify-center text-[#F4E7C1] cursor-pointer transition-colors"
              >
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-1">
              <p className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
                <CountUpValue value={metrics.todayRevenue} isCurrency />
              </p>
              <p className="text-xs text-[#DDEBDD]">
                {metrics.todayCount} transaksi selesai hari ini · Laba kotor{' '}
                <span className="font-semibold text-[#F4E7C1] tabular-nums">
                  {formatRupiah(metrics.todayGrossProfit)}
                </span>
              </p>
            </div>

            <div className="pt-4 border-t border-[#C9A961]/30 flex flex-wrap items-center justify-between gap-3 text-xs text-[#DDEBDD]">
              <span>Data tersimpan 100% lokal di perangkat</span>
              <button
                type="button"
                onClick={() => onNavigate('kasir')}
                className="font-semibold text-[#F4E7C1] hover:underline cursor-pointer"
              >
                Buka Layar Kasir →
              </button>
            </div>
          </div>

          {/* Kartu 1x1: Laba Kotor Hari Ini (Sage lembut) */}
          <div className="bento-card rounded-[26px] bg-[#DDEBDD] dark:bg-[#173123] border border-[#C9A961]/35 p-6 flex flex-col justify-between gap-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#14532D] dark:text-[#A8C3A0]">
                Laba Kotor Hari Ini
              </span>
              <TrendingUp className="h-5 w-5 text-[#C9A961]" />
            </div>
            <div>
              <p className="font-display text-2xl sm:text-3xl font-bold text-[#0F5132] dark:text-[#EDF3EE]">
                <CountUpValue value={metrics.todayGrossProfit} isCurrency />
              </p>
              <p className="text-xs text-[#355242] dark:text-[#A9C2B2] mt-1">
                Omzet dikurangi total HPP modal
              </p>
            </div>
          </div>

          {/* Kartu 1x1: Jumlah Transaksi Hari Ini */}
          <div className="bento-card rounded-[26px] bg-[#FFFDF8] dark:bg-[#13261C] border border-[#C9A961]/35 p-6 flex flex-col justify-between gap-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#4A6555] dark:text-[#A8C3A0]">
                Transaksi Hari Ini
              </span>
              <Receipt className="h-5 w-5 text-[#C9A961]" />
            </div>
            <div>
              <p className="font-display text-2xl sm:text-3xl font-bold text-[#112A1E] dark:text-[#EDF3EE]">
                <CountUpValue value={metrics.todayCount} />
              </p>
              <p className="text-xs text-[#4A6555] dark:text-[#A9C2B2] mt-1">
                {state.holdOrders.length} pesanan tertahan di kasir
              </p>
            </div>
          </div>

          {/* Kartu 2x1: Grafik Penjualan 7 Hari */}
          <div className="bento-card md:col-span-2 rounded-[26px] bg-[#FFFDF8] dark:bg-[#13261C] border border-[#C9A961]/35 p-6 space-y-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#112A1E] dark:text-[#EDF3EE]">
                  Grafik Penjualan 7 Hari
                </h2>
                <p className="text-xs text-[#4A6555] dark:text-[#A9C2B2] mt-0.5">
                  {activeChartDay.label} · {activeChartDay.count} transaksi ·{' '}
                  <span className="font-semibold text-[#0F5132] dark:text-[#A8C3A0] tabular-nums">
                    {formatRupiah(activeChartDay.total)}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('laporan')}
                className="text-xs font-semibold text-[#0F5132] dark:text-[#C9A961] hover:underline cursor-pointer"
              >
                Rincian Laporan →
              </button>
            </div>

            <div className="grid grid-cols-7 gap-2 items-end h-40 pt-3">
              {metrics.chartDays.map((day) => {
                const heightPct = Math.max(8, Math.round((day.total / maxChartTotal) * 100));
                const isActive = activeChartDay.key === day.key;
                return (
                  <button
                    key={day.key}
                    type="button"
                    onMouseEnter={() => setHoveredDayKey(day.key)}
                    onClick={() => setHoveredDayKey(day.key)}
                    className="flex flex-col items-center gap-2 h-full justify-end cursor-pointer group"
                  >
                    <div className="w-full max-w-[38px] h-28 flex items-end justify-center">
                      <div
                        style={{ height: `${heightPct}%` }}
                        className={`w-full rounded-t-xl transition-all duration-200 border ${
                          isActive
                            ? 'bg-[#0F5132] dark:bg-[#A8C3A0] border-[#C9A961]'
                            : 'bg-[#DDEBDD] dark:bg-[#1E3A2B] border-transparent group-hover:bg-[#A8C3A0]'
                        }`}
                      />
                    </div>
                    <span
                      className={`text-[11px] font-medium ${
                        isActive
                          ? 'text-[#0F5132] dark:text-[#C9A961] font-semibold'
                          : 'text-[#4A6555] dark:text-[#A9C2B2]'
                      }`}
                    >
                      {day.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Kartu 1x1: Produk Terlaris */}
          <div className="bento-card rounded-[26px] bg-[#FFFDF8] dark:bg-[#13261C] border border-[#C9A961]/35 p-6 space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#112A1E] dark:text-[#EDF3EE]">
                Produk Terlaris
              </h2>
              <Package className="h-4 w-4 text-[#C9A961]" />
            </div>

            {metrics.topProducts.length === 0 ? (
              <p className="text-xs text-[#4A6555] dark:text-[#A9C2B2]">
                Belum ada penjualan tercatat.
              </p>
            ) : (
              <div className="divide-y divide-[#DDEBDD] dark:divide-[#203B2C]">
                {metrics.topProducts.map((item, idx) => (
                  <div key={item.name} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#112A1E] dark:text-[#EDF3EE] truncate">
                        {idx + 1}. {item.name}
                      </p>
                      <p className="text-[11px] text-[#4A6555] dark:text-[#A9C2B2] tabular-nums">
                        {formatRupiah(item.revenue)}
                      </p>
                    </div>
                    <span className="text-xs font-mono-tabular font-semibold text-[#0F5132] dark:text-[#A8C3A0] shrink-0">
                      {item.qty} terjual
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Kartu 1x1: Peringatan Stok Menipis */}
          <div className="bento-card rounded-[26px] bg-[#FFFDF8] dark:bg-[#13261C] border border-[#C9A961]/35 p-6 space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#112A1E] dark:text-[#EDF3EE]">
                Perhatian Stok
              </h2>
              <AlertCircle className="h-4 w-4 text-[#B45309] dark:text-[#FBBF24]" />
            </div>

            {metrics.lowOrEmptyProducts.length === 0 ? (
              <p className="text-xs text-[#355242] dark:text-[#A9C2B2]">
                Semua stok produk dalam batas aman.
              </p>
            ) : (
              <div className="divide-y divide-[#DDEBDD] dark:divide-[#203B2C]">
                {metrics.lowOrEmptyProducts.slice(0, 4).map((p) => (
                  <div key={p.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#112A1E] dark:text-[#EDF3EE] truncate">
                        {p.name}
                      </p>
                      <p className="text-[11px] text-[#4A6555] dark:text-[#A9C2B2]">
                        Batas min. {p.minStock} {p.unit}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-semibold shrink-0 tabular-nums ${
                        p.stock === 0
                          ? 'text-[#9E2A2B] dark:text-[#F87171]'
                          : 'text-[#B45309] dark:text-[#FBBF24]'
                      }`}
                    >
                      {p.stock === 0 ? 'Habis' : `${p.stock} ${p.unit}`}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => onNavigate('produk')}
              className="text-xs font-semibold text-[#0F5132] dark:text-[#C9A961] hover:underline cursor-pointer"
            >
              Kelola Stok &amp; Restock →
            </button>
          </div>

          {/* Kartu 4x1 / Banner Proyek Android Kotlin */}
          <div className="bento-card md:col-span-2 lg:col-span-4 rounded-[26px] bg-[#EFE9DA] dark:bg-[#172B20] border border-[#C9A961]/45 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3.5">
              <div className="h-12 w-12 rounded-2xl bg-[#0F5132] text-[#C9A961] flex items-center justify-center shrink-0">
                <Code2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-base sm:text-lg font-semibold text-[#112A1E] dark:text-[#EDF3EE]">
                  Kode Lengkap Android Studio (Kotlin + Jetpack Compose + Room SQLite)
                </h3>
                <p className="text-xs sm:text-sm text-[#4A6555] dark:text-[#A9C2B2]">
                  Buka tab Kode Android untuk melihat struktur folder, menyalin tiap file, mengunduh proyek (.zip), dan mengikuti panduan membuat APK.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('android')}
              className="min-h-[44px] rounded-2xl bg-[#0F5132] hover:bg-[#14532D] text-[#FAF7F0] border border-[#C9A961]/55 px-5 py-2.5 text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              Buka Kode Android
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
