package com.gelembung.app

import android.Manifest
import android.content.Intent
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import com.gelembung.app.presentation.screens.AboutScreen
import com.gelembung.app.presentation.screens.AddEditBubbleScreen
import com.gelembung.app.presentation.screens.BubbleListScreen
import com.gelembung.app.presentation.screens.HomeScreen
import com.gelembung.app.presentation.screens.OnboardingScreen
import com.gelembung.app.presentation.screens.SettingsScreen
import com.gelembung.app.presentation.screens.SplashScreen
import com.gelembung.app.presentation.state.NavRoutes
import com.gelembung.app.presentation.theme.GelembungTheme
import com.gelembung.app.presentation.viewmodel.GelembungViewModel
import com.gelembung.app.utils.PermissionManager

class MainActivity : ComponentActivity() {

    private val viewModel: GelembungViewModel by viewModels {
        GelembungViewModel.Factory(application as GelembungApp)
    }

    private var openBubbleListOnStart by mutableStateOf(false)

    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen()
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        openBubbleListOnStart = intent?.getBooleanExtra(EXTRA_OPEN_BUBBLE_LIST, false) == true

        setContent {
            val uiState by viewModel.uiState.collectAsStateWithLifecycle()

            GelembungTheme(themeMode = uiState.setting.themeMode) {
                GelembungRootScaffold(
                    viewModel = viewModel,
                    openBubbleListInitially = openBubbleListOnStart,
                    onConsumeInitialBubbleList = { openBubbleListOnStart = false }
                )
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        if (intent.getBooleanExtra(EXTRA_OPEN_BUBBLE_LIST, false)) {
            openBubbleListOnStart = true
        }
    }

    override fun onResume() {
        super.onResume()
        // Periksa ulang izin overlay dan notifikasi setiap kali pengguna kembali ke aplikasi
        viewModel.refreshSystemStatus()
    }

    companion object {
        const val EXTRA_OPEN_BUBBLE_LIST = "extra_open_bubble_list"
    }
}

private data class BottomNavItem(
    val route: String,
    val labelRes: Int,
    val iconRes: Int
)

@Composable
private fun GelembungRootScaffold(
    viewModel: GelembungViewModel,
    openBubbleListInitially: Boolean,
    onConsumeInitialBubbleList: () -> Unit
) {
    val context = LocalContext.current
    val navController = rememberNavController()
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()
    val snackbarHostState = remember { SnackbarHostState() }

    val notificationPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { _ ->
        viewModel.refreshSystemStatus()
    }

    val snackbarMsgRes = uiState.snackbarMessageRes
    LaunchedEffect(snackbarMsgRes) {
        if (snackbarMsgRes != null) {
            snackbarHostState.showSnackbar(context.getString(snackbarMsgRes))
            viewModel.dismissSnackbar()
        }
    }

    val requestOverlay: () -> Unit = {
        PermissionManager.openSafe(
            context = context,
            intent = PermissionManager.createOverlayPermissionIntent(context),
            fallback = PermissionManager.createAppDetailsIntent(context)
        )
    }

    val requestNotification: () -> Unit = {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
        } else {
            PermissionManager.openSafe(
                context = context,
                intent = PermissionManager.createNotificationSettingsIntent(context),
                fallback = PermissionManager.createAppDetailsIntent(context)
            )
        }
    }

    val bottomItems = remember {
        listOf(
            BottomNavItem(NavRoutes.HOME, R.string.nav_home, R.drawable.ic_home),
            BottomNavItem(NavRoutes.BUBBLES, R.string.nav_bubbles, R.drawable.ic_list),
            BottomNavItem(NavRoutes.SETTINGS, R.string.nav_settings, R.drawable.ic_settings),
            BottomNavItem(NavRoutes.ABOUT, R.string.nav_about, R.drawable.ic_info)
        )
    }

    val navBackStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = navBackStackEntry?.destination?.route
    val showBottomBar = currentRoute in bottomItems.map { it.route }

    LaunchedEffect(openBubbleListInitially, currentRoute) {
        if (openBubbleListInitially && currentRoute == NavRoutes.HOME) {
            navController.navigate(NavRoutes.BUBBLES) {
                launchSingleTop = true
            }
            onConsumeInitialBubbleList()
        }
    }

