package com.gelembung.app.utils

import java.net.URI
import java.net.URISyntaxException
import java.util.Locale

sealed interface UrlValidationResult {
    data class Valid(
        val normalizedUrl: String,
        val isHttpWarning: Boolean = false
    ) : UrlValidationResult

    data class Invalid(val error: UrlValidationError) : UrlValidationResult
}

enum class UrlValidationError {
    EMPTY,
    INVALID_FORMAT,
    SCHEME_BLOCKED,
    HTTP_DISABLED,
    LOCAL_HOST_BLOCKED
}

/**
 * Validator URL ketat untuk mencegah skema berbahaya (javascript, file, content, data, intent)
 * serta membatasi akses ke alamat lokal/loopback sebagai URL balon.
 */
object UrlValidator {

    private val BLOCKED_SCHEMES = setOf(
        "javascript",
        "file",
        "content",
        "data",
        "intent",
        "about",
        "blob",
        "vbscript",
        "market",
        "tel",
        "sms",
        "mailto",
        "geo"
    )

    private val ALLOWED_WEB_SCHEMES = setOf("https", "http")

    fun validate(rawInput: String, allowHttp: Boolean = false): UrlValidationResult {
        val trimmed = rawInput.trim()
        if (trimmed.isEmpty()) {
            return UrlValidationResult.Invalid(UrlValidationError.EMPTY)
        }

        // Tolak karakter kontrol atau spasi mentah di dalam URL
        if (trimmed.any { it.code < 0x20 || it.code == 0x7F || it.isWhitespace() }) {
            return UrlValidationResult.Invalid(UrlValidationError.INVALID_FORMAT)
        }

        // Cek apakah input memiliki skema eksplisit
        val schemeSeparator = trimmed.indexOf("://")
        val colonIndex = trimmed.indexOf(':')
        val candidate = when {
            colonIndex > 0 && (schemeSeparator == -1 || colonIndex < schemeSeparator) -> {
                val potentialScheme = trimmed.substring(0, colonIndex).lowercase(Locale.ROOT)
                if (potentialScheme in BLOCKED_SCHEMES) {
                    return UrlValidationResult.Invalid(UrlValidationError.SCHEME_BLOCKED)
                }
                // Tangani format seperti "javascript:..." atau skema lain tanpa "//"
                if (potentialScheme !in ALLOWED_WEB_SCHEMES && potentialScheme.all { it.isLetterOrDigit() || it == '+' || it == '-' || it == '.' }) {
                    // Cegah kebingungan host:port (misal "example.com:8080")
                    val afterColon = trimmed.substring(colonIndex + 1)
                    if (afterColon.startsWith("/") || afterColon.none { it.isDigit() } || !potentialScheme.contains('.')) {
                        return UrlValidationResult.Invalid(UrlValidationError.SCHEME_BLOCKED)
                    }
                }
                if (potentialScheme.contains('.')) {
                    "https://$trimmed"
                } else {
                    trimmed
                }
            }
            schemeSeparator == -1 -> "https://$trimmed"
            else -> trimmed
        }

        val uri = try {
            URI(candidate)
        } catch (_: URISyntaxException) {
            return UrlValidationResult.Invalid(UrlValidationError.INVALID_FORMAT)
        }

        val scheme = uri.scheme?.lowercase(Locale.ROOT)
            ?: return UrlValidationResult.Invalid(UrlValidationError.INVALID_FORMAT)

        if (scheme in BLOCKED_SCHEMES || scheme !in ALLOWED_WEB_SCHEMES) {
            return UrlValidationResult.Invalid(UrlValidationError.SCHEME_BLOCKED)
        }

        if (scheme == "http" && !allowHttp) {
            return UrlValidationResult.Invalid(UrlValidationError.HTTP_DISABLED)
        }

        val host = uri.host?.lowercase(Locale.ROOT)
            ?: return UrlValidationResult.Invalid(UrlValidationError.INVALID_FORMAT)

        if (host.isBlank() || !isValidHostFormat(host)) {
            return UrlValidationResult.Invalid(UrlValidationError.INVALID_FORMAT)
        }

        if (isLocalOrPrivateHost(host)) {
            return UrlValidationResult.Invalid(UrlValidationError.LOCAL_HOST_BLOCKED)
        }

        // Jangan mengizinkan kredensial tertanam (user:pass@host)
        if (!uri.userInfo.isNullOrEmpty()) {
            return UrlValidationResult.Invalid(UrlValidationError.INVALID_FORMAT)
        }

        val portPart = if (uri.port != -1 && uri.port != 80 && uri.port != 443) {
            ":${uri.port}"
        } else {
            ""
        }
        val pathPart = uri.rawPath.orEmpty()
        val queryPart = uri.rawQuery?.let { "?$it" }.orEmpty()
        val fragmentPart = uri.rawFragment?.let { "#$it" }.orEmpty()
        val normalized = "$scheme://$host$portPart$pathPart$queryPart$fragmentPart"

        return UrlValidationResult.Valid(
            normalizedUrl = normalized,
            isHttpWarning = scheme == "http"
        )
    }

    /**
     * Memeriksa apakah URL tujuan navigasi WebView aman untuk dimuat secara internal.
     */
    fun isAllowedNavigationUrl(rawUrl: String, allowHttp: Boolean = false): Boolean {
        return validate(rawUrl, allowHttp = allowHttp) is UrlValidationResult.Valid
    }

    /**
     * Mengembalikan skema URL dalam huruf kecil, atau null bila tidak ada.
     */
    fun extractScheme(rawUrl: String): String? {
        return try {
            URI(rawUrl.trim()).scheme?.lowercase(Locale.ROOT)
        } catch (_: URISyntaxException) {
            null
        }
    }

    /**
     * Mengekstrak domain untuk tampilan UI aman tanpa query/path sensitif.
     */
    fun extractHostForDisplay(rawUrl: String): String {
        return try {
            URI(rawUrl.trim()).host?.lowercase(Locale.ROOT) ?: rawUrl.take(32)
        } catch (_: URISyntaxException) {
            rawUrl.take(32)
        }
    }

    private fun isValidHostFormat(host: String): Boolean {
        if (host.startsWith('.') || host.endsWith('.') || host.contains("..")) {
            return false
        }
        if (!host.contains('.')) {
            return false
        }
        return host.all { it.isLetterOrDigit() || it == '.' || it == '-' }
    }

    private fun isLocalOrPrivateHost(host: String): Boolean {
        if (host == "localhost" ||
            host.endsWith(".localhost") ||
            host.endsWith(".local") ||
            host == "0.0.0.0" ||
            host == "::1" ||
            host == "[::1]"
        ) {
            return true
        }
        val parts = host.split('.')
        if (parts.size == 4 && parts.all { it.toIntOrNull() in 0..255 }) {
            val a = parts[0].toInt()
            val b = parts[1].toInt()
            if (a == 127 || a == 10 || a == 0) return true
            if (a == 192 && b == 168) return true
            if (a == 172 && b in 16..31) return true
            if (a == 169 && b == 254) return true
        }
        return false
    }
}
