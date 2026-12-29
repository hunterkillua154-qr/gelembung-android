import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  DatabaseBackup,
  ImagePlus,
  Lock,
  Moon,
  RotateCcw,
  Store,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { PosPersistedState, StoreProfile } from '../types/posTypes';
import { ConfirmDialog } from './BentoPrimitives';

const TAB_FEATURE_GUIDE: Array<{
  id: string;
  tabName: string;
  summary: string;
  items: Array<{ title: string; desc: string }>;
}> = [
  {
    id: 'beranda',
    tabName: '1. Tab Beranda (Dashboard)',
    summary: 'Ringkasan kondisi usaha harian dalam tampilan kartu Bento.',
    items: [
      {
        title: 'Omzet Penjualan Hari Ini',
        desc: 'Menampilkan total uang penjualan yang masuk hari ini, jumlah transaksi selesai, dan ringkasan laba kotor hari ini.',
      },
      {
        title: 'Laba Kotor Hari Ini',
        desc: 'Dihitung otomatis dari harga jual setelah diskon dikurangi harga modal (HPP) produk yang terjual hari ini.',
      },
      {
        title: 'Transaksi Hari Ini & Pesanan Tertahan',
        desc: 'Menghitung total transaksi yang sudah lunas hari ini serta jumlah pesanan yang sedang disimpan sementara di kasir.',
      },
      {
        title: 'Grafik Penjualan 7 Hari',
        desc: 'Menampilkan batang omzet seminggu terakhir. Ketuk salah satu hari untuk melihat rincian jumlah transaksi dan total omzetnya.',
      },
      {
        title: 'Produk Terlaris & Perhatian Stok',
        desc: 'Memantau produk paling laku sekaligus memberi peringatan otomatis jika stok menipis atau sudah habis (0).',
      },
    ],
  },
  {
    id: 'kasir',
    tabName: '2. Tab Kasir (Penjualan)',
    summary: 'Layar transaksi harian lengkap untuk melayani pembeli dengan cepat.',
    items: [
      {
        title: 'Tambah Produk & Keranjang Belanja',
        desc: 'Ketuk produk untuk masuk ke keranjang, ubah jumlah (+/-), hapus item, atau tambahkan catatan khusus per item (misalnya tanpa gula).',
      },
      {
        title: 'Pencarian & Scan Barcode Offline',
        desc: 'Cari produk berdasarkan nama/kode atau gunakan tombol Scan Barcode memakai kamera HP tanpa butuh internet.',
      },
      {
        title: 'Tahan Pesanan (Simpan Sementara / Hold Order)',
        desc: 'Tekan tombol Tahan jika pembeli menunda pembayaran, lalu buka tombol Tertahan untuk melanjutkan transaksi nanti.',
      },
      {
        title: 'Nama Pembeli Opsional, Diskon & Pajak Layanan',
        desc: 'Isi nama pembeli sebagai teks bebas di struk (tidak disimpan permanen). Atur diskon per transaksi (Rp atau %) serta pajak/layanan otomatis dari Pengaturan.',
      },
      {
        title: 'Metode Pembayaran & Hitung Kembalian',
        desc: 'Mendukung Tunai, QRIS, Transfer, dan Lainnya. Untuk Tunai tersedia tombol cepat (Uang Pas, 20rb, 50rb, 100rb) dengan kembalian otomatis.',
      },
      {
        title: 'Struk Digital & Cetak 58mm',
        desc: 'Nomor transaksi otomatis (INV-YYYYMMDD-001). Struk bisa dibagikan sebagai Teks (WhatsApp dll), Gambar PNG, PDF, atau dicetak ke printer thermal Bluetooth 58mm.',
      },
    ],
  },
  {
    id: 'produk',
    tabName: '3. Tab Produk (Katalog, Kategori & Stok)',
    summary: 'Mengelola barang jualan, harga modal, kategori, dan mutasi stok.',
    items: [
      {
        title: 'CRUD Produk Lengkap',
        desc: 'Tambah, ubah, hapus, cari, dan filter produk per kategori. Bisa melampirkan foto dari galeri, barcode, harga jual, harga modal (HPP), satuan, dan batas stok menipis.',
      },
      {
        title: 'CRUD Kategori',
        desc: 'Buat, ubah, atau hapus kategori produk agar pilihan barang di layar kasir tertata rapi.',
      },
      {
        title: 'Atur Stok (Restock & Koreksi Manual)',
        desc: 'Catat penambahan stok baru (stok masuk) atau sesuaikan jumlah stok akhir disertai catatan. Produk dengan stok 0 otomatis berlabel "Habis" dan tidak dapat dibeli.',
      },
      {
        title: 'Riwayat Pergerakan Stok',
        desc: 'Merekam otomatis setiap perubahan stok (stok awal, terjual, restock, koreksi transaksi, maupun pembatalan) dan dapat disaring per produk.',
      },
    ],
  },
  {
    id: 'laporan',
    tabName: '4. Tab Laporan (Keuangan & Pengeluaran)',
    summary: 'Memantau keuntungan bersih, koreksi transaksi, dan beban usaha.',
    items: [
      {
        title: 'Filter Periode & Rentang Kustom',
        desc: 'Pilih laporan Hari Ini, 7 Hari, Bulan Ini, atau Rentang Kustom dengan tanggal awal dan akhir sesuai kebutuhan.',
      },
      {
        title: 'Ringkasan Laba Bersih & Metode Pembayaran',
        desc: 'Menghitung Omzet, HPP, Laba Kotor, Total Pengeluaran, hingga Laba Bersih, lengkap dengan rincian per metode bayar dan produk terlaris.',
      },
      {
        title: 'Riwayat Penjualan (Struk, Koreksi & Batalkan)',
        desc: 'Lihat ulang struk lama, koreksi jumlah item/diskon/pembayaran (selisih stok otomatis disesuaikan), atau batalkan transaksi untuk mengembalikan stok otomatis.',
      },
      {
        title: 'CRUD Pengeluaran Usaha',
        desc: 'Catat, ubah, dan hapus biaya operasional seperti belanja bahan baku, listrik & air, kemasan, sewa tempat, atau transportasi.',
      },
      {
        title: 'Ekspor CSV, PDF & Bagikan',
        desc: 'Unduh laporan lengkap menjadi file CSV (Excel) atau PDF, maupun bagikan ringkasan angka ke aplikasi lain.',
      },
    ],
  },
  {
    id: 'pengaturan',
    tabName: '5. Tab Pengaturan (Profil, PIN & Backup)',
    summary: 'Pusat kendali toko, tampilan, keamanan PIN, dan cadangan data.',
    items: [
      {
        title: 'Profil Usaha & Footer Struk',
        desc: 'Ubah logo toko, nama usaha, nama pemilik, alamat, nomor telepon, dan pesan terima kasih di bagian bawah struk.',
      },
      {
        title: 'Pajak / Biaya Layanan Opsional',
        desc: 'Aktifkan atau matikan tambahan pajak/biaya layanan di kasir beserta nama label dan persentasenya.',
      },
      {
        title: 'Mode Terang & Mode Gelap',
        desc: 'Ganti nuansa layar antara Krem Zamrud terang atau Mode Gelap yang nyaman di mata.',
      },
      {
        title: 'Kunci PIN Opsional',
        desc: 'Pasang PIN 4–6 angka untuk membuka aplikasi kasir pribadi tanpa memerlukan akun atau koneksi internet.',
      },
      {
        title: 'Backup, Restore & Data Demo',
        desc: 'Simpan seluruh data usaha ke file lokal agar aman saat berganti HP, pulihkan kapan saja, muat data contoh demo, atau kosongkan data dari nol.',
      },
    ],
  },
  {
    id: 'android',
    tabName: '6. Tab Kode Android (Khusus Versi Web)',
    summary: 'Sumber proyek lengkap Android Studio (Kotlin, Compose & Room).',
    items: [
      {
        title: 'Penjelajah Kode & Unduh ZIP',
        desc: 'Menampilkan seluruh file proyek Android asli tanpa izin internet. Anda dapat menyalin file atau mengunduh paket ZIP lengkap beserta panduan membuat APK.',
      },
    ],
  },
];

