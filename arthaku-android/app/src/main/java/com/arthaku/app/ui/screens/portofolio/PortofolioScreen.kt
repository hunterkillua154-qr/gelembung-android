package com.arthaku.app.ui.screens.portofolio

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Balance
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.outlined.Edit
import androidx.compose.material.icons.outlined.ExpandLess
import androidx.compose.material.icons.outlined.ExpandMore
import androidx.compose.material.icons.outlined.Sync
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.arthaku.app.data.local.entity.PriceHistoryEntity
import com.arthaku.app.data.local.entity.TransactionType
import com.arthaku.app.domain.model.AssetPortfolioSummary
import com.arthaku.app.ui.components.BentoCard
import com.arthaku.app.ui.theme.ArthakuThemeTokens
import com.arthaku.app.ui.viewmodel.ArthakuUiState
import com.arthaku.app.util.RupiahFormatter
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@Composable
fun PortofolioScreen(
    uiState: ArthakuUiState,
    isSyncingPrices: Boolean,
    onSyncMarketPricesNow: () -> Unit,
    onToggleAutoSyncWeekly: (Boolean) -> Unit,
    onRecordPrice: (assetId: String, pricePerUnit: Double) -> Unit,
    onDeletePriceHistory: (PriceHistoryEntity) -> Unit,
    modifier: Modifier = Modifier
) {
    val tokens = ArthakuThemeTokens.colors
    val hide = uiState.settings.hideBalances
    val advice = uiState.rebalanceAdvice
    val expandedAssets = remember { mutableStateMapOf<String, Boolean>() }
    var priceDialogSummary by remember { mutableStateOf<AssetPortfolioSummary?>(null) }

    val dateFormat = remember { SimpleDateFormat("dd MMM yyyy", Locale("id", "ID")) }

    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
        modifier = modifier.fillMaxSize()
    ) {
        // 1. Kartu Saran Rebalancing
        item {
            BentoCard(isHero = advice.needsRebalancing, elevated = !advice.needsRebalancing) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Icon(
                        imageVector = Icons.Outlined.Balance,
                        contentDescription = null,
                        tint = if (advice.needsRebalancing) tokens.goldAccent else tokens.profit
                    )
                    Text(
                        text = if (advice.needsRebalancing) "SARAN REBALANCING" else "PORSI PORTOFOLIO SEIMBANG",
                        style = MaterialTheme.typography.labelLarge,
                        color = if (advice.needsRebalancing) tokens.goldAccent else tokens.profit
                    )
                }
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = advice.headline,
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold,
                    color = tokens.textPrimary
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = advice.detail,
                    style = MaterialTheme.typography.bodyMedium,
                    color = tokens.textSecondary
                )

                if (advice.items.isNotEmpty()) {
                    Spacer(modifier = Modifier.height(10.dp))
                    HorizontalDivider(color = tokens.hairlineBorder.copy(alpha = 0.6f))
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = "Arahan Pembelian Bulan Depan (${RupiahFormatter.format(uiState.plan.monthlyAmountIdr, hideBalance = hide)}):",
                        style = MaterialTheme.typography.labelMedium,
                        color = tokens.textSecondary
                    )
                    Spacer(modifier = Modifier.height(6.dp))
                    advice.items.forEach { item ->
                        val assetColor = Color(item.asset.accentColorHex)
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(vertical = 3.dp),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text(
                                text = "${item.asset.categoryName} (${RupiahFormatter.formatPercent(item.actualPct, withSign = false)} vs ${item.targetPct.toInt()}%)",
                                style = MaterialTheme.typography.bodyMedium,
                                color = assetColor
                            )
                            Text(
                                text = RupiahFormatter.format(item.suggestedNextBuyIdr, hideBalance = hide),
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.SemiBold,
                                color = tokens.textPrimary
                            )
                        }
                    }
                }
            }
        }

        // 1b. Update Harga Pasar Mingguan Otomatis
        item {
            val lastSyncText = remember(uiState.plan.lastPriceSyncAt) {
                if (uiState.plan.lastPriceSyncAt > 0L) {
                    SimpleDateFormat("dd MMM yyyy, HH:mm", Locale("id", "ID"))
                        .format(Date(uiState.plan.lastPriceSyncAt))
                } else {
                    "Belum pernah disinkronkan"
                }
            }
            BentoCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "UPDATE HARGA PASAR MINGGUAN",
                            style = MaterialTheme.typography.labelLarge,
                            color = tokens.goldAccent
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = "Referensi BTC (IDR) & QQQ (USD/IDR) real-time tiap 7 hari, plus estimasi NAB Reksadana.",
                            style = MaterialTheme.typography.bodySmall,
                            color = tokens.textSecondary
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = "Terakhir sync: $lastSyncText",
                            style = MaterialTheme.typography.labelSmall,
                            color = tokens.textSecondary
                        )
                    }
                    Switch(
                        checked = uiState.plan.autoSyncMarketPriceWeekly,
                        onCheckedChange = onToggleAutoSyncWeekly
                    )
                }
                Spacer(modifier = Modifier.height(10.dp))
                OutlinedButton(
                    onClick = onSyncMarketPricesNow,
                    enabled = !isSyncingPrices,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(44.dp),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    if (isSyncingPrices) {
                        CircularProgressIndicator(
                            modifier = Modifier.size(16.dp),
                            strokeWidth = 2.dp,
                            color = tokens.goldAccent
                        )
                        Spacer(modifier = Modifier.size(8.dp))
                        Text("Menyinkronkan Harga...", color = tokens.goldAccent)
                    } else {
                        Icon(
                            imageVector = Icons.Outlined.Sync,
                            contentDescription = null,
                            modifier = Modifier.size(16.dp),
                            tint = tokens.goldAccent
                        )
                        Spacer(modifier = Modifier.size(8.dp))
                        Text("Sinkronkan Harga Pasar Sekarang", color = tokens.goldAccent)
                    }
                }
            }
        }

        // 2. Kartu Detail Per Aset
        items(uiState.overview.assetSummaries, key = { it.asset.id }) { summary ->
            val assetColor = Color(summary.asset.accentColorHex)
            val isProfit = summary.profitLossIdr >= 0.0
            val pnlColor = if (isProfit) tokens.profit else tokens.loss
            val isExpanded = expandedAssets[summary.asset.id] == true
            val buyLots = remember(uiState.transactions, summary.asset.id) {
                uiState.transactions.filter {
                    it.assetId == summary.asset.id &&
                        (it.type == TransactionType.BUY || it.type == TransactionType.INITIAL_TOP_UP)
                }
            }

            BentoCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(11.dp)
                                .clip(CircleShape)
                                .background(assetColor)
                        )
                        Column {
                            Text(
                                text = summary.asset.categoryName,
                                style = MaterialTheme.typography.titleLarge,
                                color = tokens.textPrimary
                            )
                            Text(
                                text = summary.asset.productName,
                                style = MaterialTheme.typography.bodyMedium,
                                color = tokens.textSecondary
                            )
                        }
                    }

                    OutlinedButton(
                        onClick = { priceDialogSummary = summary },
                        modifier = Modifier.height(40.dp),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.Edit,
                            contentDescription = null,
                            modifier = Modifier.size(16.dp),
                            tint = tokens.goldAccent
                        )
                        Spacer(modifier = Modifier.size(6.dp))
                        Text("Harga", color = tokens.goldAccent)
                    }
                }

                Spacer(modifier = Modifier.height(12.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    MetricItem("Nilai Sekarang", RupiahFormatter.format(summary.currentValueIdr, hide), tokens.textPrimary)
                    MetricItem("Modal Masuk", RupiahFormatter.format(summary.investedCapitalIdr, hide), tokens.textSecondary)
                    MetricItem(
                        "Untung / Rugi",
                        "${RupiahFormatter.format(summary.profitLossIdr, hide, withSign = true)} (${RupiahFormatter.formatPercent(summary.profitLossPct)})",
                        pnlColor
                    )
                }

                Spacer(modifier = Modifier.height(10.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    MetricItem(
                        "Total Unit",
                        if (hide) "••••" else RupiahFormatter.formatUnits(summary.totalUnits),
                        tokens.textPrimary
                    )
                    MetricItem(
                        "Rata-rata Beli",
                        RupiahFormatter.format(summary.averageBuyPriceIdr, hide),
                        tokens.textSecondary
                    )
                    MetricItem(
                        "Harga Terbaru",
                        RupiahFormatter.format(summary.latestPriceIdr, hide),
                        assetColor
                    )
                }

                Spacer(modifier = Modifier.height(10.dp))
                HorizontalDivider(color = tokens.hairlineBorder.copy(alpha = 0.5f))

                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { expandedAssets[summary.asset.id] = !isExpanded }
                        .padding(top = 10.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "Rincian Pembelian (${buyLots.size} transaksi)",
                        style = MaterialTheme.typography.labelLarge,
                        color = tokens.goldAccent
                    )
                    Icon(
                        imageVector = if (isExpanded) Icons.Outlined.ExpandLess else Icons.Outlined.ExpandMore,
                        contentDescription = null,
                        tint = tokens.goldAccent
                    )
                }

                AnimatedVisibility(visible = isExpanded) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(top = 8.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        if (buyLots.isEmpty()) {
                            Text(
                                text = "Belum ada pembelian untuk pos ini.",
                                style = MaterialTheme.typography.bodyMedium,
                                color = tokens.textSecondary
                            )
                        } else {
                            buyLots.forEach { lot ->
                                val lotCurrentVal = lot.units * summary.latestPriceIdr
                                val lotCost = lot.amountIdr + lot.feeIdr
                                val lotPnl = lotCurrentVal - lotCost
                                val lotPct = if (lotCost > 0.0) (lotPnl / lotCost) * 100.0 else 0.0
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .clip(RoundedCornerShape(12.dp))
                                        .background(tokens.elevatedCardSurface)
                                        .padding(10.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column {
                                        Text(
                                            text = "${dateFormat.format(Date(lot.timestamp))} • ${RupiahFormatter.formatUnits(lot.units)} unit",
                                            style = MaterialTheme.typography.labelMedium,
                                            color = tokens.textPrimary
                                        )
                                        Text(
                                            text = "Beli @ ${RupiahFormatter.format(lot.pricePerUnit, hide)} vs Kini @ ${RupiahFormatter.format(summary.latestPriceIdr, hide)}",
                                            style = MaterialTheme.typography.labelSmall,
                                            color = tokens.textSecondary
                                        )
                                    }
                                    Text(
                                        text = "${RupiahFormatter.format(lotPnl, hide, withSign = true)} (${RupiahFormatter.formatPercent(lotPct)})",
                                        style = MaterialTheme.typography.labelMedium,
                                        fontWeight = FontWeight.SemiBold,
                                        color = if (lotPnl >= 0.0) tokens.profit else tokens.loss
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    priceDialogSummary?.let { targetSummary ->
        val assetHistory = remember(uiState.priceHistory, targetSummary.asset.id) {
            uiState.priceHistory
                .filter { it.assetId == targetSummary.asset.id }
                .sortedByDescending { it.recordedAt }
        }
        UpdateLatestPriceDialog(
            summary = targetSummary,
            history = assetHistory,
            onDismiss = { priceDialogSummary = null },
            onSavePrice = { newPrice ->
                onRecordPrice(targetSummary.asset.id, newPrice)
                priceDialogSummary = null
            },
            onDeleteEntry = onDeletePriceHistory
        )
    }
}

@Composable
private fun MetricItem(
    label: String,
    value: String,
    valueColor: Color
) {
    val tokens = ArthakuThemeTokens.colors
    Column {
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall,
            color = tokens.textSecondary
        )
        Text(
            text = value,
            style = MaterialTheme.typography.bodyMedium,
            fontWeight = FontWeight.SemiBold,
            color = valueColor
        )
    }
}

@Composable
private fun UpdateLatestPriceDialog(
    summary: AssetPortfolioSummary,
    history: List<PriceHistoryEntity>,
    onDismiss: () -> Unit,
    onSavePrice: (Double) -> Unit,
    onDeleteEntry: (PriceHistoryEntity) -> Unit
) {
    val tokens = ArthakuThemeTokens.colors
    var priceText by remember(summary.latestPriceIdr) {
        mutableStateOf(
            if (summary.latestPriceIdr > 0.0) summary.latestPriceIdr.toLong().toString() else ""
        )
    }
    var errorMsg by remember { mutableStateOf<String?>(null) }
    val dateFormat = remember { SimpleDateFormat("dd MMM yyyy", Locale("id", "ID")) }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Update Harga ${summary.asset.productName}") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(
                    text = "Masukkan harga terbaru per unit dari aplikasi Ajaib agar nilai portofolio & grafik terbarui.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = tokens.textSecondary
                )
                OutlinedTextField(
                    value = priceText,
                    onValueChange = { priceText = it.filter { ch -> ch.isDigit() || ch == '.' } },
                    label = { Text("Harga Terbaru per Unit (Rp)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                if (errorMsg != null) {
                    Text(
                        text = errorMsg!!,
                        style = MaterialTheme.typography.bodyMedium,
                        color = tokens.loss
                    )
                }

                if (history.isNotEmpty()) {
                    HorizontalDivider(color = tokens.hairlineBorder)
                    Text(
                        text = "Riwayat Harga Tersimpan",
                        style = MaterialTheme.typography.labelMedium,
                        color = tokens.goldAccent
                    )
                    history.take(4).forEach { entry ->
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = "${dateFormat.format(Date(entry.recordedAt))}: ${RupiahFormatter.format(entry.pricePerUnit)}",
                                style = MaterialTheme.typography.labelMedium,
                                color = tokens.textPrimary
                            )
                            IconButton(
                                onClick = { onDeleteEntry(entry) },
                                modifier = Modifier.size(32.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Outlined.DeleteOutline,
                                    contentDescription = "Hapus riwayat harga",
                                    tint = tokens.loss,
                                    modifier = Modifier.size(16.dp)
                                )
                            }
                        }
                    }
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    val p = priceText.toDoubleOrNull() ?: -1.0
                    if (p <= 0.0) {
                        errorMsg = "Harga harus lebih besar dari 0."
                    } else {
                        onSavePrice(p)
                    }
                },
                colors = ButtonDefaults.buttonColors(
                    containerColor = tokens.goldAccent,
                    contentColor = Color(0xFF0A0E17)
                )
            ) {
                Text("Simpan Harga")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text("Batal")
            }
        }
    )
}
