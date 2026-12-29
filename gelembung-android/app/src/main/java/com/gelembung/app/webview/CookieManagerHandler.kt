package com.gelembung.app.webview

import android.webkit.CookieManager
import android.webkit.WebView
import com.gelembung.app.utils.AppLogger

/**
 * Mengelola cookie WebView agar sesi login tetap bertahan meskipun instance WebView
 * dihancurkan saat jendela ditutup atau diminimalkan.
 * Tidak menghapus seluruh cookie pengguna saat WebView ditutup.
 */
class CookieManagerHandler {

    private val tag = "CookieManagerHandler"

    fun configureFor(webView: WebView) {
        try {
            val cookieManager = CookieManager.getInstance()
            cookieManager.setAcceptCookie(true)
            cookieManager.setAcceptThirdPartyCookies(webView, true)
        } catch (e: Throwable) {
            AppLogger.w(tag, "Gagal mengonfigurasi CookieManager", e)
        }
    }

    fun flushCookies() {
        try {
            CookieManager.getInstance().flush()
        } catch (e: Throwable) {
            AppLogger.w(tag, "Gagal melakukan flush cookie", e)
        }
    }
}
