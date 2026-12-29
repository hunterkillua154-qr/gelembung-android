import { AndroidFileItem } from '../types/posTypes';

export const PART2_ROOM_DATABASE: AndroidFileItem[] = [
  {
    path: 'app/src/main/java/id/kasirzamrud/offline/data/local/entity/PosEntities.kt',
    category: 'Database Room',
    description: 'Entitas SQLite Room untuk Produk, Kategori, Transaksi, Item, Hold Order, Pengeluaran, Stok, dan Pengaturan',
    content: `package id.kasirzamrud.offline.data.local.entity

import androidx.compose.runtime.Immutable
import androidx.room.Embedded
import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import androidx.room.PrimaryKey
import androidx.room.Relation

/**
 * Tabel kategori produk.
 */
@Immutable
@Entity(tableName = "categories")
data class CategoryEntity(
    @PrimaryKey val id: String,
    val name: String,
    val description: String = "",
    val createdAt: Long = System.currentTimeMillis()
)

/**
 * Tabel produk usaha pribadi.
 */
@Immutable
@Entity(
    tableName = "products",
    indices = [Index("categoryId"), Index("barcode")]
)
data class ProductEntity(
    @PrimaryKey val id: String,
    val name: String,
    val categoryId: String,
    val sellPrice: Long,
    val costPrice: Long,
    val stock: Int,
    val minStock: Int = 5,
    val unit: String = "pcs",
    val barcode: String = "",
    val photoUri: String? = null,
    val updatedAt: Long = System.currentTimeMillis()
)

/**
 * Header transaksi penjualan. Nama pembeli hanya teks bebas (tanpa tabel pelanggan tetap).
 */
@Immutable
@Entity(tableName = "sale_transactions", indices = [Index("createdAt")])
data class SaleTransactionEntity(
    @PrimaryKey val id: String,
    val invoiceNumber: String,
    val createdAt: Long,
    val buyerName: String = "",
    val subtotal: Long,
    val discountType: String = "nominal", // "nominal" atau "persen"
    val discountValue: Long = 0L,
    val discountAmount: Long = 0L,
    val taxPercent: Double = 0.0,
    val taxAmount: Long = 0L,
    val totalAmount: Long,
    val totalCost: Long,
    val grossProfit: Long,
    val paymentMethod: String, // "Tunai", "QRIS", "Transfer", "Lainnya"
    val cashReceived: Long,
    val changeAmount: Long,
    val note: String = ""
)

/**
 * Rincian item per transaksi penjualan.
 */
@Immutable
@Entity(
    tableName = "sale_items",
    foreignKeys = [
        ForeignKey(
            entity = SaleTransactionEntity::class,
            parentColumns = ["id"],
            childColumns = ["transactionId"],
            onDelete = ForeignKey.CASCADE
        )
    ],
    indices = [Index("transactionId"), Index("productId")]
)
data class SaleItemEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val transactionId: String,
    val productId: String,
    val productName: String,
    val unit: String,
    val quantity: Int,
    val sellPrice: Long,
    val costPrice: Long,
    val note: String = "",
    val subtotal: Long
)

@Immutable
data class TransactionWithItems(
    @Embedded val transaction: SaleTransactionEntity,
    @Relation(
        parentColumn = "id",
        entityColumn = "transactionId"
    )
    val items: List<SaleItemEntity>
)

/**
 * Pesanan disimpan sementara (Hold Order) untuk dilanjutkan nanti.
 */
@Immutable
@Entity(tableName = "hold_orders")
data class HoldOrderEntity(
    @PrimaryKey val id: String,
    val label: String,
    val buyerName: String,
    val itemsJson: String,
    val discountType: String,
    val discountValue: Long,
    val savedAt: Long
)

/**
 * Pengeluaran operasional usaha (belanja bahan, listrik, kemasan, dll).
 */
@Immutable
@Entity(tableName = "expenses", indices = [Index("dateMillis")])
data class ExpenseEntity(
    @PrimaryKey val id: String,
    val title: String,
    val category: String,
    val amount: Long,
    val dateMillis: Long,
    val note: String = "",
    val createdAt: Long = System.currentTimeMillis()
)

/**
 * Riwayat pergerakan stok per produk.
 */
@Immutable
@Entity(tableName = "stock_movements", indices = [Index("productId"), Index("createdAt")])
data class StockMovementEntity(
    @PrimaryKey val id: String,
    val productId: String,
    val productName: String,
    val type: String, // "MASUK", "KELUAR_PENJUALAN", "KOREKSI", "BATAL_TRANSAKSI"
    val delta: Int,
    val stockAfter: Int,
    val note: String,
    val createdAt: Long = System.currentTimeMillis()
)

/**
 * Pengaturan profil usaha tunggal, pajak layanan, PIN opsional, dan tema.
 */
@Immutable
@Entity(tableName = "store_settings")
data class StoreSettingsEntity(
    @PrimaryKey val id: Int = 1,
    val storeName: String = "Atelier & Kedai Zamrud",
    val ownerName: String = "Pemilik Toko",
    val address: String = "Jl. Melati Indah No. 18",
    val phone: String = "0812-3456-7890",
    val logoUri: String? = null,
    val receiptFooter: String = "Terima kasih sudah berbelanja. Semoga hari Anda hangat!",
    val taxEnabled: Boolean = false,
    val taxPercent: Double = 10.0,
    val taxLabel: String = "Biaya Layanan",
    val pinEnabled: Boolean = false,
    val pinCode: String = "1234",
    val darkMode: Boolean = false
)
`,
  },
  {
    path: 'app/src/main/java/id/kasirzamrud/offline/data/local/dao/PosDaos.kt',
    category: 'Database Room',
    description: 'DAO Room lengkap dengan @Transaction atomik untuk simpan, koreksi, dan pembatalan penjualan',
    content: `package id.kasirzamrud.offline.data.local.dao

import androidx.room.Dao
import androidx.room.Delete
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Transaction
import androidx.room.Update
import id.kasirzamrud.offline.data.local.entity.CategoryEntity
import id.kasirzamrud.offline.data.local.entity.ExpenseEntity
import id.kasirzamrud.offline.data.local.entity.HoldOrderEntity
import id.kasirzamrud.offline.data.local.entity.ProductEntity
import id.kasirzamrud.offline.data.local.entity.SaleItemEntity
import id.kasirzamrud.offline.data.local.entity.SaleTransactionEntity
import id.kasirzamrud.offline.data.local.entity.StockMovementEntity
import id.kasirzamrud.offline.data.local.entity.StoreSettingsEntity
import id.kasirzamrud.offline.data.local.entity.TransactionWithItems
import kotlinx.coroutines.flow.Flow
import java.util.UUID

@Dao
interface CategoryDao {
    @Query("SELECT * FROM categories ORDER BY name ASC")
    fun observeAll(): Flow<List<CategoryEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(category: CategoryEntity)

    @Delete
    suspend fun delete(category: CategoryEntity)

    @Query("DELETE FROM categories")
    suspend fun deleteAll()
}

@Dao
interface ProductDao {
    @Query("SELECT * FROM products ORDER BY name ASC")
    fun observeAll(): Flow<List<ProductEntity>>

    @Query("SELECT * FROM products WHERE id = :id LIMIT 1")
    suspend fun getById(id: String): ProductEntity?

    @Query("SELECT * FROM products WHERE barcode = :barcode LIMIT 1")
    suspend fun findByBarcode(barcode: String): ProductEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(product: ProductEntity)

    @Delete
    suspend fun delete(product: ProductEntity)

    @Query("UPDATE products SET stock = :newStock, updatedAt = :updatedAt WHERE id = :productId")
    suspend fun updateStock(productId: String, newStock: Int, updatedAt: Long)

    @Query("DELETE FROM products")
    suspend fun deleteAll()
}

@Dao
interface StockMovementDao {
    @Query("SELECT * FROM stock_movements ORDER BY createdAt DESC")
    fun observeAll(): Flow<List<StockMovementEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(movement: StockMovementEntity)

    @Query("DELETE FROM stock_movements")
    suspend fun deleteAll()
}

@Dao
interface SaleDao {
    @Transaction
    @Query("SELECT * FROM sale_transactions ORDER BY createdAt DESC")
    fun observeAllWithItems(): Flow<List<TransactionWithItems>>

    @Transaction
    @Query("SELECT * FROM sale_transactions WHERE id = :id LIMIT 1")
    suspend fun getWithItemsById(id: String): TransactionWithItems?

    @Query("SELECT invoiceNumber FROM sale_transactions WHERE invoiceNumber LIKE :prefix || '%'")
    suspend fun getInvoiceNumbersWithPrefix(prefix: String): List<String>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertTransaction(tx: SaleTransactionEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertItems(items: List<SaleItemEntity>)

    @Update
    suspend fun updateTransaction(tx: SaleTransactionEntity)

    @Query("DELETE FROM sale_items WHERE transactionId = :txId")
    suspend fun deleteItemsByTransactionId(txId: String)

    @Query("DELETE FROM sale_transactions WHERE id = :txId")
    suspend fun deleteTransactionById(txId: String)

    @Query("DELETE FROM sale_transactions")
    suspend fun deleteAllTransactions()

    /**
     * Menyimpan transaksi penjualan secara atomik:
     * 1. Simpan header & rincian item
     * 2. Kurangi stok produk (validasi tidak boleh minus)
     * 3. Catat riwayat pergerakan stok
     */
    @Transaction
    suspend fun completeSaleAtomic(
        tx: SaleTransactionEntity,
        items: List<SaleItemEntity>,
        productDao: ProductDao,
        movementDao: StockMovementDao
    ) {
        insertTransaction(tx)
        insertItems(items)

        val now = System.currentTimeMillis()
        for (item in items) {
            val product = productDao.getById(item.productId) ?: continue
            val nextStock = (product.stock - item.quantity).coerceAtLeast(0)
            productDao.updateStock(product.id, nextStock, now)
            movementDao.insert(
                StockMovementEntity(
                    id = UUID.randomUUID().toString(),
                    productId = product.id,
                    productName = product.name,
                    type = "KELUAR_PENJUALAN",
                    delta = -item.quantity,
                    stockAfter = nextStock,
                    note = "Penjualan \${tx.invoiceNumber}",
                    createdAt = now
                )
            )
        }
    }

    /**
     * Membatalkan transaksi secara atomik dan mengembalikan stok produk.
     */
    @Transaction
    suspend fun cancelSaleAndRestoreStock(
        txId: String,
        productDao: ProductDao,
        movementDao: StockMovementDao
    ) {
        val full = getWithItemsById(txId) ?: return
        val now = System.currentTimeMillis()
        for (item in full.items) {
            val product = productDao.getById(item.productId) ?: continue
            val restoredStock = product.stock + item.quantity
            productDao.updateStock(product.id, restoredStock, now)
            movementDao.insert(
                StockMovementEntity(
                    id = UUID.randomUUID().toString(),
                    productId = product.id,
                    productName = product.name,
                    type = "BATAL_TRANSAKSI",
                    delta = item.quantity,
                    stockAfter = restoredStock,
                    note = "Pembatalan \${full.transaction.invoiceNumber}",
                    createdAt = now
                )
            )
        }
        deleteTransactionById(txId)
    }

    /**
     * Mengoreksi transaksi penjualan sekaligus menyesuaikan selisih stok secara atomik.
     */
    @Transaction
    suspend fun updateSaleAndReconcileStock(
        updatedTx: SaleTransactionEntity,
        newItems: List<SaleItemEntity>,
        productDao: ProductDao,
        movementDao: StockMovementDao
    ) {
        val oldFull = getWithItemsById(updatedTx.id)
        val now = System.currentTimeMillis()

        if (oldFull != null) {
            val oldQtyMap = oldFull.items.associate { it.productId to it.quantity }
            val newQtyMap = newItems.associate { it.productId to it.quantity }
            val allProductIds = (oldQtyMap.keys + newQtyMap.keys).distinct()

            for (pid in allProductIds) {
                val oldQty = oldQtyMap[pid] ?: 0
                val newQty = newQtyMap[pid] ?: 0
                val diffSold = newQty - oldQty
                if (diffSold != 0) {
                    val product = productDao.getById(pid) ?: continue
                    val nextStock = (product.stock - diffSold).coerceAtLeast(0)
                    productDao.updateStock(pid, nextStock, now)
                    movementDao.insert(
                        StockMovementEntity(
                            id = UUID.randomUUID().toString(),
                            productId = pid,
                            productName = product.name,
                            type = "KOREKSI",
                            delta = -diffSold,
                            stockAfter = nextStock,
                            note = "Koreksi \${updatedTx.invoiceNumber}",
                            createdAt = now
                        )
                    )
                }
            }
        }

        updateTransaction(updatedTx)
        deleteItemsByTransactionId(updatedTx.id)
        insertItems(newItems.map { it.copy(id = 0, transactionId = updatedTx.id) })
    }
}

@Dao
interface HoldOrderDao {
    @Query("SELECT * FROM hold_orders ORDER BY savedAt DESC")
    fun observeAll(): Flow<List<HoldOrderEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(order: HoldOrderEntity)

    @Query("DELETE FROM hold_orders WHERE id = :id")
    suspend fun deleteById(id: String)

    @Query("DELETE FROM hold_orders")
    suspend fun deleteAll()
}

@Dao
interface ExpenseDao {
    @Query("SELECT * FROM expenses ORDER BY dateMillis DESC, createdAt DESC")
    fun observeAll(): Flow<List<ExpenseEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(expense: ExpenseEntity)

    @Delete
    suspend fun delete(expense: ExpenseEntity)

    @Query("DELETE FROM expenses")
    suspend fun deleteAll()
}

@Dao
interface SettingsDao {
    @Query("SELECT * FROM store_settings WHERE id = 1 LIMIT 1")
    fun observe(): Flow<StoreSettingsEntity?>

    @Query("SELECT * FROM store_settings WHERE id = 1 LIMIT 1")
    suspend fun getOnce(): StoreSettingsEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(settings: StoreSettingsEntity)
}
`,
  },
  {
    path: 'app/src/main/java/id/kasirzamrud/offline/data/local/PosDatabase.kt',
    category: 'Database Room',
    description: 'RoomDatabase singleton SQLite lokal dengan WAL checkpoint untuk backup/restore aman',
    content: `package id.kasirzamrud.offline.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.sqlite.db.SimpleSQLiteQuery
import id.kasirzamrud.offline.data.local.dao.CategoryDao
import id.kasirzamrud.offline.data.local.dao.ExpenseDao
import id.kasirzamrud.offline.data.local.dao.HoldOrderDao
import id.kasirzamrud.offline.data.local.dao.ProductDao
import id.kasirzamrud.offline.data.local.dao.SaleDao
import id.kasirzamrud.offline.data.local.dao.SettingsDao
import id.kasirzamrud.offline.data.local.dao.StockMovementDao
import id.kasirzamrud.offline.data.local.entity.CategoryEntity
import id.kasirzamrud.offline.data.local.entity.ExpenseEntity
import id.kasirzamrud.offline.data.local.entity.HoldOrderEntity
import id.kasirzamrud.offline.data.local.entity.ProductEntity
import id.kasirzamrud.offline.data.local.entity.SaleItemEntity
import id.kasirzamrud.offline.data.local.entity.SaleTransactionEntity
import id.kasirzamrud.offline.data.local.entity.StockMovementEntity
import id.kasirzamrud.offline.data.local.entity.StoreSettingsEntity

@Database(
    entities = [
        CategoryEntity::class,
        ProductEntity::class,
        SaleTransactionEntity::class,
        SaleItemEntity::class,
        HoldOrderEntity::class,
        ExpenseEntity::class,
        StockMovementEntity::class,
        StoreSettingsEntity::class
    ],
    version = 1,
    exportSchema = false
)
abstract class PosDatabase : RoomDatabase() {
    abstract fun categoryDao(): CategoryDao
    abstract fun productDao(): ProductDao
    abstract fun saleDao(): SaleDao
    abstract fun holdOrderDao(): HoldOrderDao
    abstract fun expenseDao(): ExpenseDao
    abstract fun stockMovementDao(): StockMovementDao
    abstract fun settingsDao(): SettingsDao

    /**
     * Memastikan seluruh jurnal WAL ditulis ke file .db utama sebelum backup disalin.
     */
    fun checkpointWal() {
        openHelper.writableDatabase.query(SimpleSQLiteQuery("PRAGMA wal_checkpoint(FULL)"))
            .close()
    }

    companion object {
        const val DB_NAME = "kasir_zamrud_offline.db"

        @Volatile
        private var INSTANCE: PosDatabase? = null

        fun getInstance(context: Context): PosDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    PosDatabase::class.java,
                    DB_NAME
                )
                    .fallbackToDestructiveMigration()
                    .build()
                    .also { INSTANCE = it }
            }
        }

        fun closeAndClearInstance() {
            synchronized(this) {
                INSTANCE?.close()
                INSTANCE = null
            }
        }
    }
}
`,
  },
];
