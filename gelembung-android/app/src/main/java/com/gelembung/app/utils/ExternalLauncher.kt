package com.gelembung.app.utils

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.Toast
import com.gelembung.app.R

/**
 * Helper aman untuk membuka browser eksternal atau aplikasi asli sebagai pintasan.
 */
object ExternalLauncher {

    private const val TAG = "ExternalLauncher"

    fun openUrlInExternalBrowser(context: Context, rawUrl: String, allowHttp: Boolean = false): Boolean {
        val validation = UrlValidator.validate(rawUrl, allowHttp = allowHttp)
        val safeUrl = when (validation) {
            is UrlValidationResult.Valid -> validation.normalizedUrl
            is UrlValidationResult.Invalid -> {
                showToast(context, R.string.url_error_scheme_blocked)
                return false
            }
        }
        return try {
            val intent = Intent(Intent.ACTION_VIEW, Uri.parse(safeUrl)).apply {
                addCategory(Intent.CATEGORY_BROWSABLE)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
            true
        } catch (e: ActivityNotFoundException) {
            AppLogger.w(TAG, "Tidak ada aplikasi browser untuk membuka tautan", e)
            showToast(context, R.string.window_external_failed)
            false
        } catch (e: Exception) {
            AppLogger.e(TAG, "Gagal membuka tautan di browser eksternal", e)
            showToast(context, R.string.window_external_failed)
            false
        }
    }

    fun openAppShortcut(
        context: Context,
        packageName: String?,
        fallbackUrl: String,
        allowHttp: Boolean = false
    ): Boolean {
        if (!packageName.isNullOrBlank()) {
            val launchIntent = try {
                context.packageManager.getLaunchIntentForPackage(packageName)
            } catch (e: Exception) {
                AppLogger.w(TAG, "Gagal mencari aplikasi pintasan", e)
                null
            }
            if (launchIntent != null) {
                return try {
                    launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    context.startActivity(launchIntent)
                    true
                } catch (e: Exception) {
                    AppLogger.w(TAG, "Gagal meluncurkan aplikasi pintasan", e)
                    false
                }
            }
        }
        showToast(context, R.string.window_app_not_installed)
        return if (fallbackUrl.isNotBlank()) {
            openUrlInExternalBrowser(context, fallbackUrl, allowHttp = allowHttp)
        } else {
            false
        }
    }

    private fun showToast(context: Context, resId: Int) {
        try {
            Toast.makeText(context.applicationContext, resId, Toast.LENGTH_SHORT).show()
        } catch (e: RuntimeException) {
            AppLogger.w(TAG, "Gagal menampilkan Toast", e)
        }
    }
}
