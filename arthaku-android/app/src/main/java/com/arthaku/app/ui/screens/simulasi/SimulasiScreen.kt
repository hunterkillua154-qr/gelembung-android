package com.arthaku.app.ui.screens.simulasi

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.outlined.Edit
import androidx.compose.material.icons.outlined.ExpandLess
import androidx.compose.material.icons.outlined.ExpandMore
import androidx.compose.material.icons.outlined.Flag
import androidx.compose.material.icons.outlined.HealthAndSafety
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.DatePicker
import androidx.compose.material3.DatePickerDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberDatePickerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.arthaku.app.data.local.entity.AssetCategory
import com.arthaku.app.data.local.entity.GoalEntity
import com.arthaku.app.domain.calculator.SimulationCalculator
import com.arthaku.app.ui.components.AnimatedProgressBar
import com.arthaku.app.ui.components.BentoCard
import com.arthaku.app.ui.components.SimulationScenarioChart
import com.arthaku.app.ui.theme.ArthakuThemeTokens
import com.arthaku.app.ui.theme.AssetEtfColor
import com.arthaku.app.ui.theme.AssetReksadanaColor
import com.arthaku.app.ui.viewmodel.ArthakuUiState
import com.arthaku.app.util.RupiahFormatter
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

@Composable
fun SimulasiScreen(
    uiState: ArthakuUiState,
    onSaveAssumptions: (Map<String, Double>) -> Unit,
    onSaveGoal: (GoalEntity) -> Unit,
    onDeleteGoal: (GoalEntity) -> Unit,
    onUpdateEmergencyFund: (targetIdr: Double, collectedIdr: Double) -> Unit,
    modifier: Modifier = Modifier
) {
    val tokens = ArthakuThemeTokens.colors
    val hide = uiState.settings.hideBalances

    var simMonthlyText by remember(uiState.plan.monthlyAmountIdr) {
        mutableStateOf(uiState.plan.monthlyAmountIdr.toLong().toString())
    }
    var simYears by remember { mutableIntStateOf(5) }
    var showYearlyBreakdown by remember { mutableStateOf(false) }
    val returnAssumptions = remember(uiState.assets) {
        mutableStateMapOf<String, String>().apply {
            uiState.assets.forEach {
                val pct = it.annualReturnAssumptionPct
                val formatted = if (pct % 1.0 == 0.0) {
                    pct.toInt().toString()
                } else {
                    String.format(Locale.US, "%.2f", pct).trimEnd('0').trimEnd('.')
                }
                put(it.id, formatted)
            }
        }
    }

    val customReturnsDouble = remember(returnAssumptions.toMap()) {
        returnAssumptions.mapValues { (_, str) -> parsePercentInput(str) }
    }

    val simResult = remember(
        simMonthlyText,
        simYears,
        uiState.assets,
        customReturnsDouble
    ) {
        SimulationCalculator.simulate(
            monthlyAmountIdr = simMonthlyText.toDoubleOrNull() ?: 0.0,
            years = simYears,
            assets = uiState.assets,
            customReturnsPct = customReturnsDouble
        )
    }

    var editingGoal by remember { mutableStateOf<GoalEntity?>(null) }
    var showGoalDialog by remember { mutableStateOf(false) }
    var showEmergencyDialog by remember { mutableStateOf(false) }

    val dateFormat = remember { SimpleDateFormat("dd MMM yyyy", Locale("id", "ID")) }

    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
        modifier = modifier.fillMaxSize()
    ) {
        // 1. Simulasi DCA
        item {
            BentoCard(isHero = true) {
                Text(
                    text = "SIMULASI PROYEKSI DCA",
                    style = MaterialTheme.typography.labelLarge,
                    color = tokens.goldAccent
                )
                Spacer(modifier = Modifier.height(10.dp))

                OutlinedTextField(
                    value = simMonthlyText,
                    onValueChange = { simMonthlyText = it.filter { ch -> ch.isDigit() } },
                    label = { Text("Nominal Nabung per Bulan (Rp)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )

                Spacer(modifier = Modifier.height(10.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "Jangka Waktu: $simYears Tahun",
                        style = MaterialTheme.typography.titleMedium,
                        color = tokens.textPrimary,
                        modifier = Modifier.weight(1f)
                    )
                    Spacer(modifier = Modifier.width(12.dp))
                    Text(
                        text = "Return Gabungan ~${RupiahFormatter.formatPercent(simResult.weightedAnnualReturnPct, withSign = false)}/thn",
                        style = MaterialTheme.typography.labelMedium,
                        color = tokens.goldAccent,
                        textAlign = TextAlign.End
                    )
                }

                Slider(
                    value = simYears.toFloat(),
                    onValueChange = { simYears = it.toInt().coerceIn(1, 30) },
                    valueRange = 1f..30f,
                    colors = SliderDefaults.colors(
                        thumbColor = tokens.goldAccent,
                        activeTrackColor = tokens.goldAccent
                    )
                )

                Text(
                    text = "Asumsi Return Tahunan (%/thn • Bobot ${uiState.assets.joinToString("/") { it.targetAllocationPct.toInt().toString() }})",
                    style = MaterialTheme.typography.labelMedium,
                    color = tokens.textSecondary
                )
                Spacer(modifier = Modifier.height(6.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    uiState.assets.forEach { asset ->
                        OutlinedTextField(
                            value = returnAssumptions[asset.id] ?: "0",
                            onValueChange = { raw ->
                                returnAssumptions[asset.id] = sanitizePercentInput(raw)
                            },
                            label = {
                                Text(
                                    text = asset.categoryName,
                                    style = MaterialTheme.typography.labelSmall,
                                    maxLines = 1,
                                    softWrap = false
                                )
                            },
                            suffix = {
                                Text(
                                    text = "%",
                                    style = MaterialTheme.typography.labelSmall
                                )
                            },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                            singleLine = true,
                            modifier = Modifier.weight(
                                if (asset.id == AssetCategory.REKSADANA.id) 1.25f else 0.95f
                            )
                        )
                    }
                }

                Spacer(modifier = Modifier.height(8.dp))

                OutlinedButton(
                    onClick = { onSaveAssumptions(customReturnsDouble) },
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Text("Simpan Asumsi Return Default", color = tokens.goldAccent)
                }

                Spacer(modifier = Modifier.height(12.dp))

                SimulationScenarioChart(
                    points = simResult.yearlyPoints,
                    hideBalance = hide
                )

                Spacer(modifier = Modifier.height(12.dp))

                Column(
                    modifier = Modifier.fillMaxWidth(),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        SimStat(
                            label = "Total Modal (${simYears * 12} bln)",
                            value = RupiahFormatter.format(simResult.totalCapitalIdr, hide),
                            color = tokens.textSecondary,
                            modifier = Modifier.weight(1f)
                        )
                        SimStat(
                            label = "Pesimis (${RupiahFormatter.formatPercent(simResult.pesimisAnnualReturnPct, withSign = false)}/thn)",
                            value = RupiahFormatter.format(simResult.pesimisFinalIdr, hide),
                            color = AssetReksadanaColor,
                            modifier = Modifier.weight(1f)
                        )
                    }
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        SimStat(
                            label = "Moderat (${RupiahFormatter.formatPercent(simResult.weightedAnnualReturnPct, withSign = false)}/thn)",
                            value = RupiahFormatter.format(simResult.moderatFinalIdr, hide),
                            color = tokens.goldAccent,
                            modifier = Modifier.weight(1f)
                        )
                        SimStat(
                            label = "Optimis (${RupiahFormatter.formatPercent(simResult.optimisAnnualReturnPct, withSign = false)}/thn)",
                            value = RupiahFormatter.format(simResult.optimisFinalIdr, hide),
                            color = AssetEtfColor,
                            modifier = Modifier.weight(1f)
                        )
                    }
                }

                Spacer(modifier = Modifier.height(6.dp))

                TextButton(
                    onClick = { showYearlyBreakdown = !showYearlyBreakdown },
                    contentPadding = PaddingValues(horizontal = 4.dp, vertical = 2.dp)
                ) {
                    Text(
                        text = if (showYearlyBreakdown) "Sembunyikan Rincian Tahunan" else "Lihat Rincian Tahunan",
                        style = MaterialTheme.typography.labelLarge,
                        color = tokens.goldAccent
                    )
                    Spacer(modifier = Modifier.width(4.dp))
                    Icon(
                        imageVector = if (showYearlyBreakdown) Icons.Outlined.ExpandLess else Icons.Outlined.ExpandMore,
                        contentDescription = null,
                        tint = tokens.goldAccent,
                        modifier = Modifier.size(18.dp)
                    )
                }

                if (showYearlyBreakdown) {
                    Column(
                        modifier = Modifier.fillMaxWidth(),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        simResult.yearlyPoints.drop(1).forEach { pt ->
                            HorizontalDivider(color = tokens.hairlineBorder.copy(alpha = 0.5f))
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = "Tahun ${pt.year} (${pt.year * 12} bln)",
                                    style = MaterialTheme.typography.labelMedium,
                                    fontWeight = FontWeight.SemiBold,
                                    color = tokens.textPrimary
                                )
                                Text(
                                    text = "Modal: ${RupiahFormatter.format(pt.capitalIdr, hide)}",
                                    style = MaterialTheme.typography.labelMedium,
                                    color = tokens.textSecondary
                                )
                            }
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                SimYearCell("Pesimis", RupiahFormatter.format(pt.pesimisIdr, hide), AssetReksadanaColor, Modifier.weight(1f))
                                SimYearCell("Moderat", RupiahFormatter.format(pt.moderatIdr, hide), tokens.goldAccent, Modifier.weight(1f))
                                SimYearCell("Optimis", RupiahFormatter.format(pt.optimisIdr, hide), AssetEtfColor, Modifier.weight(1f))
                            }
                        }
                    }
                    Spacer(modifier = Modifier.height(8.dp))
                }

                Spacer(modifier = Modifier.height(4.dp))

                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Icon(
                        imageVector = Icons.Outlined.Info,
                        contentDescription = null,
                        tint = tokens.textSecondary,
                        modifier = Modifier.size(16.dp)
                    )
                    Text(
                        text = "Bunga majemuk efektif tahunan (setor awal tiap bulan). Simulasi bukan jaminan hasil.",
                        style = MaterialTheme.typography.labelMedium,
                        color = tokens.textSecondary
                    )
                }
            }
        }

        // 2. Header Target Tabungan + Tombol Tambah
        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = 4.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Icon(Icons.Outlined.Flag, contentDescription = null, tint = tokens.goldAccent)
                    Text(
                        text = "Target Tabungan",
                        style = MaterialTheme.typography.titleLarge,
                        color = tokens.textPrimary
                    )
                }
                Button(
                    onClick = {
                        editingGoal = null
                        showGoalDialog = true
                    },
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = tokens.goldAccent,
                        contentColor = Color(0xFF0A0E17)
                    )
                ) {
                    Icon(Icons.Outlined.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(modifier = Modifier.size(4.dp))
                    Text("Tambah")
                }
            }
        }

        if (uiState.goals.isEmpty()) {
            item {
                BentoCard {
                    Text(
                        text = "Belum ada target tabungan. Buat target pertamamu agar menabung makin terarah!",
                        style = MaterialTheme.typography.bodyMedium,
                        color = tokens.textSecondary
                    )
                }
            }
        } else {
            items(uiState.goals, key = { it.id }) { goal ->
                val currentSaved = if (goal.isLinkedToPortfolio) {
                    uiState.overview.totalCurrentValueIdr
                } else {
                    goal.currentSavedIdr
                }
                val progress = if (goal.targetAmountIdr > 0.0) {
                    (currentSaved / goal.targetAmountIdr).toFloat().coerceIn(0f, 1f)
                } else 0f
                val estMonths = SimulationCalculator.estimateMonthsToGoal(
                    targetAmountIdr = goal.targetAmountIdr,
                    currentAmountIdr = currentSaved,
                    monthlyPaceIdr = uiState.plan.monthlyAmountIdr
                )

                BentoCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = goal.name,
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.Bold,
                                color = tokens.textPrimary
                            )
                            Text(
                                text = "Target: ${dateFormat.format(Date(goal.targetDateEpochMillis))} • ${if (goal.isLinkedToPortfolio) "Tautkan Portofolio" else "Terpisah"}",
                                style = MaterialTheme.typography.labelSmall,
                                color = tokens.textSecondary
                            )
                        }
                        Row {
                            IconButton(
                                onClick = {
                                    editingGoal = goal
                                    showGoalDialog = true
                                }
                            ) {
                                Icon(Icons.Outlined.Edit, contentDescription = "Edit target", tint = tokens.goldAccent)
                            }
                            IconButton(onClick = { onDeleteGoal(goal) }) {
                                Icon(Icons.Outlined.DeleteOutline, contentDescription = "Hapus target", tint = tokens.loss)
                            }
                        }
                    }

                    Spacer(modifier = Modifier.height(8.dp))

                    AnimatedProgressBar(
                        progress = progress,
                        color = tokens.profit,
                        trackColor = tokens.hairlineBorder
                    )

                    Spacer(modifier = Modifier.height(8.dp))

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "${RupiahFormatter.format(currentSaved, hide)} / ${RupiahFormatter.format(goal.targetAmountIdr, hide)}",
                            style = MaterialTheme.typography.bodyMedium,
                            color = tokens.textPrimary,
                            modifier = Modifier.weight(1f)
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = when (estMonths) {
                                null -> "Atur rencana bulanan"
                                0 -> "Tercapai!"
                                else -> "Estimasi ~$estMonths bln lagi"
                            },
                            style = MaterialTheme.typography.labelMedium,
                            color = tokens.goldAccent,
                            textAlign = TextAlign.End
                        )
                    }
                }
            }
        }

        // 3. Kartu Dana Darurat
        item {
            val ef = uiState.emergencyFund
            val efProgress = if (ef.targetAmountIdr > 0.0) {
                (ef.collectedAmountIdr / ef.targetAmountIdr).toFloat().coerceIn(0f, 1f)
            } else 0f

            BentoCard(elevated = true) {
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
                        Icon(
                            imageVector = Icons.Outlined.HealthAndSafety,
                            contentDescription = null,
                            tint = tokens.profit
                        )
                        Column {
                            Text(
                                text = "Dana Darurat (Terpisah dari Investasi)",
                                style = MaterialTheme.typography.titleMedium,
                                color = tokens.textPrimary
                            )
                            Text(
                                text = "Simpanan aman di rekening/kas terpisah",
                                style = MaterialTheme.typography.labelSmall,
                                color = tokens.textSecondary
                            )
                        }
                    }
                    Spacer(modifier = Modifier.width(8.dp))
                    OutlinedButton(
                        onClick = { showEmergencyDialog = true },
                        contentPadding = PaddingValues(horizontal = 14.dp),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Text(
                            text = "Ubah",
                            color = tokens.goldAccent,
                            maxLines = 1,
                            softWrap = false
                        )
                    }
                }

                Spacer(modifier = Modifier.height(10.dp))

                AnimatedProgressBar(
                    progress = efProgress,
                    color = tokens.profit,
                    trackColor = tokens.hairlineBorder
                )

                Spacer(modifier = Modifier.height(8.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Text(
                        text = "Terkumpul: ${RupiahFormatter.format(ef.collectedAmountIdr, hide)}",
                        style = MaterialTheme.typography.bodyMedium,
                        color = tokens.textPrimary,
                        modifier = Modifier.weight(1f)
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = "Target: ${RupiahFormatter.format(ef.targetAmountIdr, hide)}",
                        style = MaterialTheme.typography.bodyMedium,
                        color = tokens.textSecondary,
                        textAlign = TextAlign.End
                    )
                }
            }
        }
    }

    if (showGoalDialog) {
        GoalEditorDialog(
            editingGoal = editingGoal,
            onDismiss = { showGoalDialog = false },
            onSave = { goal ->
                onSaveGoal(goal)
                showGoalDialog = false
            }
        )
    }

    if (showEmergencyDialog) {
        EmergencyFundDialog(
            currentTarget = uiState.emergencyFund.targetAmountIdr,
            currentCollected = uiState.emergencyFund.collectedAmountIdr,
            onDismiss = { showEmergencyDialog = false },
            onSave = { tgt, col ->
                onUpdateEmergencyFund(tgt, col)
                showEmergencyDialog = false
            }
        )
    }
}

