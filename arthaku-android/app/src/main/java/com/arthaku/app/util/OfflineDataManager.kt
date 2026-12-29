package com.arthaku.app.util

import android.content.Context
import android.net.Uri
import androidx.core.content.FileProvider
import com.arthaku.app.data.local.ArthakuDatabase
import com.arthaku.app.data.local.entity.TransactionEntity
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

object OfflineDataManager {

    suspend fun exportCsvToCacheAndGetUri(
        context: Context,
        transactions: List<TransactionEntity>,
        assetNames: Map<String, String>
    ): Uri = withContext(Dispatchers.IO) {
        val exportDir = File(context.cacheDir, "exports").apply { mkdirs() }
        val file = File(exportDir, "arthaku_riwayat_transaksi.csv")
        val dateFormat = SimpleDateFormat("yyyy-MM-dd HH:mm", Locale("id", "ID"))

        val sb = StringBuilder()
        sb.append("ID,Tanggal,Pos_Aset,Jenis,Nominal_IDR,Harga_Per_Unit_IDR,Jumlah_Unit,Biaya_IDR,Catatan\n")

        for (tx in transactions) {
            val dateStr = dateFormat.format(Date(tx.timestamp))
            val assetLabel = assetNames[tx.assetId] ?: tx.assetId
            val cleanNote = tx.note.replace("\"", "\"\"").replace("\n", " ")
            sb.append(
                "${tx.id},\"$dateStr\",\"$assetLabel\",\"${tx.type.labelId}\"," +
                    "${tx.amountIdr},${tx.pricePerUnit},${tx.units},${tx.feeIdr},\"$cleanNote\"\n"
            )
        }

        file.writeText(sb.toString(), Charsets.UTF_8)
        FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)
    }

    suspend fun exportDatabaseBackup(
        context: Context,
        destinationUri: Uri
    ): Result<Unit> = withContext(Dispatchers.IO) {
        runCatching {
            val db = ArthakuDatabase.getInstance(context)
            db.openHelper.writableDatabase.query("PRAGMA wal_checkpoint(FULL)").close()
            ArthakuDatabase.closeInstance()

            val dbFile = context.getDatabasePath(ArthakuDatabase.DATABASE_NAME)
            require(dbFile.exists()) { "File database belum tersedia." }

            context.contentResolver.openOutputStream(destinationUri)?.use { out ->
                dbFile.inputStream().use { input ->
                    input.copyTo(out)
                }
            } ?: error("Gagal membuka lokasi tujuan cadangan.")

            // Buka kembali instance database setelah penyalinan selesai
            ArthakuDatabase.getInstance(context)
            Unit
        }
    }

    suspend fun restoreDatabaseBackup(
        context: Context,
        sourceUri: Uri
    ): Result<Unit> = withContext(Dispatchers.IO) {
        runCatching {
            val tempFile = File(context.cacheDir, "restore_check.db")
            context.contentResolver.openInputStream(sourceUri)?.use { input ->
                tempFile.outputStream().use { out ->
                    input.copyTo(out)
                }
            } ?: error("Gagal membaca file cadangan.")

            // Validasi header SQLite ("SQLite format 3\u0000")
            val header = ByteArray(16)
            tempFile.inputStream().use { it.read(header) }
            val headerString = String(header, Charsets.US_ASCII)
            require(headerString.startsWith("SQLite format 3")) {
                "File yang dipilih bukan cadangan database SQLite Arthaku yang valid."
            }

            ArthakuDatabase.closeInstance()
            val dbFile = context.getDatabasePath(ArthakuDatabase.DATABASE_NAME)
            dbFile.parentFile?.mkdirs()

            File("${dbFile.absolutePath}-wal").delete()
            File("${dbFile.absolutePath}-shm").delete()

            tempFile.inputStream().use { input ->
                dbFile.outputStream().use { out ->
                    input.copyTo(out)
                }
            }
            tempFile.delete()

            ArthakuDatabase.getInstance(context)
            Unit
        }
    }
}
