package com.gelembung.app.overlay

import android.content.Context
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.text.TextUtils
import android.util.TypedValue
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.FrameLayout
import android.widget.ImageButton
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import androidx.core.content.ContextCompat
import com.gelembung.app.R
import com.gelembung.app.domain.model.AppSetting
import com.gelembung.app.domain.model.BubbleItem
import com.gelembung.app.domain.usecase.BubbleGeometryCalculator
import com.gelembung.app.domain.usecase.WindowRect
import com.gelembung.app.utils.AppLogger
import com.gelembung.app.utils.DeviceInfo
import com.gelembung.app.utils.ExternalLauncher
import com.gelembung.app.utils.PermissionManager
import com.gelembung.app.utils.UrlValidator
import com.gelembung.app.webview.WebLoadErrorType
import com.gelembung.app.webview.WebViewEventListener
import com.gelembung.app.webview.WebViewManager

/**
 * Mengelola satu jendela mengambang (floating window) dengan kontrol drag, resize,
 * minimize, close, reload, buka di browser eksternal, loading indicator, error state,
 * konfirmasi deep link, dan siklus hidup WebView tunggal yang ketat.
 */
class FloatingWindowManager(
    private val context: Context,
    private val webViewManager: WebViewManager,
    private val onWindowStateChanged: (activeBubbleId: Long?) -> Unit,
    private val onUnreadCountDetected: (bubbleId: Long, count: Int?) -> Unit
) {
    private val tag = "FloatingWindowManager"
    private val windowManager = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    private val unreadTitleRegex = Regex("^\\((\\d{1,3})\\)\\s+")

    private var rootView: LinearLayout? = null
    private var windowParams: WindowManager.LayoutParams? = null
    private var activeBubble: BubbleItem? = null
    private var currentSetting: AppSetting = AppSetting()
    private var lastWindowRect: WindowRect? = null
    private var lastOrientationIsLandscape: Boolean? = null
    private var pendingExternalUrl: String? = null

    private var webContainer: FrameLayout? = null
    private var progressBar: ProgressBar? = null
    private var errorPanel: LinearLayout? = null
    private var errorMessageView: TextView? = null
    private var deepLinkBanner: LinearLayout? = null
    private var titleView: TextView? = null

    val isWindowOpen: Boolean
        get() = rootView != null

    val currentBubbleId: Long?
        get() = activeBubble?.id

    fun openBubbleWindow(item: BubbleItem, setting: AppSetting) {
        if (!PermissionManager.canDrawOverlays(context)) {
            AppLogger.w(tag, "Tidak dapat membuka floating window: izin overlay belum diberikan")
            return
        }

        currentSetting = setting

        // Tutup jendela sebelumnya jika berbeda agar tidak pernah ada window/WebView duplikat
        if (rootView != null) {
            closeWindow()
        }

        activeBubble = item
        val screen = DeviceInfo.getScreenBounds(context)
        val isLandscape = (screen.widthPx - screen.insetLeftPx - screen.insetRightPx) >
            (screen.heightPx - screen.insetTopPx - screen.insetBottomPx)
        val savedRect = lastWindowRect
        val initialRect = if (savedRect != null && lastOrientationIsLandscape == isLandscape) {
            BubbleGeometryCalculator.clampWindowRect(
                savedRect, screen.widthPx, screen.heightPx,
                screen.insetLeftPx, screen.insetTopPx, screen.insetRightPx, screen.insetBottomPx,
                screen.density
            )
        } else {
            BubbleGeometryCalculator.calculateInitialWindowRect(
                screen.widthPx, screen.heightPx,
                screen.insetLeftPx, screen.insetTopPx, screen.insetRightPx, screen.insetBottomPx,
                screen.density
            )
        }
        lastWindowRect = initialRect
        lastOrientationIsLandscape = isLandscape

        val container = buildWindowLayout(item, screen.density)
        val params = createWindowParams(initialRect)

        try {
            windowManager.addView(container, params)
            rootView = container
            windowParams = params
            onWindowStateChanged(item.id)
            loadUrlIntoSingleWebView(item.url)
        } catch (e: WindowManager.BadTokenException) {
            AppLogger.e(tag, "BadTokenException saat membuka floating window", e)
            closeWindow()
        } catch (e: SecurityException) {
            AppLogger.e(tag, "Izin overlay dicabut saat membuka floating window", e)
            closeWindow()
        } catch (e: RuntimeException) {
            AppLogger.e(tag, "Gagal membuka floating window", e)
            closeWindow()
        }
    }

    fun updateSetting(setting: AppSetting) {
        currentSetting = setting
    }

    fun minimizeWindow() {
        // Sesuai aturan: saat diminimalkan, cookie disimpan lalu instance WebView dihancurkan
        closeWindow()
    }

    fun closeWindow() {
        webViewManager.destroyActiveWebView()

        val viewToRemove = rootView
        rootView = null
        windowParams = null
        activeBubble = null
        pendingExternalUrl = null
        webContainer = null
        progressBar = null
        errorPanel = null
        errorMessageView = null
        deepLinkBanner = null
        titleView = null

        if (viewToRemove != null) {
            try {
                windowManager.removeView(viewToRemove)
            } catch (e: IllegalArgumentException) {
                AppLogger.w(tag, "Floating window sudah dilepas sebelumnya", e)
            } catch (e: RuntimeException) {
                AppLogger.w(tag, "Gagal melepas floating window", e)
            }
        }
        onWindowStateChanged(null)
    }

    fun onConfigurationChanged() {
        val view = rootView ?: return
        val params = windowParams ?: return
        val screen = DeviceInfo.getScreenBounds(context)
        val isLandscape = (screen.widthPx - screen.insetLeftPx - screen.insetRightPx) >
            (screen.heightPx - screen.insetTopPx - screen.insetBottomPx)
        val adjusted = if (lastOrientationIsLandscape != null && lastOrientationIsLandscape != isLandscape) {
            BubbleGeometryCalculator.calculateInitialWindowRect(
                screen.widthPx, screen.heightPx,
                screen.insetLeftPx, screen.insetTopPx, screen.insetRightPx, screen.insetBottomPx,
                screen.density
            )
        } else {
            BubbleGeometryCalculator.clampWindowRect(
                WindowRect(params.x, params.y, params.width, params.height),
                screen.widthPx, screen.heightPx,
                screen.insetLeftPx, screen.insetTopPx, screen.insetRightPx, screen.insetBottomPx,
                screen.density
            )
        }
        params.x = adjusted.x
        params.y = adjusted.y
        params.width = adjusted.width
        params.height = adjusted.height
        lastWindowRect = adjusted
        lastOrientationIsLandscape = isLandscape
        safeUpdateLayout(view, params)
    }

    private fun loadUrlIntoSingleWebView(url: String) {
        val hostContainer = webContainer ?: return
        errorPanel?.visibility = View.GONE
        deepLinkBanner?.visibility = View.GONE
        progressBar?.visibility = View.VISIBLE
        progressBar?.progress = 15

        hostContainer.removeAllViews()
        val bubbleId = activeBubble?.id ?: return

        val webView = webViewManager.createAndLoad(
            url = url,
            allowHttp = currentSetting.allowHttpCustomUrl,
            listener = object : WebViewEventListener {
                override fun onPageLoadingChanged(isLoading: Boolean) {
                    progressBar?.visibility = if (isLoading) View.VISIBLE else View.GONE
                }

                override fun onPageProgressChanged(progress: Int) {
                    progressBar?.progress = progress.coerceIn(0, 100)
                }

                override fun onPageTitleChanged(title: String?) {
                    if (currentSetting.badgeDetectionEnabled && !title.isNullOrBlank()) {
                        val match = unreadTitleRegex.find(title.trim())
                        val count = match?.groupValues?.getOrNull(1)?.toIntOrNull()
                        onUnreadCountDetected(bubbleId, count)
                    }
                    val displayTitle = activeBubble?.name ?: title ?: context.getString(R.string.app_name)
                    titleView?.text = displayTitle
                }

                override fun onPageUrlChanged(url: String) {
                    // Tetap perbarui tanpa mencatat query sensitif ke log
                }

                override fun onPageError(errorType: WebLoadErrorType, url: String?) {
                    showErrorState(errorType)
                }

                override fun onExternalSchemeRequested(rawUrl: String) {
                    pendingExternalUrl = rawUrl
                    deepLinkBanner?.visibility = View.VISIBLE
                }

                override fun onRendererCrashed() {
                    webViewManager.destroyActiveWebView()
                    webContainer?.removeAllViews()
                    showErrorState(WebLoadErrorType.RENDERER_CRASH)
                }
            }
        )

        if (webView != null) {
            hostContainer.addView(
                webView,
                FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.MATCH_PARENT,
                    FrameLayout.LayoutParams.MATCH_PARENT
                )
            )
        }
    }

    private fun showErrorState(errorType: WebLoadErrorType) {
        val msgRes = when (errorType) {
            WebLoadErrorType.NETWORK -> R.string.window_error_network
            WebLoadErrorType.SSL -> R.string.window_error_ssl
            WebLoadErrorType.HTTP_BLOCKED -> R.string.window_error_blocked
            WebLoadErrorType.RENDERER_CRASH -> R.string.window_error_crash
            WebLoadErrorType.GENERIC -> R.string.window_error_generic
        }
        errorMessageView?.setText(msgRes)
        errorPanel?.visibility = View.VISIBLE
        progressBar?.visibility = View.GONE
    }

    private fun buildWindowLayout(item: BubbleItem, density: Float): LinearLayout {
        val greenPrimary = ContextCompat.getColor(context, R.color.gelembung_green_primary)
        val surfaceColor = Color.WHITE
        val textColor = ContextCompat.getColor(context, R.color.gelembung_text_dark)
        val borderColor = ContextCompat.getColor(context, R.color.gelembung_green_container)

        val root = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            background = GradientDrawable().apply {
                setColor(surfaceColor)
                cornerRadius = 14f * density
                setStroke((1.5f * density).toInt().coerceAtLeast(1), borderColor)
            }
            clipToOutline = true
        }

        // Header bar (area drag + aksi jendela)
        val header = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setBackgroundColor(greenPrimary)
            setPadding((8 * density).toInt(), (4 * density).toInt(), (4 * density).toInt(), (4 * density).toInt())
        }

        val dragIcon = ImageView(context).apply {
            setImageResource(R.drawable.ic_drag)
            setColorFilter(Color.WHITE)
            contentDescription = context.getString(R.string.window_drag_handle)
            setPadding((2 * density).toInt(), (2 * density).toInt(), (6 * density).toInt(), (2 * density).toInt())
        }
        header.addView(dragIcon, LinearLayout.LayoutParams((28 * density).toInt(), (28 * density).toInt()))

        val tvTitle = TextView(context).apply {
            text = "${item.name} • ${UrlValidator.extractHostForDisplay(item.url)}"
            setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)
            setTypeface(typeface, Typeface.BOLD)
            maxLines = 1
            ellipsize = TextUtils.TruncateAt.END
        }
        titleView = tvTitle
        header.addView(
            tvTitle,
            LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        )

        val btnReload = createHeaderButton(R.drawable.ic_reload, R.string.window_reload, density) {
            errorPanel?.visibility = View.GONE
            if (webViewManager.hasActiveInstance) {
                progressBar?.visibility = View.VISIBLE
                webViewManager.reload()
            } else {
                loadUrlIntoSingleWebView(activeBubble?.url ?: item.url)
            }
        }
        val btnExternal = createHeaderButton(R.drawable.ic_open_external, R.string.window_external, density) {
            val targetUrl = webViewManager.getCurrentUrl() ?: activeBubble?.url ?: item.url
            ExternalLauncher.openUrlInExternalBrowser(context, targetUrl, currentSetting.allowHttpCustomUrl)
        }
        val btnMinimize = createHeaderButton(R.drawable.ic_minimize, R.string.window_minimize, density) {
            minimizeWindow()
        }
        val btnClose = createHeaderButton(R.drawable.ic_close, R.string.window_close, density) {
            closeWindow()
        }

        header.addView(btnReload)
        header.addView(btnExternal)
        header.addView(btnMinimize)
        header.addView(btnClose)
        attachWindowDragListener(header)
        root.addView(
            header,
            LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, (42 * density).toInt())
        )

        // Indikator loading tipis
        val bar = ProgressBar(context, null, android.R.attr.progressBarStyleHorizontal).apply {
            isIndeterminate = false
            max = 100
            progressTintList = ColorStateList.valueOf(greenPrimary)
            visibility = View.VISIBLE
        }
        progressBar = bar
        root.addView(
            bar,
            LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, (3 * density).toInt().coerceAtLeast(3))
        )

        // Banner konfirmasi deep link / buka di aplikasi eksternal
        val dlBanner = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setBackgroundColor(borderColor)
            setPadding((10 * density).toInt(), (6 * density).toInt(), (6 * density).toInt(), (6 * density).toInt())
            visibility = View.GONE
        }
        val dlText = TextView(context).apply {
            setText(R.string.window_deep_link_prompt)
            setTextColor(textColor)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f)
        }
        val dlOpenBtn = Button(context).apply {
            setText(R.string.window_open_app)
            textSize = 11f
            setOnClickListener {
                val raw = pendingExternalUrl
                pendingExternalUrl = null
                dlBanner.visibility = View.GONE
                if (!raw.isNullOrBlank()) {
                    try {
                        val intent = android.content.Intent(
                            android.content.Intent.ACTION_VIEW,
                            android.net.Uri.parse(raw)
                        ).addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK)
                        context.startActivity(intent)
                    } catch (e: Exception) {
                        AppLogger.w(this@FloatingWindowManager.tag, "Gagal membuka deep link eksternal", e)
                        ExternalLauncher.openUrlInExternalBrowser(
                            context,
                            activeBubble?.url ?: item.url,
                            currentSetting.allowHttpCustomUrl
                        )
                    }
                }
            }
        }
        val dlStayBtn = Button(context).apply {
            setText(R.string.window_stay)
            textSize = 11f
            setOnClickListener {
                pendingExternalUrl = null
                dlBanner.visibility = View.GONE
            }
        }
        dlBanner.addView(dlText, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        dlBanner.addView(dlStayBtn)
        dlBanner.addView(dlOpenBtn)
        deepLinkBanner = dlBanner
        root.addView(
            dlBanner,
            LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT)
        )

        // Area konten (WebView tunggal + panel error overlay)
        val contentFrame = FrameLayout(context)
        val hostWeb = FrameLayout(context)
        webContainer = hostWeb
        contentFrame.addView(
            hostWeb,
            FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT)
        )

        val errPanel = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(surfaceColor)
            setPadding((20 * density).toInt(), (20 * density).toInt(), (20 * density).toInt(), (20 * density).toInt())
            visibility = View.GONE
        }
        val errIcon = ImageView(context).apply {
            setImageResource(R.drawable.ic_warning)
            setColorFilter(ContextCompat.getColor(context, R.color.gelembung_error))
        }
        val errMsg = TextView(context).apply {
            setText(R.string.window_error_generic)
            setTextColor(textColor)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)
            gravity = Gravity.CENTER
            setPadding(0, (10 * density).toInt(), 0, (14 * density).toInt())
        }
        errorMessageView = errMsg

        val btnRow = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
        }
        val retryBtn = Button(context).apply {
            setText(R.string.window_retry)
            setOnClickListener { loadUrlIntoSingleWebView(activeBubble?.url ?: item.url) }
        }
        val extBtn = Button(context).apply {
            setText(R.string.window_external)
            setOnClickListener {
                ExternalLauncher.openUrlInExternalBrowser(
                    context,
                    activeBubble?.url ?: item.url,
                    currentSetting.allowHttpCustomUrl
                )
            }
        }
        btnRow.addView(retryBtn)
        btnRow.addView(extBtn)
        errPanel.addView(errIcon, LinearLayout.LayoutParams((36 * density).toInt(), (36 * density).toInt()))
        errPanel.addView(errMsg)
        errPanel.addView(btnRow)
        errorPanel = errPanel

        contentFrame.addView(
            errPanel,
            FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT)
        )
        root.addView(
            contentFrame,
            LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f)
        )

        // Footer kecil dengan pegangan resize di kanan bawah
        val footer = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL or Gravity.END
            setBackgroundColor(borderColor)
            setPadding((8 * density).toInt(), 0, (2 * density).toInt(), 0)
        }
        val resizeHint = TextView(context).apply {
            text = context.getString(R.string.window_resize_handle)
            setTextColor(textColor)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 10f)
        }
        val resizeHandle = ImageView(context).apply {
            setImageResource(R.drawable.ic_resize)
            setColorFilter(greenPrimary)
            contentDescription = context.getString(R.string.window_resize_handle)
            setPadding((4 * density).toInt(), (4 * density).toInt(), (4 * density).toInt(), (4 * density).toInt())
        }
        attachResizeListener(resizeHandle)
        footer.addView(resizeHint, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        footer.addView(resizeHandle, LinearLayout.LayoutParams((28 * density).toInt(), (24 * density).toInt()))
        root.addView(
            footer,
            LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, (24 * density).toInt())
        )

        return root
    }

    private fun createHeaderButton(
        iconRes: Int,
        descRes: Int,
        density: Float,
        onClick: () -> Unit
    ): ImageButton {
        val sizePx = (34 * density).toInt()
        return ImageButton(context).apply {
            setImageResource(iconRes)
            setColorFilter(Color.WHITE)
            setBackgroundColor(Color.TRANSPARENT)
            scaleType = ImageView.ScaleType.CENTER_INSIDE
            contentDescription = context.getString(descRes)
            layoutParams = LinearLayout.LayoutParams(sizePx, sizePx)
            setOnClickListener { onClick() }
        }
    }

    private fun attachWindowDragListener(dragHandle: View) {
        var startX = 0
        var startY = 0
        var touchX = 0f
        var touchY = 0f

        dragHandle.setOnTouchListener { _, event ->
            val view = rootView ?: return@setOnTouchListener false
            val params = windowParams ?: return@setOnTouchListener false

            when (event.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    startX = params.x
                    startY = params.y
                    touchX = event.rawX
                    touchY = event.rawY
                    true
                }
                MotionEvent.ACTION_MOVE -> {
                    val screen = DeviceInfo.getScreenBounds(context)
                    val dx = (event.rawX - touchX).toInt()
                    val dy = (event.rawY - touchY).toInt()
                    val clamped = BubbleGeometryCalculator.clampWindowRect(
                        WindowRect(startX + dx, startY + dy, params.width, params.height),
                        screen.widthPx, screen.heightPx,
                        screen.insetLeftPx, screen.insetTopPx, screen.insetRightPx, screen.insetBottomPx,
                        screen.density
                    )
                    params.x = clamped.x
                    params.y = clamped.y
                    lastWindowRect = clamped
                    safeUpdateLayout(view, params)
                    true
                }
                else -> false
            }
        }
    }

    private fun attachResizeListener(resizeHandle: View) {
        var startW = 0
        var startH = 0
        var touchX = 0f
        var touchY = 0f

        resizeHandle.setOnTouchListener { _, event ->
            val view = rootView ?: return@setOnTouchListener false
            val params = windowParams ?: return@setOnTouchListener false

            when (event.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    startW = params.width
                    startH = params.height
                    touchX = event.rawX
                    touchY = event.rawY
                    true
                }
                MotionEvent.ACTION_MOVE -> {
                    val screen = DeviceInfo.getScreenBounds(context)
                    val dx = (event.rawX - touchX).toInt()
                    val dy = (event.rawY - touchY).toInt()
                    val clamped = BubbleGeometryCalculator.clampWindowRect(
                        WindowRect(params.x, params.y, startW + dx, startH + dy),
                        screen.widthPx, screen.heightPx,
                        screen.insetLeftPx, screen.insetTopPx, screen.insetRightPx, screen.insetBottomPx,
                        screen.density
                    )
                    params.x = clamped.x
                    params.y = clamped.y
                    params.width = clamped.width
                    params.height = clamped.height
                    lastWindowRect = clamped
                    safeUpdateLayout(view, params)
                    true
                }
                else -> false
            }
        }
    }

    private fun safeUpdateLayout(view: View, params: WindowManager.LayoutParams) {
        try {
            if (view.isAttachedToWindow) {
                windowManager.updateViewLayout(view, params)
            }
        } catch (e: IllegalArgumentException) {
            AppLogger.w(tag, "Window belum/sudah tidak terpasang saat update layout", e)
        } catch (e: RuntimeException) {
            AppLogger.w(tag, "Gagal memperbarui ukuran/posisi floating window", e)
        }
    }

    private fun createWindowParams(rect: WindowRect): WindowManager.LayoutParams {
        val windowType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        } else {
            @Suppress("DEPRECATION")
            WindowManager.LayoutParams.TYPE_PHONE
        }

        // Tanpa FLAG_NOT_FOCUSABLE agar keyboard virtual dapat muncul saat pengguna mengetik pesan
        return WindowManager.LayoutParams(
            rect.width,
            rect.height,
            windowType,
            WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            x = rect.x
            y = rect.y
            softInputMode = WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE
        }
    }
}
