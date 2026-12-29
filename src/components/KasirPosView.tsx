import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Clock,
  Image as ImageIcon,
  Minus,
  PauseCircle,
  Plus,
  Printer,
  QrCode,
  Receipt,
  Search,
  Share2,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import {
  CartItem,
  Category,
  DiscountType,
  HoldOrder,
  PaymentMethod,
  Product,
  SaleTransaction,
  StoreProfile,
} from '../types/posTypes';
import {
  buildReceiptText,
  formatRupiah,
  shareOrDownloadReceiptPng,
  triggerPrintHtml,
} from '../utils/posFormat';
import { EmptyStateIllustration } from './BentoPrimitives';

interface KasirPosViewProps {
  profile: StoreProfile;
  categories: Category[];
  products: Product[];
  holdOrders: HoldOrder[];
  onCompleteSale: (payload: {
    buyerName: string;
    items: CartItem[];
    discountType: DiscountType;
    discountValue: number;
    paymentMethod: PaymentMethod;
    cashReceived: number;
    note: string;
    resumeHoldId?: string;
  }) => SaleTransaction | null;
  onSaveHoldOrder: (order: Omit<HoldOrder, 'id' | 'savedAt'>) => void;
  onDeleteHoldOrder: (id: string) => void;
  onGoToProducts: () => void;
}

const QUICK_CASH_NOTES = [20000, 50000, 100000];
const PAYMENT_METHODS: PaymentMethod[] = ['Tunai', 'QRIS', 'Transfer', 'Lainnya'];