@Composable
private fun SimStat(label: String, value: String, color: Color, modifier: Modifier = Modifier) {
    val tokens = ArthakuThemeTokens.colors
    Column(modifier = modifier) {
        Text(text = label, style = MaterialTheme.typography.labelSmall, color = tokens.textSecondary)
        Text(
            text = value,
            style = MaterialTheme.typography.labelLarge,
            fontWeight = FontWeight.Bold,
            color = color
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun GoalEditorDialog(
    editingGoal: GoalEntity?,
    onDismiss: () -> Unit,
    onSave: (GoalEntity) -> Unit
) {
    val tokens = ArthakuThemeTokens.colors
    val defaultTargetDate = remember {
        Calendar.getInstance(Locale("id", "ID")).apply { add(Calendar.YEAR, 2) }.timeInMillis
    }

    var nameText by remember(editingGoal) { mutableStateOf(editingGoal?.name ?: "") }
    var targetAmtText by remember(editingGoal) {
        mutableStateOf(if (editingGoal != null) editingGoal.targetAmountIdr.toLong().toString() else "")
    }
    var savedAmtText by remember(editingGoal) {
        mutableStateOf(if (editingGoal != null) editingGoal.currentSavedIdr.toLong().toString() else "0")
    }
    var linkedToPortfolio by remember(editingGoal) {
        mutableStateOf(editingGoal?.isLinkedToPortfolio ?: true)
    }
    var targetDateMillis by remember(editingGoal) {
        mutableLongStateOf(editingGoal?.targetDateEpochMillis ?: defaultTargetDate)
    }
    var showDatePicker by remember { mutableStateOf(false) }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    val dateFormat = remember { SimpleDateFormat("dd MMM yyyy", Locale("id", "ID")) }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(if (editingGoal == null) "Target Tabungan Baru" else "Edit Target Tabungan") },
        text = {
            Column(
                modifier = Modifier.verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                OutlinedTextField(
                    value = nameText,
                    onValueChange = { nameText = it },
                    label = { Text("Nama Target (mis. Dana Laptop)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = targetAmtText,
                    onValueChange = { targetAmtText = it.filter { ch -> ch.isDigit() } },
                    label = { Text("Nominal Target (Rp)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Tautkan ke Nilai Portofolio", style = MaterialTheme.typography.bodyMedium)
                    Switch(
                        checked = linkedToPortfolio,
                        onCheckedChange = { linkedToPortfolio = it }
                    )
                }
                if (!linkedToPortfolio) {
                    OutlinedTextField(
                        value = savedAmtText,
                        onValueChange = { savedAmtText = it.filter { ch -> ch.isDigit() } },
                        label = { Text("Terkumpul Saat Ini (Rp)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
                OutlinedButton(
                    onClick = { showDatePicker = true },
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("Tanggal Target: ${dateFormat.format(Date(targetDateMillis))}")
                }
                if (errorMsg != null) {
                    Text(errorMsg!!, color = tokens.loss, style = MaterialTheme.typography.bodyMedium)
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    val target = targetAmtText.toDoubleOrNull() ?: -1.0
                    val saved = savedAmtText.toDoubleOrNull() ?: 0.0
                    when {
                        nameText.isBlank() -> errorMsg = "Nama target wajib diisi."
                        target <= 0.0 -> errorMsg = "Nominal target harus lebih dari 0."
                        else -> onSave(
                            GoalEntity(
                                id = editingGoal?.id ?: 0L,
                                name = nameText.trim(),
                                targetAmountIdr = target,
                                currentSavedIdr = saved.coerceAtLeast(0.0),
                                targetDateEpochMillis = targetDateMillis,
                                isLinkedToPortfolio = linkedToPortfolio,
                                createdAt = editingGoal?.createdAt ?: System.currentTimeMillis()
                            )
                        )
                    }
                },
                colors = ButtonDefaults.buttonColors(
                    containerColor = tokens.goldAccent,
                    contentColor = Color(0xFF0A0E17)
                )
            ) {
                Text("Simpan")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Batal") }
        }
    )

    if (showDatePicker) {
        val pickerState = rememberDatePickerState(initialSelectedDateMillis = targetDateMillis)
        DatePickerDialog(
            onDismissRequest = { showDatePicker = false },
            confirmButton = {
                TextButton(
                    onClick = {
                        pickerState.selectedDateMillis?.let { targetDateMillis = it }
                        showDatePicker = false
                    }
                ) { Text("Pilih") }
            },
            dismissButton = {
                TextButton(onClick = { showDatePicker = false }) { Text("Batal") }
            }
        ) {
            DatePicker(state = pickerState)
        }
    }
}

@Composable
private fun EmergencyFundDialog(
    currentTarget: Double,
    currentCollected: Double,
    onDismiss: () -> Unit,
    onSave: (targetIdr: Double, collectedIdr: Double) -> Unit
) {
    val tokens = ArthakuThemeTokens.colors
    var targetText by remember { mutableStateOf(currentTarget.toLong().toString()) }
    var collectedText by remember { mutableStateOf(currentCollected.toLong().toString()) }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Perbarui Dana Darurat") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(
                    value = targetText,
                    onValueChange = { targetText = it.filter { ch -> ch.isDigit() } },
                    label = { Text("Target Dana Darurat (Rp)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = collectedText,
                    onValueChange = { collectedText = it.filter { ch -> ch.isDigit() } },
                    label = { Text("Jumlah Terkumpul (Rp)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                if (errorMsg != null) {
                    Text(errorMsg!!, color = tokens.loss, style = MaterialTheme.typography.bodyMedium)
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    val t = targetText.toDoubleOrNull() ?: -1.0
                    val c = collectedText.toDoubleOrNull() ?: -1.0
                    when {
                        t <= 0.0 -> errorMsg = "Target harus lebih dari 0."
                        c < 0.0 -> errorMsg = "Jumlah terkumpul tidak boleh negatif."
                        else -> onSave(t, c)
                    }
                },
                colors = ButtonDefaults.buttonColors(
                    containerColor = tokens.goldAccent,
                    contentColor = Color(0xFF0A0E17)
                )
            ) {
                Text("Simpan")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Batal") }
        }
    )
}

@Composable
private fun SimYearCell(label: String, value: String, color: Color, modifier: Modifier = Modifier) {
    val tokens = ArthakuThemeTokens.colors
    Column(modifier = modifier) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall,
            color = tokens.textSecondary
        )
        Text(
            text = value,
            style = MaterialTheme.typography.labelSmall,
            fontWeight = FontWeight.Bold,
            color = color
        )
    }
}

private fun sanitizePercentInput(raw: String): String {
    val normalized = raw.replace(',', '.')
    val sb = StringBuilder()
    var hasDot = false
    for (ch in normalized) {
        when {
            ch.isDigit() -> sb.append(ch)
            ch == '.' && !hasDot -> {
                sb.append(ch)
                hasDot = true
            }
        }
    }
    return sb.toString()
}

private fun parsePercentInput(raw: String): Double {
    return raw.replace(',', '.').toDoubleOrNull()?.coerceIn(0.0, 500.0) ?: 0.0
}
