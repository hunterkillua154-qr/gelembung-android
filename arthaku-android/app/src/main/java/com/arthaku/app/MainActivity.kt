package com.arthaku.app

import android.content.Intent
import android.os.Bundle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.getValue
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.fragment.app.FragmentActivity
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.arthaku.app.ui.navigation.ArthakuNavHost
import com.arthaku.app.ui.theme.ArthakuTheme
import com.arthaku.app.ui.viewmodel.ArthakuAppViewModel

class MainActivity : FragmentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen()
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        val app = application as ArthakuApplication

        setContent {
            val appViewModel: ArthakuAppViewModel = viewModel(
                factory = ArthakuAppViewModel.Factory(application, app.repository)
            )
            val uiState by appViewModel.uiState.collectAsStateWithLifecycle()

            ArthakuTheme(darkTheme = uiState.settings.isDarkTheme) {
                ArthakuNavHost(
                    viewModel = appViewModel,
                    onDatabaseRestored = {
                        val restartIntent = Intent(this, MainActivity::class.java).apply {
                            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK)
                        }
                        startActivity(restartIntent)
                        finish()
                    }
                )
            }
        }
    }
}
