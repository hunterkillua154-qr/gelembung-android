package com.gelembung.app.webview

import android.graphics.Bitmap
import android.net.http.SslError
import android.os.Build
import android.webkit.RenderProcessGoneDetail
import android.webkit.SslErrorHandler
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import com.gelembung.app.utils.AppLogger
import com.gelembung.app.utils.UrlValidator

enum class WebLoadErrorType {
    NETWORK,
    SSL,
    HTTP_BLOCKED,
    RENDERER_CRASH,
    GENERIC
}

interface WebViewEventListener {
    fun onPageLoadingChanged(isLoading: Boolean)
    fun onPageProgressChanged(progress: Int)
    fun onPageTitleChanged(title: String?)
    fun onPageUrlChanged(url: String)
    fun onPageError(errorType: WebLoadErrorType, url: String?)
    fun onExternalSchemeRequested(rawUrl: String)
    fun onRendererCrashed()
}

/**
 * WebViewClient aman yang:
 * - Memvalidasi setiap navigasi/redirect (memblokir skema berbahaya & file lokal)
 * - Tidak pernah mengabaikan error SSL
 * - Menangani deep link secara aman melalui konfirmasi pengguna
 * - Menangani HTTP block (403/429) & WebView renderer crash (API 26+)
 */
class WebViewClientHandler(
    private val allowHttp: Boolean,
    private val listener: WebViewEventListener?
) : WebViewClient() {

    private val tag = "WebViewClientHandler"
    private var currentListener: WebViewEventListener? = listener

    fun detachListener() {
        currentListener = null
    }

    override fun shouldOverrideUrlLoading(
        view: WebView?,
        request: WebResourceRequest?
    ): Boolean {
        val uri = request?.url ?: return true
        val urlString = uri.toString()
        val scheme = UrlValidator.extractScheme(urlString)

        // Skema non-web (intent, tel, mailto, app deep link) -> minta konfirmasi pengguna
        if (scheme != null && scheme != "https" && scheme != "http") {
            return if (scheme in setOf("javascript", "file", "content", "data", "about", "blob", "vbscript")) {
                AppLogger.w(tag, "Navigasi skema berbahaya diblokir")
                true
            } else {
                currentListener?.onExternalSchemeRequested(urlString)
                true
            }
        }

        if (!UrlValidator.isAllowedNavigationUrl(urlString, allowHttp = allowHttp)) {
            AppLogger.w(tag, "Navigasi URL tidak valid atau tidak diizinkan diblokir")
            currentListener?.onPageError(WebLoadErrorType.GENERIC, urlString)
            return true
        }
        return false
    }

    override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
        super.onPageStarted(view, url, favicon)
        currentListener?.onPageLoadingChanged(true)
        if (!url.isNullOrBlank()) {
            currentListener?.onPageUrlChanged(url)
        }
    }

    override fun onPageFinished(view: WebView?, url: String?) {
        super.onPageFinished(view, url)
        currentListener?.onPageLoadingChanged(false)
        if (!url.isNullOrBlank()) {
            currentListener?.onPageUrlChanged(url)
        }
    }

    override fun onReceivedError(
        view: WebView?,
        request: WebResourceRequest?,
        error: WebResourceError?
    ) {
        super.onReceivedError(view, request, error)
        if (request?.isForMainFrame == true) {
            val code = error?.errorCode ?: ERROR_UNKNOWN
            val errorType = when (code) {
                ERROR_HOST_LOOKUP,
                ERROR_CONNECT,
                ERROR_TIMEOUT,
                ERROR_IO -> WebLoadErrorType.NETWORK
                ERROR_UNSAFE_RESOURCE -> WebLoadErrorType.HTTP_BLOCKED
                else -> WebLoadErrorType.GENERIC
            }
            AppLogger.w(tag, "WebView error frame utama (code=$code)")
            currentListener?.onPageLoadingChanged(false)
            currentListener?.onPageError(errorType, request.url?.toString())
        }
    }

    override fun onReceivedHttpError(
        view: WebView?,
        request: WebResourceRequest?,
        errorResponse: WebResourceResponse?
    ) {
        super.onReceivedHttpError(view, request, errorResponse)
        if (request?.isForMainFrame == true) {
            val statusCode = errorResponse?.statusCode ?: 0
            if (statusCode == 403 || statusCode == 429 || statusCode == 451) {
                AppLogger.w(tag, "Situs mengembalikan status HTTP pembatasan: $statusCode")
                currentListener?.onPageLoadingChanged(false)
                currentListener?.onPageError(WebLoadErrorType.HTTP_BLOCKED, request.url?.toString())
            }
        }
    }

    override fun onReceivedSslError(
        view: WebView?,
        handler: SslErrorHandler?,
        error: SslError?
    ) {
        // Wajib: JANGAN PERNAH memanggil handler.proceed() untuk error SSL
        AppLogger.w(tag, "Error sertifikat SSL diterima; koneksi dibatalkan")
        handler?.cancel()
        currentListener?.onPageLoadingChanged(false)
        currentListener?.onPageError(WebLoadErrorType.SSL, error?.url)
    }

    override fun onRenderProcessGone(
        view: WebView?,
        detail: RenderProcessGoneDetail?
    ): Boolean {
        val didCrash = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            detail?.didCrash() == true
        } else {
            true
        }
        AppLogger.e(tag, "Proses renderer WebView berhenti (didCrash=$didCrash)")
        currentListener?.onRendererCrashed()
        // Kembalikan true agar proses aplikasi utama tidak ikut crash
        return true
    }
}
