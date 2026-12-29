package com.gelembung.app.service

import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.content.res.Configuration
import android.os.Build
import android.os.IBinder
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import com.gelembung.app.GelembungApp
import com.gelembung.app.MainActivity
import com.gelembung.app.domain.model.AppSetting
import com.gelembung.app.domain.model.BatteryStatus
import com.gelembung.app.domain.model.BubbleItem
import com.gelembung.app.domain.model.BubbleType
import com.gelembung.app.domain.usecase.BatteryAction
import com.gelembung.app.domain.usecase.BatteryPolicyEvaluator
import com.gelembung.app.overlay.BubbleManager
import com.gelembung.app.overlay.FloatingWindowManager
import com.gelembung.app.receiver.BatteryReceiver
import com.gelembung.app.utils.AppLogger
import com.gelembung.app.utils.ExternalLauncher
import com.gelembung.app.utils.PermissionManager
import com.gelembung.app.webview.WebViewManager
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.launch

/**
 * Satu Foreground Service untuk seluruh balon dan jendela mengambang.
 * Menangani pencegahan duplikasi, izin overlay yang dicabut, rotasi layar,
 * tekanan memori, serta pelepasan seluruh resource secara bersih saat dihentikan.
 */
class FloatingService : Service() {

    private val tag = "FloatingService"
    private val serviceJob = SupervisorJob()
    private val serviceScope = CoroutineScope(serviceJob + Dispatchers.Main.immediate)

    private lateinit var webViewManager: WebViewManager
    private lateinit var floatingWindowManager: FloatingWindowManager
    private lateinit var bubbleManager: BubbleManager
    private lateinit var batteryReceiver: BatteryReceiver

    private var latestSetting: AppSetting = AppSetting()
    private var latestActiveBubbles: List<BubbleItem> = emptyList()
    private var isStartedInForeground = false
    private var isObserving = false

    override fun onCreate() {
        super.onCreate()
        val app = application as GelembungApp

        webViewManager = WebViewManager(
            context = this,
            cookieManagerHandler = app.container.cookieManagerHandler
        )

        floatingWindowManager = FloatingWindowManager(
            context = this,
            webViewManager = webViewManager,
            onWindowStateChanged = { activeBubbleId ->
                bubbleManager.setHighlightedBubble(activeBubbleId)
                _isWebViewActiveFlow.value = webViewManager.hasActiveInstance
                updateNotification()
            },
            onUnreadCountDetected = { bubbleId, count ->
                if (latestSetting.badgeDetectionEnabled) {
                    bubbleManager.updateBadgeCount(bubbleId, count)
                }
            }
        )

        bubbleManager = BubbleManager(
            context = this,
            onBubbleTap = { bubble -> handleBubbleTap(bubble) },
            onBubbleLongPress = { bubble -> handleBubbleLongPress(bubble) },
            onPositionCommitted = { id, x, y ->
                serviceScope.launch(Dispatchers.IO) {
                    app.container.bubbleRepository.updatePosition(id, x, y)
                }
            },
            onPositionsBatchCommitted = { positions ->
                serviceScope.launch(Dispatchers.IO) {
                    app.container.bubbleRepository.updatePositionsBatch(positions)
                }
            }
        )

        batteryReceiver = BatteryReceiver { status ->
            _batteryStatusFlow.value = status
            evaluateBatteryPolicy(status)
        }
        batteryReceiver.register(this)

        _isRunningFlow.value = true
        AppLogger.i(tag, "FloatingService dibuat")
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val action = intent?.action

        if (action == ACTION_STOP_SERVICE) {
            AppLogger.i(tag, "Menghentikan service atas permintaan pengguna")
            stopServiceSafely()
            return START_NOT_STICKY
        }

        if (action == ACTION_MEMORY_PRESSURE) {
            if (floatingWindowManager.isWindowOpen) {
                AppLogger.w(tag, "Menutup floating window WebView karena tekanan memori tinggi")
                floatingWindowManager.closeWindow()
            }
            return START_NOT_STICKY
        }

        if (!PermissionManager.canDrawOverlays(this)) {
            AppLogger.w(tag, "Izin overlay belum diberikan atau telah dicabut; menghentikan service")
            stopServiceSafely()
            return START_NOT_STICKY
        }

        if (!isStartedInForeground) {
            startForegroundCompat()
        }

        if (!isObserving) {
            startObservingDatabase()
        }

        when (action) {
            ACTION_OPEN_BUBBLE -> {
                val bubbleId = intent.getLongExtra(EXTRA_BUBBLE_ID, -1L)
                if (bubbleId > 0L) {
                    serviceScope.launch {
                        val app = application as GelembungApp
                        val item = app.container.bubbleRepository.getBubbleById(bubbleId)
                        if (item != null) {
                            handleBubbleTap(item)
                        }
                    }
                }
            }
            ACTION_CLEAR_CACHE -> {
                webViewManager.clearCacheKeepCookies()
            }
        }

        // Gunakan START_NOT_STICKY agar tidak memicu restart loop bila sistem menghentikan service
        return START_NOT_STICKY
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        bubbleManager.onConfigurationChanged()
        floatingWindowManager.onConfigurationChanged()
    }