export const KasirPosView: React.FC<KasirPosViewProps> = ({
  profile,
  categories,
  products,
  holdOrders,
  onCompleteSale,
  onSaveHoldOrder,
  onDeleteHoldOrder,
  onGoToProducts,
}) => {
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState<string>('semua');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [buyerName, setBuyerName] = useState('');
  const [discountType, setDiscountType] = useState<DiscountType>('nominal');
  const [discountInput, setDiscountInput] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Tunai');
  const [cashInput, setCashInput] = useState('');
  const [txNote, setTxNote] = useState('');
  const [activeHoldId, setActiveHoldId] = useState<string | undefined>(undefined);

  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [showHoldDrawer, setShowHoldDrawer] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [manualBarcode, setManualBarcode] = useState('');
  const [scannerStatus, setScannerStatus] = useState<string | null>(null);
  const [posNotice, setPosNotice] = useState<string | null>(null);
  const [completedReceipt, setCompletedReceipt] = useState<SaleTransaction | null>(null);
  const [copiedReceipt, setCopiedReceipt] = useState(false);
  const [pngStatus, setPngStatus] = useState<'shared' | 'downloaded' | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!posNotice) return;
    const t = window.setTimeout(() => setPosNotice(null), 3500);
    return () => window.clearTimeout(t);
  }, [posNotice]);

  // Kamera barcode scanner offline bila browser mendukung BarcodeDetector
  useEffect(() => {
    if (!showScanner) return;
    let activeStream: MediaStream | null = null;
    let timer: number | null = null;

    const startCam = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          setScannerStatus('Kamera tidak tersedia di perangkat ini. Gunakan input kode barcode di bawah.');
          return;
        }
        activeStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
        if (videoRef.current) {
          videoRef.current.srcObject = activeStream;
          await videoRef.current.play();
        }
        const BarcodeDetectorCtor = (window as unknown as {
          BarcodeDetector?: new (opts?: { formats?: string[] }) => {
            detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
          };
        }).BarcodeDetector;

        if (!BarcodeDetectorCtor) {
          setScannerStatus('Kamera aktif. Untuk uji cepat di browser ini, ketik atau pilih barcode produk di bawah.');
          return;
        }
        const detector = new BarcodeDetectorCtor({
          formats: ['ean_13', 'ean_8', 'code_128', 'qr_code'],
        });
        setScannerStatus('Arahkan kamera ke barcode produk...');
        timer = window.setInterval(async () => {
          if (!videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            const raw = codes[0]?.rawValue?.trim();
            if (raw) {
              handleScanBarcodeValue(raw);
              setShowScanner(false);
            }
          } catch {
            // Abaikan error deteksi frame
          }
        }, 450);
      } catch {
        setScannerStatus('Izin kamera belum diberikan. Anda tetap bisa memasukkan kode barcode secara manual.');
      }
    };

    void startCam();
    return () => {
      if (timer !== null) window.clearInterval(timer);
      if (activeStream) {
        activeStream.getTracks().forEach((tr) => tr.stop());
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showScanner]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCat !== 'semua' && p.categoryId !== selectedCat) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q)
      );
    });
  }, [products, selectedCat, search]);

  const addProductToCart = (product: Product) => {
    if (product.stock <= 0) {
      setPosNotice(`Stok "${product.name}" sedang habis.`);
      return;
    }
    setCart((prev) => {
      const existing = prev.find((c) => c.productId === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) {
          setPosNotice(`Maksimal stok tersedia untuk "${product.name}" adalah ${product.stock} ${product.unit}.`);
          return prev;
        }
        return prev.map((c) =>
          c.productId === product.id ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          unit: product.unit,
          sellPrice: product.sellPrice,
          costPrice: product.costPrice,
          quantity: 1,
          note: '',
        },
      ];
    });
  };

  const handleScanBarcodeValue = (code: string) => {
    const clean = code.trim();
    if (!clean) return;
    const found = products.find(
      (p) => p.barcode.trim().toLowerCase() === clean.toLowerCase()
    );
    if (!found) {
      setPosNotice(`Barcode "${clean}" tidak ditemukan di daftar produk.`);
      return;
    }
    addProductToCart(found);
    setManualBarcode('');
    setPosNotice(`"${found.name}" ditambahkan ke keranjang.`);
  };

  const updateCartQty = (productId: string, delta: number) => {
    const prod = products.find((p) => p.id === productId);
    setCart((prev) =>
      prev
        .map((c) => {
          if (c.productId !== productId) return c;
          const nextQty = c.quantity + delta;
          if (nextQty <= 0) return null;
          if (prod && nextQty > prod.stock) {
            setPosNotice(`Stok "${prod.name}" hanya tersisa ${prod.stock} ${prod.unit}.`);
            return c;
          }
          return { ...c, quantity: nextQty };
        })
        .filter((x): x is CartItem => x !== null)
    );
  };

  const subtotal = cart.reduce((sum, item) => sum + item.sellPrice * item.quantity, 0);
  const rawDiscountVal = Math.max(0, Number(discountInput) || 0);
  const discountAmount = useMemo(() => {
    if (subtotal <= 0) return 0;
    if (discountType === 'persen') {
      const pct = Math.min(100, rawDiscountVal);
      return Math.round((subtotal * pct) / 100);
    }
    return Math.min(subtotal, Math.round(rawDiscountVal));
  }, [subtotal, discountType, rawDiscountVal]);

  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const taxPercent = profile.taxEnabled ? Math.max(0, profile.taxPercent) : 0;
  const taxAmount = profile.taxEnabled
    ? Math.round((afterDiscount * taxPercent) / 100)
    : 0;
  const totalAmount = afterDiscount + taxAmount;

  const cashReceivedNum =
    paymentMethod === 'Tunai' ? Math.max(0, Number(cashInput) || 0) : totalAmount;
  const changeAmount =
    paymentMethod === 'Tunai' ? cashReceivedNum - totalAmount : 0;

  const canCheckout =
    cart.length > 0 &&
    (paymentMethod !== 'Tunai' || cashReceivedNum >= totalAmount);

  const handleCheckout = () => {
    if (!canCheckout) return;
    const result = onCompleteSale({
      buyerName: buyerName.trim(),
      items: cart,
      discountType,
      discountValue: rawDiscountVal,
      paymentMethod,
      cashReceived: cashReceivedNum,
      note: txNote.trim(),
      resumeHoldId: activeHoldId,
    });
    if (result) {
      setCompletedReceipt(result);
      setCart([]);
      setBuyerName('');
      setDiscountInput('');
      setCashInput('');
      setTxNote('');
      setActiveHoldId(undefined);
    }
  };

  const handleHoldCurrentOrder = () => {
    if (cart.length === 0) return;
    const label = buyerName.trim()
      ? `Pesanan ${buyerName.trim()}`
      : `Pesanan #${holdOrders.length + 1}`;
    onSaveHoldOrder({
      label,
      buyerName: buyerName.trim(),
      items: cart,
      discountType,
      discountValue: rawDiscountVal,
    });
    setCart([]);
    setBuyerName('');
    setDiscountInput('');
    setCashInput('');
    setActiveHoldId(undefined);
    setPosNotice(`"${label}" disimpan sementara.`);
  };

  const handleResumeHold = (hold: HoldOrder) => {
    setCart(hold.items);
    setBuyerName(hold.buyerName);
    setDiscountType(hold.discountType);
    setDiscountInput(hold.discountValue > 0 ? String(hold.discountValue) : '');
    setActiveHoldId(hold.id);
    setShowHoldDrawer(false);
    setPosNotice(`Melanjutkan "${hold.label}".`);
  };

  const handleShareReceiptText = async (tx: SaleTransaction) => {
    const text = buildReceiptText(tx, profile);
    try {
      if (navigator.share) {
        await navigator.share({
          title: `Struk ${tx.invoiceNumber}`,
          text,
        });
        return;
      }
    } catch {
      // Lanjutkan salin ke clipboard bila share dibatalkan
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopiedReceipt(true);
      setTimeout(() => setCopiedReceipt(false), 2000);
    } catch {
      // Abaikan bila clipboard ditolak
    }
  };

  const handlePrintReceiptPdf = (tx: SaleTransaction) => {
    const text = buildReceiptText(tx, profile);
    triggerPrintHtml(
      `Struk ${tx.invoiceNumber}`,
      `<div class="receipt">${text.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</div>`
    );
  };

  const handleShareReceiptPng = async (tx: SaleTransaction) => {
    try {
      const outcome = await shareOrDownloadReceiptPng(tx, profile);
      setPngStatus(outcome);
      window.setTimeout(() => setPngStatus(null), 2600);
    } catch {
      setPosNotice('Gagal membuat gambar struk PNG.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Baris kontrol atas */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#112A1E] dark:text-[#EDF3EE]">
            Kasir Penjualan
          </h1>
          <p className="text-xs text-[#4A6555] dark:text-[#A9C2B2]">
            Ketuk produk untuk menambahkan ke keranjang belanja
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowScanner(true)}
            className="min-h-[44px] rounded-2xl bg-[#FFFDF8] dark:bg-[#13261C] border border-[#C9A961]/45 px-4 py-2 text-xs sm:text-sm font-semibold text-[#112A1E] dark:text-[#EDF3EE] hover:bg-[#DDEBDD]/60 dark:hover:bg-[#1C3829] cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <QrCode className="h-4 w-4 text-[#0F5132] dark:text-[#C9A961]" />
            Scan Barcode
          </button>

          <button
            type="button"
            onClick={() => setShowHoldDrawer(true)}
            className="min-h-[44px] rounded-2xl bg-[#FFFDF8] dark:bg-[#13261C] border border-[#C9A961]/45 px-4 py-2 text-xs sm:text-sm font-semibold text-[#112A1E] dark:text-[#EDF3EE] hover:bg-[#DDEBDD]/60 dark:hover:bg-[#1C3829] cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Clock className="h-4 w-4 text-[#C9A961]" />
            Tertahan ({holdOrders.length})
          </button>
        </div>
      </div>

      {posNotice && (
        <div className="rounded-2xl bg-[#DDEBDD] dark:bg-[#1A3828] border border-[#C9A961]/45 px-4 py-2.5 text-xs sm:text-sm font-medium text-[#0F5132] dark:text-[#EDF3EE]">
          {posNotice}
        </div>
      )}

      {products.length === 0 ? (
        <EmptyStateIllustration
          title="Katalog Produk Masih Kosong"
          description="Tambahkan produk jualan Anda terlebih dahulu di menu Produk sebelum mencatat transaksi di kasir."
          actionLabel="Tambah Produk Pertama"
          onAction={onGoToProducts}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* KIRI: Pencarian, Filter Kategori, dan Grid Produk */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-4">
            <div className="rounded-[24px] bg-[#FFFDF8] dark:bg-[#13261C] border border-[#C9A961]/35 p-4 space-y-3 shadow-sm">
              <div className="relative">
                <Search className="h-4 w-4 text-[#4A6555] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama produk atau ketik barcode..."
                  className="w-full min-h-[44px] rounded-xl border border-[#C9A961]/35 bg-[#FAF7F0] dark:bg-[#0B1711] pl-10 pr-4 py-2 text-sm text-[#112A1E] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#0F5132]/40"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedCat('semua')}
                  className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    selectedCat === 'semua'
                      ? 'bg-[#0F5132] text-[#FAF7F0]'
                      : 'bg-[#FAF7F0] dark:bg-[#0B1711] text-[#355242] dark:text-[#A9C2B2] hover:bg-[#DDEBDD]'
                  }`}
                >
                  Semua ({products.length})
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCat(cat.id)}
                    className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      selectedCat === cat.id
                        ? 'bg-[#0F5132] text-[#FAF7F0]'
                        : 'bg-[#FAF7F0] dark:bg-[#0B1711] text-[#355242] dark:text-[#A9C2B2] hover:bg-[#DDEBDD]'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="rounded-[24px] bg-[#FFFDF8] dark:bg-[#13261C] border border-[#C9A961]/35 p-8 text-center text-sm text-[#4A6555] dark:text-[#A9C2B2]">
                Tidak ada produk yang cocok dengan pencarian Anda.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-3.5">
                {filteredProducts.map((p) => {
                  const inCartQty =
                    cart.find((c) => c.productId === p.id)?.quantity ?? 0;
                  const outOfStock = p.stock <= 0;
                  const lowStock = p.stock > 0 && p.stock <= p.minStock;
                  const catName =
                    categories.find((c) => c.id === p.categoryId)?.name ?? 'Umum';

                  return (
                    <button
                      key={p.id}
                      type="button"
                      disabled={outOfStock}
                      onClick={() => addProductToCart(p)}
                      className={`bento-card min-w-0 text-left rounded-[22px] sm:rounded-[24px] border p-3 sm:p-3.5 flex flex-col justify-between gap-2.5 sm:gap-3 transition-all shadow-sm ${
                        outOfStock
                          ? 'bg-[#F3EFE6] dark:bg-[#101E17] border-[#C9A961]/20 opacity-60 cursor-not-allowed'
                          : 'bg-[#FFFDF8] dark:bg-[#13261C] border-[#C9A961]/35 hover:border-[#0F5132] dark:hover:border-[#A8C3A0] cursor-pointer'
                      }`}
                    >
                      <div className="space-y-2.5 w-full">
                        {p.photoUrl ? (
                          <img
                            src={p.photoUrl}
                            alt={p.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-28 rounded-2xl object-cover bg-[#DDEBDD]"
                          />
                        ) : (
                          <div className="w-full h-28 rounded-2xl bg-gradient-to-br from-[#DDEBDD] to-[#FAF7F0] dark:from-[#1B3728] dark:to-[#13261C] flex items-center justify-center text-[#0F5132] dark:text-[#A8C3A0]">
                            <ShoppingBag className="h-7 w-7 opacity-65" />
                          </div>
                        )}

                        <div>
                          <p className="text-[11px] text-[#4A6555] dark:text-[#A9C2B2] truncate">
                            {catName}
                          </p>
                          <h3 className="text-sm font-semibold text-[#112A1E] dark:text-[#EDF3EE] line-clamp-2 leading-snug mt-0.5">
                            {p.name}
                          </h3>
                        </div>
                      </div>

                      <div className="w-full pt-2 border-t border-[#DDEBDD] dark:border-[#203B2C] flex items-end justify-between gap-1">
                        <div>
                          <p className="font-mono-tabular text-sm font-bold text-[#0F5132] dark:text-[#A8C3A0]">
                            {formatRupiah(p.sellPrice)}
                          </p>
                          <p
                            className={`text-[11px] font-medium tabular-nums ${
                              outOfStock
                                ? 'text-[#9E2A2B] dark:text-[#F87171]'
                                : lowStock
                                ? 'text-[#B45309] dark:text-[#FBBF24]'
                                : 'text-[#4A6555] dark:text-[#A9C2B2]'
                            }`}
                          >
                            {outOfStock
                              ? 'Habis'
                              : `Stok ${p.stock} ${p.unit}`}
                          </p>
                        </div>

                        {inCartQty > 0 && (
                          <span className="text-xs font-mono-tabular font-bold text-[#0F5132] dark:text-[#C9A961]">
                            {inCartQty}x
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* KANAN: Keranjang & Pembayaran */}
          <div className="lg:col-span-5 xl:col-span-4 rounded-[26px] bg-[#FFFDF8] dark:bg-[#13261C] border border-[#C9A961]/45 p-5 space-y-4 shadow-sm lg:sticky lg:top-20">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#DDEBDD] dark:border-[#203B2C]">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#112A1E] dark:text-[#EDF3EE]">
                  Keranjang Belanja
                </h2>
                <p className="text-xs text-[#4A6555] dark:text-[#A9C2B2]">
                  {cart.reduce((s, i) => s + i.quantity, 0)} item dipilih
                </p>
              </div>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={handleHoldCurrentOrder}
                  className="min-h-[38px] rounded-xl border border-[#C9A961]/50 px-3 py-1.5 text-xs font-semibold text-[#0F5132] dark:text-[#C9A961] hover:bg-[#DDEBDD]/60 dark:hover:bg-[#1C3829] cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <PauseCircle className="h-3.5 w-3.5" />
                  Tahan
                </button>
              )}
            </div>

            {cart.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <Receipt className="h-8 w-8 mx-auto text-[#A8C3A0]" />
                <p className="text-sm font-medium text-[#112A1E] dark:text-[#EDF3EE]">
                  Keranjang masih kosong
                </p>
                <p className="text-xs text-[#4A6555] dark:text-[#A9C2B2]">
                  Ketuk produk di sebelah kiri untuk mulai melayani pembeli.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Daftar item keranjang */}
                <div className="max-h-64 overflow-y-auto divide-y divide-[#DDEBDD] dark:divide-[#203B2C] pr-1">
                  {cart.map((item) => (
                    <div key={item.productId} className="py-3 first:pt-0 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#112A1E] dark:text-[#EDF3EE] truncate">
                            {item.name}
                          </p>
                          <p className="text-xs font-mono-tabular text-[#4A6555] dark:text-[#A9C2B2]">
                            {formatRupiah(item.sellPrice)} / {item.unit}
                          </p>
                        </div>
                        <p className="text-sm font-mono-tabular font-semibold text-[#0F5132] dark:text-[#A8C3A0] shrink-0">
                          {formatRupiah(item.sellPrice * item.quantity)}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-1 rounded-xl border border-[#C9A961]/35 bg-[#FAF7F0] dark:bg-[#0B1711] p-0.5">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.productId, -1)}
                            aria-label="Kurangi jumlah"
                            className="h-8 w-8 rounded-lg flex items-center justify-center hover:bg-[#DDEBDD] dark:hover:bg-[#1C3829] cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-8 text-center text-xs font-mono-tabular font-bold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.productId, 1)}
                            aria-label="Tambah jumlah"
                            className="h-8 w-8 rounded-lg flex items-center justify-center hover:bg-[#DDEBDD] dark:hover:bg-[#1C3829] cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setEditingNoteId(
                                editingNoteId === item.productId ? null : item.productId
                              )
                            }
                            className="text-xs font-medium text-[#0F5132] dark:text-[#C9A961] hover:underline px-2 py-1 cursor-pointer"
                          >
                            {item.note ? 'Ubah Catatan' : '+ Catatan'}
                          </button>
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.productId, -item.quantity)}
                            aria-label="Hapus item"
                            className="h-8 w-8 rounded-lg flex items-center justify-center text-[#9E2A2B] hover:bg-[#9E2A2B]/10 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {item.note && editingNoteId !== item.productId && (
                        <p className="text-[11px] text-[#4A6555] dark:text-[#A9C2B2]">
                          Catatan: {item.note}
                        </p>
                      )}

                      {editingNoteId === item.productId && (
                        <input
                          value={item.note}
                          onChange={(e) =>
                            setCart((prev) =>
                              prev.map((c) =>
                                c.productId === item.productId
                                  ? { ...c, note: e.target.value }
                                  : c
                              )
                            )
                          }
                          placeholder="Misal: tanpa gula, bungkus kado..."
                          className="w-full rounded-xl border border-[#C9A961]/40 bg-[#FAF7F0] dark:bg-[#0B1711] px-3 py-1.5 text-xs"
                        />
                      )}
                    </div>
                  ))}
                </div>

                {/* Nama pembeli opsional & Diskon */}
                <div className="space-y-2.5 pt-3 border-t border-[#DDEBDD] dark:border-[#203B2C]">
                  <input
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="Nama pembeli (opsional, tidak disimpan permanen)"
                    className="w-full min-h-[42px] rounded-xl border border-[#C9A961]/35 bg-[#FAF7F0] dark:bg-[#0B1711] px-3 py-2 text-xs"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <div className="sm:col-span-5 inline-flex rounded-xl border border-[#C9A961]/35 bg-[#FAF7F0] dark:bg-[#0B1711] p-0.5">
                      <button
                        type="button"
                        onClick={() => setDiscountType('nominal')}
                        className={`flex-1 min-h-[36px] rounded-lg py-1.5 text-xs font-semibold cursor-pointer ${
                          discountType === 'nominal'
                            ? 'bg-[#0F5132] text-white'
                            : 'text-[#4A6555] dark:text-[#A9C2B2]'
                        }`}
                      >
                        Diskon Rp
                      </button>
                      <button
                        type="button"
                        onClick={() => setDiscountType('persen')}
                        className={`flex-1 min-h-[36px] rounded-lg py-1.5 text-xs font-semibold cursor-pointer ${
                          discountType === 'persen'
                            ? 'bg-[#0F5132] text-white'
                            : 'text-[#4A6555] dark:text-[#A9C2B2]'
                        }`}
                      >
                        %
                      </button>
                    </div>
                    <input
                      type="number"
                      min={0}
                      max={discountType === 'persen' ? 100 : undefined}
                      value={discountInput}
                      onChange={(e) => setDiscountInput(e.target.value)}
                      placeholder={discountType === 'persen' ? '0 - 100%' : 'Nominal diskon'}
                      className="sm:col-span-7 min-h-[40px] rounded-xl border border-[#C9A961]/35 bg-[#FAF7F0] dark:bg-[#0B1711] px-3 py-1.5 text-xs font-mono-tabular"
                    />
                  </div>
                </div>

                {/* Ringkasan hitungan */}
                <div className="rounded-2xl bg-[#FAF7F0] dark:bg-[#0B1711] p-3.5 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#4A6555] dark:text-[#A9C2B2]">Subtotal</span>
                    <span className="font-mono-tabular font-medium">{formatRupiah(subtotal)}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-[#9E2A2B] dark:text-[#F87171]">
                      <span>Diskon</span>
                      <span className="font-mono-tabular">-{formatRupiah(discountAmount)}</span>
                    </div>
                  )}
                  {profile.taxEnabled && taxAmount > 0 && (
                    <div className="flex justify-between">
                      <span className="text-[#4A6555] dark:text-[#A9C2B2]">
                        {profile.taxLabel || 'Biaya Layanan'} ({taxPercent}%)
                      </span>
                      <span className="font-mono-tabular">{formatRupiah(taxAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t border-[#DDEBDD] dark:border-[#203B2C] text-base font-bold text-[#0F5132] dark:text-[#A8C3A0]">
                    <span className="font-display">Total Bayar</span>
                    <span className="font-mono-tabular">{formatRupiah(totalAmount)}</span>
                  </div>
                </div>

                {/* Metode pembayaran */}
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-[#355242] dark:text-[#A9C2B2]">
                    Metode Pembayaran
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {PAYMENT_METHODS.map((method) => (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        className={`min-h-[40px] rounded-xl text-xs font-semibold cursor-pointer border transition-colors ${
                          paymentMethod === method
                            ? 'bg-[#0F5132] text-[#FAF7F0] border-[#C9A961]'
                            : 'bg-[#FAF7F0] dark:bg-[#0B1711] border-[#C9A961]/30 text-[#112A1E] dark:text-[#EDF3EE]'
                        }`}
                      >
                        {method}
                      </button>
                    ))}
                  </div>

                  {paymentMethod === 'Tunai' && (
                    <div className="space-y-2 pt-1">
                      <input
                        type="number"
                        min={0}
                        value={cashInput}
                        onChange={(e) => setCashInput(e.target.value)}
                        placeholder="Masukkan uang diterima (Rp)"
                        className="w-full min-h-[44px] rounded-xl border border-[#C9A961]/45 bg-[#FAF7F0] dark:bg-[#0B1711] px-3.5 py-2 text-sm font-mono-tabular font-semibold"
                      />
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setCashInput(String(totalAmount))}
                          className="min-h-[38px] rounded-xl bg-[#DDEBDD] dark:bg-[#1C3829] text-[11px] font-semibold text-[#0F5132] dark:text-[#EDF3EE] cursor-pointer"
                        >
                          Uang Pas
                        </button>
                        {QUICK_CASH_NOTES.map((nom) => (
                          <button
                            key={nom}
                            type="button"
                            onClick={() => setCashInput(String(nom))}
                            className="min-h-[38px] rounded-xl bg-[#FAF7F0] dark:bg-[#0B1711] border border-[#C9A961]/35 text-[11px] font-mono-tabular font-semibold cursor-pointer"
                          >
                            {nom / 1000}rb
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center justify-between text-xs pt-1">
                        <span className="text-[#4A6555] dark:text-[#A9C2B2]">Kembalian</span>
                        <span
                          className={`font-mono-tabular font-bold text-sm ${
                            changeAmount < 0
                              ? 'text-[#9E2A2B] dark:text-[#F87171]'
                              : 'text-[#0F5132] dark:text-[#A8C3A0]'
                          }`}
                        >
                          {changeAmount < 0
                            ? `Kurang ${formatRupiah(Math.abs(changeAmount))}`
                            : formatRupiah(changeAmount)}
                        </span>
                      </div>
                    </div>
                  )}

                  <input
                    value={txNote}
                    onChange={(e) => setTxNote(e.target.value)}
                    placeholder="Catatan transaksi (opsional)"
                    className="w-full min-h-[40px] rounded-xl border border-[#C9A961]/30 bg-[#FAF7F0] dark:bg-[#0B1711] px-3 py-1.5 text-xs"
                  />
                </div>

                <button
                  type="button"
                  disabled={!canCheckout}
                  onClick={handleCheckout}
                  className="w-full min-h-[50px] rounded-2xl bg-[#0F5132] hover:bg-[#14532D] disabled:opacity-50 disabled:cursor-not-allowed text-[#FAF7F0] border border-[#C9A961]/60 text-sm font-semibold cursor-pointer shadow-sm transition-colors"
                >
                  Selesaikan Pembayaran · {formatRupiah(totalAmount)}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Scan Barcode Offline */}
      {showScanner && (
        <div className="fixed inset-0 z-50 bg-[#0A1811]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-[26px] bg-[#FAF7F0] dark:bg-[#13261C] border border-[#C9A961]/45 p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold flex items-center gap-2">
                <Camera className="h-5 w-5 text-[#0F5132] dark:text-[#C9A961]" />
                Scan Barcode Produk (Offline)
              </h3>
              <button
                type="button"
                onClick={() => setShowScanner(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden bg-black aspect-video relative flex items-center justify-center">
              <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
              <div className="absolute inset-6 border-2 border-[#C9A961]/80 rounded-2xl pointer-events-none" />
            </div>

            {scannerStatus && (
              <p className="text-xs text-[#4A6555] dark:text-[#A9C2B2]">{scannerStatus}</p>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleScanBarcodeValue(manualBarcode);
                setShowScanner(false);
              }}
              className="flex gap-2"
            >
              <input
                value={manualBarcode}
                onChange={(e) => setManualBarcode(e.target.value)}
                placeholder="Ketik barcode (mis. 899100100101)"
                className="flex-1 min-h-[44px] rounded-xl border border-[#C9A961]/40 bg-[#FFFDF8] dark:bg-[#0B1711] px-3 text-xs font-mono-tabular"
              />
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-[#0F5132] text-white px-4 text-xs font-semibold cursor-pointer"
              >
                Tambah
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Pesanan Tertahan */}
      {showHoldDrawer && (
        <div className="fixed inset-0 z-50 bg-[#0A1811]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-[26px] bg-[#FAF7F0] dark:bg-[#13261C] border border-[#C9A961]/45 p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">Pesanan Disimpan Sementara</h3>
              <button
                type="button"
                onClick={() => setShowHoldDrawer(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {holdOrders.length === 0 ? (
              <p className="text-sm text-[#4A6555] dark:text-[#A9C2B2] py-6 text-center">
                Belum ada pesanan yang ditahan.
              </p>
            ) : (
              <div className="divide-y divide-[#DDEBDD] dark:divide-[#203B2C] max-h-80 overflow-y-auto">
                {holdOrders.map((h) => {
                  const estTotal = h.items.reduce(
                    (s, i) => s + i.sellPrice * i.quantity,
                    0
                  );
                  return (
                    <div key={h.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">{h.label}</p>
                        <p className="text-xs text-[#4A6555] dark:text-[#A9C2B2] tabular-nums">
                          {h.items.length} jenis · {formatRupiah(estTotal)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleResumeHold(h)}
                          className="min-h-[38px] rounded-xl bg-[#0F5132] text-white px-3 text-xs font-semibold cursor-pointer"
                        >
                          Lanjutkan
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteHoldOrder(h.id)}
                          aria-label="Hapus pesanan tertahan"
                          className="min-h-[38px] min-w-[38px] rounded-xl text-[#9E2A2B] hover:bg-[#9E2A2B]/10 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Pratinjau Struk Digital */}
      {completedReceipt && (
        <div className="fixed inset-0 z-50 bg-[#0A1811]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-[26px] bg-[#FAF7F0] dark:bg-[#13261C] border border-[#C9A961]/55 p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-[#0F5132] dark:text-[#C9A961]">
                  Transaksi Berhasil Disimpan
                </p>
                <h3 className="font-display text-xl font-semibold">
                  {completedReceipt.invoiceNumber}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCompletedReceipt(null)}
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <pre className="rounded-2xl bg-[#FFFDF8] dark:bg-[#0B1711] border border-[#C9A961]/35 p-4 text-xs font-mono-tabular whitespace-pre-wrap leading-relaxed text-[#112A1E] dark:text-[#EDF3EE]">
              {buildReceiptText(completedReceipt, profile)}
            </pre>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => void handleShareReceiptText(completedReceipt)}
                className="min-h-[44px] rounded-2xl bg-[#0F5132] text-white px-3 py-2 text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                {copiedReceipt ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
                {copiedReceipt ? 'Teks Tersalin' : 'Bagikan Teks'}
              </button>
              <button
                type="button"
                onClick={() => void handleShareReceiptPng(completedReceipt)}
                className="min-h-[44px] rounded-2xl border border-[#C9A961]/55 bg-[#FFFDF8] dark:bg-[#173123] px-3 py-2 text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                {pngStatus ? <Check className="h-4 w-4 text-[#0F5132] dark:text-[#C9A961]" /> : <ImageIcon className="h-4 w-4 text-[#0F5132] dark:text-[#C9A961]" />}
                {pngStatus === 'shared' ? 'Terkirim' : pngStatus === 'downloaded' ? 'PNG Diunduh' : 'Gambar PNG'}
              </button>
              <button
                type="button"
                onClick={() => handlePrintReceiptPdf(completedReceipt)}
                className="min-h-[44px] rounded-2xl border border-[#C9A961]/55 bg-[#FFFDF8] dark:bg-[#173123] px-3 py-2 text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <Printer className="h-4 w-4 text-[#0F5132] dark:text-[#C9A961]" />
                PDF / 58mm
              </button>
            </div>

            <p className="text-[11px] text-[#4A6555] dark:text-[#A9C2B2] leading-relaxed">
              Untuk pencetakan langsung ke printer Bluetooth thermal 58mm tanpa dialog browser, gunakan aplikasi Android APK di menu Kode Android.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
