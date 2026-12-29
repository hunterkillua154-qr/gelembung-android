package com.gelembung.app.webview

import android.annotation.SuppressLint
import android.content.Context
import android.os.Build
import android.os.Message
import android.view.ViewGroup
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import androidx.webkit.WebSettingsCompat
import androidx.webkit.WebViewFeature
import com.gelembung.app.BuildConfig
import com.gelembung.app.utils.AppLogger
import com.gelembung.app.utils.UrlValidationResult
import com.gelembung.app.utils.UrlValidator
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/**
 * Mengelola tepat SATU instance WebView aktif secara lazy (dibuat saat jendela dibuka,
 * dihancurkan sepenuhnya saat ditutup/diminimalkan) untuk menjaga konsumsi RAM serendah mungkin.
 */
class WebViewManager(
    private val context: Context,
    private val cookieManagerHandler: CookieManagerHandler
) {
    private val tag = "WebViewManager"
    private val appContext = context.applicationContext

    private var activeWebView: WebView? = null
    private var activeClientHandler: WebViewClientHandler? = null
    private var activeListener: WebViewEventListener? = null
    private var currentUrl: String? = null

    private val _isWebViewActive = MutableStateFlow(false)
    val isWebViewActive: StateFlow<Boolean> = _isWebViewActive.asStateFlow()

    val hasActiveInstance: Boolean
        get() = activeWebView != null

    /**
     * Membuat instance WebView tunggal baru setelah memastikan instance sebelumnya benar-benar dihancurkan.
     */
    @SuppressLint("SetJavaScriptEnabled")
    fun createAndLoad(
        url: String,
        allowHttp: Boolean,
        listener: WebViewEventListener
    ): WebView? {
        // Pastikan tidak pernah ada dua WebView aktif bersamaan
        if (activeWebView != null) {
            destroyActiveWebView()
        }

        val validation = UrlValidator.validate(url, allowHttp = allowHttp)
        val safeUrl = when (validation) {
            is UrlValidationResult.Valid -> validation.normalizedUrl
            is UrlValidationResult.Invalid -> {
                listener.onPageError(WebLoadErrorType.GENERIC, url)
                return null
            }
        }

        return try {
            // Debugging WebView dinonaktifkan pada release build
            WebView.setWebContentsDebuggingEnabled(BuildConfig.ENABLE_DEBUG_LOGS)

            val webView = WebView(appContext)
            configureSecuritySettings(webView, allowHttp = allowHttp)
            cookieManagerHandler.configureFor(webView)

            val clientHandler = WebViewClientHandler(allowHttp = allowHttp, listener = listener)
            activeListener = listener
            activeClientHandler = clientHandler
            activeWebView = webView
            currentUrl = safeUrl
            _isWebViewActive.value = true

            webView.webViewClient = clientHandler
            webView.webChromeClient = object : WebChromeClient() {
                override fun onProgressChanged(view: WebView?, newProgress: Int) {
                    activeListener?.onPageProgressChanged(newProgress)
                    if (newProgress >= 100) {
                        activeListener?.onPageLoadingChanged(false)
                    }
                }

                override fun onReceivedTitle(view: WebView?, title: String?) {
                    activeListener?.onPageTitleChanged(title)
                }

                override fun onCreateWindow(
                    view: WebView?,
                    isDialog: Boolean,
                    isUserGesture: Boolean,
                    resultMsg: Message?
                ): Boolean {
                    // Tangani popup window baru secara aman: alihkan ke browser eksternal tanpa membuat WebView kedua
                    val hitTestResult = view?.hitTestResult
                    val targetUrl = hitTestResult?.extra
                    if (!targetUrl.isNullOrBlank()) {
                        activeListener?.onExternalSchemeRequested(targetUrl)
                    }
                    return false
                }
            }

            webView.loadUrl(safeUrl)
            webView
        } catch (e: Throwable) {
            AppLogger.e(tag, "Gagal membuat instance WebView", e)
            destroyActiveWebView()
            listener.onPageError(WebLoadErrorType.GENERIC, safeUrl)
            null
        }
    }

    fun reload() {
        val webView = activeWebView ?: return
        val fallbackUrl = currentUrl
        try {
            if (!webView.url.isNullOrBlank()) {
                webView.reload()
            } else if (!fallbackUrl.isNullOrBlank()) {
                webView.loadUrl(fallbackUrl)
            }
        } catch (e: Throwable) {
            AppLogger.w(tag, "Gagal memuat ulang halaman WebView", e)
        }
    }

    fun getCurrentUrl(): String? {
        return try {
            activeWebView?.url ?: currentUrl
        } catch (_: Throwable) {
            currentUrl
        }
    }

    fun clearCacheKeepCookies() {
        try {
            activeWebView?.clearCache(true)
        } catch (e: Throwable) {
            AppLogger.w(tag, "Gagal membersihkan cache WebView aktif", e)
        }
    }

    /**
     * Menghancurkan WebView dengan urutan aman untuk mencegah memory leak:
     * 1. Simpan/flush cookie (sesi login tetap terjaga)
     * 2. Hentikan proses loading & lepaskan listener
     * 3. Lepaskan dari parent ViewGroup
     * 4. Bersihkan riwayat sementara & panggil destroy()
     * 5. Kosongkan seluruh referensi
     */
    fun destroyActiveWebView() {
        val webView = activeWebView ?: return
        AppLogger.d(tag, "Menghancurkan instance WebView tunggal")

        // Flush cookie terlebih dahulu agar sesi login tetap tersimpan
        cookieManagerHandler.flushCookies()

        activeClientHandler?.detachListener()
        activeClientHandler = null
        activeListener = null
        activeWebView = null
        currentUrl = null
        _isWebViewActive.value = false

        try {
            webView.stopLoading()
            webView.onPause()
            webView.pauseTimers()
            webView.webChromeClient = null
            webView.webViewClient = android.webkit.WebViewClient()
            (webView.parent as? ViewGroup)?.removeView(webView)
            webView.removeAllViews()
            webView.destroy()
        } catch (e: Throwable) {
            AppLogger.w(tag, "Kesalahan saat membersihkan WebView", e)
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureSecuritySettings(webView: WebView, allowHttp: Boolean) {
        val settings = webView.settings
        // JavaScript diaktifkan agar layanan web modern (chat/sosial) dapat berfungsi
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.databaseEnabled = false

        // Nonaktifkan akses file dan content provider lokal demi keamanan
        settings.allowFileAccess = false
        settings.allowContentAccess = false
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.JELLY_BEAN) {
            @Suppress("DEPRECATION")
            settings.allowFileAccessFromFileURLs = false
            @Suppress("DEPRECATION")
            settings.allowUniversalAccessFromFileURLs = false
        }

        // Batasi mixed content (HTTP di dalam HTTPS) secara default
        settings.mixedContentMode = if (allowHttp) {
            WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
        } else {
            WebSettings.MIXED_CONTENT_NEVER_ALLOW
        }

        // Jangan mengizinkan popup otomatis membuka window kedua tanpa izin pengguna
        settings.javaScriptCanOpenWindowsAutomatically = false
        settings.setSupportMultipleWindows(true)
        settings.mediaPlaybackRequiresUserGesture = true
        settings.setGeolocationEnabled(false)

        // Pengaturan tampilan mobile ringan
        settings.useWideViewPort = true
        settings.loadWithOverviewMode = true
        settings.builtInZoomControls = false
        settings.displayZoomControls = false
        settings.cacheMode = WebSettings.LOAD_DEFAULT

        // Aktifkan Safe Browsing jika didukung perangkat
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
            WebViewFeature.isFeatureSupported(WebViewFeature.SAFE_BROWSING_ENABLE)
        ) {
            try {
                WebSettingsCompat.setSafeBrowsingEnabled(settings, true)
            } catch (e: Throwable) {
                AppLogger.w(tag, "Gagal mengaktifkan Safe Browsing WebView", e)
            }
        }

        // Pastikan timer WebView aktif kembali jika sebelumnya pernah dipanggil pauseTimers()
        webView.resumeTimers()
        webView.onResume()
    }
}