    Scaffold(
        snackbarHost = { SnackbarHost(hostState = snackbarHostState) },
        bottomBar = {
            if (showBottomBar) {
                NavigationBar {
                    bottomItems.forEach { item ->
                        NavigationBarItem(
                            selected = currentRoute == item.route,
                            onClick = {
                                navController.navigate(item.route) {
                                    popUpTo(navController.graph.findStartDestination().id) {
                                        saveState = true
                                    }
                                    launchSingleTop = true
                                    restoreState = true
                                }
                            },
                            icon = {
                                Icon(
                                    painter = painterResource(id = item.iconRes),
                                    contentDescription = stringResource(item.labelRes),
                                    modifier = Modifier.size(22.dp)
                                )
                            },
                            label = { Text(stringResource(item.labelRes)) }
                        )
                    }
                }
            }
        }
    ) { innerPadding ->
        NavHost(
            navController = navController,
            startDestination = NavRoutes.SPLASH,
            modifier = Modifier.padding(innerPadding)
        ) {
            composable(NavRoutes.SPLASH) {
                SplashScreen(
                    isLoaded = uiState.isLoaded,
                    onboardingCompleted = uiState.setting.onboardingCompleted,
                    onNavigateToOnboarding = {
                        navController.navigate(NavRoutes.ONBOARDING) {
                            popUpTo(NavRoutes.SPLASH) { inclusive = true }
                        }
                    },
                    onNavigateToHome = {
                        navController.navigate(NavRoutes.HOME) {
                            popUpTo(NavRoutes.SPLASH) { inclusive = true }
                        }
                    }
                )
            }

            composable(NavRoutes.ONBOARDING) {
                OnboardingScreen(
                    onComplete = {
                        viewModel.completeOnboarding()
                        navController.navigate(NavRoutes.HOME) {
                            popUpTo(NavRoutes.ONBOARDING) { inclusive = true }
                        }
                    }
                )
            }

            composable(NavRoutes.HOME) {
                HomeScreen(
                    uiState = uiState,
                    onRequestOverlayPermission = requestOverlay,
                    onRequestNotificationPermission = requestNotification,
                    onStartService = { viewModel.startFloatingService() },
                    onStopService = { viewModel.stopFloatingService() },
                    onToggleGroupBubbles = { viewModel.setBubblesGrouped(it) },
                    onDisableAllBubbles = { viewModel.disableAllBubblesAndStopService() },
                    onEnableAllBubbles = { viewModel.enableAllBubbles() },
                    onDismissBatteryPrompt = { viewModel.dismissBatteryPrompt() },
                    onRefreshStats = { viewModel.refreshSystemStatus() },
                    onNavigateAddBubble = { navController.navigate(NavRoutes.ADD_BUBBLE) },
                    onNavigateBubbles = {
                        navController.navigate(NavRoutes.BUBBLES) {
                            launchSingleTop = true
                        }
                    }
                )
            }

            composable(NavRoutes.BUBBLES) {
                BubbleListScreen(
                    bubbles = uiState.bubbles,
                    bubblesGrouped = uiState.setting.bubblesGrouped,
                    onAddClick = { navController.navigate(NavRoutes.ADD_BUBBLE) },
                    onEditClick = { id -> navController.navigate(NavRoutes.editBubble(id)) },
                    onDeleteConfirm = { id -> viewModel.deleteBubble(id) },
                    onToggleActive = { id, active -> viewModel.toggleBubbleActive(id, active) },
                    onMoveUp = { id -> viewModel.moveBubbleOrder(id, moveUp = true) },
                    onMoveDown = { id -> viewModel.moveBubbleOrder(id, moveUp = false) },
                    onToggleGrouped = { grouped -> viewModel.setBubblesGrouped(grouped) },
                    onOpenNow = { item -> viewModel.openBubbleNow(item) }
                )
            }

            composable(NavRoutes.ADD_BUBBLE) {
                AddEditBubbleScreen(
                    existing = null,
                    allowHttpCustomUrl = uiState.setting.allowHttpCustomUrl,
                    onBack = { navController.popBackStack() },
                    onSave = { existing, name, url, icon, pkg, type, active, onError ->
                        viewModel.saveBubble(
                            existing = existing,
                            name = name,
                            url = url,
                            icon = icon,
                            packageName = pkg,
                            bubbleType = type,
                            isActive = active,
                            onSuccess = { navController.popBackStack() },
                            onError = onError
                        )
                    }
                )
            }

            composable(
                route = NavRoutes.EDIT_BUBBLE,
                arguments = listOf(navArgument("bubbleId") { type = NavType.LongType })
            ) { backStackEntry ->
                val bubbleId = backStackEntry.arguments?.getLong("bubbleId") ?: -1L
                val existing = uiState.bubbles.firstOrNull { it.id == bubbleId }
                AddEditBubbleScreen(
                    existing = existing,
                    allowHttpCustomUrl = uiState.setting.allowHttpCustomUrl,
                    onBack = { navController.popBackStack() },
                    onSave = { item, name, url, icon, pkg, type, active, onError ->
                        viewModel.saveBubble(
                            existing = item,
                            name = name,
                            url = url,
                            icon = icon,
                            packageName = pkg,
                            bubbleType = type,
                            isActive = active,
                            onSuccess = { navController.popBackStack() },
                            onError = onError
                        )
                    }
                )
            }

            composable(NavRoutes.SETTINGS) {
                SettingsScreen(
                    uiState = uiState,
                    onOpenOverlaySettings = requestOverlay,
                    onOpenNotificationSettings = {
                        PermissionManager.openSafe(
                            context = context,
                            intent = PermissionManager.createNotificationSettingsIntent(context),
                            fallback = PermissionManager.createAppDetailsIntent(context)
                        )
                    },
                    onSetBubbleSize = { viewModel.setBubbleSize(it) },
                    onSetBubbleOpacity = { viewModel.setBubbleOpacity(it) },
                    onSetSnapToEdge = { viewModel.setSnapToEdge(it) },
                    onSetBubblesGrouped = { viewModel.setBubblesGrouped(it) },
                    onSetBadgeDetection = { viewModel.setBadgeDetectionEnabled(it) },
                    onSetBatterySaver = { viewModel.setBatterySaverEnabled(it) },
                    onSetBatteryThreshold = { viewModel.setBatteryThreshold(it) },
                    onSetBatteryAutoDisable = { viewModel.setBatteryAutoDisable(it) },
                    onDisableAllBubblesConfirmed = { viewModel.disableAllBubblesAndStopService() },
                    onEnableAllBubbles = { viewModel.enableAllBubbles() },
                    onSetThemeMode = { viewModel.setThemeMode(it) },
                    onSetAllowHttp = { viewModel.setAllowHttpCustomUrl(it) },
                    onClearCache = { viewModel.clearWebViewCacheKeepCookies() }
                )
            }

            composable(NavRoutes.ABOUT) {
                AboutScreen(
                    onOpenOnboarding = {
                        navController.navigate(NavRoutes.ONBOARDING)
                    }
                )
            }
        }
    }
}
