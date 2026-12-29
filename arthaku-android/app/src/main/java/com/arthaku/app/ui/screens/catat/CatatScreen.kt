package com.arthaku.app.ui.screens.catat

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.outlined.Edit
import androidx.compose.material.icons.outlined.RadioButtonUnchecked
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material.icons.outlined.Today
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.DatePicker
import androidx.compose.material3.DatePickerDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.SwipeToDismissBox
import androidx.compose.material3.SwipeToDismissBoxValue
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberDatePickerState
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.material3.rememberSwipeToDismissBoxState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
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
import com.arthaku.app.data.local.entity.AssetCategory
import com.arthaku.app.data.local.entity.TransactionEntity
import com.arthaku.app.data.local.entity.TransactionType
import com.arthaku.app.data.repository.ArthakuRepository
import com.arthaku.app.ui.components.BentoCard
import com.arthaku.app.ui.theme.ArthakuThemeTokens
import com.arthaku.app.ui.viewmodel.ArthakuUiState
import com.arthaku.app.ui.viewmodel.CatatPrefill
import com.arthaku.app.util.RupiahFormatter
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.math.abs

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CatatScreen(
    uiState: ArthakuUiState,
    prefill: CatatPrefill?,
    onClearPrefill: () -> Unit,
    requestedSubTab: Int? = null,
    onClearRequestedSubTab: () -> Unit = {},
    onSaveTransaction: (
        id: Long,
        assetId: String,
        type: TransactionType,
        amountIdr: Double,
        pricePerUnit: Double,
        units: Double,
        feeIdr: Double,
        note: String,
        timestamp: Long
    ) -> Unit,
    onDeleteTransaction: (TransactionEntity) -> Unit,
    onSavePlan: (
        monthlyAmountIdr: Double,
        purchaseDay: Int,
        reminderHour: Int,
        reminderMinute: Int,
        rebalanceThresholdPct: Double,
        allocations: Map<String, Double>,
        productNames: Map<String, String>
    ) -> Unit,
    onToggleCheck: (yearMonth: String, assetId: String, checked: Boolean) -> Unit,
    onQuickBuyFromChecklist: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    val tokens = ArthakuThemeTokens.colors
    val hide = uiState.settings.hideBalances
    var selectedSubTab by remember { mutableIntStateOf(0) } // 0 = Riwayat & Catat, 1 = Rencana & Checklist

    var showFormSheet by remember { mutableStateOf(false) }
    var editingTx by remember { mutableStateOf<TransactionEntity?>(null) }
    var pendingDeleteTx by remember { mutableStateOf<TransactionEntity?>(null) }

    // Filter state
    var filterAssetId by remember { mutableStateOf<String?>(null) }
    var filterType by remember { mutableStateOf<TransactionType?>(null) }
    var filterMonth by remember { mutableStateOf<String?>(null) }
    var searchQuery by remember { mutableStateOf("") }

    LaunchedEffect(prefill) {
        if (prefill != null) {
            selectedSubTab = 0
            editingTx = null
            showFormSheet = true
        }
    }

    LaunchedEffect(requestedSubTab) {
        if (requestedSubTab != null) {
            selectedSubTab = requestedSubTab.coerceIn(0, 1)
            onClearRequestedSubTab()
        }
    }

    val availableMonths = remember(uiState.transactions) {
        uiState.transactions
            .map { ArthakuRepository.yearMonthFromTimestamp(it.timestamp) }
            .distinct()
            .sortedDescending()
    }

    val filteredTransactions = remember(
        uiState.transactions,
        filterAssetId,
        filterType,
        filterMonth,
        searchQuery,
        uiState.assets
    ) {
        val assetMap = uiState.assets.associateBy { it.id }
        uiState.transactions.filter { tx ->
            val matchAsset = filterAssetId == null || tx.assetId == filterAssetId
            val matchType = filterType == null || tx.type == filterType
            val matchMonth = filterMonth == null ||
                ArthakuRepository.yearMonthFromTimestamp(tx.timestamp) == filterMonth
            val assetInfo = assetMap[tx.assetId]
            val matchQuery = searchQuery.isBlank() ||
                tx.note.contains(searchQuery, ignoreCase = true) ||
                (assetInfo?.productName?.contains(searchQuery, ignoreCase = true) == true) ||
                (assetInfo?.categoryName?.contains(searchQuery, ignoreCase = true) == true)
            matchAsset && matchType && matchMonth && matchQuery
        }
    }

    Scaffold(
        containerColor = tokens.background,
        floatingActionButton = {
            if (selectedSubTab == 0) {
                FloatingActionButton(
                    onClick = {
                        onClearPrefill()
                        editingTx = null
                        showFormSheet = true
                    },
                    containerColor = tokens.goldAccent,
                    contentColor = Color(0xFF0A0E17)
                ) {
                    Icon(Icons.Outlined.Add, contentDescription = "Catat transaksi baru")
                }
            }
        },
        modifier = modifier.fillMaxSize()
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            val segColors = SegmentedButtonDefaults.colors(
                activeContainerColor = tokens.goldAccent,
                activeContentColor = Color(0xFF0A0E17),
                inactiveContainerColor = tokens.elevatedCardSurface,
                inactiveContentColor = tokens.textSecondary,
                activeBorderColor = tokens.goldAccent,
                inactiveBorderColor = tokens.hairlineBorder
            )
            SingleChoiceSegmentedButtonRow(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 10.dp)
            ) {
                SegmentedButton(
                    selected = selectedSubTab == 0,
                    onClick = { selectedSubTab = 0 },
                    shape = SegmentedButtonDefaults.itemShape(index = 0, count = 2),
                    colors = segColors,
                    label = { Text("Catat & Riwayat", maxLines = 1, softWrap = false) }
                )
                SegmentedButton(
                    selected = selectedSubTab == 1,
                    onClick = { selectedSubTab = 1 },
                    shape = SegmentedButtonDefaults.itemShape(index = 1, count = 2),
                    colors = segColors,
                    label = { Text("Rencana & Checklist", maxLines = 1, softWrap = false) }
                )
            }

            if (selectedSubTab == 0) {
                TransactionHistorySection(
                    uiState = uiState,
                    transactions = filteredTransactions,
                    availableMonths = availableMonths,
                    filterAssetId = filterAssetId,
                    filterType = filterType,
                    filterMonth = filterMonth,
                    searchQuery = searchQuery,
                    hideBalance = hide,
                    onFilterAsset = { filterAssetId = it },
                    onFilterType = { filterType = it },
                    onFilterMonth = { filterMonth = it },
                    onSearchChange = { searchQuery = it },
                    onEdit = {
                        editingTx = it
                        showFormSheet = true
                    },
                    onRequestDelete = { pendingDeleteTx = it },
                    onOpenNew = {
                        onClearPrefill()
                        editingTx = null
                        showFormSheet = true
                    }
                )
            } else {
                MonthlyPlanAndChecklistSection(
                    uiState = uiState,
                    hideBalance = hide,
                    onSavePlan = onSavePlan,
                    onToggleCheck = onToggleCheck,
                    onQuickBuy = onQuickBuyFromChecklist
                )
            }
        }
    }

    if (showFormSheet) {
        TransactionFormBottomSheet(
            uiState = uiState,
            editingTx = editingTx,
            prefill = if (editingTx == null) prefill else null,
            onDismiss = {
                showFormSheet = false
                editingTx = null
                onClearPrefill()
            },
            onSave = { id, assetId, type, amount, price, units, fee, note, ts ->
                onSaveTransaction(id, assetId, type, amount, price, units, fee, note, ts)
                showFormSheet = false
                editingTx = null
                onClearPrefill()
            }
        )
    }

    pendingDeleteTx?.let { txToDelete ->
        AlertDialog(
            onDismissRequest = { pendingDeleteTx = null },
            title = { Text("Hapus Transaksi?") },
            text = {
                Text(
                    "Transaksi ${txToDelete.type.labelId} sebesar ${RupiahFormatter.format(txToDelete.amountIdr)} akan dihapus permanen dari catatan lokal."
                )
            },
            confirmButton = {
                Button(
                    onClick = {
                        onDeleteTransaction(txToDelete)
                        pendingDeleteTx = null
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = tokens.loss)
                ) {
                    Text("Hapus")
                }
            },
            dismissButton = {
                TextButton(onClick = { pendingDeleteTx = null }) {
                    Text("Batal")
                }
            }
        )
    }
}

