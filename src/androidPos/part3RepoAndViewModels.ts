import { AndroidFileItem } from '../types/posTypes';

export const PART3_REPO_AND_VIEWMODELS: AndroidFileItem[] = [
  {
    path: 'app/src/main/java/id/kasirzamrud/offline/util/Formatters.kt',
    category: 'Repository & ViewModel',
    description: 'Format mata uang Rupiah (Rp 15.000), generator nomor invoice INV-YYYYMMDD-001, dan pembuat teks struk',
    content: `package id.kasirzamrud.offline.util

import id.kasirzamrud.offline.data.local.entity.StoreSettingsEntity
import id.kasirzamrud.offline.data.local.entity.TransactionWithItems
import java.text.NumberFormat
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

private val localeId = Locale("id", "ID")

private val numberFormatCache = ThreadLocal.withInitial {
    NumberFormat.getNumberInstance(localeId).apply {
        maximumFractionDigits = 0
    }
}
private val dateTimeFormatCache = ThreadLocal.withInitial {
    SimpleDateFormat("dd MMM yyyy, HH:mm", localeId)
}
private val dateFormatCache = ThreadLocal.withInitial {
    SimpleDateFormat("dd MMM yyyy", localeId)
}
private val invoiceDateFormatCache = ThreadLocal.withInitial {
    SimpleDateFormat("yyyyMMdd", Locale.US)
}

fun formatRupiah(amount: Long): String {
    val absText = numberFormatCache.get()!!.format(kotlin.math.abs(amount))
    return if (amount < 0) "-Rp $absText" else "Rp $absText"
}

fun formatDateTimeId(epochMillis: Long): String {
    return dateTimeFormatCache.get()!!.format(Date(epochMillis))
}

fun formatDateId(epochMillis: Long): String {
    return dateFormatCache.get()!!.format(Date(epochMillis))
}

fun todayInvoicePrefix(nowMillis: Long = System.currentTimeMillis()): String {
    val ymd = invoiceDateFormatCache.get()!!.format(Date(nowMillis))
    return "INV-$ymd-"
}

fun buildReceiptText(
    fullTx: TransactionWithItems,
    settings: StoreSettingsEntity
): String {
    val tx = fullTx.transaction
    val garis = "--------------------------------"
    val sb = StringBuilder()
    sb.appendLine(settings.storeName.uppercase(localeId))
    if (settings.address.isNotBlank()) sb.appendLine(settings.address)
    if (settings.phone.isNotBlank()) sb.appendLine("Telp: \${settings.phone}")
    sb.appendLine(garis)
    sb.appendLine("No     : \${tx.invoiceNumber}")
    sb.appendLine("Tanggal: \${formatDateTimeId(tx.createdAt)}")
    if (tx.buyerName.isNotBlank()) sb.appendLine("Pembeli: \${tx.buyerName}")
    sb.appendLine("Bayar  : \${tx.paymentMethod}")
    sb.appendLine(garis)

    for (item in fullTx.items) {
        sb.appendLine(item.productName)
        sb.appendLine("  \${item.quantity} \${item.unit} x \${formatRupiah(item.sellPrice)} = \${formatRupiah(item.subtotal)}")
        if (item.note.isNotBlank()) {
            sb.appendLine("  Catatan: \${item.note}")
        }
    }

    sb.appendLine(garis)
    sb.appendLine("Subtotal  : \${formatRupiah(tx.subtotal)}")
    if (tx.discountAmount > 0) {
        sb.appendLine("Diskon    : -\${formatRupiah(tx.discountAmount)}")
    }
    if (tx.taxAmount > 0) {
        sb.appendLine("\${settings.taxLabel} (\${tx.taxPercent.toInt()}%): \${formatRupiah(tx.taxAmount)}")
    }
    sb.appendLine("TOTAL     : \${formatRupiah(tx.totalAmount)}")
    if (tx.paymentMethod == "Tunai") {
        sb.appendLine("Diterima  : \${formatRupiah(tx.cashReceived)}")
        sb.appendLine("Kembali   : \${formatRupiah(tx.changeAmount)}")
    }
    sb.appendLine(garis)
    if (settings.receiptFooter.isNotBlank()) {
        sb.appendLine(settings.receiptFooter)
    }
    return sb.toString()
}
`,
  },
  {
    path: 'app/src/main/java/id/kasirzamrud/offline/util/ExportAndPrinterHelper.kt',
    category: 'Repository & ViewModel',
    description: 'Helper offline: Share teks/PDF struk, ekspor laporan CSV & PDF, cetak Bluetooth thermal 58mm, dan backup/restore SQLite .db',
    content: `package id.kasirzamrud.offline.util

import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothManager
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Paint
import android.graphics.Typeface
import android.graphics.pdf.PdfDocument
import android.net.Uri
import androidx.core.content.FileProvider
import id.kasirzamrud.offline.data.local.PosDatabase
import id.kasirzamrud.offline.data.local.entity.ExpenseEntity
import id.kasirzamrud.offline.data.local.entity.StoreSettingsEntity
import id.kasirzamrud.offline.data.local.entity.TransactionWithItems
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.nio.charset.Charset
import java.util.UUID

object ExportAndPrinterHelper {

    private val SPP_UUID: UUID = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB")

    fun shareText(context: Context, title: String, content: String) {
        val intent = Intent(Intent.ACTION_SEND).apply {
            type = "text/plain"
            putExtra(Intent.EXTRA_SUBJECT, title)
            putExtra(Intent.EXTRA_TEXT, content)
        }
        runCatching {
            context.startActivity(Intent.createChooser(intent, title))
        }
    }

    private fun pruneExportCache(exportDir: File) {
        val cutoff = System.currentTimeMillis() - 86_400_000L
        exportDir.listFiles()?.forEach { file ->
            if (file.lastModified() < cutoff) {
                file.delete()
            }
        }
    }

    /**
     * Menyalin & mengompresi foto galeri (maks 720px, JPEG 82%) ke penyimpanan internal agar ringan di RAM & disk.
     */
    fun copyUriToInternalFile(context: Context, sourceUri: Uri, prefix: String): String? {
        return runCatching {
            val dir = File(context.filesDir, "images").apply { mkdirs() }
            val dest = File(dir, "$prefix-\${System.currentTimeMillis()}.jpg")

            val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            context.contentResolver.openInputStream(sourceUri)?.use { input ->
                BitmapFactory.decodeStream(input, null, bounds)
            }

            if (bounds.outWidth > 0 && bounds.outHeight > 0) {
                var sampleSize = 1
                val maxEdge = maxOf(bounds.outWidth, bounds.outHeight)
                while (maxEdge / sampleSize > 720) {
                    sampleSize *= 2
                }
                val opts = BitmapFactory.Options().apply {
                    inSampleSize = sampleSize
                    inPreferredConfig = Bitmap.Config.RGB_565
                }
                val decoded = context.contentResolver.openInputStream(sourceUri)?.use { input ->
                    BitmapFactory.decodeStream(input, null, opts)
                }
                if (decoded != null) {
                    val scale = 720f / maxOf(decoded.width, decoded.height).coerceAtLeast(1)
                    val finalBmp = if (scale < 1f) {
                        Bitmap.createScaledBitmap(
                            decoded,
                            (decoded.width * scale).toInt().coerceAtLeast(1),
                            (decoded.height * scale).toInt().coerceAtLeast(1),
                            true
                        ).also {
                            if (it !== decoded) decoded.recycle()
                        }
                    } else decoded

                    FileOutputStream(dest).use { out ->
                        finalBmp.compress(Bitmap.CompressFormat.JPEG, 82, out)
                    }
                    finalBmp.recycle()
                    return@runCatching Uri.fromFile(dest).toString()
                }
            }

            context.contentResolver.openInputStream(sourceUri)?.use { input ->
                FileOutputStream(dest).use { output ->
                    input.copyTo(output)
                }
            } ?: return null
            Uri.fromFile(dest).toString()
        }.getOrNull()
    }

    fun exportTextAsPdfAndShare(
        context: Context,
        fileName: String,
        title: String,
        lines: List<String>
    ) {
        val exportDir = File(context.cacheDir, "exports").apply { mkdirs() }
        pruneExportCache(exportDir)
        val pdfFile = File(exportDir, "$fileName.pdf")

        val doc = PdfDocument()
        val pageInfo = PdfDocument.PageInfo.Builder(595, 842, 1).create()
        var page = doc.startPage(pageInfo)
        var canvas = page.canvas

        val titlePaint = Paint().apply {
            typeface = Typeface.create(Typeface.SERIF, Typeface.BOLD)
            textSize = 18f
            color = android.graphics.Color.parseColor("#0F5132")
        }
        val bodyPaint = Paint().apply {
            typeface = Typeface.create(Typeface.MONOSPACE, Typeface.NORMAL)
            textSize = 10.5f
            color = android.graphics.Color.parseColor("#112A1E")
        }

        var y = 48f
        canvas.drawText(title, 36f, y, titlePaint)
        y += 28f

        for (line in lines) {
            if (y > 800f) {
                doc.finishPage(page)
                page = doc.startPage(pageInfo)
                canvas = page.canvas
                y = 48f
            }
            canvas.drawText(line, 36f, y, bodyPaint)
            y += 16f
        }
        doc.finishPage(page)

        FileOutputStream(pdfFile).use { out -> doc.writeTo(out) }
        doc.close()

        val uri = FileProvider.getUriForFile(
            context,
            "\${context.packageName}.fileprovider",
            pdfFile
        )
        val intent = Intent(Intent.ACTION_SEND).apply {
            type = "application/pdf"
            putExtra(Intent.EXTRA_STREAM, uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        runCatching {
            context.startActivity(Intent.createChooser(intent, "Bagikan $title"))
        }
    }

    /**
     * Merender struk ke gambar PNG lokal lalu membagikannya lewat Share Sheet (WhatsApp, dll).
     */
    fun exportReceiptAsImageAndShare(
        context: Context,
        fileName: String,
        receiptText: String
    ) {
        val lines = receiptText.lines()
        val lineHeight = 30
        val width = 580
        val height = (lines.size * lineHeight + 72).coerceAtLeast(320)

        val bitmap = android.graphics.Bitmap.createBitmap(
            width,
            height,
            android.graphics.Bitmap.Config.ARGB_8888
        )
        val canvas = android.graphics.Canvas(bitmap)
        canvas.drawColor(android.graphics.Color.parseColor("#FAF7F0"))

        val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = Typeface.create(Typeface.MONOSPACE, Typeface.NORMAL)
            textSize = 20f
            color = android.graphics.Color.parseColor("#112A1E")
        }

        var y = 44f
        for (line in lines) {
            canvas.drawText(line, 28f, y, paint)
            y += lineHeight
        }

        val exportDir = File(context.cacheDir, "exports").apply { mkdirs() }
        pruneExportCache(exportDir)
        val imgFile = File(exportDir, "$fileName.png")
        FileOutputStream(imgFile).use { out ->
            bitmap.compress(android.graphics.Bitmap.CompressFormat.PNG, 92, out)
        }
        bitmap.recycle()

        val uri = FileProvider.getUriForFile(
            context,
            "\${context.packageName}.fileprovider",
            imgFile
        )
        val intent = Intent(Intent.ACTION_SEND).apply {
            type = "image/png"
            putExtra(Intent.EXTRA_STREAM, uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        runCatching {
            context.startActivity(Intent.createChooser(intent, "Bagikan Gambar Struk"))
        }
    }

    fun exportReportCsvAndShare(
        context: Context,
        settings: StoreSettingsEntity,
        periodLabel: String,
        transactions: List<TransactionWithItems>,
        expenses: List<ExpenseEntity>
    ) {
        val exportDir = File(context.cacheDir, "exports").apply { mkdirs() }
        pruneExportCache(exportDir)
        val csvFile = File(exportDir, "Laporan-\${System.currentTimeMillis()}.csv")

        val omzet = transactions.sumOf { it.transaction.totalAmount }
        val hpp = transactions.sumOf { it.transaction.totalCost }
        val labaKotor = transactions.sumOf { it.transaction.grossProfit }
        val totalPengeluaran = expenses.sumOf { it.amount }
        val labaBersih = labaKotor - totalPengeluaran

        val sb = StringBuilder()
        sb.appendLine("Toko,\${settings.storeName}")
        sb.appendLine("Periode,$periodLabel")
        sb.appendLine("Omzet,$omzet")
        sb.appendLine("HPP,$hpp")
        sb.appendLine("Laba Kotor,$labaKotor")
        sb.appendLine("Total Pengeluaran,$totalPengeluaran")
        sb.appendLine("Laba Bersih,$labaBersih")
        sb.appendLine()
        sb.appendLine("Invoice,Tanggal,Metode,Total,Laba Kotor")
        for (item in transactions) {
            val tx = item.transaction
            sb.appendLine("\${tx.invoiceNumber},\\"\${formatDateTimeId(tx.createdAt)}\\",\${tx.paymentMethod},\${tx.totalAmount},\${tx.grossProfit}")
        }
        sb.appendLine()
        sb.appendLine("Pengeluaran,Kategori,Tanggal,Nominal")
        for (exp in expenses) {
            sb.appendLine("\\"\${exp.title}\\",\${exp.category},\\"\${formatDateId(exp.dateMillis)}\\",\${exp.amount}")
        }

        csvFile.writeText("\\uFEFF" + sb.toString(), Charsets.UTF_8)

        val uri = FileProvider.getUriForFile(
            context,
            "\${context.packageName}.fileprovider",
            csvFile
        )
        val intent = Intent(Intent.ACTION_SEND).apply {
            type = "text/csv"
            putExtra(Intent.EXTRA_STREAM, uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        runCatching {
            context.startActivity(Intent.createChooser(intent, "Bagikan Laporan CSV"))
        }
    }

    fun isBluetoothEnabled(context: Context): Boolean {
        val manager = context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
        return manager?.adapter?.isEnabled == true
    }

    /**
     * Mengambil daftar printer Bluetooth yang sudah dipasangkan (paired) di perangkat.
     */
    @SuppressLint("MissingPermission")
    fun getPairedDevices(context: Context): List<BluetoothDevice> {
        val manager = context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
        val adapter: BluetoothAdapter? = manager?.adapter
        return adapter?.bondedDevices?.toList().orEmpty()
    }

    /**
     * Mengirim perintah ESC/POS ke printer thermal Bluetooth 58mm.
     */
    @SuppressLint("MissingPermission")
    suspend fun printThermal58mm(
        device: BluetoothDevice,
        receiptText: String
    ): Result<Unit> = withContext(Dispatchers.IO) {
        runCatching {
            val socket = device.createRfcommSocketToServiceRecord(SPP_UUID)
            socket.connect()
            socket.outputStream.use { os ->
                // Reset printer ESC @
                os.write(byteArrayOf(0x1B, 0x40))
                os.write(receiptText.toByteArray(Charset.forName("UTF-8")))
                // Feed 3 baris dan potong kertas jika didukung
                os.write(byteArrayOf(0x0A, 0x0A, 0x0A))
                os.flush()
            }
            socket.close()
        }
    }

    /**
     * Backup file database SQLite langsung ke penyimpanan lokal pilihan pengguna.
     */
    suspend fun backupDatabaseToUri(context: Context, db: PosDatabase, targetUri: Uri): Result<Unit> =
        withContext(Dispatchers.IO) {
            runCatching {
                db.checkpointWal()
                val dbFile = context.getDatabasePath(PosDatabase.DB_NAME)
                context.contentResolver.openOutputStream(targetUri)?.use { out ->
                    FileInputStream(dbFile).use { input ->
                        input.copyTo(out)
                    }
                } ?: error("Gagal membuka lokasi tujuan backup")
                Unit
            }
        }

    /**
     * Restore database SQLite dari file backup lokal.
     */
    suspend fun restoreDatabaseFromUri(context: Context, sourceUri: Uri): Result<Unit> =
        withContext(Dispatchers.IO) {
            runCatching {
                PosDatabase.closeAndClearInstance()
                val dbFile = context.getDatabasePath(PosDatabase.DB_NAME)
                val walFile = File(dbFile.path + "-wal")
                val shmFile = File(dbFile.path + "-shm")
                walFile.delete()
                shmFile.delete()

                context.contentResolver.openInputStream(sourceUri)?.use { input ->
                    FileOutputStream(dbFile, false).use { out ->
                        input.copyTo(out)
                    }
                } ?: error("Gagal membaca file backup")
                Unit
            }
        }

    fun relaunchApp(context: Context) {
        val pm = context.packageManager
        val launchIntent = pm.getLaunchIntentForPackage(context.packageName) ?: return
        launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK)
        context.startActivity(launchIntent)
        Runtime.getRuntime().exit(0)
    }
}
`,
  },
  {
    path: 'app/src/main/java/id/kasirzamrud/offline/data/repository/PosRepository.kt',
    category: 'Repository & ViewModel',
    description: 'Repository tunggal untuk operasi offline Room, validasi bisnis, dan data contoh demo',
    content: `package id.kasirzamrud.offline.data.repository

import androidx.compose.runtime.Immutable
import com.google.gson.Gson
import com.google.gson.reflect.TypeToken
import id.kasirzamrud.offline.data.local.PosDatabase
import id.kasirzamrud.offline.data.local.entity.CategoryEntity
import id.kasirzamrud.offline.data.local.entity.ExpenseEntity
import id.kasirzamrud.offline.data.local.entity.HoldOrderEntity
import id.kasirzamrud.offline.data.local.entity.ProductEntity
import id.kasirzamrud.offline.data.local.entity.SaleItemEntity
import id.kasirzamrud.offline.data.local.entity.SaleTransactionEntity
import id.kasirzamrud.offline.data.local.entity.StockMovementEntity
import id.kasirzamrud.offline.data.local.entity.StoreSettingsEntity
import id.kasirzamrud.offline.data.local.entity.TransactionWithItems
import id.kasirzamrud.offline.util.todayInvoicePrefix
import kotlinx.coroutines.flow.Flow
import java.util.UUID

@Immutable
data class CartLineDraft(
    val productId: String,
    val name: String,
    val unit: String,
    val sellPrice: Long,
    val costPrice: Long,
    val quantity: Int,
    val note: String = ""
)

class PosRepository(private val db: PosDatabase) {

    private val gson = Gson()

    val categories: Flow<List<CategoryEntity>> = db.categoryDao().observeAll()
    val products: Flow<List<ProductEntity>> = db.productDao().observeAll()
    val transactions: Flow<List<TransactionWithItems>> = db.saleDao().observeAllWithItems()
    val holdOrders: Flow<List<HoldOrderEntity>> = db.holdOrderDao().observeAll()
    val expenses: Flow<List<ExpenseEntity>> = db.expenseDao().observeAll()
    val stockMovements: Flow<List<StockMovementEntity>> = db.stockMovementDao().observeAll()
    val settings: Flow<StoreSettingsEntity?> = db.settingsDao().observe()

    suspend fun ensureDefaultSettings() {
        if (db.settingsDao().getOnce() == null) {
            db.settingsDao().upsert(StoreSettingsEntity())
        }
    }

    suspend fun saveSettings(settings: StoreSettingsEntity) {
        db.settingsDao().upsert(settings.copy(id = 1))
    }

    suspend fun saveCategory(category: CategoryEntity) {
        require(category.name.isNotBlank()) { "Nama kategori tidak boleh kosong" }
        db.categoryDao().upsert(category)
    }

    suspend fun deleteCategory(category: CategoryEntity) {
        db.categoryDao().delete(category)
    }

    suspend fun saveProduct(product: ProductEntity) {
        require(product.name.isNotBlank()) { "Nama produk wajib diisi" }
        require(product.sellPrice >= 0) { "Harga jual tidak boleh negatif" }
        require(product.costPrice >= 0) { "Harga modal tidak boleh negatif" }
        require(product.stock >= 0) { "Stok tidak boleh minus" }
        db.productDao().upsert(product)
    }

    suspend fun deleteProduct(product: ProductEntity) {
        db.productDao().delete(product)
    }

    suspend fun findProductByBarcode(barcode: String): ProductEntity? {
        return db.productDao().findByBarcode(barcode.trim())
    }

    /**
     * Penambahan stok (restock) atau penyesuaian stok manual dengan catatan.
     */
    suspend fun adjustStock(
        product: ProductEntity,
        isRestock: Boolean,
        value: Int,
        note: String
    ) {
        require(value >= 0) { "Jumlah stok tidak boleh negatif" }
        val now = System.currentTimeMillis()
        val nextStock = if (isRestock) product.stock + value else value
        val delta = nextStock - product.stock
        db.productDao().updateStock(product.id, nextStock, now)
        db.stockMovementDao().insert(
            StockMovementEntity(
                id = UUID.randomUUID().toString(),
                productId = product.id,
                productName = product.name,
                type = if (isRestock) "MASUK" else "KOREKSI",
                delta = delta,
                stockAfter = nextStock,
                note = note.ifBlank { if (isRestock) "Stok masuk" else "Penyesuaian manual" },
                createdAt = now
            )
        )
    }

    suspend fun generateNextInvoiceNumber(): String {
        val prefix = todayInvoicePrefix()
        val existing = db.saleDao().getInvoiceNumbersWithPrefix(prefix)
        val maxSeq = existing.mapNotNull { inv ->
            inv.removePrefix(prefix).toIntOrNull()
        }.maxOrNull() ?: 0
        return prefix + (maxSeq + 1).toString().padStart(3, '0')
    }

    suspend fun checkoutSale(
        buyerName: String,
        items: List<CartLineDraft>,
        discountType: String,
        discountValue: Long,
        paymentMethod: String,
        cashReceived: Long,
        note: String,
        settings: StoreSettingsEntity,
        resumeHoldId: String? = null
    ): TransactionWithItems {
        require(items.isNotEmpty()) { "Keranjang masih kosong" }
        val now = System.currentTimeMillis()
        val txId = UUID.randomUUID().toString()
        val invoice = generateNextInvoiceNumber()

        val subtotal = items.sumOf { it.sellPrice * it.quantity }
        val totalCost = items.sumOf { it.costPrice * it.quantity }
        val discountAmount = if (discountType == "persen") {
            ((subtotal * discountValue.coerceIn(0L, 100L)) / 100L)
        } else {
            discountValue.coerceIn(0L, subtotal)
        }
        val afterDiscount = (subtotal - discountAmount).coerceAtLeast(0L)
        val taxPercent = if (settings.taxEnabled) settings.taxPercent else 0.0
        val taxAmount = if (settings.taxEnabled) kotlin.math.round(afterDiscount * taxPercent / 100.0).toLong() else 0L
        val totalAmount = afterDiscount + taxAmount
        val grossProfit = afterDiscount - totalCost
        val paidCash = if (paymentMethod == "Tunai") cashReceived else totalAmount
        val change = if (paymentMethod == "Tunai") (paidCash - totalAmount).coerceAtLeast(0L) else 0L

        val txEntity = SaleTransactionEntity(
            id = txId,
            invoiceNumber = invoice,
            createdAt = now,
            buyerName = buyerName.trim(),
            subtotal = subtotal,
            discountType = discountType,
            discountValue = discountValue,
            discountAmount = discountAmount,
            taxPercent = taxPercent,
            taxAmount = taxAmount,
            totalAmount = totalAmount,
            totalCost = totalCost,
            grossProfit = grossProfit,
            paymentMethod = paymentMethod,
            cashReceived = paidCash,
            changeAmount = change,
            note = note.trim()
        )

        val itemEntities = items.map {
            SaleItemEntity(
                transactionId = txId,
                productId = it.productId,
                productName = it.name,
                unit = it.unit,
                quantity = it.quantity,
                sellPrice = it.sellPrice,
                costPrice = it.costPrice,
                note = it.note.trim(),
                subtotal = it.sellPrice * it.quantity
            )
        }

        db.saleDao().completeSaleAtomic(
            tx = txEntity,
            items = itemEntities,
            productDao = db.productDao(),
            movementDao = db.stockMovementDao()
        )

        if (!resumeHoldId.isNullOrBlank()) {
            db.holdOrderDao().deleteById(resumeHoldId)
        }

        return TransactionWithItems(txEntity, itemEntities)
    }

    suspend fun updateSaleCorrection(
        updatedTx: SaleTransactionEntity,
        newItems: List<SaleItemEntity>
    ) {
        db.saleDao().updateSaleAndReconcileStock(
            updatedTx = updatedTx,
            newItems = newItems,
            productDao = db.productDao(),
            movementDao = db.stockMovementDao()
        )
    }

    suspend fun cancelSale(txId: String) {
        db.saleDao().cancelSaleAndRestoreStock(
            txId = txId,
            productDao = db.productDao(),
            movementDao = db.stockMovementDao()
        )
    }

    suspend fun saveHoldOrder(
        label: String,
        buyerName: String,
        items: List<CartLineDraft>,
        discountType: String,
        discountValue: Long
    ) {
        val entity = HoldOrderEntity(
            id = UUID.randomUUID().toString(),
            label = label,
            buyerName = buyerName,
            itemsJson = gson.toJson(items),
            discountType = discountType,
            discountValue = discountValue,
            savedAt = System.currentTimeMillis()
        )
        db.holdOrderDao().insert(entity)
    }

    fun parseHoldItems(json: String): List<CartLineDraft> {
        val type = object : TypeToken<List<CartLineDraft>>() {}.type
        return runCatching { gson.fromJson<List<CartLineDraft>>(json, type) }.getOrDefault(emptyList())
    }

    suspend fun deleteHoldOrder(id: String) {
        db.holdOrderDao().deleteById(id)
    }

    suspend fun saveExpense(expense: ExpenseEntity) {
        require(expense.title.isNotBlank()) { "Nama pengeluaran wajib diisi" }
        require(expense.amount > 0) { "Nominal pengeluaran harus lebih dari 0" }
        db.expenseDao().upsert(expense)
    }

    suspend fun deleteExpense(expense: ExpenseEntity) {
        db.expenseDao().delete(expense)
    }

    /**
     * Mengosongkan seluruh data usaha (produk, kategori, transaksi, hold, stok, pengeluaran) tanpa menghapus profil & tema.
     */
    suspend fun clearAllBusinessData() {
        db.saleDao().deleteAllTransactions()
        db.holdOrderDao().deleteAll()
        db.stockMovementDao().deleteAll()
        db.productDao().deleteAll()
        db.categoryDao().deleteAll()
        db.expenseDao().deleteAll()
    }

    /**
     * Mengisi data contoh demo opsional agar pemilik bisa langsung mencoba aplikasi.
     */
    suspend fun loadSeedDemoData() {
        val now = System.currentTimeMillis()
        val c1 = CategoryEntity("cat-minuman", "Minuman Artisan", "Matcha dan kopi racikan harian", now)
        val c2 = CategoryEntity("cat-kue", "Kue & Pastry", "Kue potong buatan rumahan", now)
        val c3 = CategoryEntity("cat-kriya", "Kriya & Kemasan", "Pouch linen dan bingkisan", now)
        listOf(c1, c2, c3).forEach { db.categoryDao().upsert(it) }

        val p1 = ProductEntity("prod-matcha", "Es Matcha Ceremonial", "cat-minuman", 28000, 12000, 24, 6, "cup", "899100100101", null, now)
        val p2 = ProductEntity("prod-cake", "Kue Pistachio Layer", "cat-kue", 36000, 17000, 11, 5, "porsi", "899100100102", null, now)
        val p3 = ProductEntity("prod-pouch", "Pouch Linen Tali Emas", "cat-kriya", 45000, 22000, 4, 5, "pcs", "899100100103", null, now)
        val p4 = ProductEntity("prod-teh", "Teh Chamomile Toples", "cat-minuman", 54000, 27000, 0, 3, "toples", "899100100106", null, now)
        listOf(p1, p2, p3, p4).forEach { db.productDao().upsert(it) }

        db.expenseDao().upsert(
            ExpenseEntity(
                id = "exp-demo-1",
                title = "Belanja Susu Oat & Matcha",
                category = "Bahan Baku",
                amount = 145000,
                dateMillis = now,
                note = "Supplier pasar pagi",
                createdAt = now
            )
        )

        val prefix = todayInvoicePrefix(now)
        if (db.saleDao().getInvoiceNumbersWithPrefix(prefix).isEmpty()) {
            val txId = "tx-demo-1"
            val tx = SaleTransactionEntity(
                id = txId,
                invoiceNumber = prefix + "001",
                createdAt = now - 3_600_000L,
                buyerName = "Kak Rani",
                subtotal = 92000,
                discountType = "nominal",
                discountValue = 0,
                discountAmount = 0,
                taxPercent = 0.0,
                taxAmount = 0,
                totalAmount = 92000,
                totalCost = 41000,
                grossProfit = 51000,
                paymentMethod = "QRIS",
                cashReceived = 92000,
                changeAmount = 0,
                note = "Contoh transaksi demo"
            )
            val items = listOf(
                SaleItemEntity(
                    transactionId = txId,
                    productId = p1.id,
                    productName = p1.name,
                    unit = p1.unit,
                    quantity = 2,
                    sellPrice = p1.sellPrice,
                    costPrice = p1.costPrice,
                    note = "Es sedikit",
                    subtotal = p1.sellPrice * 2
                ),
                SaleItemEntity(
                    transactionId = txId,
                    productId = p2.id,
                    productName = p2.name,
                    unit = p2.unit,
                    quantity = 1,
                    sellPrice = p2.sellPrice,
                    costPrice = p2.costPrice,
                    note = "",
                    subtotal = p2.sellPrice
                )
            )
            db.saleDao().insertTransaction(tx)
            db.saleDao().insertItems(items)
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/id/kasirzamrud/offline/ui/viewmodel/PosViewModel.kt',
    category: 'Repository & ViewModel',
    description: 'ViewModel utama dengan StateFlow untuk Beranda, Kasir, Produk, Laporan, dan Pengaturan',
    content: `package id.kasirzamrud.offline.ui.viewmodel

import android.app.Application
import android.bluetooth.BluetoothDevice
import android.net.Uri
import androidx.compose.runtime.Immutable
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import id.kasirzamrud.offline.data.local.PosDatabase
import id.kasirzamrud.offline.data.local.entity.CategoryEntity
import id.kasirzamrud.offline.data.local.entity.ExpenseEntity
import id.kasirzamrud.offline.data.local.entity.HoldOrderEntity
import id.kasirzamrud.offline.data.local.entity.ProductEntity
import id.kasirzamrud.offline.data.local.entity.SaleItemEntity
import id.kasirzamrud.offline.data.local.entity.SaleTransactionEntity
import id.kasirzamrud.offline.data.local.entity.StockMovementEntity
import id.kasirzamrud.offline.data.local.entity.StoreSettingsEntity
import id.kasirzamrud.offline.data.local.entity.TransactionWithItems
import id.kasirzamrud.offline.data.repository.CartLineDraft
import id.kasirzamrud.offline.data.repository.PosRepository
import id.kasirzamrud.offline.util.ExportAndPrinterHelper
import id.kasirzamrud.offline.util.buildReceiptText
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.flowOn
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.util.UUID

@Immutable
data class KasirUiState(
    val cart: List<CartLineDraft> = emptyList(),
    val buyerName: String = "",
    val discountType: String = "nominal",
    val discountInput: String = "",
    val paymentMethod: String = "Tunai",
    val cashInput: String = "",
    val note: String = "",
    val activeHoldId: String? = null,
    val lastCompletedTx: TransactionWithItems? = null
)

@Immutable
data class PosMainState(
    val settings: StoreSettingsEntity = StoreSettingsEntity(),
    val categories: List<CategoryEntity> = emptyList(),
    val products: List<ProductEntity> = emptyList(),
    val transactions: List<TransactionWithItems> = emptyList(),
    val holdOrders: List<HoldOrderEntity> = emptyList(),
    val expenses: List<ExpenseEntity> = emptyList(),
    val stockMovements: List<StockMovementEntity> = emptyList()
)

class PosViewModel(application: Application) : AndroidViewModel(application) {

    private val db = PosDatabase.getInstance(application)
    val repo = PosRepository(db)

    val mainState: StateFlow<PosMainState> = combine(
        repo.settings,
        repo.categories,
        repo.products,
        repo.transactions,
        repo.holdOrders,
        repo.expenses,
        repo.stockMovements
    ) { arr ->
        @Suppress("UNCHECKED_CAST")
        PosMainState(
            settings = (arr[0] as StoreSettingsEntity?) ?: StoreSettingsEntity(),
            categories = arr[1] as List<CategoryEntity>,
            products = arr[2] as List<ProductEntity>,
            transactions = arr[3] as List<TransactionWithItems>,
            holdOrders = arr[4] as List<HoldOrderEntity>,
            expenses = arr[5] as List<ExpenseEntity>,
            stockMovements = arr[6] as List<StockMovementEntity>
        )
    }.distinctUntilChanged()
        .flowOn(Dispatchers.Default)
        .stateIn(viewModelScope, SharingStarted.Eagerly, PosMainState())

    private val _kasir = MutableStateFlow(KasirUiState())
    val kasir: StateFlow<KasirUiState> = _kasir.asStateFlow()

    val cartQtyMap: StateFlow<Map<String, Int>> = _kasir
        .map { s -> s.cart.associate { it.productId to it.quantity } }
        .distinctUntilChanged()
        .stateIn(viewModelScope, SharingStarted.Eagerly, emptyMap())

    private val _darkModeOverride = MutableStateFlow<Boolean?>(null)
    val darkModeOverride: StateFlow<Boolean?> = _darkModeOverride.asStateFlow()

    private val _isUnlocked = MutableStateFlow(false)
    val isUnlocked: StateFlow<Boolean> = _isUnlocked.asStateFlow()

    private val _snackbarMessage = MutableStateFlow<String?>(null)
    val snackbarMessage: StateFlow<String?> = _snackbarMessage.asStateFlow()

    init {
        viewModelScope.launch(Dispatchers.IO) {
            repo.ensureDefaultSettings()
        }
    }

    fun clearMessage() {
        _snackbarMessage.value = null
    }

    fun showMessage(msg: String) {
        _snackbarMessage.value = msg
    }

    fun unlockWithPin(pin: String): Boolean {
        val ok = pin == mainState.value.settings.pinCode
        if (ok) _isUnlocked.value = true
        return ok
    }

    fun lockApp() {
        _isUnlocked.value = false
    }

    fun addToCart(product: ProductEntity) {
        if (product.stock <= 0) {
            _snackbarMessage.value = "Stok \${product.name} habis"
            return
        }
        val cur = _kasir.value.cart.toMutableList()
        val idx = cur.indexOfFirst { it.productId == product.id }
        if (idx >= 0) {
            val item = cur[idx]
            if (item.quantity >= product.stock) {
                _snackbarMessage.value = "Stok maksimal \${product.stock} \${product.unit}"
                return
            }
            cur[idx] = item.copy(quantity = item.quantity + 1)
        } else {
            cur.add(
                CartLineDraft(
                    productId = product.id,
                    name = product.name,
                    unit = product.unit,
                    sellPrice = product.sellPrice,
                    costPrice = product.costPrice,
                    quantity = 1
                )
            )
        }
        _kasir.value = _kasir.value.copy(cart = cur)
    }

    fun scanBarcodeAndAdd(code: String) {
        viewModelScope.launch(Dispatchers.IO) {
            val found = repo.findProductByBarcode(code)
            if (found != null) {
                addToCart(found)
                _snackbarMessage.value = "\${found.name} masuk ke keranjang"
            } else {
                _snackbarMessage.value = "Barcode $code tidak ditemukan"
            }
        }
    }

    fun updateCartQty(productId: String, delta: Int) {
        val product = mainState.value.products.find { it.id == productId }
        val next = _kasir.value.cart.mapNotNull { item ->
            if (item.productId != productId) item
            else {
                val qty = item.quantity + delta
                when {
                    qty <= 0 -> null
                    product != null && qty > product.stock -> {
                        _snackbarMessage.value = "Stok tersisa \${product.stock} \${product.unit}"
                        item
                    }
                    else -> item.copy(quantity = qty)
                }
            }
        }
        _kasir.value = _kasir.value.copy(cart = next)
    }

    fun updateCartItemNote(productId: String, note: String) {
        _kasir.value = _kasir.value.copy(
            cart = _kasir.value.cart.map {
                if (it.productId == productId) it.copy(note = note) else it
            }
        )
    }

    fun updateKasirFields(
        buyerName: String? = null,
        discountType: String? = null,
        discountInput: String? = null,
        paymentMethod: String? = null,
        cashInput: String? = null,
        note: String? = null
    ) {
        val c = _kasir.value
        _kasir.value = c.copy(
            buyerName = buyerName ?: c.buyerName,
            discountType = discountType ?: c.discountType,
            discountInput = discountInput ?: c.discountInput,
            paymentMethod = paymentMethod ?: c.paymentMethod,
            cashInput = cashInput ?: c.cashInput,
            note = note ?: c.note
        )
    }

    fun holdCurrentOrder() {
        val c = _kasir.value
        if (c.cart.isEmpty()) return
        val label = if (c.buyerName.isNotBlank()) "Pesanan \${c.buyerName}" else "Pesanan #\${mainState.value.holdOrders.size + 1}"
        viewModelScope.launch(Dispatchers.IO) {
            repo.saveHoldOrder(
                label = label,
                buyerName = c.buyerName,
                items = c.cart,
                discountType = c.discountType,
                discountValue = c.discountInput.toLongOrNull() ?: 0L
            )
            _kasir.value = KasirUiState()
            _snackbarMessage.value = "$label disimpan sementara"
        }
    }

    fun resumeHoldOrder(order: HoldOrderEntity) {
        viewModelScope.launch(Dispatchers.IO) {
            val items = repo.parseHoldItems(order.itemsJson)
            _kasir.value = KasirUiState(
                cart = items,
                buyerName = order.buyerName,
                discountType = order.discountType,
                discountInput = if (order.discountValue > 0) order.discountValue.toString() else "",
                activeHoldId = order.id
            )
        }
    }

    fun deleteHoldOrder(id: String) {
        viewModelScope.launch(Dispatchers.IO) { repo.deleteHoldOrder(id) }
    }

    fun checkout() {
        val c = _kasir.value
        if (c.cart.isEmpty()) return
        val settingsSnapshot = mainState.value.settings
        viewModelScope.launch(Dispatchers.IO) {
            runCatching {
                repo.checkoutSale(
                    buyerName = c.buyerName,
                    items = c.cart,
                    discountType = c.discountType,
                    discountValue = c.discountInput.toLongOrNull() ?: 0L,
                    paymentMethod = c.paymentMethod,
                    cashReceived = c.cashInput.toLongOrNull() ?: 0L,
                    note = c.note,
                    settings = settingsSnapshot,
                    resumeHoldId = c.activeHoldId
                )
            }.onSuccess { completed ->
                _kasir.value = KasirUiState(lastCompletedTx = completed)
            }.onFailure { err ->
                _snackbarMessage.value = err.message ?: "Gagal menyimpan transaksi"
            }
        }
    }

    fun dismissReceiptModal() {
        _kasir.value = _kasir.value.copy(lastCompletedTx = null)
    }

    fun saveProduct(product: ProductEntity) {
        viewModelScope.launch(Dispatchers.IO) {
            runCatching { repo.saveProduct(product) }
                .onSuccess { _snackbarMessage.value = "Produk disimpan" }
                .onFailure { _snackbarMessage.value = it.message }
        }
    }

    fun deleteProduct(product: ProductEntity) {
        viewModelScope.launch(Dispatchers.IO) {
            repo.deleteProduct(product)
            _snackbarMessage.value = "Produk dihapus"
        }
    }

    fun adjustStock(product: ProductEntity, isRestock: Boolean, value: Int, note: String) {
        viewModelScope.launch(Dispatchers.IO) {
            runCatching { repo.adjustStock(product, isRestock, value, note) }
                .onSuccess { _snackbarMessage.value = "Stok diperbarui" }
                .onFailure { _snackbarMessage.value = it.message }
        }
    }

    fun saveCategory(name: String, description: String, existingId: String? = null) {
        viewModelScope.launch(Dispatchers.IO) {
            runCatching {
                repo.saveCategory(
                    CategoryEntity(
                        id = existingId ?: UUID.randomUUID().toString(),
                        name = name.trim(),
                        description = description.trim()
                    )
                )
            }.onSuccess { _snackbarMessage.value = "Kategori disimpan" }
                .onFailure { _snackbarMessage.value = it.message }
        }
    }

    fun deleteCategory(cat: CategoryEntity) {
        viewModelScope.launch(Dispatchers.IO) {
            repo.deleteCategory(cat)
            _snackbarMessage.value = "Kategori dihapus"
        }
    }

    fun updateSaleCorrection(tx: SaleTransactionEntity, items: List<SaleItemEntity>) {
        viewModelScope.launch(Dispatchers.IO) {
            repo.updateSaleCorrection(tx, items)
            _snackbarMessage.value = "Transaksi dikoreksi dan stok disesuaikan"
        }
    }

    fun cancelSale(txId: String) {
        viewModelScope.launch(Dispatchers.IO) {
            repo.cancelSale(txId)
            _snackbarMessage.value = "Transaksi dibatalkan dan stok dikembalikan"
        }
    }

    fun saveExpense(expense: ExpenseEntity) {
        viewModelScope.launch(Dispatchers.IO) {
            runCatching { repo.saveExpense(expense) }
                .onSuccess { _snackbarMessage.value = "Pengeluaran dicatat" }
                .onFailure { _snackbarMessage.value = it.message }
        }
    }

    fun deleteExpense(expense: ExpenseEntity) {
        viewModelScope.launch(Dispatchers.IO) {
            repo.deleteExpense(expense)
            _snackbarMessage.value = "Pengeluaran dihapus"
        }
    }

    fun toggleDarkMode(enabled: Boolean, baseSettings: StoreSettingsEntity = mainState.value.settings) {
        _darkModeOverride.value = enabled
        val updated = baseSettings.copy(darkMode = enabled)
        viewModelScope.launch(Dispatchers.IO) {
            repo.saveSettings(updated)
        }
    }

    fun saveSettings(settings: StoreSettingsEntity) {
        _darkModeOverride.value = settings.darkMode
        viewModelScope.launch(Dispatchers.IO) {
            repo.saveSettings(settings)
            _snackbarMessage.value = "Pengaturan disimpan"
        }
    }

    fun loadDemoSeed() {
        viewModelScope.launch(Dispatchers.IO) {
            repo.loadSeedDemoData()
            _snackbarMessage.value = "Data contoh demo berhasil dimuat"
        }
    }

    fun clearAllData() {
        viewModelScope.launch(Dispatchers.IO) {
            repo.clearAllBusinessData()
            _kasir.value = KasirUiState()
            _snackbarMessage.value = "Seluruh data usaha berhasil dikosongkan"
        }
    }

    fun printToThermalBluetooth(device: BluetoothDevice, fullTx: TransactionWithItems) {
        val settingsSnapshot = mainState.value.settings
        viewModelScope.launch(Dispatchers.IO) {
            val text = buildReceiptText(fullTx, settingsSnapshot)
            ExportAndPrinterHelper.printThermal58mm(device, text)
                .onSuccess { _snackbarMessage.value = "Struk dikirim ke printer 58mm" }
                .onFailure { _snackbarMessage.value = "Gagal mencetak: \${it.message}" }
        }
    }

    fun backupDatabase(uri: Uri) {
        viewModelScope.launch(Dispatchers.IO) {
            ExportAndPrinterHelper.backupDatabaseToUri(getApplication(), db, uri)
                .onSuccess { _snackbarMessage.value = "Backup database berhasil disimpan" }
                .onFailure { _snackbarMessage.value = "Backup gagal: \${it.message}" }
        }
    }

    fun restoreDatabase(uri: Uri, onRestored: () -> Unit = {}) {
        viewModelScope.launch(Dispatchers.IO) {
            ExportAndPrinterHelper.restoreDatabaseFromUri(getApplication(), uri)
                .onSuccess {
                    _snackbarMessage.value = "Restore berhasil! Memuat ulang aplikasi..."
                    withContext(Dispatchers.Main) {
                        onRestored()
                    }
                }
                .onFailure { _snackbarMessage.value = "Restore gagal: \${it.message}" }
        }
    }
}
`,
  },
];
