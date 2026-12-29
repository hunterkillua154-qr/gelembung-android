package com.gelembung.app.di

import android.content.Context
import com.gelembung.app.data.database.GelembungDatabase
import com.gelembung.app.data.repository.BubbleRepository
import com.gelembung.app.data.repository.SettingsRepository
import com.gelembung.app.webview.CookieManagerHandler

/**
 * Container dependency injection sederhana dan sangat ringan (tanpa framework DI berat).
 */
class AppContainer(context: Context) {
    private val appContext = context.applicationContext

    val database: GelembungDatabase by lazy {
        GelembungDatabase.getInstance(appContext)
    }

    val bubbleRepository: BubbleRepository by lazy {
        BubbleRepository(database.bubbleDao())
    }

    val settingsRepository: SettingsRepository by lazy {
        SettingsRepository(database.appSettingDao())
    }

    val cookieManagerHandler: CookieManagerHandler by lazy {
        CookieManagerHandler()
    }
}
