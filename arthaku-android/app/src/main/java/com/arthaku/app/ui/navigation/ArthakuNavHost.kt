package com.arthaku.app.ui.navigation

import android.content.Intent
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.sizeIn
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.DarkMode
import androidx.compose.material.icons.outlined.LightMode
import androidx.compose.material.icons.outlined.Visibility
import androidx.compose.material.icons.outlined.VisibilityOff
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.NavigationRailItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavDestination.Companion.hierarchy
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.arthaku.app.ui.components.ArthakuBrandMark
import com.arthaku.app.ui.components.CelebrationDialog
import com.arthaku.app.ui.screens.beranda.BerandaScreen
import com.arthaku.app.ui.screens.catat.CatatScreen
import com.arthaku.app.ui.screens.lock.AppLockOverlay
import com.arthaku.app.ui.screens.pencapaian.ProfilPencapaianScreen
import com.arthaku.app.ui.screens.pengaturan.PengaturanScreen
import com.arthaku.app.ui.screens.portofolio.PortofolioScreen
import com.arthaku.app.ui.screens.simulasi.SimulasiScreen
import com.arthaku.app.ui.screens.splash.SplashScreen
import com.arthaku.app.ui.theme.ArthakuThemeTokens
import com.arthaku.app.ui.viewmodel.ArthakuAppViewModel
import kotlinx.coroutines.flow.collectLatest

