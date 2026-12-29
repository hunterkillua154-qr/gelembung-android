import React, { useMemo, useState } from 'react';
import {
  Check,
  Download,
  Edit3,
  FileText,
  Image as ImageIcon,
  Minus,
  Plus,
  Printer,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import {
  DiscountType,
  Expense,
  PaymentMethod,
  SaleTransaction,
  StoreProfile,
} from '../types/posTypes';
import {
  buildReceiptText,
  downloadCsvFile,
  formatDateId,
  formatDateTimeId,
  formatRupiah,
  getLocalDateKey,
  shareOrDownloadReceiptPng,
  triggerPrintHtml,
} from '../utils/posFormat';
import { ConfirmDialog, EmptyStateIllustration } from './BentoPrimitives';

interface ReportsExpensesViewProps {
  profile: StoreProfile;
  transactions: SaleTransaction[];
  expenses: Expense[];
  onUpdateTransaction: (updated: SaleTransaction) => void;
  onCancelTransaction: (txId: string) => void;
  onSaveExpense: (
    payload: Omit<Expense, 'id' | 'createdAt'>,
    existingId?: string
  ) => void;
  onDeleteExpense: (id: string) => void;
}

type PeriodMode = 'hari' | 'minggu' | 'bulan' | 'kustom';
type SubTab = 'ringkasan' | 'transaksi' | 'pengeluaran';
const EXPENSE_CATEGORIES = [
  'Bahan Baku',
  'Listrik & Air',
  'Kemasan',
  'Sewa Tempat',
  'Transportasi',
  'Lainnya',
];
const PAYMENT_METHODS: PaymentMethod[] = ['Tunai', 'QRIS', 'Transfer', 'Lainnya'];

export const ReportsExpensesView: React.FC<ReportsExpensesViewProps> = ({
  profile,
  transactions,
  expenses,
  onUpdateTransaction,
  onCancelTransaction,
  onSaveExpense,
  onDeleteExpense,
}) => {
  const [subTab, setSubTab] = useState<SubTab>('ringkasan');
  const [period, setPeriod] = useState<PeriodMode>('minggu');
  const todayKey = getLocalDateKey();
  const [customStart, setCustomStart] = useState(todayKey);
  const [customEnd, setCustomEnd] = useState(todayKey);

  // Modal pengeluaran
  const [expModalOpen, setExpModalOpen] = useState(false);
  const [editingExp, setEditingExp] = useState<Expense | null>(null);
  const [expTitle, setExpTitle] = useState('');
  const [expCat, setExpCat] = useState('Bahan Baku');
  const [expAmount, setExpAmount] = useState('');
  const [expDate, setExpDate] = useState(todayKey);
  const [expNote, setExpNote] = useState('');
  const [expError, setExpError] = useState<string | null>(null);

  // Pratinjau & koreksi transaksi
  const [previewTx, setPreviewTx] = useState<SaleTransaction | null>(null);
  const [previewCopied, setPreviewCopied] = useState(false);
  const [editingTx, setEditingTx] = useState<SaleTransaction | null>(null);

  // Konfirmasi hapus
  const [confirmAction, setConfirmAction] = useState<{
    kind: 'tx' | 'expense';
    id: string;
    label: string;
  } | null>(null);

  const dateRange = useMemo(() => {
    const now = new Date();
    const endKey = getLocalDateKey(now);
    if (period === 'hari') {
      return { startKey: endKey, endKey };
    }
    if (period === 'minggu') {
      const start = new Date(now);
      start.setDate(now.getDate() - 6);
      return { startKey: getLocalDateKey(start), endKey };
    }
    if (period === 'bulan') {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      return { startKey: getLocalDateKey(start), endKey };
    }
    const s = customStart <= customEnd ? customStart : customEnd;
    const e = customStart <= customEnd ? customEnd : customStart;
    return { startKey: s, endKey: e };
  }, [period, customStart, customEnd]);

  const filteredTransactions = useMemo(
    () =>
      transactions.filter((tx) => {
        const key = getLocalDateKey(new Date(tx.createdAt));
        return key >= dateRange.startKey && key <= dateRange.endKey;
      }),
    [transactions, dateRange]
  );

  const filteredExpenses = useMemo(
    () =>
      expenses.filter(
        (ex) => ex.dateIso >= dateRange.startKey && ex.dateIso <= dateRange.endKey
      ),
    [expenses, dateRange]
  );

  const summary = useMemo(() => {
    const omzet = filteredTransactions.reduce((s, t) => s + t.totalAmount, 0);
    const hpp = filteredTransactions.reduce((s, t) => s + t.totalCost, 0);
    const grossProfit = filteredTransactions.reduce((s, t) => s + t.grossProfit, 0);
    const totalExpenses = filteredExpenses.reduce((s, e) => s + e.amount, 0);
    const netProfit = grossProfit - totalExpenses;

    const byPayment: Record<PaymentMethod, { count: number; total: number }> = {
      Tunai: { count: 0, total: 0 },
      QRIS: { count: 0, total: 0 },
      Transfer: { count: 0, total: 0 },
      Lainnya: { count: 0, total: 0 },
    };
    const productStats = new Map<string, { name: string; qty: number; total: number }>();

    for (const tx of filteredTransactions) {
      byPayment[tx.paymentMethod].count += 1;
      byPayment[tx.paymentMethod].total += tx.totalAmount;
      for (const item of tx.items) {
        const cur = productStats.get(item.productId) ?? {
          name: item.productName,
          qty: 0,
          total: 0,
        };
        cur.qty += item.quantity;
        cur.total += item.subtotal;
        productStats.set(item.productId, cur);
      }
    }

    const topProducts = Array.from(productStats.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 6);

    return {
      omzet,
      hpp,
      grossProfit,
      totalExpenses,
      netProfit,
      byPayment,
      topProducts,
    };
  }, [filteredTransactions, filteredExpenses]);

  const handleExportCsv = () => {
    const rows: Array<Array<string | number>> = [
      ['Laporan Usaha', profile.storeName],
      ['Periode', `${dateRange.startKey} s/d ${dateRange.endKey}`],
      ['Omzet', summary.omzet],
      ['HPP (Modal)', summary.hpp],
      ['Laba Kotor', summary.grossProfit],
      ['Total Pengeluaran', summary.totalExpenses],
      ['Laba Bersih', summary.netProfit],
      [],
      ['No Invoice', 'Tanggal', 'Pembeli', 'Metode', 'Total', 'HPP', 'Laba Kotor'],
      ...filteredTransactions.map((t) => [
        t.invoiceNumber,
        formatDateTimeId(t.createdAt),
        t.buyerName || '-',
        t.paymentMethod,
        t.totalAmount,
        t.totalCost,
        t.grossProfit,
      ]),
      [],
      ['Pengeluaran', 'Kategori', 'Tanggal', 'Nominal', 'Catatan'],
      ...filteredExpenses.map((e) => [
        e.title,
        e.category,
        e.dateIso,
        e.amount,
        e.note || '-',
      ]),
    ];
    downloadCsvFile(
      `Laporan-${dateRange.startKey}-${dateRange.endKey}.csv`,
      rows
    );
  };

  const handleExportPdf = () => {
    const txRows = filteredTransactions
      .map(
        (t) =>
          `<tr><td>${t.invoiceNumber}</td><td>${formatDateTimeId(t.createdAt)}</td><td>${t.paymentMethod}</td><td class="num">${formatRupiah(t.totalAmount)}</td><td class="num">${formatRupiah(t.grossProfit)}</td></tr>`
      )
      .join('');
    const expRows = filteredExpenses
      .map(
        (e) =>
          `<tr><td>${e.title}</td><td>${e.category}</td><td>${e.dateIso}</td><td class="num">${formatRupiah(e.amount)}</td></tr>`
      )
      .join('');

    triggerPrintHtml(
      `Laporan ${profile.storeName}`,
      `
        <h1>${profile.storeName}</h1>
        <p>Periode Laporan: ${dateRange.startKey} s/d ${dateRange.endKey}</p>
        <table>
          <tr><th>Omzet</th><th>HPP</th><th>Laba Kotor</th><th>Pengeluaran</th><th>Laba Bersih</th></tr>
          <tr>
            <td class="num">${formatRupiah(summary.omzet)}</td>
            <td class="num">${formatRupiah(summary.hpp)}</td>
            <td class="num">${formatRupiah(summary.grossProfit)}</td>
            <td class="num">${formatRupiah(summary.totalExpenses)}</td>
            <td class="num"><strong>${formatRupiah(summary.netProfit)}</strong></td>
          </tr>
        </table>
        <h2 style="margin-top:20px;">Rincian Penjualan</h2>
        <table>
          <tr><th>No Invoice</th><th>Tanggal</th><th>Metode</th><th class="num">Total</th><th class="num">Laba Kotor</th></tr>
          ${txRows || '<tr><td colspan="5">Tidak ada transaksi.</td></tr>'}
        </table>
        <h2 style="margin-top:20px;">Rincian Pengeluaran</h2>
        <table>
          <tr><th>Keterangan</th><th>Kategori</th><th>Tanggal</th><th class="num">Nominal</th></tr>
          ${expRows || '<tr><td colspan="4">Tidak ada pengeluaran.</td></tr>'}
        </table>
      `
    );
  };

  const handleShareSummary = async () => {
    const text = [
      `Laporan Usaha ${profile.storeName}`,
      `Periode: ${dateRange.startKey} s/d ${dateRange.endKey}`,
      `Transaksi: ${filteredTransactions.length}`,
      `Omzet: ${formatRupiah(summary.omzet)}`,
      `HPP: ${formatRupiah(summary.hpp)}`,
      `Laba Kotor: ${formatRupiah(summary.grossProfit)}`,
      `Pengeluaran: ${formatRupiah(summary.totalExpenses)}`,
      `Laba Bersih: ${formatRupiah(summary.netProfit)}`,
    ].join('\n');
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Laporan Usaha', text });
        return;
      }
    } catch {
      // Abaikan batal share
    }
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Abaikan
    }
  };

  const openNewExpense = () => {
    setEditingExp(null);
    setExpTitle('');
    setExpCat('Bahan Baku');
    setExpAmount('');
    setExpDate(todayKey);
    setExpNote('');
    setExpError(null);
    setExpModalOpen(true);
  };

  const openEditExpense = (ex: Expense) => {
    setEditingExp(ex);
    setExpTitle(ex.title);
    setExpCat(ex.category);
    setExpAmount(String(ex.amount));
    setExpDate(ex.dateIso);
    setExpNote(ex.note);
    setExpError(null);
    setExpModalOpen(true);
  };

  const submitExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const nominal = Number(expAmount);
    if (!expTitle.trim()) {
      setExpError('Nama pengeluaran wajib diisi.');
      return;
    }
    if (!Number.isFinite(nominal) || nominal <= 0) {
      setExpError('Nominal pengeluaran harus lebih dari 0.');
      return;
    }
    onSaveExpense(
      {
        title: expTitle.trim(),
        category: expCat,
        amount: Math.round(nominal),
        dateIso: expDate || todayKey,
        note: expNote.trim(),
      },
      editingExp?.id
    );
    setExpModalOpen(false);
  };

  const handleSaveEditedTx = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTx) return;
    const validItems = editingTx.items.filter((i) => i.quantity > 0);
    if (validItems.length === 0) return;

    const subtotal = validItems.reduce((s, i) => s + i.sellPrice * i.quantity, 0);
    const totalCost = validItems.reduce((s, i) => s + i.costPrice * i.quantity, 0);
    const discountAmount =
      editingTx.discountType === 'persen'
        ? Math.round((subtotal * Math.min(100, editingTx.discountValue)) / 100)
        : Math.min(subtotal, editingTx.discountValue);
    const afterDiscount = Math.max(0, subtotal - discountAmount);
    const taxAmount = Math.round((afterDiscount * editingTx.taxPercent) / 100);
    const totalAmount = afterDiscount + taxAmount;
    const grossProfit = afterDiscount - totalCost;
    const cashReceived =
      editingTx.paymentMethod === 'Tunai'
        ? Math.max(totalAmount, editingTx.cashReceived)
        : totalAmount;

    onUpdateTransaction({
      ...editingTx,
      items: validItems.map((i) => ({ ...i, subtotal: i.sellPrice * i.quantity })),
      subtotal,
      discountAmount,
      taxAmount,
      totalAmount,
      totalCost,
      grossProfit,
      cashReceived,
      changeAmount: Math.max(0, cashReceived - totalAmount),
    });
    setEditingTx(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#112A1E] dark:text-[#EDF3EE]">
            Laporan Keuangan &amp; Pengeluaran
          </h1>
          <p className="text-xs text-[#4A6555] dark:text-[#A9C2B2]">
            Pantau omzet, HPP, laba bersih, koreksi transaksi, dan catat pengeluaran usaha
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="min-h-[42px] rounded-2xl border border-[#C9A961]/45 bg-[#FFFDF8] dark:bg-[#13261C] px-3.5 py-2 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
          >
            <Download className="h-4 w-4 text-[#0F5132] dark:text-[#C9A961]" />
            Ekspor CSV
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            className="min-h-[42px] rounded-2xl border border-[#C9A961]/45 bg-[#FFFDF8] dark:bg-[#13261C] px-3.5 py-2 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
          >
            <FileText className="h-4 w-4 text-[#0F5132] dark:text-[#C9A961]" />
            Cetak / PDF
          </button>
          <button
            type="button"
            onClick={() => void handleShareSummary()}
            className="min-h-[42px] rounded-2xl bg-[#0F5132] text-[#FAF7F0] border border-[#C9A961]/55 px-4 py-2 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
          >
            <Share2 className="h-4 w-4 text-[#C9A961]" />
            Bagikan
          </button>
        </div>
      </div>

      {/* Filter Periode */}
      <div className="rounded-[24px] bg-[#FFFDF8] dark:bg-[#13261C] border border-[#C9A961]/35 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'hari' as const, label: 'Hari Ini' },
            { id: 'minggu' as const, label: '7 Hari' },
            { id: 'bulan' as const, label: 'Bulan Ini' },
            { id: 'kustom' as const, label: 'Rentang Kustom' },
          ].map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                period === p.id
                  ? 'bg-[#0F5132] text-[#FAF7F0]'
                  : 'bg-[#FAF7F0] dark:bg-[#0B1711] text-[#355242] dark:text-[#A9C2B2]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {period === 'kustom' ? (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="min-h-[38px] rounded-xl border border-[#C9A961]/35 bg-[#FAF7F0] dark:bg-[#0B1711] px-2.5 font-mono-tabular"
            />
            <span>s/d</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="min-h-[38px] rounded-xl border border-[#C9A961]/35 bg-[#FAF7F0] dark:bg-[#0B1711] px-2.5 font-mono-tabular"
            />
          </div>
        ) : (
          <span className="text-xs text-[#4A6555] dark:text-[#A9C2B2] font-mono-tabular">
            {dateRange.startKey} s/d {dateRange.endKey}
          </span>
        )}
      </div>

      {/* Sub-tab */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex w-full sm:w-auto sm:inline-flex overflow-x-auto rounded-2xl border border-[#C9A961]/40 bg-[#FFFDF8] dark:bg-[#13261C] p-1 gap-1">
          {[
            { id: 'ringkasan' as const, label: 'Ringkasan Laba' },
            { id: 'transaksi' as const, label: `Riwayat Penjualan (${filteredTransactions.length})` },
            { id: 'pengeluaran' as const, label: `Pengeluaran (${filteredExpenses.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`min-h-[40px] flex-1 sm:flex-none rounded-xl px-3 sm:px-4 py-1.5 text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                subTab === t.id
                  ? 'bg-[#0F5132] text-[#FAF7F0]'
                  : 'text-[#355242] dark:text-[#A9C2B2]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {subTab === 'pengeluaran' && (
          <button
            type="button"
            onClick={openNewExpense}
            className="min-h-[42px] w-full sm:w-auto rounded-2xl bg-[#0F5132] text-[#FAF7F0] border border-[#C9A961]/55 px-4 py-2 text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="h-4 w-4 text-[#C9A961]" />
            Catat Pengeluaran
          </button>
        )}
      </div>

      {/* TAB RINGKASAN */}
      {subTab === 'ringkasan' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="md:col-span-2 rounded-[26px] bg-gradient-to-br from-[#0F5132] to-[#14532D] text-[#FAF7F0] border border-[#C9A961]/55 p-6 flex flex-col justify-between gap-4">
            <p className="text-xs text-[#DDEBDD]">Laba Bersih (Laba Kotor - Pengeluaran)</p>
            <p className="font-display text-3xl sm:text-4xl font-bold font-mono-tabular">
              {formatRupiah(summary.netProfit)}
            </p>
            <p className="text-xs text-[#F4E7C1]">
              Dari {filteredTransactions.length} transaksi &amp; {filteredExpenses.length} pengeluaran usaha
            </p>
          </div>

          <div className="rounded-[26px] bg-[#FFFDF8] dark:bg-[#13261C] border border-[#C9A961]/35 p-5 space-y-2">
            <p className="text-xs text-[#4A6555] dark:text-[#A9C2B2]">Total Omzet</p>
            <p className="font-display text-2xl font-bold font-mono-tabular text-[#0F5132] dark:text-[#A8C3A0]">
              {formatRupiah(summary.omzet)}
            </p>
            <p className="text-xs text-[#4A6555] dark:text-[#A9C2B2] tabular-nums">
              HPP Modal: {formatRupiah(summary.hpp)}
            </p>
          </div>

          <div className="rounded-[26px] bg-[#DDEBDD] dark:bg-[#173123] border border-[#C9A961]/35 p-5 space-y-2">
            <p className="text-xs text-[#14532D] dark:text-[#A8C3A0]">Laba Kotor &amp; Beban</p>
            <p className="font-display text-2xl font-bold font-mono-tabular text-[#0F5132] dark:text-[#EDF3EE]">
              {formatRupiah(summary.grossProfit)}
            </p>
            <p className="text-xs text-[#9E2A2B] dark:text-[#F87171] tabular-nums">
              Pengeluaran: -{formatRupiah(summary.totalExpenses)}
            </p>
          </div>

          {/* Rincian per Metode Pembayaran */}
          <div className="md:col-span-2 rounded-[26px] bg-[#FFFDF8] dark:bg-[#13261C] border border-[#C9A961]/35 p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold">
              Rincian Metode Pembayaran
            </h2>
            <div className="divide-y divide-[#DDEBDD] dark:divide-[#203B2C]">
              {PAYMENT_METHODS.map((m) => (
                <div key={m} className="py-2.5 flex items-center justify-between text-xs sm:text-sm">
                  <div>
                    <p className="font-semibold">{m}</p>
                    <p className="text-[11px] text-[#4A6555] dark:text-[#A9C2B2]">
                      {summary.byPayment[m].count} transaksi
                    </p>
                  </div>
                  <p className="font-mono-tabular font-bold text-[#0F5132] dark:text-[#A8C3A0]">
                    {formatRupiah(summary.byPayment[m].total)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Produk Terlaris */}
          <div className="md:col-span-2 rounded-[26px] bg-[#FFFDF8] dark:bg-[#13261C] border border-[#C9A961]/35 p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold">
              Produk Terlaris Periode Ini
            </h2>
            {summary.topProducts.length === 0 ? (
              <p className="text-xs text-[#4A6555] dark:text-[#A9C2B2]">
                Belum ada penjualan pada rentang tanggal ini.
              </p>
            ) : (
              <div className="divide-y divide-[#DDEBDD] dark:divide-[#203B2C]">
                {summary.topProducts.map((p, i) => (
                  <div key={p.name} className="py-2.5 flex items-center justify-between text-xs sm:text-sm">
                    <div>
                      <p className="font-semibold">
                        {i + 1}. {p.name}
                      </p>
                      <p className="text-[11px] text-[#4A6555] dark:text-[#A9C2B2]">
                        {p.qty} terjual
                      </p>
                    </div>
                    <p className="font-mono-tabular font-bold">{formatRupiah(p.total)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB RIWAYAT TRANSAKSI */}
      {subTab === 'transaksi' && (
        <div className="space-y-3">
          {filteredTransactions.length === 0 ? (
            <EmptyStateIllustration
              title="Belum Ada Transaksi"
              description="Tidak ada transaksi penjualan pada rentang tanggal yang dipilih."
            />
          ) : (
            filteredTransactions.map((tx) => (
              <div
                key={tx.id}
                className="bento-card rounded-[24px] bg-[#FFFDF8] dark:bg-[#13261C] border border-[#C9A961]/35 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A6555] dark:text-[#A9C2B2]">
                    <span className="font-mono-tabular font-semibold text-[#0F5132] dark:text-[#C9A961]">
                      {tx.invoiceNumber}
                    </span>
                    <span>·</span>
                    <span>{formatDateTimeId(tx.createdAt)}</span>
                    <span>·</span>
                    <span>{tx.paymentMethod}</span>
                    {tx.buyerName && (
                      <>
                        <span>·</span>
                        <span>{tx.buyerName}</span>
                      </>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-[#112A1E] dark:text-[#EDF3EE]">
                    {tx.items.map((i) => `${i.productName} (${i.quantity}x)`).join(', ')}
                  </p>
                  <p className="text-xs text-[#4A6555] dark:text-[#A9C2B2] tabular-nums">
                    Total {formatRupiah(tx.totalAmount)} · Laba kotor {formatRupiah(tx.grossProfit)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreviewTx(tx)}
                    className="min-h-[38px] rounded-xl border border-[#C9A961]/45 px-3 py-1.5 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Struk
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingTx(JSON.parse(JSON.stringify(tx)) as SaleTransaction)}
                    className="min-h-[38px] rounded-xl border border-[#C9A961]/45 px-3 py-1.5 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Koreksi
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmAction({
                        kind: 'tx',
                        id: tx.id,
                        label: tx.invoiceNumber,
                      })
                    }
                    className="min-h-[38px] rounded-xl border border-[#9E2A2B]/35 text-[#9E2A2B] px-3 py-1.5 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Batalkan
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB PENGELUARAN */}
      {subTab === 'pengeluaran' && (
        <div className="space-y-3">
          {filteredExpenses.length === 0 ? (
            <EmptyStateIllustration
              title="Belum Ada Pengeluaran"
              description="Catat belanja bahan baku, listrik, kemasan, atau operasional usaha untuk menghitung laba bersih yang akurat."
              actionLabel="Catat Pengeluaran Pertama"
              onAction={openNewExpense}
            />
          ) : (
            filteredExpenses.map((ex) => (
              <div
                key={ex.id}
                className="bento-card rounded-[24px] bg-[#FFFDF8] dark:bg-[#13261C] border border-[#C9A961]/35 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
              >
                <div>
                  <p className="text-xs text-[#4A6555] dark:text-[#A9C2B2]">
                    {ex.category} · {formatDateId(ex.dateIso)}
                  </p>
                  <h3 className="font-display text-base font-semibold text-[#112A1E] dark:text-[#EDF3EE]">
                    {ex.title}
                  </h3>
                  {ex.note && (
                    <p className="text-xs text-[#4A6555] dark:text-[#A9C2B2] mt-0.5">
                      {ex.note}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <p className="font-mono-tabular text-base font-bold text-[#9E2A2B] dark:text-[#F87171]">
                    -{formatRupiah(ex.amount)}
                  </p>
                  <button
                    type="button"
                    onClick={() => openEditExpense(ex)}
                    aria-label={`Ubah ${ex.title}`}
                    className="min-h-[38px] min-w-[38px] rounded-xl border border-[#C9A961]/40 flex items-center justify-center cursor-pointer"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmAction({
                        kind: 'expense',
                        id: ex.id,
                        label: ex.title,
                      })
                    }
                    aria-label={`Hapus ${ex.title}`}
                    className="min-h-[38px] min-w-[38px] rounded-xl border border-[#9E2A2B]/35 text-[#9E2A2B] flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Modal Tambah / Ubah Pengeluaran */}
      {expModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#0A1811]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-[26px] bg-[#FAF7F0] dark:bg-[#13261C] border border-[#C9A961]/45 p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">
                {editingExp ? 'Ubah Pengeluaran' : 'Catat Pengeluaran Usaha'}
              </h3>
              <button
                type="button"
                onClick={() => setExpModalOpen(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={submitExpense} className="space-y-3">
              <div>
                <label className="text-xs font-medium">Nama Pengeluaran</label>
                <input
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                  placeholder="Contoh: Belanja Bahan Kue"
                  className="mt-1 w-full min-h-[42px] rounded-xl border border-[#C9A961]/40 bg-[#FFFDF8] dark:bg-[#0B1711] px-3 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium">Kategori</label>
                  <select
                    value={expCat}
                    onChange={(e) => setExpCat(e.target.value)}
                    className="mt-1 w-full min-h-[42px] rounded-xl border border-[#C9A961]/40 bg-[#FFFDF8] dark:bg-[#0B1711] px-3 text-sm"
                  >
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium">Tanggal</label>
                  <input
                    type="date"
                    value={expDate}
                    onChange={(e) => setExpDate(e.target.value)}
                    className="mt-1 w-full min-h-[42px] rounded-xl border border-[#C9A961]/40 bg-[#FFFDF8] dark:bg-[#0B1711] px-3 text-sm font-mono-tabular"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium">Nominal (Rp)</label>
                <input
                  type="number"
                  min={1}
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  placeholder="100000"
                  className="mt-1 w-full min-h-[42px] rounded-xl border border-[#C9A961]/40 bg-[#FFFDF8] dark:bg-[#0B1711] px-3 text-sm font-mono-tabular"
                />
              </div>

              <div>
                <label className="text-xs font-medium">Catatan (Opsional)</label>
                <input
                  value={expNote}
                  onChange={(e) => setExpNote(e.target.value)}
                  placeholder="Keterangan tambahan..."
                  className="mt-1 w-full min-h-[42px] rounded-xl border border-[#C9A961]/40 bg-[#FFFDF8] dark:bg-[#0B1711] px-3 text-sm"
                />
              </div>

              {expError && <p className="text-xs font-medium text-[#9E2A2B]">{expError}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setExpModalOpen(false)}
                  className="min-h-[42px] rounded-2xl border border-[#C9A961]/40 px-4 text-xs font-medium cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] rounded-2xl bg-[#0F5132] text-white px-5 text-xs font-semibold cursor-pointer"
                >
                  Simpan Pengeluaran
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Koreksi Transaksi */}
      {editingTx && (
        <div className="fixed inset-0 z-50 bg-[#0A1811]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-[26px] bg-[#FAF7F0] dark:bg-[#13261C] border border-[#C9A961]/45 p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">
                Koreksi Transaksi {editingTx.invoiceNumber}
              </h3>
              <button
                type="button"
                onClick={() => setEditingTx(null)}
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditedTx} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium">Nama Pembeli</label>
                  <input
                    value={editingTx.buyerName}
                    onChange={(e) =>
                      setEditingTx({ ...editingTx, buyerName: e.target.value })
                    }
                    className="mt-1 w-full min-h-[40px] rounded-xl border border-[#C9A961]/40 bg-[#FFFDF8] dark:bg-[#0B1711] px-3 text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium">Metode Pembayaran</label>
                  <select
                    value={editingTx.paymentMethod}
                    onChange={(e) =>
                      setEditingTx({
                        ...editingTx,
                        paymentMethod: e.target.value as PaymentMethod,
                      })
                    }
                    className="mt-1 w-full min-h-[40px] rounded-xl border border-[#C9A961]/40 bg-[#FFFDF8] dark:bg-[#0B1711] px-3 text-xs"
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="divide-y divide-[#DDEBDD] dark:divide-[#203B2C] rounded-2xl bg-[#FFFDF8] dark:bg-[#0B1711] p-3">
                {editingTx.items.map((item) => (
                  <div key={item.productId} className="py-2 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium truncate">{item.productName}</p>
                      <p className="text-[11px] font-mono-tabular text-[#4A6555] dark:text-[#A9C2B2]">
                        {formatRupiah(item.sellPrice * item.quantity)}
                      </p>
                    </div>
                    <div className="inline-flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setEditingTx({
                            ...editingTx,
                            items: editingTx.items.map((x) =>
                              x.productId === item.productId
                                ? { ...x, quantity: Math.max(1, x.quantity - 1) }
                                : x
                            ),
                          })
                        }
                        className="h-7 w-7 rounded-lg border border-[#C9A961]/40 flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="font-mono-tabular w-6 text-center font-bold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingTx({
                            ...editingTx,
                            items: editingTx.items.map((x) =>
                              x.productId === item.productId
                                ? { ...x, quantity: x.quantity + 1 }
                                : x
                            ),
                          })
                        }
                        className="h-7 w-7 rounded-lg border border-[#C9A961]/40 flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      {editingTx.items.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setEditingTx({
                              ...editingTx,
                              items: editingTx.items.filter((x) => x.productId !== item.productId),
                            })
                          }
                          aria-label={`Hapus ${item.productName}`}
                          className="h-7 w-7 rounded-lg text-[#9E2A2B] hover:bg-[#9E2A2B]/10 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-12 gap-2">
                <div className="col-span-5">
                  <label className="text-xs font-medium">Jenis Diskon</label>
                  <select
                    value={editingTx.discountType}
                    onChange={(e) =>
                      setEditingTx({
                        ...editingTx,
                        discountType: e.target.value as DiscountType,
                      })
                    }
                    className="mt-1 w-full min-h-[40px] rounded-xl border border-[#C9A961]/40 bg-[#FFFDF8] dark:bg-[#0B1711] px-2.5 text-xs"
                  >
                    <option value="nominal">Nominal (Rp)</option>
                    <option value="persen">Persen (%)</option>
                  </select>
                </div>
                <div className="col-span-7">
                  <label className="text-xs font-medium">Nilai Diskon</label>
                  <input
                    type="number"
                    min={0}
                    max={editingTx.discountType === 'persen' ? 100 : undefined}
                    value={editingTx.discountValue}
                    onChange={(e) =>
                      setEditingTx({
                        ...editingTx,
                        discountValue: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="mt-1 w-full min-h-[40px] rounded-xl border border-[#C9A961]/40 bg-[#FFFDF8] dark:bg-[#0B1711] px-3 text-xs font-mono-tabular"
                  />
                </div>
              </div>

              {(() => {
                const sub = editingTx.items.reduce((s, i) => s + i.sellPrice * i.quantity, 0);
                const cost = editingTx.items.reduce((s, i) => s + i.costPrice * i.quantity, 0);
                const disc =
                  editingTx.discountType === 'persen'
                    ? Math.round((sub * Math.min(100, editingTx.discountValue)) / 100)
                    : Math.min(sub, editingTx.discountValue);
                const afterDisc = Math.max(0, sub - disc);
                const tax = Math.round((afterDisc * editingTx.taxPercent) / 100);
                const total = afterDisc + tax;
                const gross = afterDisc - cost;
                return (
                  <div className="rounded-2xl bg-[#DDEBDD]/60 dark:bg-[#173123] p-3 text-xs space-y-1">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span className="font-mono-tabular">{formatRupiah(sub)}</span>
                    </div>
                    {disc > 0 && (
                      <div className="flex justify-between text-[#9E2A2B] dark:text-[#F87171]">
                        <span>Diskon</span>
                        <span className="font-mono-tabular">-{formatRupiah(disc)}</span>
                      </div>
                    )}
                    {tax > 0 && (
                      <div className="flex justify-between">
                        <span>Pajak ({editingTx.taxPercent}%)</span>
                        <span className="font-mono-tabular">{formatRupiah(tax)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold text-[#0F5132] dark:text-[#A8C3A0] pt-1 border-t border-[#C9A961]/30">
                      <span>Total Baru · Laba Kotor {formatRupiah(gross)}</span>
                      <span className="font-mono-tabular">{formatRupiah(total)}</span>
                    </div>
                  </div>
                );
              })()}

              <div>
                <label className="text-xs font-medium">Catatan Koreksi</label>
                <input
                  value={editingTx.note}
                  onChange={(e) => setEditingTx({ ...editingTx, note: e.target.value })}
                  className="mt-1 w-full min-h-[40px] rounded-xl border border-[#C9A961]/40 bg-[#FFFDF8] dark:bg-[#0B1711] px-3 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingTx(null)}
                  className="min-h-[42px] rounded-2xl border border-[#C9A961]/40 px-4 text-xs font-medium cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] rounded-2xl bg-[#0F5132] text-white px-5 text-xs font-semibold cursor-pointer"
                >
                  Simpan Koreksi &amp; Sesuaikan Stok
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Pratinjau Struk */}
      {previewTx && (
        <div className="fixed inset-0 z-50 bg-[#0A1811]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-[26px] bg-[#FAF7F0] dark:bg-[#13261C] border border-[#C9A961]/45 p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">
                Struk {previewTx.invoiceNumber}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewTx(null)}
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <pre className="rounded-2xl bg-[#FFFDF8] dark:bg-[#0B1711] border border-[#C9A961]/35 p-4 text-xs font-mono-tabular whitespace-pre-wrap">
              {buildReceiptText(previewTx, profile)}
            </pre>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={async () => {
                  const text = buildReceiptText(previewTx, profile);
                  try {
                    if (navigator.share) {
                      await navigator.share({ title: `Struk ${previewTx.invoiceNumber}`, text });
                      return;
                    }
                  } catch {
                    // fallback copy
                  }
                  try {
                    await navigator.clipboard.writeText(text);
                    setPreviewCopied(true);
                    setTimeout(() => setPreviewCopied(false), 2000);
                  } catch {
                    // abaikan
                  }
                }}
                className="min-h-[44px] rounded-2xl border border-[#C9A961]/55 bg-[#FFFDF8] dark:bg-[#173123] text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                {previewCopied ? <Check className="h-4 w-4 text-[#0F5132]" /> : <Share2 className="h-4 w-4 text-[#0F5132] dark:text-[#C9A961]" />}
                {previewCopied ? 'Tersalin' : 'Bagikan Teks'}
              </button>
              <button
                type="button"
                onClick={() => void shareOrDownloadReceiptPng(previewTx, profile)}
                className="min-h-[44px] rounded-2xl border border-[#C9A961]/55 bg-[#FFFDF8] dark:bg-[#173123] text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <ImageIcon className="h-4 w-4 text-[#0F5132] dark:text-[#C9A961]" />
                Gambar PNG
              </button>
              <button
                type="button"
                onClick={() =>
                  triggerPrintHtml(
                    `Struk ${previewTx.invoiceNumber}`,
                    `<div class="receipt">${buildReceiptText(previewTx, profile)
                      .replace(/</g, '&lt;')
                      .replace(/>/g, '&gt;')}</div>`
                  )
                }
                className="min-h-[44px] rounded-2xl bg-[#0F5132] text-white text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <Printer className="h-4 w-4" />
                PDF / 58mm
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={
          confirmAction?.kind === 'tx'
            ? 'Batalkan Transaksi Ini?'
            : 'Hapus Catatan Pengeluaran?'
        }
        message={
          confirmAction?.kind === 'tx'
            ? `Transaksi ${confirmAction.label} akan dihapus dan seluruh stok produk pada transaksi ini akan otomatis dikembalikan.`
            : `Catatan pengeluaran "${confirmAction?.label}" akan dihapus permanen.`
        }
        confirmLabel={confirmAction?.kind === 'tx' ? 'Ya, Batalkan & Kembalikan Stok' : 'Ya, Hapus'}
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          if (confirmAction?.kind === 'tx') {
            onCancelTransaction(confirmAction.id);
          } else if (confirmAction?.kind === 'expense') {
            onDeleteExpense(confirmAction.id);
          }
          setConfirmAction(null);
        }}
      />
    </div>
  );
};