    override fun onTrimMemory(level: Int) {
        super.onTrimMemory(level)
        // Hindari level >= TRIM_MEMORY_RUNNING_CRITICAL (15) agar TRIM_MEMORY_UI_HIDDEN (20) tidak menutup jendela saat pindah ke game
        if (floatingWindowManager.isWindowOpen &&
            (level == TRIM_MEMORY_RUNNING_CRITICAL || level >= TRIM_MEMORY_COMPLETE)
        ) {
            floatingWindowManager.closeWindow()
        }
    }

    override fun onDestroy() {
        AppLogger.i(tag, "FloatingService dihancurkan; melepaskan seluruh overlay dan WebView")
        if (::batteryReceiver.isInitialized) {
            batteryReceiver.unregister(this)
        }
        if (::floatingWindowManager.isInitialized) {
            floatingWindowManager.closeWindow()
        }
        if (::bubbleManager.isInitialized) {
            bubbleManager.removeAll()
        }
        if (::webViewManager.isInitialized) {
            webViewManager.destroyActiveWebView()
        }
        serviceScope.cancel()
        isStartedInForeground = false
        isObserving = false
        _isWebViewActiveFlow.value = false
        _isRunningFlow.value = false
        super.onDestroy()
    }

    private fun startForegroundCompat() {
        val notification = NotificationHelper.buildServiceNotification(
            context = this,
            activeBubbleCount = latestActiveBubbles.size,
            isWebViewActive = webViewManager.hasActiveInstance
        )
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                ServiceCompat.startForeground(
                    this,
                    NotificationHelper.NOTIFICATION_ID,
                    notification,
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE
                )
            } else {
                startForeground(NotificationHelper.NOTIFICATION_ID, notification)
            }
            isStartedInForeground = true
        } catch (e: RuntimeException) {
            AppLogger.e(tag, "Gagal masuk mode Foreground Service", e)
            stopServiceSafely()
        }
    }

    private fun startObservingDatabase() {
        isObserving = true
        val app = application as GelembungApp

        serviceScope.launch {
            combine(
                app.container.bubbleRepository.observeActiveBubbles(),
                app.container.settingsRepository.observeSettings()
            ) { activeBubbles, setting ->
                activeBubbles to setting
            }.collect { (activeBubbles, setting) ->
                if (!PermissionManager.canDrawOverlays(this@FloatingService)) {
                    AppLogger.w(tag, "Izin overlay dicabut saat service aktif; menghentikan service")
                    stopServiceSafely()
                    return@collect
                }

                latestActiveBubbles = activeBubbles
                latestSetting = setting
                floatingWindowManager.updateSetting(setting)

                if (!setting.badgeDetectionEnabled) {
                    bubbleManager.clearAllBadges()
                }

                if (!setting.allBubblesEnabled) {
                    floatingWindowManager.closeWindow()
                    bubbleManager.removeAll()
                    updateNotification()
                    return@collect
                }

                bubbleManager.syncBubbles(activeBubbles, setting)
                updateNotification()
            }
        }
    }

    private fun handleBubbleTap(item: BubbleItem) {
        if (!PermissionManager.canDrawOverlays(this)) {
            stopServiceSafely()
            return
        }
        if (item.bubbleType == BubbleType.APP_SHORTCUT) {
            ExternalLauncher.openAppShortcut(
                context = this,
                packageName = item.packageName,
                fallbackUrl = item.url,
                allowHttp = latestSetting.allowHttpCustomUrl
            )
            return
        }

        // Toggle: mengetuk balon yang jendelanya sedang terbuka akan meminimalkan dan menghancurkan WebView
        if (floatingWindowManager.isWindowOpen && floatingWindowManager.currentBubbleId == item.id) {
            floatingWindowManager.minimizeWindow()
        } else {
            floatingWindowManager.openBubbleWindow(item, latestSetting)
        }
    }

    private fun handleBubbleLongPress(item: BubbleItem) {
        // Long press membuka halaman kelola balon di aplikasi utama agar pengguna bisa edit/urutkan/tutup
        val openIntent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP
            putExtra(MainActivity.EXTRA_OPEN_BUBBLE_LIST, true)
            putExtra(EXTRA_BUBBLE_ID, item.id)
        }
        try {
            startActivity(openIntent)
        } catch (e: RuntimeException) {
            AppLogger.w(tag, "Gagal membuka aplikasi utama dari long press balon", e)
        }
    }

    private fun evaluateBatteryPolicy(status: BatteryStatus) {
        val action = BatteryPolicyEvaluator.evaluate(
            batteryStatus = status,
            setting = latestSetting,
            hasActiveBubblesOrService = latestActiveBubbles.isNotEmpty() && latestSetting.allBubblesEnabled
        )
        if (action == BatteryAction.AUTO_DISABLE_BUBBLES) {
            AppLogger.i(tag, "Baterai mencapai ambang rendah dan mode nonaktif otomatis aktif")
            serviceScope.launch(Dispatchers.IO) {
                val app = application as GelembungApp
                app.container.settingsRepository.updateSettings { it.copy(allBubblesEnabled = false) }
            }
            stopServiceSafely()
        }
    }

    private fun updateNotification() {
        if (!isStartedInForeground) return
        try {
            val manager = getSystemService(NotificationManager::class.java)
            val notification = NotificationHelper.buildServiceNotification(
                context = this,
                activeBubbleCount = if (latestSetting.allBubblesEnabled) latestActiveBubbles.size else 0,
                isWebViewActive = webViewManager.hasActiveInstance
            )
            manager?.notify(NotificationHelper.NOTIFICATION_ID, notification)
        } catch (e: RuntimeException) {
            AppLogger.w(tag, "Gagal memperbarui notifikasi foreground service", e)
        }
    }

    private fun stopServiceSafely() {
        try {
            if (isStartedInForeground) {
                ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
                isStartedInForeground = false
            }
        } catch (e: RuntimeException) {
            AppLogger.w(tag, "Gagal melepas status foreground", e)
        }
        stopSelf()
    }

    companion object {
        const val ACTION_START_SERVICE = "com.gelembung.app.action.START_SERVICE"
        const val ACTION_STOP_SERVICE = "com.gelembung.app.action.STOP_SERVICE"
        const val ACTION_OPEN_BUBBLE = "com.gelembung.app.action.OPEN_BUBBLE"
        const val ACTION_CLEAR_CACHE = "com.gelembung.app.action.CLEAR_CACHE"
        const val ACTION_MEMORY_PRESSURE = "com.gelembung.app.action.MEMORY_PRESSURE"
        const val EXTRA_BUBBLE_ID = "extra_bubble_id"

        private val _isRunningFlow = MutableStateFlow(false)
        val isRunningFlow: StateFlow<Boolean> = _isRunningFlow.asStateFlow()

        private val _isWebViewActiveFlow = MutableStateFlow(false)
        val isWebViewActiveFlow: StateFlow<Boolean> = _isWebViewActiveFlow.asStateFlow()

        private val _batteryStatusFlow = MutableStateFlow(BatteryStatus())
        val batteryStatusFlow: StateFlow<BatteryStatus> = _batteryStatusFlow.asStateFlow()

        fun start(context: Context): Boolean {
            if (!PermissionManager.canDrawOverlays(context)) {
                return false
            }
            val intent = Intent(context, FloatingService::class.java).apply {
                action = ACTION_START_SERVICE
            }
            return try {
                ContextCompat.startForegroundService(context, intent)
                true
            } catch (e: RuntimeException) {
                AppLogger.e("FloatingService", "Gagal memulai ForegroundService", e)
                false
            }
        }

        fun stop(context: Context) {
            if (!_isRunningFlow.value) return
            val intent = Intent(context, FloatingService::class.java).apply {
                action = ACTION_STOP_SERVICE
            }
            try {
                context.startService(intent)
            } catch (e: RuntimeException) {
                AppLogger.w("FloatingService", "Fallback stopService digunakan", e)
                context.stopService(Intent(context, FloatingService::class.java))
            }
        }

        fun openBubble(context: Context, bubbleId: Long): Boolean {
            if (!PermissionManager.canDrawOverlays(context)) return false
            val intent = Intent(context, FloatingService::class.java).apply {
                action = ACTION_OPEN_BUBBLE
                putExtra(EXTRA_BUBBLE_ID, bubbleId)
            }
            return try {
                ContextCompat.startForegroundService(context, intent)
                true
            } catch (e: RuntimeException) {
                AppLogger.e("FloatingService", "Gagal mengirim aksi buka balon", e)
                false
            }
        }

        fun clearWebViewCache(context: Context) {
            if (!_isRunningFlow.value) return
            val intent = Intent(context, FloatingService::class.java).apply {
                action = ACTION_CLEAR_CACHE
            }
            try {
                context.startService(intent)
            } catch (e: RuntimeException) {
                AppLogger.w("FloatingService", "Gagal mengirim aksi hapus cache WebView", e)
            }
        }

        fun notifyMemoryPressure(context: Context, level: Int) {
            if (!_isRunningFlow.value) return
            val intent = Intent(context, FloatingService::class.java).apply {
                action = ACTION_MEMORY_PRESSURE
                putExtra("memory_level", level)
            }
            try {
                context.startService(intent)
            } catch (e: RuntimeException) {
                AppLogger.w("FloatingService", "Gagal mengirim sinyal tekanan memori", e)
            }
        }
    }
}
