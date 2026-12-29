package com.arthaku.app.ui.screens.pengaturan

import android.Manifest
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.sizeIn
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.outlined.Backup
import androidx.compose.material.icons.outlined.Celebration
import androidx.compose.material.icons.outlined.DeleteForever
import androidx.compose.material.icons.outlined.FileDownload
import androidx.compose.material.icons.outlined.Fingerprint
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material.icons.outlined.NotificationsActive
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.Restore
import androidx.compose.material.icons.outlined.Share
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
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
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.arthaku.app.reminder.NotificationHelper
import com.arthaku.app.reminder.ReminderScheduler
import com.arthaku.app.ui.components.BentoCard
import com.arthaku.app.ui.theme.ArthakuThemeTokens
import com.arthaku.app.ui.viewmodel.ArthakuUiState

@Composable
fun PengaturanScreen(
    uiState: ArthakuUiState,
    onNavigateBack: () -> Unit,
    onToggleTheme: () -> Unit,
    onToggleHideBalances: () -> Unit,
    onToggleCelebrationEffects: (Boolean) -> Unit,
    onRecalculateAchievements: () -> Unit,
    onUpdateReminderToggles: (reminder: Boolean, followUp: Boolean, priceUpdate: Boolean) -> Unit,
    onEnablePinLock: (pin: String, biometric: Boolean) -> Unit,
    onUpdateBiometric: (Boolean) -> Unit,
    onDisableAppLock: () -> Unit,
    onExportBackup: (Uri) -> Unit,
    onRestoreBackup: (Uri) -> Unit,
    onExportCsv: () -> Unit,
    onLoadSampleData: () -> Unit,
    onResetAllData: () -> Unit,
    onNavigateToMonthlyPlan: () -> Unit,
    modifier: Modifier = Modifier
) {
    val tokens = ArthakuThemeTokens.colors
    val context = LocalContext.current

    var hasNotifPermission by remember {
        mutableStateOf(NotificationHelper.hasNotificationPermission(context))
    }
    var canExactAlarm by remember {
        mutableStateOf(ReminderScheduler.canScheduleExactAlarms(context))
    }
    val lifecycleOwner = LocalLifecycleOwner.current
    DisposableEffect(lifecycleOwner, context) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) {
                hasNotifPermission = NotificationHelper.hasNotificationPermission(context)
                canExactAlarm = ReminderScheduler.canScheduleExactAlarms(context)
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }

    val notifPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { granted ->
        hasNotifPermission = granted
    }

    val createBackupLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.CreateDocument("application/octet-stream")
    ) { uri ->
        if (uri != null) onExportBackup(uri)
    }

    val openBackupLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri ->
        if (uri != null) onRestoreBackup(uri)
    }

    var showPinDialog by remember { mutableStateOf(false) }
    var resetStep by remember { mutableIntStateOf(0) } // 0 = hidden, 1 = confirm 1, 2 = confirm 2

    Column(
        modifier = modifier
            .fillMaxSize()
            .background(tokens.background)
            .statusBarsPadding()
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 8.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            IconButton(
                onClick = onNavigateBack,
                modifier = Modifier.sizeIn(minWidth = 48.dp, minHeight = 48.dp)
            ) {
                Icon(
                    imageVector = Icons.AutoMirrored.Outlined.ArrowBack,
                    contentDescription = "Kembali",
                    tint = tokens.textPrimary
                )
            }
            Text(
                text = "Pengaturan",
                style = MaterialTheme.typography.titleLarge,
                fontWeight = FontWeight.Bold,
                color = tokens.textPrimary
            )
        }
        HorizontalDivider(color = tokens.hairlineBorder.copy(alpha = 0.6f))

        LazyColumn(
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
            modifier = Modifier
                .fillMaxSize()
                .navigationBarsPadding()
        ) {
            // 1. Tampilan & Privasi
            item {
            BentoCard(isHero = true) {
                Text(
                    text = "TAMPILAN & PRIVASI",
                    style = MaterialTheme.typography.labelLarge,
                    color = tokens.goldAccent
                )
                Spacer(modifier = Modifier.height(10.dp))

                SettingSwitchRow(
                    title = "Tema Gelap (Midnight & Emas)",
                    subtitle = if (uiState.settings.isDarkTheme) "Aktif — Putih Gading tersedia" else "Tema Terang Putih Gading aktif",
                    checked = uiState.settings.isDarkTheme,
                    onCheckedChange = { onToggleTheme() }
                )

                SettingSwitchRow(
                    title = "Sembunyikan Saldo",
                    subtitle = "Ubah nominal uang menjadi Rp ••••",
                    checked = uiState.settings.hideBalances,
                    onCheckedChange = { onToggleHideBalances() }
                )

                Spacer(modifier = Modifier.height(6.dp))
                OutlinedButton(
                    onClick = onNavigateToMonthlyPlan,
                    modifier = Modifier
                        .fillMaxWidth()
                        .heightIn(min = 48.dp),
                    contentPadding = PaddingValues(horizontal = 14.dp, vertical = 10.dp),
                    shape = RoundedCornerShape(14.dp)
                ) {
                    Text(
                        text = "Ubah Nominal & Persentase Default (20/40/40)",
                        color = tokens.goldAccent,
                        textAlign = TextAlign.Center
                    )
                }
            }
        }

        // 1b. Level, Lencana & Efek Perayaan
        item {
            BentoCard {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Icon(Icons.Outlined.Celebration, contentDescription = null, tint = tokens.goldAccent)
                    Text(
                        text = "PENCAPAIAN & PERAYAAN",
                        style = MaterialTheme.typography.labelLarge,
                        color = tokens.goldAccent
                    )
                }
                Spacer(modifier = Modifier.height(8.dp))

                SettingSwitchRow(
                    title = "Efek perayaan & getar",
                    subtitle = "Animasi & getaran halus saat lencana terbuka atau naik level",
                    checked = uiState.settings.celebrationEffectsEnabled,
                    onCheckedChange = onToggleCelebrationEffects
                )

                Spacer(modifier = Modifier.height(8.dp))

                OutlinedButton(
                    onClick = onRecalculateAchievements,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp),
                    shape = RoundedCornerShape(14.dp)
                ) {
                    Icon(Icons.Outlined.Refresh, contentDescription = null, modifier = Modifier.size(18.dp), tint = tokens.goldAccent)
                    Spacer(modifier = Modifier.size(6.dp))
                    Text("Hitung ulang pencapaian", color = tokens.goldAccent)
                }
            }
        }

        // 2. Pengingat Bulanan & Izin
        item {
            BentoCard {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Icon(Icons.Outlined.NotificationsActive, contentDescription = null, tint = tokens.goldAccent)
                    Text(
                        text = "PENGINGAT BULANAN OFFLINE",
                        style = MaterialTheme.typography.labelLarge,
                        color = tokens.goldAccent
                    )
                }
                Spacer(modifier = Modifier.height(8.dp))

                SettingSwitchRow(
                    title = "Notifikasi Tanggal Beli",
                    subtitle = "Setiap tanggal ${uiState.plan.purchaseDayOfMonth} pukul ${uiState.plan.reminderHour.toString().padStart(2, '0')}:${uiState.plan.reminderMinute.toString().padStart(2, '0')}",
                    checked = uiState.plan.reminderEnabled,
                    onCheckedChange = { enabled ->
                        onUpdateReminderToggles(
                            enabled,
                            uiState.plan.followUpReminderEnabled,
                            uiState.plan.priceUpdateReminderEnabled
                        )
                    }
                )

                SettingSwitchRow(
                    title = "Notifikasi Susulan",
                    subtitle = "Ingatkan H+2 jika belum semua pos dicentang",
                    checked = uiState.plan.followUpReminderEnabled,
                    onCheckedChange = { enabled ->
                        onUpdateReminderToggles(
                            uiState.plan.reminderEnabled,
                            enabled,
                            uiState.plan.priceUpdateReminderEnabled
                        )
                    }
                )

                SettingSwitchRow(
                    title = "Pengingat Update Harga Bulanan",
                    subtitle = "Setiap akhir bulan pukul 19:00",
                    checked = uiState.plan.priceUpdateReminderEnabled,
                    onCheckedChange = { enabled ->
                        onUpdateReminderToggles(
                            uiState.plan.reminderEnabled,
                            uiState.plan.followUpReminderEnabled,
                            enabled
                        )
                    }
                )

                Spacer(modifier = Modifier.height(8.dp))

                if (!hasNotifPermission && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    Button(
                        onClick = { notifPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS) },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(48.dp),
                        shape = RoundedCornerShape(14.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = tokens.goldAccent,
                            contentColor = Color(0xFF0A0E17)
                        )
                    ) {
                        Text("Izinkan Notifikasi (Android 13+)", fontWeight = FontWeight.SemiBold)
                    }
                    Spacer(modifier = Modifier.height(8.dp))
                }

                if (!canExactAlarm && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    OutlinedButton(
                        onClick = {
                            val intent = Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM).apply {
                                data = Uri.parse("package:${context.packageName}")
                            }
                            context.startActivity(intent)
                            canExactAlarm = ReminderScheduler.canScheduleExactAlarms(context)
                        },
                        modifier = Modifier
                            .fillMaxWidth()
                            .heightIn(min = 48.dp),
                        contentPadding = PaddingValues(horizontal = 14.dp, vertical = 10.dp),
                        shape = RoundedCornerShape(14.dp)
                    ) {
                        Text(
                            text = "Izinkan Alarm Tepat Waktu (Exact Alarm)",
                            color = tokens.goldAccent,
                            textAlign = TextAlign.Center
                        )
                    }
                    Spacer(modifier = Modifier.height(8.dp))
                }

                OutlinedButton(
                    onClick = {
                        if (!NotificationHelper.hasNotificationPermission(context) &&
                            Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
                        ) {
                            notifPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                        } else {
                            NotificationHelper.showReminderNotification(
                                context = context,
                                notificationId = 2099,
                                title = "Uji Pengingat Arthaku",
                                message = "Pengingat lokal berjalan normal 100% offline dan terjadwal ulang otomatis setelah ponsel restart."
                            )
                        }
                    },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp),
                    shape = RoundedCornerShape(14.dp)
                ) {
                    Text("Uji Notifikasi Sekarang", color = tokens.textPrimary)
                }
            }
        }

        // 3. Keamanan (PIN & Sidik Jari)
        item {
            BentoCard {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Icon(Icons.Outlined.Lock, contentDescription = null, tint = tokens.goldAccent)
                    Text(
                        text = "KUNCI APLIKASI",
                        style = MaterialTheme.typography.labelLarge,
                        color = tokens.goldAccent
                    )
                }
                Spacer(modifier = Modifier.height(8.dp))

                SettingSwitchRow(
                    title = "Kunci dengan PIN",
                    subtitle = if (uiState.settings.appLockEnabled) "Aktif saat membuka aplikasi" else "Belum diaktifkan",
                    checked = uiState.settings.appLockEnabled,
                    onCheckedChange = { checked ->
                        if (checked) {
                            showPinDialog = true
                        } else {
                            onDisableAppLock()
                        }
                    }
                )

                if (uiState.settings.appLockEnabled) {
                    SettingSwitchRow(
                        title = "Buka dengan Sidik Jari",
                        subtitle = "Gunakan BiometricPrompt perangkat",
                        checked = uiState.settings.biometricEnabled,
                        onCheckedChange = onUpdateBiometric
                    )
                    OutlinedButton(
                        onClick = { showPinDialog = true },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(48.dp),
                        shape = RoundedCornerShape(14.dp)
                    ) {
                        Icon(Icons.Outlined.Fingerprint, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(modifier = Modifier.size(6.dp))
                        Text("Ubah PIN", color = tokens.goldAccent)
                    }
                }
            }
        }

        // 4. Cadangan, Pulihkan, CSV & Reset
        item {
            BentoCard {
                Text(
                    text = "CADANGAN, EKSPOR & DATA",
                    style = MaterialTheme.typography.labelLarge,
                    color = tokens.goldAccent
                )
                Spacer(modifier = Modifier.height(10.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    OutlinedButton(
                        onClick = { createBackupLauncher.launch("arthaku_backup.db") },
                        modifier = Modifier
                            .weight(1f)
                            .height(48.dp),
                        contentPadding = PaddingValues(horizontal = 12.dp),
                        shape = RoundedCornerShape(14.dp)
                    ) {
                        Icon(Icons.Outlined.Backup, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.size(6.dp))
                        Text("Cadangkan", color = tokens.textPrimary, maxLines = 1, softWrap = false)
                    }
                    OutlinedButton(
                        onClick = { openBackupLauncher.launch(arrayOf("*/*")) },
                        modifier = Modifier
                            .weight(1f)
                            .height(48.dp),
                        contentPadding = PaddingValues(horizontal = 12.dp),
                        shape = RoundedCornerShape(14.dp)
                    ) {
                        Icon(Icons.Outlined.Restore, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.size(6.dp))
                        Text("Pulihkan", color = tokens.textPrimary, maxLines = 1, softWrap = false)
                    }
                }

                Spacer(modifier = Modifier.height(8.dp))

                Button(
                    onClick = onExportCsv,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp),
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = tokens.goldAccent,
                        contentColor = Color(0xFF0A0E17)
                    )
                ) {
                    Icon(Icons.Outlined.Share, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(modifier = Modifier.size(6.dp))
                    Text("Ekspor Riwayat ke CSV & Bagikan", fontWeight = FontWeight.SemiBold, maxLines = 1, softWrap = false)
                }

                Spacer(modifier = Modifier.height(8.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    OutlinedButton(
                        onClick = onLoadSampleData,
                        modifier = Modifier
                            .weight(1f)
                            .height(48.dp),
                        contentPadding = PaddingValues(horizontal = 12.dp),
                        shape = RoundedCornerShape(14.dp)
                    ) {
                        Icon(Icons.Outlined.FileDownload, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.size(6.dp))
                        Text("Data Contoh", color = tokens.goldAccent, maxLines = 1, softWrap = false)
                    }
                    OutlinedButton(
                        onClick = { resetStep = 1 },
                        modifier = Modifier
                            .weight(1f)
                            .height(48.dp),
                        contentPadding = PaddingValues(horizontal = 12.dp),
                        shape = RoundedCornerShape(14.dp)
                    ) {
                        Icon(Icons.Outlined.DeleteForever, contentDescription = null, tint = tokens.loss, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.size(6.dp))
                        Text("Reset Data", color = tokens.loss, maxLines = 1, softWrap = false)
                    }
                }
            }
        }

        // 5. Tentang Arthaku
        item {
            BentoCard(elevated = true) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Icon(Icons.Outlined.Info, contentDescription = null, tint = tokens.goldAccent)
                    Text(
                        text = "TENTANG ARTHAKU",
                        style = MaterialTheme.typography.labelLarge,
                        color = tokens.goldAccent
                    )
                }
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = "Arthaku v1.0 • 100% Offline",
                    style = MaterialTheme.typography.titleMedium,
                    color = tokens.textPrimary
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = "Aplikasi ini hanya buku catat pribadi untuk membantu kedisiplinan menabung rutin (DCA) dan tidak terhubung ke Ajaib maupun server mana pun. Arthaku bukan penasihat keuangan.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = tokens.textSecondary
                )
            }
        }
    }
    }

    if (showPinDialog) {
        SetPinDialog(
            initialBiometric = uiState.settings.biometricEnabled,
            onDismiss = { showPinDialog = false },
            onSavePin = { newPin, bio ->
                onEnablePinLock(newPin, bio)
                showPinDialog = false
            }
        )
    }

    if (resetStep == 1) {
        AlertDialog(
            onDismissRequest = { resetStep = 0 },
            title = { Text("Reset Semua Data?") },
            text = { Text("Langkah 1/2: Seluruh transaksi, riwayat harga, target tabungan, dan dana darurat akan dihapus.") },
            confirmButton = {
                Button(
                    onClick = { resetStep = 2 },
                    colors = ButtonDefaults.buttonColors(containerColor = tokens.loss)
                ) { Text("Lanjutkan") }
            },
            dismissButton = {
                TextButton(onClick = { resetStep = 0 }) { Text("Batal") }
            }
        )
    }

    if (resetStep == 2) {
        AlertDialog(
            onDismissRequest = { resetStep = 0 },
            title = { Text("Konfirmasi Terakhir") },
            text = { Text("Langkah 2/2: Tindakan ini tidak bisa dibatalkan kecuali kamu sudah mencadangkan database sebelumnya. Yakin hapus semua?") },
            confirmButton = {
                Button(
                    onClick = {
                        onResetAllData()
                        resetStep = 0
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = tokens.loss)
                ) { Text("Ya, Hapus Permanen") }
            },
            dismissButton = {
                TextButton(onClick = { resetStep = 0 }) { Text("Batal") }
            }
        )
    }
}

