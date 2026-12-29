package id.agenda.app

import android.Manifest
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.core.content.ContextCompat
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.lifecycleScope
import id.agenda.app.core.AppSessionState
import id.agenda.app.ui.AppViewModel
import id.agenda.app.ui.navigation.AgendaNavHost
import id.agenda.app.ui.screens.splash.AgendaSplashScreen
import id.agenda.app.ui.theme.AgendaTheme
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {

    private val notificationPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { _ ->
        // Izin notifikasi opsional; alarm tetap aman tanpa crash bila ditolak.
    }

    private val appViewModel: AppViewModel by viewModels {
        val container = (application as AgendaApplication).container
        AppViewModel.Factory(
            settingRepository = container.settingRepository,
            subjectRepository = container.subjectRepository
        )
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        requestNotificationPermissionIfNeeded()

        val container = (application as AgendaApplication).container
        lifecycleScope.launch(Dispatchers.IO) {
            container.reminderScheduler.rescheduleAll(container)
        }

        setContent {
            val setting by appViewModel.setting.collectAsStateWithLifecycle()
            // Splash hanya diputar satu kali per sesi proses (tidak saat resume/rotasi).
            var showSplash by remember { mutableStateOf(!AppSessionState.hasPlayedSplash) }

            AgendaTheme(themeMode = setting.themeMode) {
                if (showSplash) {
                    AgendaSplashScreen(onFinished = { showSplash = false })
                } else {
                    AgendaNavHost(container = container)
                }
            }
        }
    }

    private fun requestNotificationPermissionIfNeeded() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return
        val granted = ContextCompat.checkSelfPermission(
            this,
            Manifest.permission.POST_NOTIFICATIONS
        ) == PackageManager.PERMISSION_GRANTED
        if (!granted) {
            notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
    }
}
