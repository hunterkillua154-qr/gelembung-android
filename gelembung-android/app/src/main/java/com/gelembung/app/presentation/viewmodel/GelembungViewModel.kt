package com.gelembung.app.presentation.viewmodel

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.gelembung.app.GelembungApp
import com.gelembung.app.R
import com.gelembung.app.data.repository.BubbleRepository
import com.gelembung.app.data.repository.BubbleValidationException
import com.gelembung.app.data.repository.SettingsRepository
import com.gelembung.app.domain.model.AppSetting
import com.gelembung.app.domain.model.BubbleItem
import com.gelembung.app.domain.model.BubbleType
import com.gelembung.app.domain.model.ResourceStats
import com.gelembung.app.domain.model.ThemeMode
import com.gelembung.app.domain.usecase.BatteryAction
import com.gelembung.app.domain.usecase.BatteryPolicyEvaluator
import com.gelembung.app.presentation.state.MainUiState
import com.gelembung.app.receiver.BatteryReceiver
import com.gelembung.app.service.FloatingService
import com.gelembung.app.utils.AppLogger
import com.gelembung.app.utils.DeviceInfo
import com.gelembung.app.utils.ExternalLauncher
import com.gelembung.app.utils.PermissionManager
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

class GelembungViewModel(
    application: Application,
    private val bubbleRepository: BubbleRepository,
    private val settingsRepository: SettingsRepository
) : AndroidViewModel(application) {

    private val tag = "GelembungViewModel"
    private val appContext = application.applicationContext
    private var batteryPromptDismissedAtLevel: Int? = null

    private val _uiState = MutableStateFlow(MainUiState())
    val uiState: StateFlow<MainUiState> = _uiState.asStateFlow()

    init {
        refreshSystemStatus()
        observeData()
    }

    private fun observeData() {
        viewModelScope.launch {
            combine(
                bubbleRepository.observeAllBubbles(),
                settingsRepository.observeSettings(),
                FloatingService.isRunningFlow,
                FloatingService.isWebViewActiveFlow,
                FloatingService.batteryStatusFlow
            ) { bubbles, setting, isRunning, isWebViewActive, serviceBattery ->
                val battery = if (serviceBattery.isAvailable) {
                    serviceBattery
                } else {
                    BatteryReceiver.readCurrentStatus(appContext)
                }
                val ramMb = DeviceInfo.estimateAppRamUsageMb()
                val lowRam = DeviceInfo.isLowRamDevice(appContext)
                val activeCount = bubbles.count { it.isActive }
                val shouldPromptBattery = evaluateBatteryPrompt(
                    batteryStatus = battery,
                    setting = setting,
                    hasActive = (isRunning || activeCount > 0) && setting.allBubblesEnabled
                )

                _uiState.value.copy(
                    isLoaded = true,
                    bubbles = bubbles,
                    setting = setting,
                    isServiceRunning = isRunning,
                    isWebViewActive = isWebViewActive,
                    batteryStatus = battery,
                    showBatteryPrompt = shouldPromptBattery,
                    resourceStats = ResourceStats(
                        estimatedRamMb = ramMb,
                        isWebViewActive = isWebViewActive,
                        activeBubbleCount = if (setting.allBubblesEnabled) activeCount else 0,
                        totalBubbleCount = bubbles.size,
                        isServiceRunning = isRunning,
                        batteryStatus = battery,
                        isBatterySaverEnabled = setting.batterySaverEnabled,
                        isLowRamDevice = lowRam
                    )
                )
            }.collect { next ->
                _uiState.value = next
            }
        }
    }

    private fun evaluateBatteryPrompt(
        batteryStatus: com.gelembung.app.domain.model.BatteryStatus,
        setting: AppSetting,
        hasActive: Boolean
    ): Boolean {
        val action = BatteryPolicyEvaluator.evaluate(batteryStatus, setting, hasActive)
        if (action == BatteryAction.PROMPT_USER_DISABLE) {
            return batteryPromptDismissedAtLevel != batteryStatus.levelPercent
        }
        if (batteryStatus.isCharging || batteryStatus.levelPercent > setting.batteryThreshold) {
            batteryPromptDismissedAtLevel = null
        }
        return false
    }

    fun refreshSystemStatus() {
        val hasOverlay = PermissionManager.canDrawOverlays(appContext)
        val hasNotif = PermissionManager.hasNotificationPermission(appContext)
        val battery = BatteryReceiver.readCurrentStatus(appContext)
        val ramMb = DeviceInfo.estimateAppRamUsageMb()

        _uiState.update { current ->
            current.copy(
                hasOverlayPermission = hasOverlay,
                hasNotificationPermission = hasNotif,
                batteryStatus = if (battery.isAvailable) battery else current.batteryStatus,
                resourceStats = current.resourceStats.copy(
                    estimatedRamMb = ramMb,
                    batteryStatus = if (battery.isAvailable) battery else current.batteryStatus
                )
            )
        }
    }

    fun dismissSnackbar() {
        _uiState.update { it.copy(snackbarMessageRes = null) }
    }

    fun dismissBatteryPrompt() {
        batteryPromptDismissedAtLevel = _uiState.value.batteryStatus.levelPercent
        _uiState.update { it.copy(showBatteryPrompt = false) }
    }

    fun completeOnboarding() {
        updateSetting { it.copy(onboardingCompleted = true) }
    }

    fun startFloatingService() {
        refreshSystemStatus()
        if (!_uiState.value.hasOverlayPermission) {
            _uiState.update { it.copy(snackbarMessageRes = R.string.error_overlay_required) }
            return
        }
        if (_uiState.value.activeBubbleCount == 0) {
            _uiState.update { it.copy(snackbarMessageRes = R.string.error_no_active_bubbles) }
            return
        }
        viewModelScope.launch {
            settingsRepository.updateSettings { it.copy(allBubblesEnabled = true) }
            val started = FloatingService.start(appContext)
            if (!started) {
                _uiState.update { it.copy(snackbarMessageRes = R.string.error_service_start) }
            }
        }
    }

    fun stopFloatingService() {
        FloatingService.stop(appContext)
    }

    fun disableAllBubblesAndStopService() {
        viewModelScope.launch {
            settingsRepository.updateSettings { it.copy(allBubblesEnabled = false) }
            FloatingService.stop(appContext)
            _uiState.update { it.copy(showBatteryPrompt = false) }
        }
    }

    fun enableAllBubbles() {
        viewModelScope.launch {
            settingsRepository.updateSettings { it.copy(allBubblesEnabled = true) }
            if (PermissionManager.canDrawOverlays(appContext) && _uiState.value.activeBubbleCount > 0) {
                FloatingService.start(appContext)
            }
        }
    }

    fun openBubbleNow(item: BubbleItem) {
        if (item.bubbleType == BubbleType.APP_SHORTCUT) {
            ExternalLauncher.openAppShortcut(
                context = appContext,
                packageName = item.packageName,
                fallbackUrl = item.url,
                allowHttp = _uiState.value.setting.allowHttpCustomUrl
            )
            return
        }
        if (!PermissionManager.canDrawOverlays(appContext)) {
            _uiState.update { it.copy(snackbarMessageRes = R.string.error_overlay_required) }
            return
        }
        viewModelScope.launch {
            if (!item.isActive) {
                bubbleRepository.setBubbleActive(item.id, true)
            }
            settingsRepository.updateSettings { it.copy(allBubblesEnabled = true) }
            val started = FloatingService.openBubble(appContext, item.id)
            if (!started) {
                _uiState.update { it.copy(snackbarMessageRes = R.string.error_service_start) }
            }
        }
    }

    fun saveBubble(
        existing: BubbleItem?,
        name: String,
        url: String,
        icon: String,
        packageName: String?,
        bubbleType: BubbleType,
        isActive: Boolean,
        onSuccess: () -> Unit,
        onError: (Int) -> Unit
    ) {
        viewModelScope.launch {
            val allowHttp = _uiState.value.setting.allowHttpCustomUrl
            val result = if (existing == null) {
                bubbleRepository.addBubble(
                    name = name,
                    url = url,
                    icon = icon,
                    packageName = packageName,
                    bubbleType = bubbleType,
                    isActive = isActive,
                    allowHttp = allowHttp
                ).map { Unit }
            } else {
                bubbleRepository.updateBubble(
                    item = existing.copy(
                        name = name,
                        url = url,
                        icon = icon,
                        packageName = packageName,
                        bubbleType = bubbleType,
                        isActive = isActive
                    ),
                    allowHttp = allowHttp
                )
            }

            result.fold(
                onSuccess = { onSuccess() },
                onFailure = { error ->
                    val msgRes = mapValidationError(error)
                    onError(msgRes)
                }
            )
        }
    }

    fun deleteBubble(id: Long) {
        viewModelScope.launch {
            val result = bubbleRepository.deleteBubble(id)
            if (result.isFailure) {
                _uiState.update { it.copy(snackbarMessageRes = R.string.error_database_generic) }
            }
        }
    }

    fun toggleBubbleActive(id: Long, isActive: Boolean) {
        viewModelScope.launch {
            val result = bubbleRepository.setBubbleActive(id, isActive)
            if (result.isFailure) {
                _uiState.update { it.copy(snackbarMessageRes = R.string.error_database_generic) }
            }
        }
    }

    fun moveBubbleOrder(id: Long, moveUp: Boolean) {
        val currentList = _uiState.value.bubbles
        val index = currentList.indexOfFirst { it.id == id }
        if (index == -1) return
        val targetIndex = if (moveUp) index - 1 else index + 1
        if (targetIndex !in currentList.indices) return

        val reordered = currentList.toMutableList()
        val moved = reordered.removeAt(index)
        reordered.add(targetIndex, moved)

        viewModelScope.launch {
            val result = bubbleRepository.reorderBubbles(reordered.map { it.id })
            if (result.isFailure) {
                _uiState.update { it.copy(snackbarMessageRes = R.string.error_database_generic) }
            }
        }
    }

    fun setBubbleSize(sizeDp: Int) {
        updateSetting { it.copy(bubbleSize = sizeDp) }
    }

    fun setBubbleOpacity(opacity: Float) {
        updateSetting { it.copy(bubbleOpacity = opacity) }
    }

    fun setSnapToEdge(enabled: Boolean) {
        updateSetting { it.copy(snapToEdge = enabled) }
    }

    fun setBubblesGrouped(grouped: Boolean) {
        updateSetting { it.copy(bubblesGrouped = grouped) }
    }

    fun setBadgeDetectionEnabled(enabled: Boolean) {
        updateSetting { it.copy(badgeDetectionEnabled = enabled) }
    }

    fun setBatterySaverEnabled(enabled: Boolean) {
        updateSetting { it.copy(batterySaverEnabled = enabled) }
    }

    fun setBatteryThreshold(threshold: Int) {
        updateSetting { it.copy(batteryThreshold = threshold) }
    }

    fun setBatteryAutoDisable(enabled: Boolean) {
        updateSetting { it.copy(batteryAutoDisable = enabled) }
    }

    fun setThemeMode(mode: ThemeMode) {
        updateSetting { it.copy(themeMode = mode) }
    }

    fun setAllowHttpCustomUrl(allowed: Boolean) {
        updateSetting { it.copy(allowHttpCustomUrl = allowed) }
    }

    fun clearWebViewCacheKeepCookies() {
        viewModelScope.launch(Dispatchers.IO) {
            try {
                if (FloatingService.isWebViewActiveFlow.value) {
                    FloatingService.clearWebViewCache(appContext)
                } else {
                    val webViewCacheDir = java.io.File(appContext.cacheDir, "WebView")
                    if (webViewCacheDir.exists()) {
                        webViewCacheDir.deleteRecursively()
                    }
                    val orgChromiumDir = java.io.File(appContext.cacheDir, "org.chromium.android_webview")
                    if (orgChromiumDir.exists()) {
                        orgChromiumDir.deleteRecursively()
                    }
                }
                _uiState.update { it.copy(snackbarMessageRes = R.string.settings_cache_cleared) }
            } catch (e: Throwable) {
                AppLogger.w(tag, "Gagal membersihkan cache WebView", e)
            }
        }
    }

    private fun updateSetting(transform: (AppSetting) -> AppSetting) {
        viewModelScope.launch {
            val result = settingsRepository.updateSettings(transform)
            if (result.isFailure) {
                _uiState.update { it.copy(snackbarMessageRes = R.string.error_database_generic) }
            }
        }
    }

    private fun mapValidationError(error: Throwable): Int {
        return when ((error as? BubbleValidationException)?.code) {
            "NAME_EMPTY" -> R.string.error_name_empty
            "NAME_TOO_LONG" -> R.string.error_name_too_long
            "PACKAGE_REQUIRED" -> R.string.error_package_required
            "URL_EMPTY" -> R.string.url_error_empty
            "URL_INVALID_FORMAT" -> R.string.url_error_invalid
            "URL_SCHEME_BLOCKED" -> R.string.url_error_scheme_blocked
            "URL_HTTP_DISABLED" -> R.string.url_error_http_disabled
            "URL_LOCAL_HOST_BLOCKED" -> R.string.url_error_local_host
            else -> R.string.error_database_generic
        }
    }

    class Factory(private val app: GelembungApp) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            if (modelClass.isAssignableFrom(GelembungViewModel::class.java)) {
                return GelembungViewModel(
                    application = app,
                    bubbleRepository = app.container.bubbleRepository,
                    settingsRepository = app.container.settingsRepository
                ) as T
            }
            throw IllegalArgumentException("Unknown ViewModel class: ${modelClass.name}")
        }
    }
}
