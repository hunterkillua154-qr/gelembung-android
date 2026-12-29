package id.agenda.app.ui.navigation

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Assignment
import androidx.compose.material.icons.outlined.CalendarMonth
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.MenuBook
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material.icons.outlined.TrendingUp
import androidx.compose.ui.graphics.vector.ImageVector
import id.agenda.app.R

enum class AgendaDestination(
    val route: String,
    val labelRes: Int,
    val icon: ImageVector,
    val showInBottomBar: Boolean = true
) {
    HOME(
        route = "beranda",
        labelRes = R.string.nav_home,
        icon = Icons.Outlined.Home
    ),
    SCHEDULE(
        route = "jadwal",
        labelRes = R.string.nav_schedule,
        icon = Icons.Outlined.MenuBook
    ),
    TASKS(
        route = "pr",
        labelRes = R.string.nav_tasks,
        icon = Icons.Outlined.Assignment
    ),
    PROGRESS(
        route = "progres",
        labelRes = R.string.nav_progress,
        icon = Icons.Outlined.TrendingUp
    ),
    EXAMS(
        route = "ulangan",
        labelRes = R.string.nav_exams,
        icon = Icons.Outlined.Description
    ),
    CALENDAR(
        route = "kalender",
        labelRes = R.string.nav_calendar,
        icon = Icons.Outlined.CalendarMonth,
        showInBottomBar = false
    ),
    SETTINGS(
        route = "pengaturan",
        labelRes = R.string.nav_settings,
        icon = Icons.Outlined.Settings,
        showInBottomBar = false
    );

    companion object {
        val bottomBarItems: List<AgendaDestination> = entries.filter { it.showInBottomBar }

        fun fromRoute(route: String?): AgendaDestination? {
            if (route == null) return null
            return entries.firstOrNull { it.route == route }
        }
    }
}