interface SettingsViewProps {
  state: PosPersistedState;
  onUpdateProfile: (next: StoreProfile) => void;
  onRestoreBackup: (restored: PosPersistedState) => void;
  onResetSeed: () => void;
  onClearAllData: () => void;
  onLockNow: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  state,
  onUpdateProfile,
  onRestoreBackup,
  onResetSeed,
  onClearAllData,
  onLockNow,
}) => {
  const [form, setForm] = useState<StoreProfile>(state.profile);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState<'seed' | 'empty' | null>(null);
  const [openGuideId, setOpenGuideId] = useState<string | null>('beranda');

  useEffect(() => {
    setForm(state.profile);
  }, [state.profile]);

  const showSaved = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(null), 2600);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.storeName.trim()) {
      showSaved('Nama toko wajib diisi.');
      return;
    }
    if (form.pinEnabled && !/^\d{4,6}$/.test(form.pinCode.trim())) {
      showSaved('PIN keamanan harus terdiri dari 4 sampai 6 angka.');
      return;
    }
    onUpdateProfile({
      ...form,
      storeName: form.storeName.trim(),
      ownerName: form.ownerName.trim() || 'Pemilik Toko',
      taxPercent: Math.max(0, Math.min(100, Number(form.taxPercent) || 0)),
    });
    showSaved('Pengaturan toko berhasil disimpan secara lokal.');
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, logoUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleExportBackup = () => {
    const json = JSON.stringify(state, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Backup-KasirZamrud-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 8000);
    setBackupNotice('File backup database berhasil diunduh ke perangkat Anda.');
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as PosPersistedState;
        if (!parsed || !parsed.profile || !Array.isArray(parsed.products)) {
          setBackupNotice('Format file backup tidak valid.');
          return;
        }
        onRestoreBackup(parsed);
        setForm(parsed.profile);
        setBackupNotice('Database berhasil dipulihkan dari file backup.');
      } catch {
        setBackupNotice('Gagal membaca file backup JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#112A1E] dark:text-[#EDF3EE]">
            Pengaturan Toko &amp; Keamanan
          </h1>
          <p className="text-xs text-[#4A6555] dark:text-[#A9C2B2]">
            Atur profil usaha untuk struk, pajak layanan, kunci PIN, tema gelap, serta backup database lokal
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            const nextDark = !state.profile.darkMode;
            setForm((p) => ({ ...p, darkMode: nextDark }));
            onUpdateProfile({ ...state.profile, darkMode: nextDark });
          }}
          className="min-h-[44px] rounded-2xl border border-[#C9A961]/45 bg-[#FFFDF8] dark:bg-[#13261C] px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer inline-flex items-center gap-2"
        >
          {state.profile.darkMode ? (
            <>
              <Sun className="h-4 w-4 text-[#C9A961]" />
              Mode Terang
            </>
          ) : (
            <>
              <Moon className="h-4 w-4 text-[#0F5132]" />
              Mode Gelap
            </>
          )}
        </button>
      </div>

      <form onSubmit={handleSaveProfile} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Profil Usaha */}
        <div className="lg:col-span-7 rounded-[26px] bg-[#FFFDF8] dark:bg-[#13261C] border border-[#C9A961]/35 p-6 space-y-4 shadow-sm">
          <h2 className="font-display text-lg font-semibold flex items-center gap-2">
            <Store className="h-5 w-5 text-[#0F5132] dark:text-[#C9A961]" />
            Profil Usaha &amp; Struk
          </h2>

          <div className="flex items-center gap-4">
            {form.logoUrl ? (
              <img
                src={form.logoUrl}
                alt="Logo Toko"
                className="h-16 w-16 rounded-2xl object-cover border border-[#C9A961]/50"
              />
            ) : (
              <div className="h-16 w-16 rounded-2xl bg-[#DDEBDD] dark:bg-[#1C3829] flex items-center justify-center">
                <ImagePlus className="h-6 w-6 text-[#0F5132]" />
              </div>
            )}
            <label className="min-h-[40px] rounded-xl border border-[#C9A961]/45 bg-[#FAF7F0] dark:bg-[#0B1711] px-4 py-2 text-xs font-semibold cursor-pointer inline-flex items-center">
              Ganti Logo Toko
              <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium">Nama Toko / Usaha</label>
              <input
                value={form.storeName}
                onChange={(e) => setForm({ ...form, storeName: e.target.value })}
                className="mt-1 w-full min-h-[42px] rounded-xl border border-[#C9A961]/40 bg-[#FAF7F0] dark:bg-[#0B1711] px-3 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium">Nama Pemilik</label>
              <input
                value={form.ownerName}
                onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                className="mt-1 w-full min-h-[42px] rounded-xl border border-[#C9A961]/40 bg-[#FAF7F0] dark:bg-[#0B1711] px-3 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium">Alamat Usaha</label>
              <input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="mt-1 w-full min-h-[42px] rounded-xl border border-[#C9A961]/40 bg-[#FAF7F0] dark:bg-[#0B1711] px-3 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium">Nomor Telepon / WhatsApp</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="mt-1 w-full min-h-[42px] rounded-xl border border-[#C9A961]/40 bg-[#FAF7F0] dark:bg-[#0B1711] px-3 text-sm font-mono-tabular"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium">Teks Footer Struk</label>
            <textarea
              rows={2}
              value={form.receiptFooter}
              onChange={(e) => setForm({ ...form, receiptFooter: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#C9A961]/40 bg-[#FAF7F0] dark:bg-[#0B1711] px-3 py-2 text-sm resize-none"
            />
          </div>

          {/* Pajak / Biaya Layanan Opsional */}
          <div className="pt-3 border-t border-[#DDEBDD] dark:border-[#203B2C] space-y-3">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <p className="text-sm font-semibold">Aktifkan Pajak / Biaya Layanan</p>
                <p className="text-xs text-[#4A6555] dark:text-[#A9C2B2]">
                  Otomatis ditambahkan pada total transaksi di kasir
                </p>
              </div>
              <input
                type="checkbox"
                checked={form.taxEnabled}
                onChange={(e) => setForm({ ...form, taxEnabled: e.target.checked })}
                className="h-5 w-5 accent-[#0F5132]"
              />
            </label>

            {form.taxEnabled && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium">Label di Struk</label>
                  <input
                    value={form.taxLabel}
                    onChange={(e) => setForm({ ...form, taxLabel: e.target.value })}
                    placeholder="Biaya Layanan / PPN"
                    className="mt-1 w-full min-h-[40px] rounded-xl border border-[#C9A961]/40 bg-[#FAF7F0] dark:bg-[#0B1711] px-3 text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium">Persentase (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={form.taxPercent}
                    onChange={(e) =>
                      setForm({ ...form, taxPercent: Number(e.target.value) || 0 })
                    }
                    className="mt-1 w-full min-h-[40px] rounded-xl border border-[#C9A961]/40 bg-[#FAF7F0] dark:bg-[#0B1711] px-3 text-xs font-mono-tabular"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            {savedNotice ? (
              <span className="text-xs font-semibold text-[#0F5132] dark:text-[#A8C3A0] inline-flex items-center gap-1">
                <Check className="h-4 w-4" />
                {savedNotice}
              </span>
            ) : (
              <span />
            )}
            <button
              type="submit"
              className="min-h-[44px] rounded-2xl bg-[#0F5132] hover:bg-[#14532D] text-[#FAF7F0] border border-[#C9A961]/55 px-6 py-2.5 text-sm font-semibold cursor-pointer"
            >
              Simpan Pengaturan
            </button>
          </div>
        </div>

        {/* Keamanan PIN & Backup Database */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-[26px] bg-[#FFFDF8] dark:bg-[#13261C] border border-[#C9A961]/35 p-6 space-y-4 shadow-sm">
            <h2 className="font-display text-lg font-semibold flex items-center gap-2">
              <Lock className="h-5 w-5 text-[#0F5132] dark:text-[#C9A961]" />
              Kunci PIN Aplikasi (Opsional)
            </h2>

            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-xs sm:text-sm text-[#355242] dark:text-[#A9C2B2]">
                Minta PIN saat membuka aplikasi kasir
              </span>
              <input
                type="checkbox"
                checked={form.pinEnabled}
                onChange={(e) => setForm({ ...form, pinEnabled: e.target.checked })}
                className="h-5 w-5 accent-[#0F5132]"
              />
            </label>

            <div>
              <label className="text-xs font-medium">Kode PIN (4–6 angka)</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={form.pinCode}
                onChange={(e) => setForm({ ...form, pinCode: e.target.value })}
                className="mt-1 w-full min-h-[42px] rounded-xl border border-[#C9A961]/40 bg-[#FAF7F0] dark:bg-[#0B1711] px-3 text-sm font-mono-tabular tracking-widest"
              />
            </div>

            {state.profile.pinEnabled && (
              <button
                type="button"
                onClick={onLockNow}
                className="min-h-[40px] w-full rounded-xl border border-[#C9A961]/45 text-xs font-semibold cursor-pointer"
              >
                Kunci Aplikasi Sekarang
              </button>
            )}
          </div>

          <div className="rounded-[26px] bg-[#FFFDF8] dark:bg-[#13261C] border border-[#C9A961]/35 p-6 space-y-4 shadow-sm">
            <h2 className="font-display text-lg font-semibold flex items-center gap-2">
              <DatabaseBackup className="h-5 w-5 text-[#0F5132] dark:text-[#C9A961]" />
              Backup &amp; Restore Database Lokal
            </h2>
            <p className="text-xs text-[#4A6555] dark:text-[#A9C2B2] leading-relaxed">
              Simpan seluruh data produk, kategori, riwayat transaksi, dan pengeluaran ke dalam satu file lokal agar aman saat berganti perangkat.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleExportBackup}
                className="min-h-[44px] rounded-2xl bg-[#0F5132] text-white px-4 py-2 text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <DatabaseBackup className="h-4 w-4 text-[#C9A961]" />
                Unduh Backup
              </button>

              <label className="min-h-[44px] rounded-2xl border border-[#C9A961]/50 bg-[#FAF7F0] dark:bg-[#0B1711] px-4 py-2 text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-2">
                <Upload className="h-4 w-4 text-[#0F5132] dark:text-[#C9A961]" />
                Pulihkan File
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportBackup}
                  className="hidden"
                />
              </label>
            </div>

            {backupNotice && (
              <p className="text-xs font-medium text-[#0F5132] dark:text-[#A8C3A0]">
                {backupNotice}
              </p>
            )}

            <div className="pt-3 border-t border-[#DDEBDD] dark:border-[#203B2C] flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setConfirmClear('seed')}
                className="min-h-[40px] flex-1 rounded-xl border border-[#C9A961]/40 px-3 py-1.5 text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Muat Data Demo
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear('empty')}
                className="min-h-[40px] flex-1 rounded-xl border border-[#9E2A2B]/35 text-[#9E2A2B] px-3 py-1.5 text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Kosongkan Data
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* Panduan & Penjelasan Fitur Semua Tab */}
      <section className="rounded-[26px] bg-[#FFFDF8] dark:bg-[#13261C] border border-[#C9A961]/35 p-5 sm:p-6 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-display text-lg sm:text-xl font-semibold flex items-center gap-2 text-[#112A1E] dark:text-[#EDF3EE]">
              <BookOpen className="h-5 w-5 text-[#0F5132] dark:text-[#C9A961] shrink-0" />
              Panduan &amp; Penjelasan Semua Fitur
            </h2>
            <p className="text-xs text-[#4A6555] dark:text-[#A9C2B2] leading-relaxed">
              Ketuk salah satu menu di bawah untuk membaca fungsi lengkap setiap fitur di seluruh tab aplikasi.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpenGuideId(openGuideId === 'ALL' ? null : 'ALL')}
            className="min-h-[38px] rounded-xl border border-[#C9A961]/45 bg-[#FAF7F0] dark:bg-[#0B1711] px-3.5 py-1.5 text-xs font-semibold text-[#0F5132] dark:text-[#C9A961] cursor-pointer whitespace-nowrap shrink-0"
          >
            {openGuideId === 'ALL' ? 'Tutup Semua' : 'Buka Semua'}
          </button>
        </div>

        <div className="space-y-2.5">
          {TAB_FEATURE_GUIDE.map((section) => {
            const isOpen = openGuideId === 'ALL' || openGuideId === section.id;
            return (
              <div
                key={section.id}
                className="rounded-2xl border border-[#C9A961]/30 bg-[#FAF7F0] dark:bg-[#0B1711] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() =>
                    setOpenGuideId((prev) =>
                      prev === section.id ? null : section.id
                    )
                  }
                  className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 cursor-pointer hover:bg-[#DDEBDD]/40 dark:hover:bg-[#173123] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-display text-sm sm:text-base font-semibold text-[#112A1E] dark:text-[#EDF3EE]">
                      {section.tabName}
                    </p>
                    <p className="text-xs text-[#4A6555] dark:text-[#A9C2B2] mt-0.5">
                      {section.summary}
                    </p>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 text-[#0F5132] dark:text-[#C9A961] shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="px-4 pb-4 pt-2 border-t border-[#DDEBDD] dark:border-[#203B2C] divide-y divide-[#DDEBDD]/70 dark:divide-[#203B2C]">
                    {section.items.map((item) => (
                      <div key={item.title} className="py-2.5 first:pt-1 last:pb-0 space-y-0.5">
                        <p className="text-xs sm:text-sm font-semibold text-[#0F5132] dark:text-[#A8C3A0]">
                          {item.title}
                        </p>
                        <p className="text-xs text-[#355242] dark:text-[#BDD2C4] leading-relaxed">
                          {item.desc}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(confirmClear)}
        title={confirmClear === 'seed' ? 'Muat Data Contoh Demo?' : 'Kosongkan Seluruh Data?'}
        message={
          confirmClear === 'seed'
            ? 'Data produk dan transaksi contoh akan menggantikan data saat ini. Pastikan Anda sudah mengunduh backup bila perlu.'
            : 'Seluruh produk, kategori, transaksi, dan pengeluaran akan dihapus bersih agar Anda bisa mulai mencatat usaha dari nol.'
        }
        confirmLabel={confirmClear === 'seed' ? 'Ya, Muat Demo' : 'Ya, Kosongkan Semua'}
        destructive={confirmClear === 'empty'}
        onCancel={() => setConfirmClear(null)}
        onConfirm={() => {
          if (confirmClear === 'seed') {
            onResetSeed();
          } else if (confirmClear === 'empty') {
            onClearAllData();
          }
          setConfirmClear(null);
        }}
      />
    </div>
  );
};