@Composable
fun ArthakuNavHost(
    viewModel: ArthakuAppViewModel,
    onDatabaseRestored: () -> Unit
) {
    val navController = rememberNavController()
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()
    val prefill by viewModel.catatPrefill.collectAsStateWithLifecycle()
    val requestedCatatSubTab by viewModel.catatSubTabTarget.collectAsStateWithLifecycle()
    val isUnlocked by viewModel.isUnlocked.collectAsStateWithLifecycle()
    val isSyncingPrices by viewModel.isSyncingPrices.collectAsStateWithLifecycle()
    val activeCelebration by viewModel.activeCelebration.collectAsStateWithLifecycle()

    val navBackStackEntry by navController.currentBackStackEntryAsState()
    val currentDestination = navBackStackEntry?.destination
    val isSplash = currentDestination?.route == ArthakuRoute.Splash.route
    val isPengaturan = currentDestination?.route == ArthakuRoute.Pengaturan.route
    val hideChrome = isSplash || isPengaturan
    val tokens = ArthakuThemeTokens.colors
    val snackbarHostState = remember { SnackbarHostState() }
    val context = LocalContext.current

    LaunchedEffect(Unit) {
        viewModel.snackbarEvents.collectLatest { message ->
            snackbarHostState.showSnackbar(message)
        }
    }

    LaunchedEffect(Unit) {
        viewModel.csvShareEvents.collectLatest { uri ->
            val shareIntent = Intent(Intent.ACTION_SEND).apply {
                type = "text/csv"
                putExtra(Intent.EXTRA_STREAM, uri)
                putExtra(Intent.EXTRA_SUBJECT, "Riwayat Investasi Arthaku (CSV)")
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            context.startActivity(Intent.createChooser(shareIntent, "Bagikan Riwayat CSV"))
        }
    }

    val navigateToTab: (ArthakuRoute) -> Unit = remember(navController) {
        { target ->
            navController.navigate(target.route) {
                popUpTo(navController.graph.findStartDestination().id) {
                    saveState = true
                }
                launchSingleTop = true
                restoreState = true
            }
        }
    }

    Box(modifier = Modifier.fillMaxSize()) {
        BoxWithConstraints(
            modifier = Modifier
                .fillMaxSize()
                .background(tokens.background)
        ) {
            val useNavigationRail = maxWidth >= 600.dp

            Scaffold(
                containerColor = tokens.background,
                snackbarHost = { SnackbarHost(hostState = snackbarHostState) },
                topBar = {
                    if (!hideChrome) {
                        ArthakuTopHeader(
                            isDarkTheme = uiState.settings.isDarkTheme,
                            hideBalances = uiState.settings.hideBalances,
                            onToggleTheme = viewModel::toggleTheme,
                            onToggleHideBalances = viewModel::toggleHideBalances
                        )
                    }
                },
                bottomBar = {
                    if (!hideChrome && !useNavigationRail) {
                        NavigationBar(
                            containerColor = tokens.cardSurface,
                            tonalElevation = 0.dp
                        ) {
                            ArthakuBottomNavItems.forEach { item ->
                                val selected = currentDestination?.hierarchy?.any {
                                    it.route == item.route.route
                                } == true
                                NavigationBarItem(
                                    selected = selected,
                                    onClick = { navigateToTab(item.route) },
                                    icon = {
                                        Icon(
                                            imageVector = item.icon,
                                            contentDescription = item.label
                                        )
                                    },
                                    label = {
                                        Text(
                                            text = item.label,
                                            fontSize = 11.sp,
                                            fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal,
                                            maxLines = 1
                                        )
                                    },
                                    colors = NavigationBarItemDefaults.colors(
                                        selectedIconColor = tokens.goldAccent,
                                        selectedTextColor = tokens.goldAccent,
                                        indicatorColor = tokens.goldAccent.copy(alpha = 0.14f),
                                        unselectedIconColor = tokens.textSecondary,
                                        unselectedTextColor = tokens.textSecondary
                                    )
                                )
                            }
                        }
                    }
                }
            ) { innerPadding ->
                Row(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(innerPadding)
                ) {
                    if (!hideChrome && useNavigationRail) {
                        NavigationRail(
                            containerColor = tokens.cardSurface,
                            modifier = Modifier.fillMaxHeight()
                        ) {
                            ArthakuBottomNavItems.forEach { item ->
                                val selected = currentDestination?.hierarchy?.any {
                                    it.route == item.route.route
                                } == true
                                NavigationRailItem(
                                    selected = selected,
                                    onClick = { navigateToTab(item.route) },
                                    icon = {
                                        Icon(
                                            imageVector = item.icon,
                                            contentDescription = item.label
                                        )
                                    },
                                    label = {
                                        Text(
                                            text = item.label,
                                            fontSize = 11.sp,
                                            maxLines = 1
                                        )
                                    },
                                    colors = NavigationRailItemDefaults.colors(
                                        selectedIconColor = tokens.goldAccent,
                                        selectedTextColor = tokens.goldAccent,
                                        indicatorColor = tokens.goldAccent.copy(alpha = 0.14f),
                                        unselectedIconColor = tokens.textSecondary,
                                        unselectedTextColor = tokens.textSecondary
                                    )
                                )
                            }
                        }
                    }

                    NavHost(
                        navController = navController,
                        startDestination = ArthakuRoute.Splash.route,
                        enterTransition = { fadeIn(animationSpec = tween(150)) },
                        exitTransition = { fadeOut(animationSpec = tween(120)) },
                        modifier = Modifier.weight(1f)
                    ) {
                        composable(ArthakuRoute.Splash.route) {
                            SplashScreen(
                                onFinished = {
                                    navController.navigate(ArthakuRoute.Beranda.route) {
                                        popUpTo(ArthakuRoute.Splash.route) { inclusive = true }
                                        launchSingleTop = true
                                    }
                                }
                            )
                        }

                        composable(ArthakuRoute.Beranda.route) {
                            BerandaScreen(
                                uiState = uiState,
                                onOpenCatat = { navigateToTab(ArthakuRoute.Catat) },
                                onOpenCatatPlan = {
                                    viewModel.requestCatatSubTab(1)
                                    navigateToTab(ArthakuRoute.Catat)
                                },
                                onQuickBuyAsset = { assetId ->
                                    viewModel.requestCatatPrefill(assetId)
                                    navigateToTab(ArthakuRoute.Catat)
                                },
                                onOpenPortofolio = { navigateToTab(ArthakuRoute.Portofolio) },
                                onOpenSimulasi = { navigateToTab(ArthakuRoute.Simulasi) },
                                onOpenProfilPencapaian = {
                                    navigateToTab(ArthakuRoute.ProfilPencapaian)
                                },
                                onLoadSampleData = viewModel::loadSampleData
                            )
                        }

                        composable(ArthakuRoute.Catat.route) {
                            CatatScreen(
                                uiState = uiState,
                                prefill = prefill,
                                onClearPrefill = viewModel::clearCatatPrefill,
                                requestedSubTab = requestedCatatSubTab,
                                onClearRequestedSubTab = viewModel::clearCatatSubTabTarget,
                                onSaveTransaction = viewModel::saveTransaction,
                                onDeleteTransaction = viewModel::deleteTransaction,
                                onSavePlan = viewModel::updateMonthlyPlan,
                                onToggleCheck = viewModel::toggleMonthlyCheck,
                                onQuickBuyFromChecklist = { assetId ->
                                    viewModel.requestCatatPrefill(assetId)
                                }
                            )
                        }

                        composable(ArthakuRoute.Portofolio.route) {
                            PortofolioScreen(
                                uiState = uiState,
                                isSyncingPrices = isSyncingPrices,
                                onSyncMarketPricesNow = viewModel::syncMarketPricesNow,
                                onToggleAutoSyncWeekly = viewModel::toggleAutoSyncWeekly,
                                onRecordPrice = viewModel::recordLatestPrice,
                                onDeletePriceHistory = viewModel::deletePriceHistory
                            )
                        }

                        composable(ArthakuRoute.Simulasi.route) {
                            SimulasiScreen(
                                uiState = uiState,
                                onSaveAssumptions = viewModel::updateAssetReturnAssumptions,
                                onSaveGoal = viewModel::saveGoal,
                                onDeleteGoal = viewModel::deleteGoal,
                                onUpdateEmergencyFund = viewModel::updateEmergencyFund
                            )
                        }

                        composable(ArthakuRoute.Pengaturan.route) {
                            PengaturanScreen(
                                uiState = uiState,
                                onNavigateBack = { navController.popBackStack() },
                                onToggleTheme = viewModel::toggleTheme,
                                onToggleHideBalances = viewModel::toggleHideBalances,
                                onToggleCelebrationEffects = viewModel::setCelebrationEffectsEnabled,
                                onRecalculateAchievements = viewModel::recalculateAchievementsManually,
                                onUpdateReminderToggles = viewModel::updateReminderToggles,
                                onEnablePinLock = viewModel::enablePinLock,
                                onUpdateBiometric = viewModel::updateBiometricOnly,
                                onDisableAppLock = viewModel::disableAppLock,
                                onExportBackup = viewModel::exportDatabaseBackup,
                                onRestoreBackup = { uri ->
                                    viewModel.restoreDatabaseBackup(uri, onDatabaseRestored)
                                },
                                onExportCsv = viewModel::exportCsv,
                                onLoadSampleData = viewModel::loadSampleData,
                                onResetAllData = viewModel::resetAllData,
                                onNavigateToMonthlyPlan = {
                                    viewModel.requestCatatSubTab(1)
                                    navigateToTab(ArthakuRoute.Catat)
                                }
                            )
                        }

                        composable(ArthakuRoute.ProfilPencapaian.route) {
                            ProfilPencapaianScreen(
                                uiState = uiState,
                                onOpenPengaturan = {
                                    navController.navigate(ArthakuRoute.Pengaturan.route) {
                                        launchSingleTop = true
                                    }
                                }
                            )
                        }
                    }
                }
            }
        }

        val currentCelebration = activeCelebration
        val isAppLockedOut = uiState.settings.appLockEnabled && !isUnlocked
        if (!isSplash && !isAppLockedOut && currentCelebration != null) {
            CelebrationDialog(
                event = currentCelebration,
                onDismiss = viewModel::dismissCurrentCelebration
            )
        }

        if (!isSplash && isAppLockedOut) {
            AppLockOverlay(
                biometricEnabled = uiState.settings.biometricEnabled,
                onVerifyPin = viewModel::unlockWithPin,
                onBiometricSuccess = viewModel::unlockBiometricSuccess
            )
        }
    }
}

@Composable
private fun ArthakuTopHeader(
    isDarkTheme: Boolean,
    hideBalances: Boolean,
    onToggleTheme: () -> Unit,
    onToggleHideBalances: () -> Unit
) {
    val tokens = ArthakuThemeTokens.colors
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .background(tokens.background)
            .statusBarsPadding()
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 10.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            ArthakuBrandMark(logoSize = 32.dp)

            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                IconButton(
                    onClick = onToggleHideBalances,
                    modifier = Modifier.sizeIn(minWidth = 48.dp, minHeight = 48.dp)
                ) {
                    Icon(
                        imageVector = if (hideBalances) Icons.Outlined.VisibilityOff else Icons.Outlined.Visibility,
                        contentDescription = if (hideBalances) "Tampilkan saldo" else "Sembunyikan saldo",
                        tint = tokens.textSecondary
                    )
                }
                IconButton(
                    onClick = onToggleTheme,
                    modifier = Modifier.sizeIn(minWidth = 48.dp, minHeight = 48.dp)
                ) {
                    Icon(
                        imageVector = if (isDarkTheme) Icons.Outlined.LightMode else Icons.Outlined.DarkMode,
                        contentDescription = if (isDarkTheme) "Ganti ke tema terang" else "Ganti ke tema gelap",
                        tint = tokens.goldAccent
                    )
                }
            }
        }
        HorizontalDivider(
            thickness = 1.dp,
            color = tokens.hairlineBorder.copy(alpha = 0.6f)
        )
    }
}