@Composable
private fun SettingSwitchRow(
    title: String,
    subtitle: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit
) {
    val tokens = ArthakuThemeTokens.colors
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 4.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column(modifier = Modifier.weight(1f)) {
            Text(text = title, style = MaterialTheme.typography.titleMedium, color = tokens.textPrimary)
            Text(text = subtitle, style = MaterialTheme.typography.bodyMedium, color = tokens.textSecondary)
        }
        Switch(checked = checked, onCheckedChange = onCheckedChange)
    }
}

@Composable
private fun SetPinDialog(
    initialBiometric: Boolean,
    onDismiss: () -> Unit,
    onSavePin: (pin: String, biometric: Boolean) -> Unit
) {
    val tokens = ArthakuThemeTokens.colors
    var pin1 by remember { mutableStateOf("") }
    var pin2 by remember { mutableStateOf("") }
    var useBiometric by remember { mutableStateOf(initialBiometric) }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Atur PIN Keamanan") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(
                    value = pin1,
                    onValueChange = { pin1 = it.filter { ch -> ch.isDigit() }.take(6) },
                    label = { Text("PIN Baru (4-6 angka)") },
                    visualTransformation = PasswordVisualTransformation(),
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = pin2,
                    onValueChange = { pin2 = it.filter { ch -> ch.isDigit() }.take(6) },
                    label = { Text("Ulangi PIN Baru") },
                    visualTransformation = PasswordVisualTransformation(),
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Aktifkan Sidik Jari", style = MaterialTheme.typography.bodyMedium)
                    Switch(checked = useBiometric, onCheckedChange = { useBiometric = it })
                }
                if (errorMsg != null) {
                    Text(errorMsg!!, color = tokens.loss, style = MaterialTheme.typography.bodyMedium)
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    when {
                        pin1.length < 4 -> errorMsg = "PIN minimal 4 digit angka."
                        pin1 != pin2 -> errorMsg = "Konfirmasi PIN tidak cocok."
                        else -> onSavePin(pin1, useBiometric)
                    }
                },
                colors = ButtonDefaults.buttonColors(
                    containerColor = tokens.goldAccent,
                    contentColor = Color(0xFF0A0E17)
                )
            ) { Text("Simpan PIN") }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Batal") }
        }
    )
}
