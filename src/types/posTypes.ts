export type PosTab = 'beranda' | 'kasir' | 'produk' | 'laporan' | 'pengaturan' | 'android';

export type PaymentMethod = 'Tunai' | 'QRIS' | 'Transfer' | 'Lainnya';

export type DiscountType = 'nominal' | 'persen';

export type StockMovementType = 'masuk' | 'keluar_penjualan' | 'koreksi' | 'batal_transaksi';

export interface Category {
  id: string;
  name: string;
  description: string;
  createdAt: string;
}

export interface Product {
  id: string;
  name: string;
  categoryId: string;
  sellPrice: number;
  costPrice: number;
  stock: number;
  minStock: number;
  unit: string;
  barcode: string;
  photoUrl?: string;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  name: string;
  unit: string;
  sellPrice: number;
  costPrice: number;
  quantity: number;
  note: string;
}

export interface HoldOrder {
  id: string;
  label: string;
  buyerName: string;
  items: CartItem[];
  discountType: DiscountType;
  discountValue: number;
  savedAt: string;
}

export interface SaleLineItem {
  productId: string;
  productName: string;
  unit: string;
  quantity: number;
  sellPrice: number;
  costPrice: number;
  note: string;
  subtotal: number;
}

export interface SaleTransaction {
  id: string;
  invoiceNumber: string;
  createdAt: string;
  buyerName: string;
  items: SaleLineItem[];
  subtotal: number;
  discountType: DiscountType;
  discountValue: number;
  discountAmount: number;
  taxPercent: number;
  taxAmount: number;
  totalAmount: number;
  totalCost: number;
  grossProfit: number;
  paymentMethod: PaymentMethod;
  cashReceived: number;
  changeAmount: number;
  note: string;
}

export interface Expense {
  id: string;
  title: string;
  category: string;
  amount: number;
  dateIso: string;
  note: string;
  createdAt: string;
}

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  type: StockMovementType;
  delta: number;
  stockAfter: number;
  note: string;
  createdAt: string;
}

export interface StoreProfile {
  storeName: string;
  ownerName: string;
  address: string;
  phone: string;
  logoUrl?: string;
  receiptFooter: string;
  taxEnabled: boolean;
  taxPercent: number;
  taxLabel: string;
  pinEnabled: boolean;
  pinCode: string;
  darkMode: boolean;
}

export interface PosPersistedState {
  profile: StoreProfile;
  categories: Category[];
  products: Product[];
  transactions: SaleTransaction[];
  expenses: Expense[];
  stockMovements: StockMovement[];
  holdOrders: HoldOrder[];
}

export interface AndroidFileItem {
  path: string;
  category:
    | 'Gradle & Manifest'
    | 'Database Room'
    | 'Repository & ViewModel'
    | 'Tema & Komponen Bento'
    | 'Layar Aplikasi'
    | 'Panduan & Aset';
  description: string;
  content: string;
}
