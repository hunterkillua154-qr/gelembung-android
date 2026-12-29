package com.gelembung.app.utils

import android.util.Log
import com.gelembung.app.BuildConfig

/**
 * Wrapper logging ringan yang otomatis menonaktifkan log debug/verbose/info pada release build.
 * Tidak boleh menerima data sensitif pengguna (URL query rahasia, cookie, token, atau kredensial).
 */
object AppLogger {
    private const val DEFAULT_TAG = "Gelembung"

    fun d(tag: String = DEFAULT_TAG, message: String) {
        if (BuildConfig.ENABLE_DEBUG_LOGS) {
            Log.d(tag, message)
        }
    }

    fun i(tag: String = DEFAULT_TAG, message: String) {
        if (BuildConfig.ENABLE_DEBUG_LOGS) {
            Log.i(tag, message)
        }
    }

    fun w(tag: String = DEFAULT_TAG, message: String, throwable: Throwable? = null) {
        if (BuildConfig.ENABLE_DEBUG_LOGS) {
            if (throwable != null) {
                Log.w(tag, message, throwable)
            } else {
                Log.w(tag, message)
            }
        }
    }

    fun e(tag: String = DEFAULT_TAG, message: String, throwable: Throwable? = null) {
        if (throwable != null) {
            Log.e(tag, message, throwable)
        } else {
            Log.e(tag, message)
        }
    }
}
