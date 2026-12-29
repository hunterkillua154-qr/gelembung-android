import React, { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  Calculator,
  Edit3,
  FolderPlus,
  ImagePlus,
  Package,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  Category,
  Product,
  StockMovement,
} from '../types/posTypes';
import { formatDateTimeId, formatRupiah } from '../utils/posFormat';
import { ConfirmDialog, EmptyStateIllustration } from './BentoPrimitives';

interface ProductsStockViewProps {
  categories: Category[];
  products: Product[];
  stockMovements: StockMovement[];
  onSaveProduct: (
    payload: Omit<Product, 'id' | 'updatedAt'>,
    existingId?: string
  ) => void;
  onDeleteProduct: (id: string) => void;
  onAdjustStock: (
    productId: string,
    mode: 'restock' | 'koreksi',
    quantityValue: number,
    note: string
  ) => void;
  onSaveCategory: (
    payload: Omit<Category, 'id' | 'createdAt'>,
    existingId?: string
  ) => void;
  onDeleteCategory: (id: string) => void;
}

type SubTab = 'produk' | 'kategori' | 'riwayat';
const UNITS = ['pcs', 'cup', 'porsi', 'kg', 'gram', 'box', 'botol', 'toples'];

export const ProductsStockView: React.FC<ProductsStockViewProps> = ({
  categories,
  products,
  stockMovements,
  onSaveProduct,
  onDeleteProduct,
  onAdjustStock,
  onSaveCategory,
  onDeleteCategory,
}) => {
  const [subTab, setSubTab] = useState<SubTab>('produk');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('semua');

  // Form produk
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [pName, setPName] = useState('');
  const [pCatId, setPCatId] = useState('');
  const [pSell, setPSell] = useState('');
  const [pCost, setPCost] = useState('');
  const [pStock, setPStock] = useState('');
  const [pMinStock, setPMinStock] = useState('5');
  const [pUnit, setPUnit] = useState('pcs');
  const [pBarcode, setPBarcode] = useState('');
  const [pPhoto, setPPhoto] = useState<string | undefined>(undefined);
  const [pError, setPError] = useState<string | null>(null);

  // Form penyesuaian stok
  const [stockTarget, setStockTarget] = useState<Product | null>(null);
  const [stockMode, setStockMode] = useState<'restock' | 'koreksi'>('restock');
  const [stockQtyInput, setStockQtyInput] = useState('');
  const [stockNoteInput, setStockNoteInput] = useState('');
  const [stockError, setStockError] = useState<string | null>(null);

  // Form kategori
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [cName, setCName] = useState('');
  const [cDesc, setCDesc] = useState('');
  const [cError, setCError] = useState<string | null>(null);

  // Konfirmasi hapus
  const [confirmDelete, setConfirmDelete] = useState<{
    type: 'produk' | 'kategori';
    id: string;
    name: string;
  } | null>(null);

  // Filter riwayat stok per produk
  const [historyProductId, setHistoryProductId] = useState<string>('semua');

  // Kalkulator simulasi HPP
  const [hppModalOpen, setHppModalOpen] = useState(false);
  const [hppName, setHppName] = useState('');
  const [hppIngredients, setHppIngredients] = useState<
    Array<{ id: string; name: string; buyPrice: string; packQty: string; usedQty: string }>
  >([{ id: 'ing-1', name: 'Bahan 1', buyPrice: '', packQty: '1', usedQty: '1' }]);
  const [hppPackaging, setHppPackaging] = useState('');
  const [hppOperational, setHppOperational] = useState('');
  const [hppYield, setHppYield] = useState('1');
  const [hppMargin, setHppMargin] = useState('40');
  const [hppCustomSell, setHppCustomSell] = useState('');

  const hppSummary = useMemo(() => {
    const itemCosts = hppIngredients.map((item) => {
      const price = Number(item.buyPrice) || 0;
      const pack = Math.max(0.0001, Number(item.packQty) || 1);
      const used = Math.max(0, Number(item.usedQty) || 0);
      return Math.max(0, Math.round((price / pack) * used));
    });
    const totalIngredients = itemCosts.reduce((sum, v) => sum + v, 0);
    const pkg = Math.max(0, Number(hppPackaging) || 0);
    const ops = Math.max(0, Number(hppOperational) || 0);
    const totalBatch = totalIngredients + pkg + ops;
    const yieldQty = Math.max(1, Math.round(Number(hppYield) || 1));
    const hppPerUnit = Math.round(totalBatch / yieldQty);
    const marginPct = Math.max(0, Number(hppMargin) || 0);
    const recommendedSell = Math.round(hppPerUnit * (1 + marginPct / 100));
    const effectiveSell = hppCustomSell.trim() !== '' ? Math.max(0, Number(hppCustomSell) || 0) : recommendedSell;
    const profitPerUnit = effectiveSell - hppPerUnit;
    const actualMargin = hppPerUnit > 0 ? Math.round((profitPerUnit / hppPerUnit) * 100) : 0;
    return { itemCosts, totalBatch, yieldQty, hppPerUnit, recommendedSell, effectiveSell, profitPerUnit, actualMargin };
  }, [hppIngredients, hppPackaging, hppOperational, hppYield, hppMargin, hppCustomSell]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (catFilter !== 'semua' && p.categoryId !== catFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q)
      );
    });
  }, [products, catFilter, search]);

  const filteredMovements = useMemo(() => {
    if (historyProductId === 'semua') return stockMovements;
    return stockMovements.filter((m) => m.productId === historyProductId);
  }, [stockMovements, historyProductId]);

  const openNewProduct = () => {
    setEditingProduct(null);
    setPName('');
    setPCatId(categories[0]?.id ?? '');
    setPSell('');
    setPCost('');
    setPStock('10');
    setPMinStock('5');
    setPUnit('pcs');
    setPBarcode('');
    setPPhoto(undefined);
    setPError(null);
    setProductModalOpen(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingProduct(p);
    setPName(p.name);
    setPCatId(p.categoryId);
    setPSell(String(p.sellPrice));
    setPCost(String(p.costPrice));
    setPStock(String(p.stock));
    setPMinStock(String(p.minStock));
    setPUnit(p.unit);
    setPBarcode(p.barcode);
    setPPhoto(p.photoUrl);
    setPError(null);
    setProductModalOpen(true);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPPhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const submitProductForm = (e: React.FormEvent) => {
    e.preventDefault();
    const sell = Number(pSell);
    const cost = Number(pCost || 0);
    const stock = Number(pStock);
    const minStock = Number(pMinStock || 0);

    if (!pName.trim()) {
      setPError('Nama produk wajib diisi.');
      return;
    }
    if (!Number.isFinite(sell) || sell < 0) {
      setPError('Harga jual tidak boleh negatif.');
      return;
    }
    if (!Number.isFinite(cost) || cost < 0) {
      setPError('Harga modal (HPP) tidak boleh negatif.');
      return;
    }
    if (!Number.isFinite(stock) || stock < 0) {
      setPError('Stok tidak boleh minus.');
      return;
    }
    if (!Number.isFinite(minStock) || minStock < 0) {
      setPError('Batas stok minimum tidak boleh minus.');
      return;
    }

    onSaveProduct(
      {
        name: pName.trim(),
        categoryId: pCatId || categories[0]?.id || 'umum',
        sellPrice: Math.round(sell),
        costPrice: Math.round(cost),
        stock: Math.round(stock),
        minStock: Math.round(minStock),
        unit: pUnit.trim() || 'pcs',
        barcode: pBarcode.trim(),
        photoUrl: pPhoto,
      },
      editingProduct?.id
    );
    setProductModalOpen(false);
  };

  const openStockModal = (p: Product) => {
    setStockTarget(p);
    setStockMode('restock');
    setStockQtyInput('');
    setStockNoteInput('');
    setStockError(null);
  };

  const submitStockAdjustment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stockTarget) return;
    const num = Number(stockQtyInput);
    if (!Number.isFinite(num) || num < 0) {
      setStockError('Jumlah stok tidak boleh negatif.');
      return;
    }
    if (stockMode === 'restock' && num === 0) {
      setStockError('Masukkan jumlah stok masuk minimal 1.');
      return;
    }
    onAdjustStock(
      stockTarget.id,
      stockMode,
      Math.round(num),
      stockNoteInput.trim() ||
        (stockMode === 'restock' ? 'Stok masuk / restock' : 'Penyesuaian stok manual')
    );
    setStockTarget(null);
  };

  const openNewCategory = () => {
    setEditingCategory(null);
    setCName('');
    setCDesc('');
    setCError(null);
    setCatModalOpen(true);
  };

  const openEditCategory = (cat: Category) => {
    setEditingCategory(cat);
    setCName(cat.name);
    setCDesc(cat.description);
    setCError(null);
    setCatModalOpen(true);
  };

  const submitCategoryForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cName.trim()) {
      setCError('Nama kategori wajib diisi.');
      return;
    }
    onSaveCategory(
      {
        name: cName.trim(),
        description: cDesc.trim(),
      },
      editingCategory?.id
    );
    setCatModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#112A1E] dark:text-[#EDF3EE]">
            Produk, Kategori &amp; Stok
          </h1>
          <p className="text-xs text-[#4A6555] dark:text-[#A9C2B2]">
            Kelola katalog jualan, harga modal (HPP), stok masuk, dan riwayat pergerakan stok
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {subTab === 'kategori' ? (
            <button
              type="button"
              onClick={openNewCategory}
              className="min-h-[44px] rounded-2xl bg-[#0F5132] hover:bg-[#14532D] text-[#FAF7F0] border border-[#C9A961]/55 px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <FolderPlus className="h-4 w-4 text-[#C9A961]" />
              Tambah Kategori
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={openNewProduct}
                className="min-h-[44px] rounded-2xl bg-[#0F5132] hover:bg-[#14532D] text-[#FAF7F0] border border-[#C9A961]/55 px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4 text-[#C9A961]" />
                Tambah Produk
              </button>
              <button
                type="button"
                onClick={() => setHppModalOpen(true)}
                className="min-h-[44px] rounded-2xl bg-[#FFFDF8] dark:bg-[#13261C] hover:bg-[#DDEBDD]/60 text-[#0F5132] dark:text-[#EDF3EE] border border-[#C9A961]/60 px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Calculator className="h-4 w-4 text-[#C9A961]" />
                Hitung HPP
              </button>
            </>
          )}
        </div>
      </div>

      {/* Sub-navigasi */}
      <div className="flex w-full sm:w-auto sm:inline-flex overflow-x-auto rounded-2xl border border-[#C9A961]/40 bg-[#FFFDF8] dark:bg-[#13261C] p-1 gap-1">
        {[
          { id: 'produk' as const, label: `Produk (${products.length})` },
          { id: 'kategori' as const, label: `Kategori (${categories.length})` },
          { id: 'riwayat' as const, label: `Riwayat Stok (${stockMovements.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`min-h-[40px] flex-1 sm:flex-none rounded-xl px-3 sm:px-4 py-1.5 text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              subTab === t.id
                ? 'bg-[#0F5132] text-[#FAF7F0]'
                : 'text-[#355242] dark:text-[#A9C2B2] hover:bg-[#DDEBDD]/50 dark:hover:bg-[#1C3829]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB PRODUK */}
      {subTab === 'produk' && (
        <div className="space-y-4">
          <div className="rounded-[24px] bg-[#FFFDF8] dark:bg-[#13261C] border border-[#C9A961]/35 p-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-[#4A6555] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari produk atau barcode..."
                className="w-full min-h-[42px] rounded-xl border border-[#C9A961]/35 bg-[#FAF7F0] dark:bg-[#0B1711] pl-10 pr-4 py-2 text-xs sm:text-sm"
              />
            </div>

            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="min-h-[42px] rounded-xl border border-[#C9A961]/35 bg-[#FAF7F0] dark:bg-[#0B1711] px-3.5 py-2 text-xs sm:text-sm"
            >
              <option value="semua">Semua Kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {filteredProducts.length === 0 ? (
            <EmptyStateIllustration
              title="Belum Ada Produk"
              description="Tambahkan produk jualan Anda lengkap dengan harga modal (HPP), harga jual, dan batas stok minimum."
              actionLabel="Tambah Produk"
              onAction={openNewProduct}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredProducts.map((p) => {
                const catName =
                  categories.find((c) => c.id === p.categoryId)?.name ?? 'Tanpa Kategori';
                const margin = p.sellPrice - p.costPrice;
                const isZero = p.stock === 0;
                const isLow = p.stock > 0 && p.stock <= p.minStock;

                return (
                  <div
                    key={p.id}
                    className="bento-card rounded-[24px] bg-[#FFFDF8] dark:bg-[#13261C] border border-[#C9A961]/35 p-5 flex flex-col justify-between gap-4 shadow-sm"
                  >
                    <div className="flex items-start gap-3.5">
                      {p.photoUrl ? (
                        <img
                          src={p.photoUrl}
                          alt={p.name}
                          referrerPolicy="no-referrer"
                          className="h-16 w-16 rounded-2xl object-cover shrink-0 bg-[#DDEBDD]"
                        />
                      ) : (
                        <div className="h-16 w-16 rounded-2xl bg-[#DDEBDD] dark:bg-[#1C3829] flex items-center justify-center text-[#0F5132] dark:text-[#A8C3A0] shrink-0">
                          <Package className="h-6 w-6" />
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] text-[#4A6555] dark:text-[#A9C2B2]">
                          {catName}
                          {p.barcode ? ` · ${p.barcode}` : ''}
                        </p>
                        <h3 className="font-display text-base font-semibold text-[#112A1E] dark:text-[#EDF3EE] truncate">
                          {p.name}
                        </h3>
                        <p className="text-sm font-mono-tabular font-bold text-[#0F5132] dark:text-[#A8C3A0] mt-1">
                          {formatRupiah(p.sellPrice)}{' '}
                          <span className="text-xs font-normal text-[#4A6555] dark:text-[#A9C2B2]">
                            / {p.unit}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 rounded-2xl bg-[#FAF7F0] dark:bg-[#0B1711] p-3 text-xs">
                      <div className="min-w-0">
                        <p className="text-[11px] text-[#4A6555] dark:text-[#A9C2B2]">HPP</p>
                        <p className="font-mono-tabular font-semibold truncate">
                          {formatRupiah(p.costPrice)}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] text-[#4A6555] dark:text-[#A9C2B2]">Laba/item</p>
                        <p className="font-mono-tabular font-semibold text-[#0F5132] dark:text-[#A8C3A0] truncate">
                          {formatRupiah(margin)}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] text-[#4A6555] dark:text-[#A9C2B2]">Stok</p>
                        <p
                          className={`font-mono-tabular font-bold truncate ${
                            isZero
                              ? 'text-[#9E2A2B] dark:text-[#F87171]'
                              : isLow
                              ? 'text-[#B45309] dark:text-[#FBBF24]'
                              : 'text-[#112A1E] dark:text-[#EDF3EE]'
                          }`}
                        >
                          {isZero ? 'Habis (0)' : `${p.stock} ${p.unit}`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => openStockModal(p)}
                        className="min-h-[40px] flex-1 rounded-xl bg-[#DDEBDD] dark:bg-[#1C3829] hover:bg-[#A8C3A0]/50 text-[#0F5132] dark:text-[#EDF3EE] px-3 py-1.5 text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <ArrowDownUp className="h-3.5 w-3.5" />
                        Atur Stok
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditProduct(p)}
                        aria-label={`Ubah ${p.name}`}
                        className="min-h-[40px] min-w-[40px] rounded-xl border border-[#C9A961]/40 flex items-center justify-center text-[#112A1E] dark:text-[#EDF3EE] hover:bg-[#FAF7F0] dark:hover:bg-[#1C3829] cursor-pointer"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDelete({ type: 'produk', id: p.id, name: p.name })
                        }
                        aria-label={`Hapus ${p.name}`}
                        className="min-h-[40px] min-w-[40px] rounded-xl border border-[#C9A961]/40 flex items-center justify-center text-[#9E2A2B] hover:bg-[#9E2A2B]/10 cursor-pointer"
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
      )}

      {/* TAB KATEGORI */}
      {subTab === 'kategori' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.length === 0 ? (
            <div className="md:col-span-2 lg:col-span-3">
              <EmptyStateIllustration
                title="Belum Ada Kategori"
                description="Kelompokkan produk agar lebih cepat dicari di layar kasir."
                actionLabel="Buat Kategori Pertama"
                onAction={openNewCategory}
              />
            </div>
          ) : (
            categories.map((cat) => {
              const count = products.filter((p) => p.categoryId === cat.id).length;
              return (
                <div
                  key={cat.id}
                  className="bento-card rounded-[24px] bg-[#FFFDF8] dark:bg-[#13261C] border border-[#C9A961]/35 p-5 flex flex-col justify-between gap-4 shadow-sm"
                >
                  <div>
                    <p className="text-xs text-[#4A6555] dark:text-[#A9C2B2]">
                      {count} produk
                    </p>
                    <h3 className="font-display text-lg font-semibold text-[#112A1E] dark:text-[#EDF3EE] mt-0.5">
                      {cat.name}
                    </h3>
                    <p className="text-xs text-[#4A6555] dark:text-[#A9C2B2] mt-1 leading-relaxed">
                      {cat.description || 'Tidak ada keterangan.'}
                    </p>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#DDEBDD] dark:border-[#203B2C]">
                    <button
                      type="button"
                      onClick={() => openEditCategory(cat)}
                      className="min-h-[38px] rounded-xl border border-[#C9A961]/40 px-3 py-1.5 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Ubah
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDelete({ type: 'kategori', id: cat.id, name: cat.name })
                      }
                      className="min-h-[38px] rounded-xl border border-[#9E2A2B]/35 text-[#9E2A2B] px-3 py-1.5 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Hapus
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB RIWAYAT STOK */}
      {subTab === 'riwayat' && (
        <div className="rounded-[26px] bg-[#FFFDF8] dark:bg-[#13261C] border border-[#C9A961]/35 p-5 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold">
              Catatan Pergerakan Stok
            </h2>
            <select
              value={historyProductId}
              onChange={(e) => setHistoryProductId(e.target.value)}
              className="min-h-[40px] rounded-xl border border-[#C9A961]/35 bg-[#FAF7F0] dark:bg-[#0B1711] px-3 text-xs"
            >
              <option value="semua">Semua Produk</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {filteredMovements.length === 0 ? (
            <p className="text-sm text-[#4A6555] dark:text-[#A9C2B2] py-8 text-center">
              Belum ada pergerakan stok tercatat.
            </p>
          ) : (
            <div className="divide-y divide-[#DDEBDD] dark:divide-[#203B2C]">
              {filteredMovements.slice(0, 50).map((m) => (
                <div
                  key={m.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#112A1E] dark:text-[#EDF3EE]">
                      {m.productName}
                    </p>
                    <p className="text-[#4A6555] dark:text-[#A9C2B2]">
                      {formatDateTimeId(m.createdAt)} · {m.note}
                    </p>
                  </div>
                  <div className="text-right font-mono-tabular">
                    <p
                      className={`font-bold ${
                        m.delta >= 0
                          ? 'text-[#0F5132] dark:text-[#A8C3A0]'
                          : 'text-[#9E2A2B] dark:text-[#F87171]'
                      }`}
                    >
                      {m.delta >= 0 ? `+${m.delta}` : m.delta}
                    </p>
                    <p className="text-[11px] text-[#4A6555] dark:text-[#A9C2B2]">
                      Sisa: {m.stockAfter}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal Tambah / Ubah Produk */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#0A1811]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-[26px] bg-[#FAF7F0] dark:bg-[#13261C] border border-[#C9A961]/45 p-6 space-y-4 shadow-xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-semibold">
                {editingProduct ? 'Ubah Produk' : 'Tambah Produk Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={submitProductForm} className="space-y-3.5">
              <div className="flex items-center gap-4">
                {pPhoto ? (
                  <img
                    src={pPhoto}
                    alt="Pratinjau"
                    className="h-16 w-16 rounded-2xl object-cover border border-[#C9A961]/45"
                  />
                ) : (
                  <div className="h-16 w-16 rounded-2xl bg-[#DDEBDD] dark:bg-[#1C3829] flex items-center justify-center text-[#0F5132]">
                    <ImagePlus className="h-6 w-6" />
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <label className="min-h-[40px] rounded-xl border border-[#C9A961]/45 bg-[#FFFDF8] dark:bg-[#0B1711] px-3.5 py-2 text-xs font-semibold cursor-pointer inline-flex items-center">
                    Pilih Foto dari Galeri
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                  {pPhoto && (
                    <button
                      type="button"
                      onClick={() => setPPhoto(undefined)}
                      className="min-h-[40px] rounded-xl px-3 text-xs text-[#9E2A2B] cursor-pointer"
                    >
                      Hapus Foto
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="text-xs font-medium">Nama Produk</label>
                <input
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder="Contoh: Es Matcha Ceremonial"
                  className="mt-1 w-full min-h-[42px] rounded-xl border border-[#C9A961]/40 bg-[#FFFDF8] dark:bg-[#0B1711] px-3 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium">Kategori</label>
                  <select
                    value={pCatId}
                    onChange={(e) => setPCatId(e.target.value)}
                    className="mt-1 w-full min-h-[42px] rounded-xl border border-[#C9A961]/40 bg-[#FFFDF8] dark:bg-[#0B1711] px-3 text-sm"
                  >
                    {categories.length === 0 && <option value="umum">Umum</option>}
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-medium">Satuan</label>
                  <select
                    value={pUnit}
                    onChange={(e) => setPUnit(e.target.value)}
                    className="mt-1 w-full min-h-[42px] rounded-xl border border-[#C9A961]/40 bg-[#FFFDF8] dark:bg-[#0B1711] px-3 text-sm"
                  >
                    {UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium">Harga Jual (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    value={pSell}
                    onChange={(e) => setPSell(e.target.value)}
                    placeholder="25000"
                    className="mt-1 w-full min-h-[42px] rounded-xl border border-[#C9A961]/40 bg-[#FFFDF8] dark:bg-[#0B1711] px-3 text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium">Harga Modal / HPP (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    value={pCost}
                    onChange={(e) => setPCost(e.target.value)}
                    placeholder="12000"
                    className="mt-1 w-full min-h-[42px] rounded-xl border border-[#C9A961]/40 bg-[#FFFDF8] dark:bg-[#0B1711] px-3 text-sm font-mono-tabular"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-medium">Stok Saat Ini</label>
                  <input
                    type="number"
                    min={0}
                    value={pStock}
                    onChange={(e) => setPStock(e.target.value)}
                    className="mt-1 w-full min-h-[42px] rounded-xl border border-[#C9A961]/40 bg-[#FFFDF8] dark:bg-[#0B1711] px-3 text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium">Batas Menipis</label>
                  <input
                    type="number"
                    min={0}
                    value={pMinStock}
                    onChange={(e) => setPMinStock(e.target.value)}
                    className="mt-1 w-full min-h-[42px] rounded-xl border border-[#C9A961]/40 bg-[#FFFDF8] dark:bg-[#0B1711] px-3 text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium">Barcode (Opsional)</label>
                  <input
                    value={pBarcode}
                    onChange={(e) => setPBarcode(e.target.value)}
                    placeholder="899..."
                    className="mt-1 w-full min-h-[42px] rounded-xl border border-[#C9A961]/40 bg-[#FFFDF8] dark:bg-[#0B1711] px-3 text-sm font-mono-tabular"
                  />
                </div>
              </div>

              {pError && <p className="text-xs font-medium text-[#9E2A2B]">{pError}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="min-h-[44px] rounded-2xl border border-[#C9A961]/40 px-4 py-2 text-xs sm:text-sm font-medium cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] rounded-2xl bg-[#0F5132] text-white px-5 py-2 text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  Simpan Produk
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Penyesuaian Stok */}
      {stockTarget && (
        <div className="fixed inset-0 z-50 bg-[#0A1811]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-[26px] bg-[#FAF7F0] dark:bg-[#13261C] border border-[#C9A961]/45 p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-semibold">
                  Atur Stok: {stockTarget.name}
                </h3>
                <p className="text-xs text-[#4A6555] dark:text-[#A9C2B2]">
                  Stok saat ini: {stockTarget.stock} {stockTarget.unit}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStockTarget(null)}
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={submitStockAdjustment} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setStockMode('restock')}
                  className={`min-h-[40px] rounded-xl text-xs font-semibold cursor-pointer border ${
                    stockMode === 'restock'
                      ? 'bg-[#0F5132] text-white border-[#C9A961]'
                      : 'bg-[#FFFDF8] dark:bg-[#0B1711] border-[#C9A961]/35'
                  }`}
                >
                  Stok Masuk (+ Tambah)
                </button>
                <button
                  type="button"
                  onClick={() => setStockMode('koreksi')}
                  className={`min-h-[40px] rounded-xl text-xs font-semibold cursor-pointer border ${
                    stockMode === 'koreksi'
                      ? 'bg-[#0F5132] text-white border-[#C9A961]'
                      : 'bg-[#FFFDF8] dark:bg-[#0B1711] border-[#C9A961]/35'
                  }`}
                >
                  Atur Jumlah Akhir
                </button>
              </div>

              <div>
                <label className="text-xs font-medium">
                  {stockMode === 'restock'
                    ? `Jumlah Masuk (${stockTarget.unit})`
                    : `Jumlah Stok Baru (${stockTarget.unit})`}
                </label>
                <input
                  type="number"
                  min={0}
                  value={stockQtyInput}
                  onChange={(e) => setStockQtyInput(e.target.value)}
                  placeholder="Contoh: 12"
                  className="mt-1 w-full min-h-[42px] rounded-xl border border-[#C9A961]/40 bg-[#FFFDF8] dark:bg-[#0B1711] px-3 text-sm font-mono-tabular"
                />
              </div>

              <div>
                <label className="text-xs font-medium">Catatan Pergerakan</label>
                <input
                  value={stockNoteInput}
                  onChange={(e) => setStockNoteInput(e.target.value)}
                  placeholder="Misal: Belanja ulang pagi atau stok rusak"
                  className="mt-1 w-full min-h-[42px] rounded-xl border border-[#C9A961]/40 bg-[#FFFDF8] dark:bg-[#0B1711] px-3 text-sm"
                />
              </div>

              {stockError && <p className="text-xs font-medium text-[#9E2A2B]">{stockError}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStockTarget(null)}
                  className="min-h-[42px] rounded-2xl border border-[#C9A961]/40 px-4 text-xs font-medium cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] rounded-2xl bg-[#0F5132] text-white px-5 text-xs font-semibold cursor-pointer"
                >
                  Simpan Stok
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tambah / Ubah Kategori */}
      {catModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#0A1811]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-[26px] bg-[#FAF7F0] dark:bg-[#13261C] border border-[#C9A961]/45 p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">
                {editingCategory ? 'Ubah Kategori' : 'Tambah Kategori Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={submitCategoryForm} className="space-y-3">
              <div>
                <label className="text-xs font-medium">Nama Kategori</label>
                <input
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                  placeholder="Contoh: Minuman Dingin"
                  className="mt-1 w-full min-h-[42px] rounded-xl border border-[#C9A961]/40 bg-[#FFFDF8] dark:bg-[#0B1711] px-3 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-medium">Keterangan (Opsional)</label>
                <textarea
                  rows={2}
                  value={cDesc}
                  onChange={(e) => setCDesc(e.target.value)}
                  placeholder="Catatan singkat kategori..."
                  className="mt-1 w-full rounded-xl border border-[#C9A961]/40 bg-[#FFFDF8] dark:bg-[#0B1711] px-3 py-2 text-sm resize-none"
                />
              </div>

              {cError && <p className="text-xs font-medium text-[#9E2A2B]">{cError}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCatModalOpen(false)}
                  className="min-h-[42px] rounded-2xl border border-[#C9A961]/40 px-4 text-xs font-medium cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] rounded-2xl bg-[#0F5132] text-white px-5 text-xs font-semibold cursor-pointer"
                >
                  Simpan Kategori
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Kalkulator Simulasi HPP */}
      {hppModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#0A1811]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-[26px] bg-[#FAF7F0] dark:bg-[#13261C] border border-[#C9A961]/45 p-6 space-y-4 shadow-xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-xl font-semibold">
                  Kalkulator Simulasi HPP
                </h3>
                <p className="text-xs text-[#4A6555] dark:text-[#A9C2B2]">
                  Hitung modal bahan, kemasan, biaya lain, dan tentukan harga jual.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHppModalOpen(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="text-xs font-medium">Nama Produk (Simulasi)</label>
              <input
                value={hppName}
                onChange={(e) => setHppName(e.target.value)}
                placeholder="Misal: Es Teh Jumbo / Mie Chili Oil"
                className="mt-1 w-full min-h-[40px] rounded-xl border border-[#C9A961]/40 bg-[#FFFDF8] dark:bg-[#0B1711] px-3 text-sm"
              />
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[#0F5132] dark:text-[#A8C3A0]">
                1. Rincian Bahan Baku
              </p>
              {hppIngredients.map((item, idx) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-[#C9A961]/35 bg-[#FFFDF8] dark:bg-[#0B1711] p-3 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      value={item.name}
                      onChange={(e) =>
                        setHppIngredients((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, name: e.target.value } : row))
                        )
                      }
                      placeholder="Nama bahan"
                      className="flex-1 min-h-[38px] rounded-xl border border-[#C9A961]/35 bg-[#FAF7F0] dark:bg-[#13261C] px-3 text-xs"
                    />
                    {hppIngredients.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setHppIngredients((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="min-h-[38px] min-w-[38px] rounded-xl border border-[#9E2A2B]/30 text-[#9E2A2B] flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-[11px] text-[#4A6555] dark:text-[#A9C2B2]">
                        Harga Beli (Rp)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={item.buyPrice}
                        onChange={(e) =>
                          setHppIngredients((prev) =>
                            prev.map((row, i) => (i === idx ? { ...row, buyPrice: e.target.value } : row))
                          )
                        }
                        placeholder="15000"
                        className="mt-0.5 w-full min-h-[38px] rounded-xl border border-[#C9A961]/35 bg-[#FAF7F0] dark:bg-[#13261C] px-2.5 text-xs font-mono-tabular"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-[#4A6555] dark:text-[#A9C2B2]">
                        Isi Beli
                      </label>
                      <input
                        type="number"
                        min={0.01}
                        step="any"
                        value={item.packQty}
                        onChange={(e) =>
                          setHppIngredients((prev) =>
                            prev.map((row, i) => (i === idx ? { ...row, packQty: e.target.value } : row))
                          )
                        }
                        className="mt-0.5 w-full min-h-[38px] rounded-xl border border-[#C9A961]/35 bg-[#FAF7F0] dark:bg-[#13261C] px-2.5 text-xs font-mono-tabular"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-[#4A6555] dark:text-[#A9C2B2]">
                        Terpakai
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={item.usedQty}
                        onChange={(e) =>
                          setHppIngredients((prev) =>
                            prev.map((row, i) => (i === idx ? { ...row, usedQty: e.target.value } : row))
                          )
                        }
                        className="mt-0.5 w-full min-h-[38px] rounded-xl border border-[#C9A961]/35 bg-[#FAF7F0] dark:bg-[#13261C] px-2.5 text-xs font-mono-tabular"
                      />
                    </div>
                  </div>
                  <p className="text-xs font-semibold text-[#0F5132] dark:text-[#A8C3A0]">
                    Biaya bahan: {formatRupiah(hppSummary.itemCosts[idx] ?? 0)}
                  </p>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setHppIngredients((prev) => [
                    ...prev,
                    {
                      id: `ing-${Date.now()}`,
                      name: `Bahan ${prev.length + 1}`,
                      buyPrice: '',
                      packQty: '1',
                      usedQty: '1',
                    },
                  ])
                }
                className="w-full min-h-[40px] rounded-xl border border-[#C9A961]/45 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Bahan
              </button>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#C9A961]/25">
              <p className="text-xs font-semibold text-[#0F5132] dark:text-[#A8C3A0]">
                2. Biaya Lainnya &amp; Penentuan Harga
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-medium">Kemasan (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    value={hppPackaging}
                    onChange={(e) => setHppPackaging(e.target.value)}
                    placeholder="0"
                    className="mt-1 w-full min-h-[40px] rounded-xl border border-[#C9A961]/35 bg-[#FFFDF8] dark:bg-[#0B1711] px-3 text-xs font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium">Gas / Listrik / Lain (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    value={hppOperational}
                    onChange={(e) => setHppOperational(e.target.value)}
                    placeholder="0"
                    className="mt-1 w-full min-h-[40px] rounded-xl border border-[#C9A961]/35 bg-[#FFFDF8] dark:bg-[#0B1711] px-3 text-xs font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium">Jadi (Porsi / Unit)</label>
                  <input
                    type="number"
                    min={1}
                    value={hppYield}
                    onChange={(e) => setHppYield(e.target.value)}
                    className="mt-1 w-full min-h-[40px] rounded-xl border border-[#C9A961]/35 bg-[#FFFDF8] dark:bg-[#0B1711] px-3 text-xs font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium">Target Untung (%)</label>
                  <input
                    type="number"
                    min={0}
                    value={hppMargin}
                    onChange={(e) => {
                      setHppMargin(e.target.value);
                      setHppCustomSell('');
                    }}
                    className="mt-1 w-full min-h-[40px] rounded-xl border border-[#C9A961]/35 bg-[#FFFDF8] dark:bg-[#0B1711] px-3 text-xs font-mono-tabular"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {['25', '40', '50', '75', '100'].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => {
                      setHppMargin(pct);
                      setHppCustomSell('');
                    }}
                    className={`rounded-xl px-2.5 py-1 text-xs font-semibold cursor-pointer border ${
                      hppMargin === pct && hppCustomSell === ''
                        ? 'bg-[#0F5132] text-white border-[#C9A961]'
                        : 'bg-[#FFFDF8] dark:bg-[#0B1711] border-[#C9A961]/35'
                    }`}
                  >
                    +{pct}%
                  </button>
                ))}
              </div>

              <div>
                <label className="text-xs font-medium">Harga Jual Uji Coba (Rp, opsional)</label>
                <input
                  type="number"
                  min={0}
                  value={hppCustomSell}
                  onChange={(e) => setHppCustomSell(e.target.value)}
                  placeholder={`Otomatis: ${formatRupiah(hppSummary.recommendedSell)}`}
                  className="mt-1 w-full min-h-[40px] rounded-xl border border-[#C9A961]/35 bg-[#FFFDF8] dark:bg-[#0B1711] px-3 text-xs font-mono-tabular"
                />
              </div>
            </div>

            <div className="rounded-2xl bg-[#DDEBDD]/60 dark:bg-[#1C3829] p-3.5 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span>Total Bahan + Biaya Lain</span>
                <span className="font-mono-tabular font-semibold">{formatRupiah(hppSummary.totalBatch)}</span>
              </div>
              <div className="flex justify-between">
                <span>HPP per Unit ({hppSummary.yieldQty} unit)</span>
                <span className="font-mono-tabular font-bold text-[#0F5132] dark:text-[#A8C3A0]">
                  {formatRupiah(hppSummary.hppPerUnit)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Harga Jual Disarankan</span>
                <span className="font-mono-tabular font-bold">{formatRupiah(hppSummary.effectiveSell)}</span>
              </div>
              <div className="flex justify-between">
                <span>Estimasi Laba / Unit</span>
                <span
                  className={`font-mono-tabular font-bold ${
                    hppSummary.profitPerUnit >= 0
                      ? 'text-[#0F5132] dark:text-[#A8C3A0]'
                      : 'text-[#9E2A2B] dark:text-[#F87171]'
                  }`}
                >
                  {formatRupiah(hppSummary.profitPerUnit)} ({hppSummary.actualMargin}%)
                </span>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setHppName('');
                  setHppIngredients([{ id: 'ing-1', name: 'Bahan 1', buyPrice: '', packQty: '1', usedQty: '1' }]);
                  setHppPackaging('');
                  setHppOperational('');
                  setHppYield('1');
                  setHppMargin('40');
                  setHppCustomSell('');
                }}
                className="min-h-[42px] rounded-2xl border border-[#C9A961]/40 px-4 text-xs font-medium cursor-pointer"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setHppModalOpen(false)}
                className="min-h-[42px] rounded-2xl border border-[#C9A961]/40 px-4 text-xs font-medium cursor-pointer"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  setHppModalOpen(false);
                  setEditingProduct(null);
                  setPName(hppName.trim());
                  setPCatId(categories[0]?.id ?? '');
                  setPCost(String(hppSummary.hppPerUnit));
                  setPSell(String(hppSummary.effectiveSell));
                  setPStock('10');
                  setPMinStock('5');
                  setPUnit('pcs');
                  setPBarcode('');
                  setPPhoto(undefined);
                  setPError(null);
                  setProductModalOpen(true);
                }}
                className="min-h-[42px] rounded-2xl bg-[#0F5132] text-white px-4 text-xs font-semibold cursor-pointer"
              >
                Pakai ke + Produk
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title={`Hapus ${confirmDelete?.type === 'produk' ? 'Produk' : 'Kategori'}?`}
        message={`Anda yakin ingin menghapus "${confirmDelete?.name}"? Tindakan ini tidak bisa dibatalkan.`}
        confirmLabel="Ya, Hapus"
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (confirmDelete?.type === 'produk') {
            onDeleteProduct(confirmDelete.id);
          } else if (confirmDelete?.type === 'kategori') {
            onDeleteCategory(confirmDelete.id);
          }
          setConfirmDelete(null);
        }}
      />
    </div>
  );
};