@Composable
private fun TransactionHistorySection(
    uiState: ArthakuUiState,
    transactions: List<TransactionEntity>,
    availableMonths: List<String>,
    filterAssetId: String?,
    filterType: TransactionType?,
    filterMonth: String?,
    searchQuery: String,
    hideBalance: Boolean,
    onFilterAsset: (String?) -> Unit,
    onFilterType: (TransactionType?) -> Unit,
    onFilterMonth: (String?) -> Unit,
    onSearchChange: (String) -> Unit,
    onEdit: (TransactionEntity) -> Unit,
    onRequestDelete: (TransactionEntity) -> Unit,
    onOpenNew: () -> Unit
) {
    val tokens = ArthakuThemeTokens.colors
    val assetMap = remember(uiState.assets) { uiState.assets.associateBy { it.id } }
    val dateFormat = remember { SimpleDateFormat("dd MMM yyyy", Locale("id", "ID")) }

    LazyColumn(
        contentPadding = PaddingValues(start = 16.dp, end = 16.dp, bottom = 92.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
        modifier = Modifier.fillMaxSize()
    ) {
        item {
            OutlinedTextField(
                value = searchQuery,
                onValueChange = onSearchChange,
                placeholder = { Text("Cari catatan, produk, atau aset...") },
                leadingIcon = { Icon(Icons.Outlined.Search, contentDescription = null) },
                singleLine = true,
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth()
            )
        }

        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                FilterChip(
                    selected = filterAssetId == null,
                    onClick = { onFilterAsset(null) },
                    label = { Text("Semua", maxLines = 1, softWrap = false) }
                )
                uiState.assets.forEach { asset ->
                    FilterChip(
                        selected = filterAssetId == asset.id,
                        onClick = {
                            onFilterAsset(if (filterAssetId == asset.id) null else asset.id)
                        },
                        label = { Text(asset.categoryName, maxLines = 1, softWrap = false) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = Color(asset.accentColorHex).copy(alpha = 0.2f)
                        )
                    )
                }
                TransactionType.entries.forEach { type ->
                    FilterChip(
                        selected = filterType == type,
                        onClick = {
                            onFilterType(if (filterType == type) null else type)
                        },
                        label = { Text(type.labelId) }
                    )
                }
                availableMonths.forEach { ym ->
                    FilterChip(
                        selected = filterMonth == ym,
                        onClick = {
                            onFilterMonth(if (filterMonth == ym) null else ym)
                        },
                        label = { Text(ym) }
                    )
                }
            }
        }

        if (transactions.isEmpty()) {
            item {
                BentoCard(isHero = true) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 18.dp),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Text(
                            text = "Mulai catat pembelian pertamamu",
                            style = MaterialTheme.typography.titleLarge,
                            color = tokens.textPrimary
                        )
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            text = "Setiap transaksi DCA Rp50.000 di Ajaib yang kamu catat akan otomatis membentuk grafik dan porsi portofolio.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = tokens.textSecondary
                        )
                        Spacer(modifier = Modifier.height(14.dp))
                        Button(
                            onClick = onOpenNew,
                            modifier = Modifier.height(48.dp),
                            shape = RoundedCornerShape(14.dp),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = tokens.goldAccent,
                                contentColor = Color(0xFF0A0E17)
                            )
                        ) {
                            Text("Catat Transaksi Sekarang", fontWeight = FontWeight.SemiBold)
                        }
                    }
                }
            }
        } else {
            items(transactions, key = { it.id }) { tx ->
                val asset = assetMap[tx.assetId]
                val assetColor = Color(asset?.accentColorHex ?: 0xFFD4AF37)
                val dismissState = rememberSwipeToDismissBoxState(
                    confirmValueChange = { value ->
                        if (value == SwipeToDismissBoxValue.EndToStart) {
                            onRequestDelete(tx)
                        }
                        false
                    }
                )

                SwipeToDismissBox(
                    state = dismissState,
                    enableDismissFromStartToEnd = false,
                    backgroundContent = {
                        Box(
                            modifier = Modifier
                                .fillMaxSize()
                                .clip(RoundedCornerShape(20.dp))
                                .background(tokens.loss.copy(alpha = 0.22f))
                                .padding(horizontal = 20.dp),
                            contentAlignment = Alignment.CenterEnd
                        ) {
                            Icon(
                                imageVector = Icons.Outlined.DeleteOutline,
                                contentDescription = "Hapus",
                                tint = tokens.loss
                            )
                        }
                    }
                ) {
                    BentoCard(
                        modifier = Modifier.clickable { onEdit(tx) }
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                modifier = Modifier.weight(1f)
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(10.dp)
                                        .clip(CircleShape)
                                        .background(assetColor)
                                )
                                Text(
                                    text = "${asset?.categoryName ?: tx.assetId} • ${tx.type.labelId}",
                                    style = MaterialTheme.typography.titleMedium,
                                    color = tokens.textPrimary
                                )
                            }
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Text(
                                    text = dateFormat.format(Date(tx.timestamp)),
                                    style = MaterialTheme.typography.labelMedium,
                                    color = tokens.textSecondary
                                )
                                IconButton(
                                    onClick = { onRequestDelete(tx) },
                                    modifier = Modifier.size(36.dp)
                                ) {
                                    Icon(
                                        imageVector = Icons.Outlined.DeleteOutline,
                                        contentDescription = "Hapus transaksi",
                                        tint = tokens.loss,
                                        modifier = Modifier.size(18.dp)
                                    )
                                }
                            }
                        }

                        Spacer(modifier = Modifier.height(6.dp))

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.Bottom
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = "${asset?.productName ?: ""} • ${RupiahFormatter.formatUnits(tx.units)} unit",
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = tokens.textSecondary
                                )
                                if (tx.note.isNotBlank()) {
                                    Text(
                                        text = tx.note,
                                        style = MaterialTheme.typography.labelSmall,
                                        color = tokens.textSecondary
                                    )
                                }
                            }
                            Column(horizontalAlignment = Alignment.End) {
                                Text(
                                    text = RupiahFormatter.format(tx.amountIdr, hideBalance = hideBalance),
                                    style = MaterialTheme.typography.titleMedium,
                                    fontWeight = FontWeight.Bold,
                                    color = if (tx.type == TransactionType.SELL) tokens.loss else tokens.profit
                                )
                                Text(
                                    text = "@ ${RupiahFormatter.format(tx.pricePerUnit, hideBalance = hideBalance)}",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = tokens.textSecondary
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun MonthlyPlanAndChecklistSection(
    uiState: ArthakuUiState,
    hideBalance: Boolean,
    onSavePlan: (
        monthlyAmountIdr: Double,
        purchaseDay: Int,
        reminderHour: Int,
        reminderMinute: Int,
        rebalanceThresholdPct: Double,
        allocations: Map<String, Double>,
        productNames: Map<String, String>
    ) -> Unit,
    onToggleCheck: (yearMonth: String, assetId: String, checked: Boolean) -> Unit,
    onQuickBuy: (String) -> Unit
) {
    val tokens = ArthakuThemeTokens.colors
    val currentYm = remember { ArthakuRepository.currentYearMonthKey() }
    val checksThisMonth = remember(uiState.monthlyChecks, currentYm) {
        uiState.monthlyChecks.filter { it.yearMonth == currentYm }.associateBy { it.assetId }
    }

    var amountText by remember(uiState.plan.monthlyAmountIdr) {
        mutableStateOf(uiState.plan.monthlyAmountIdr.toLong().toString())
    }
    var purchaseDayText by remember(uiState.plan.purchaseDayOfMonth) {
        mutableStateOf(uiState.plan.purchaseDayOfMonth.toString())
    }
    var reminderHourText by remember(uiState.plan.reminderHour) {
        mutableStateOf(uiState.plan.reminderHour.toString())
    }
    var reminderMinText by remember(uiState.plan.reminderMinute) {
        mutableStateOf(uiState.plan.reminderMinute.toString())
    }
    var thresholdText by remember(uiState.plan.rebalanceThresholdPct) {
        mutableStateOf(uiState.plan.rebalanceThresholdPct.toInt().toString())
    }

    val allocationTexts = remember(uiState.assets) {
        mutableStateMapOf<String, String>().apply {
            uiState.assets.forEach { put(it.id, it.targetAllocationPct.toInt().toString()) }
        }
    }
    val productNameTexts = remember(uiState.assets) {
        mutableStateMapOf<String, String>().apply {
            uiState.assets.forEach { put(it.id, it.productName) }
        }
    }

    var validationError by remember { mutableStateOf<String?>(null) }

    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
        modifier = Modifier.fillMaxSize()
    ) {
        // Checklist Bulan Ini
        item {
            BentoCard(isHero = true) {
                Text(
                    text = "CHECKLIST BULAN INI ($currentYm)",
                    style = MaterialTheme.typography.labelLarge,
                    color = tokens.goldAccent
                )
                Spacer(modifier = Modifier.height(10.dp))

                uiState.assets.forEach { asset ->
                    val check = checksThisMonth[asset.id]
                    val isDone = check?.isChecked == true
                    val nominalPos = uiState.plan.monthlyAmountIdr * (asset.targetAllocationPct / 100.0)
                    val assetColor = Color(asset.accentColorHex)

                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 6.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                            modifier = Modifier.weight(1f)
                        ) {
                            IconButton(
                                onClick = { onToggleCheck(currentYm, asset.id, !isDone) }
                            ) {
                                Icon(
                                    imageVector = if (isDone) Icons.Outlined.CheckCircle else Icons.Outlined.RadioButtonUnchecked,
                                    contentDescription = "Tandai selesai",
                                    tint = if (isDone) tokens.profit else tokens.textSecondary
                                )
                            }
                            Column {
                                Text(
                                    text = "${asset.categoryName} (${asset.productName})",
                                    style = MaterialTheme.typography.titleMedium,
                                    color = tokens.textPrimary
                                )
                                Text(
                                    text = "${asset.targetAllocationPct.toInt()}% • ${RupiahFormatter.format(nominalPos, hideBalance = hideBalance)}",
                                    style = MaterialTheme.typography.labelMedium,
                                    color = assetColor
                                )
                            }
                        }

                        OutlinedButton(
                            onClick = { onQuickBuy(asset.id) },
                            modifier = Modifier.height(40.dp),
                            shape = RoundedCornerShape(12.dp)
                        ) {
                            Text(
                                text = if (isDone) "Catat Lagi" else "Sudah Beli",
                                style = MaterialTheme.typography.labelMedium,
                                color = tokens.goldAccent
                            )
                        }
                    }
                }
            }
        }

        // Editor Rencana Bulanan
        item {
            BentoCard {
                Text(
                    text = "ATUR RENCANA BULANAN",
                    style = MaterialTheme.typography.labelLarge,
                    color = tokens.goldAccent
                )
                Spacer(modifier = Modifier.height(10.dp))

                OutlinedTextField(
                    value = amountText,
                    onValueChange = { amountText = it.filter { ch -> ch.isDigit() } },
                    label = { Text("Nominal Nabung per Bulan (Rp)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )

                Spacer(modifier = Modifier.height(10.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    OutlinedTextField(
                        value = purchaseDayText,
                        onValueChange = { purchaseDayText = it.filter { ch -> ch.isDigit() } },
                        label = { Text("Tgl Beli (1-28)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedTextField(
                        value = reminderHourText,
                        onValueChange = { reminderHourText = it.filter { ch -> ch.isDigit() } },
                        label = { Text("Jam (0-23)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedTextField(
                        value = reminderMinText,
                        onValueChange = { reminderMinText = it.filter { ch -> ch.isDigit() } },
                        label = { Text("Menit") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                }

                Spacer(modifier = Modifier.height(10.dp))

                OutlinedTextField(
                    value = thresholdText,
                    onValueChange = { thresholdText = it.filter { ch -> ch.isDigit() } },
                    label = { Text("Batas Selisih Rebalancing (poin %)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )

                Spacer(modifier = Modifier.height(14.dp))

                val previewTotalPct = uiState.assets.sumOf {
                    allocationTexts[it.id]?.toDoubleOrNull() ?: 0.0
                }
                val previewBudget = amountText.toDoubleOrNull() ?: 0.0

                Text(
                    text = "Pembagian & Nama Produk (Total: ${previewTotalPct.toInt()}%)",
                    style = MaterialTheme.typography.titleMedium,
                    color = if (abs(previewTotalPct - 100.0) < 0.01) tokens.profit else tokens.loss
                )
                Spacer(modifier = Modifier.height(8.dp))

                uiState.assets.forEach { asset ->
                    val pctVal = allocationTexts[asset.id]?.toDoubleOrNull() ?: 0.0
                    val nomVal = previewBudget * (pctVal / 100.0)
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 4.dp),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        OutlinedTextField(
                            value = productNameTexts[asset.id] ?: asset.productName,
                            onValueChange = { productNameTexts[asset.id] = it },
                            label = { Text("Produk ${asset.categoryName}") },
                            singleLine = true,
                            modifier = Modifier.weight(1.6f)
                        )
                        OutlinedTextField(
                            value = allocationTexts[asset.id] ?: "",
                            onValueChange = {
                                allocationTexts[asset.id] = it.filter { ch -> ch.isDigit() }
                            },
                            label = { Text("%") },
                            supportingText = {
                                Text(RupiahFormatter.format(nomVal, hideBalance = hideBalance))
                            },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                    }
                }

                AnimatedVisibility(visible = validationError != null) {
                    Text(
                        text = validationError ?: "",
                        style = MaterialTheme.typography.bodyMedium,
                        color = tokens.loss,
                        modifier = Modifier.padding(top = 6.dp)
                    )
                }

                Spacer(modifier = Modifier.height(12.dp))

                Button(
                    onClick = {
                        val amt = amountText.toDoubleOrNull() ?: -1.0
                        val day = purchaseDayText.toIntOrNull() ?: -1
                        val hr = reminderHourText.toIntOrNull() ?: 9
                        val mn = reminderMinText.toIntOrNull() ?: 0
                        val thr = thresholdText.toDoubleOrNull() ?: 5.0
                        val allocMap = uiState.assets.associate {
                            it.id to (allocationTexts[it.id]?.toDoubleOrNull() ?: 0.0)
                        }
                        val sumPct = allocMap.values.sum()

                        when {
                            amt <= 0.0 -> validationError = "Nominal bulanan harus lebih dari Rp 0."
                            day !in 1..28 -> validationError = "Tanggal pembelian harus antara 1 sampai 28."
                            abs(sumPct - 100.0) > 0.01 -> validationError = "Total persentase 3 pos wajib tepat 100%."
                            else -> {
                                validationError = null
                                onSavePlan(
                                    amt,
                                    day,
                                    hr.coerceIn(0, 23),
                                    mn.coerceIn(0, 59),
                                    thr.coerceIn(1.0, 25.0),
                                    allocMap,
                                    productNameTexts.toMap()
                                )
                            }
                        }
                    },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp),
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = tokens.goldAccent,
                        contentColor = Color(0xFF0A0E17)
                    )
                ) {
                    Text("Simpan Rencana Bulanan", fontWeight = FontWeight.SemiBold)
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun TransactionFormBottomSheet(
    uiState: ArthakuUiState,
    editingTx: TransactionEntity?,
    prefill: CatatPrefill?,
    onDismiss: () -> Unit,
    onSave: (
        id: Long,
        assetId: String,
        type: TransactionType,
        amountIdr: Double,
        pricePerUnit: Double,
        units: Double,
        feeIdr: Double,
        note: String,
        timestamp: Long
    ) -> Unit
) {
    val tokens = ArthakuThemeTokens.colors
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)

    var selectedAssetId by remember(editingTx, prefill) {
        mutableStateOf(editingTx?.assetId ?: prefill?.assetId ?: AssetCategory.REKSADANA.id)
    }
    var selectedType by remember(editingTx) {
        mutableStateOf(editingTx?.type ?: TransactionType.BUY)
    }
    var timestampMillis by remember(editingTx) {
        mutableLongStateOf(editingTx?.timestamp ?: System.currentTimeMillis())
    }

    fun defaultAmountFor(assetId: String): Double {
        val prefillAmt = prefill?.takeIf { it.assetId == assetId }?.suggestedAmountIdr
        if (prefillAmt != null && prefillAmt > 0.0) return prefillAmt
        val pct = uiState.assets.firstOrNull { it.id == assetId }?.targetAllocationPct ?: 0.0
        return uiState.plan.monthlyAmountIdr * (pct / 100.0)
    }

    fun defaultPriceFor(assetId: String): Double {
        val prefillPx = prefill?.takeIf { it.assetId == assetId }?.latestPriceIdr
        if (prefillPx != null && prefillPx > 0.0) return prefillPx
        return uiState.overview.assetSummaries
            .firstOrNull { it.asset.id == assetId }
            ?.latestPriceIdr ?: 0.0
    }

    fun defaultNoteFor(assetId: String): String {
        val prod = uiState.assets.firstOrNull { it.id == assetId }?.productName
        return if (!prod.isNullOrBlank()) "DCA $prod" else ""
    }

    val initialAssetId = editingTx?.assetId ?: prefill?.assetId ?: AssetCategory.REKSADANA.id
    val initialAmount = editingTx?.amountIdr ?: defaultAmountFor(initialAssetId)
    val initialPrice = editingTx?.pricePerUnit ?: defaultPriceFor(initialAssetId)
    val initialUnits = when {
        editingTx != null -> editingTx.units
        initialAmount > 0.0 && initialPrice > 0.0 -> initialAmount / initialPrice
        else -> 0.0
    }

    var amountText by remember(editingTx, prefill) {
        mutableStateOf(if (initialAmount > 0.0) initialAmount.toLong().toString() else "")
    }
    var priceText by remember(editingTx, prefill) {
        mutableStateOf(if (initialPrice > 0.0) initialPrice.toLong().toString() else "")
    }
    var unitsText by remember(editingTx, prefill) {
        mutableStateOf(
            if (initialUnits > 0.0) String.format(Locale.US, "%.6f", initialUnits).trimEnd('0').trimEnd('.') else ""
        )
    }
    var feeText by remember(editingTx) {
        mutableStateOf(if ((editingTx?.feeIdr ?: 0.0) > 0.0) editingTx!!.feeIdr.toLong().toString() else "0")
    }
    var noteText by remember(editingTx, prefill) {
        mutableStateOf(editingTx?.note ?: defaultNoteFor(initialAssetId))
    }
    var hasEditedAmount by remember(editingTx, prefill) { mutableStateOf(editingTx != null) }
    var hasEditedPrice by remember(editingTx, prefill) { mutableStateOf(editingTx != null) }
    var hasEditedNote by remember(editingTx, prefill) { mutableStateOf(editingTx != null) }
    var formError by remember { mutableStateOf<String?>(null) }
    var showDatePicker by remember { mutableStateOf(false) }

    val dateFormat = remember { SimpleDateFormat("dd MMM yyyy", Locale("id", "ID")) }

    fun recalcUnitsFromAmountAndPrice(amtStr: String, prcStr: String) {
        val a = amtStr.toDoubleOrNull() ?: 0.0
        val p = prcStr.toDoubleOrNull() ?: 0.0
        if (a > 0.0 && p > 0.0) {
            unitsText = String.format(Locale.US, "%.8f", a / p).trimEnd('0').trimEnd('.')
        }
    }

    fun recalcAmountFromUnitsAndPrice(unitStr: String, prcStr: String) {
        val u = unitStr.toDoubleOrNull() ?: 0.0
        val p = prcStr.toDoubleOrNull() ?: 0.0
        if (u > 0.0 && p > 0.0) {
            amountText = String.format(Locale.US, "%.0f", u * p)
        }
    }

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        containerColor = tokens.cardSurface
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .navigationBarsPadding()
                .imePadding()
                .padding(horizontal = 20.dp, vertical = 8.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Text(
                text = if (editingTx == null) "Catat Transaksi Investasi" else "Edit Transaksi",
                style = MaterialTheme.typography.headlineSmall,
                color = tokens.goldAccent
            )

            // Pilih Aset
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                uiState.assets.forEach { asset ->
                    FilterChip(
                        selected = selectedAssetId == asset.id,
                        onClick = {
                            selectedAssetId = asset.id
                            if (editingTx == null) {
                                val nextAmt = if (!hasEditedAmount) defaultAmountFor(asset.id) else (amountText.toDoubleOrNull() ?: 0.0)
                                val nextPx = if (!hasEditedPrice) defaultPriceFor(asset.id) else (priceText.toDoubleOrNull() ?: 0.0)
                                if (!hasEditedAmount) {
                                    amountText = if (nextAmt > 0.0) nextAmt.toLong().toString() else ""
                                }
                                if (!hasEditedPrice) {
                                    priceText = if (nextPx > 0.0) nextPx.toLong().toString() else ""
                                }
                                if (!hasEditedNote) {
                                    noteText = defaultNoteFor(asset.id)
                                }
                                if (nextAmt > 0.0 && nextPx > 0.0) {
                                    unitsText = String.format(Locale.US, "%.8f", nextAmt / nextPx).trimEnd('0').trimEnd('.')
                                }
                            }
                        },
                        label = { Text(asset.categoryName) },
                        modifier = Modifier.weight(1f)
                    )
                }
            }

            // Pilih Jenis
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                TransactionType.entries.forEach { type ->
                    FilterChip(
                        selected = selectedType == type,
                        onClick = { selectedType = type },
                        label = { Text(type.labelId) },
                        modifier = Modifier.weight(1f)
                    )
                }
            }

            // Tanggal
            OutlinedButton(
                onClick = { showDatePicker = true },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp),
                shape = RoundedCornerShape(12.dp)
            ) {
                Icon(Icons.Outlined.Today, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(modifier = Modifier.width(8.dp))
                Text("Tanggal: ${dateFormat.format(Date(timestampMillis))}", color = tokens.textPrimary)
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                OutlinedTextField(
                    value = amountText,
                    onValueChange = { raw ->
                        hasEditedAmount = true
                        val cleaned = raw.filter { it.isDigit() || it == '.' }
                        amountText = cleaned
                        recalcUnitsFromAmountAndPrice(cleaned, priceText)
                    },
                    label = { Text("Nominal (Rp)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                    singleLine = true,
                    modifier = Modifier.weight(1f)
                )
                OutlinedTextField(
                    value = priceText,
                    onValueChange = { raw ->
                        hasEditedPrice = true
                        val cleaned = raw.filter { it.isDigit() || it == '.' }
                        priceText = cleaned
                        recalcUnitsFromAmountAndPrice(amountText, cleaned)
                    },
                    label = { Text("Harga / Unit (Rp)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                    singleLine = true,
                    modifier = Modifier.weight(1f)
                )
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                OutlinedTextField(
                    value = unitsText,
                    onValueChange = { raw ->
                        hasEditedAmount = true
                        val cleaned = raw.filter { it.isDigit() || it == '.' }
                        unitsText = cleaned
                        recalcAmountFromUnitsAndPrice(cleaned, priceText)
                    },
                    label = { Text("Jumlah Unit (Otomatis)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                    singleLine = true,
                    modifier = Modifier.weight(1.3f)
                )
                OutlinedTextField(
                    value = feeText,
                    onValueChange = { feeText = it.filter { ch -> ch.isDigit() || ch == '.' } },
                    label = { Text("Biaya (Rp)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                    singleLine = true,
                    modifier = Modifier.weight(0.9f)
                )
            }

            OutlinedTextField(
                value = noteText,
                onValueChange = {
                    hasEditedNote = true
                    noteText = it
                },
                label = { Text("Catatan (opsional, mis. beli via Ajaib)") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth()
            )

            if (formError != null) {
                Text(
                    text = formError!!,
                    style = MaterialTheme.typography.bodyMedium,
                    color = tokens.loss
                )
            }

            Button(
                onClick = {
                    val amt = amountText.toDoubleOrNull() ?: -1.0
                    val prc = priceText.toDoubleOrNull() ?: -1.0
                    val unt = unitsText.toDoubleOrNull() ?: -1.0
                    val fee = feeText.toDoubleOrNull() ?: 0.0
                    val ownedUnits = uiState.overview.assetSummaries
                        .firstOrNull { it.asset.id == selectedAssetId }
                        ?.totalUnits ?: 0.0
                    val adjustedOwned = if (editingTx != null && editingTx.assetId == selectedAssetId && editingTx.type == TransactionType.SELL) {
                        ownedUnits + editingTx.units
                    } else ownedUnits

                    when {
                        amt <= 0.0 -> formError = "Nominal transaksi harus lebih dari 0."
                        prc <= 0.0 -> formError = "Harga per unit harus lebih dari 0."
                        unt <= 0.0 -> formError = "Jumlah unit tidak boleh nol atau negatif."
                        fee < 0.0 -> formError = "Biaya tidak boleh negatif."
                        selectedType == TransactionType.SELL && unt > adjustedOwned + 1e-8 ->
                            formError = "Unit yang dijual melebihi unit yang dimiliki (${RupiahFormatter.formatUnits(adjustedOwned)})."
                        else -> {
                            formError = null
                            onSave(
                                editingTx?.id ?: 0L,
                                selectedAssetId,
                                selectedType,
                                amt,
                                prc,
                                unt,
                                fee,
                                noteText,
                                timestampMillis
                            )
                        }
                    }
                },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp),
                shape = RoundedCornerShape(14.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = tokens.goldAccent,
                    contentColor = Color(0xFF0A0E17)
                )
            ) {
                Text(
                    text = if (editingTx == null) "Simpan Transaksi" else "Perbarui Transaksi",
                    fontWeight = FontWeight.SemiBold
                )
            }

            Spacer(modifier = Modifier.height(16.dp))
        }
    }

    if (showDatePicker) {
        val datePickerState = rememberDatePickerState(initialSelectedDateMillis = timestampMillis)
        DatePickerDialog(
            onDismissRequest = { showDatePicker = false },
            confirmButton = {
                TextButton(
                    onClick = {
                        datePickerState.selectedDateMillis?.let { timestampMillis = it }
                        showDatePicker = false
                    }
                ) {
                    Text("Pilih")
                }
            },
            dismissButton = {
                TextButton(onClick = { showDatePicker = false }) {
                    Text("Batal")
                }
            }
        ) {
            DatePicker(state = datePickerState)
        }
    }
}
