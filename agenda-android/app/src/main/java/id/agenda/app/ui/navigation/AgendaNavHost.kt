package id.agenda.app.ui.navigation

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import id.agenda.app.core.AppContainer
import id.agenda.app.ui.screens.calendar.CalendarScreen
import id.agenda.app.ui.screens.calendar.CalendarViewModel
import id.agenda.app.ui.screens.exams.ExamsScreen
import id.agenda.app.ui.screens.exams.ExamsViewModel
import id.agenda.app.ui.screens.home.HomeScreen
import id.agenda.app.ui.screens.home.HomeViewModel
import id.agenda.app.ui.screens.progress.ProgressScreen
import id.agenda.app.ui.screens.progress.ProgressViewModel
import id.agenda.app.ui.screens.schedule.ScheduleScreen
import id.agenda.app.ui.screens.schedule.ScheduleViewModel
import id.agenda.app.ui.screens.settings.SettingsScreen
import id.agenda.app.ui.screens.settings.SettingsViewModel
import id.agenda.app.ui.screens.tasks.TasksScreen
import id.agenda.app.ui.screens.tasks.TasksViewModel
import id.agenda.app.ui.theme.ClayThemeTokens

@Composable
fun AgendaNavHost(
    container: AppContainer,
    modifier: Modifier = Modifier,
    navController: NavHostController = rememberNavController()
) {
    val palette = ClayThemeTokens.colors
    val navBackStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = navBackStackEntry?.destination?.route
    val showBottomBar = currentRoute != AgendaDestination.SETTINGS.route &&
        currentRoute != AgendaDestination.CALENDAR.route

    val navigateToTab: (AgendaDestination) -> Unit = { destination ->
        navController.navigate(destination.route) {
            popUpTo(navController.graph.findStartDestination().id) {
                saveState = true
            }
            launchSingleTop = true
            restoreState = true
        }
    }

    Box(
        modifier = modifier
            .fillMaxSize()
            .background(palette.background)
            .windowInsetsPadding(WindowInsets.statusBars)
    ) {
        NavHost(
            navController = navController,
            startDestination = AgendaDestination.HOME.route,
            modifier = Modifier.fillMaxSize()
        ) {
            composable(AgendaDestination.HOME.route) {
                val homeViewModel: HomeViewModel = viewModel(
                    factory = HomeViewModel.Factory(
                        taskRepository = container.taskRepository,
                        examRepository = container.examRepository,
                        settingRepository = container.settingRepository,
                        reminderScheduler = container.reminderScheduler
                    )
                )
                HomeScreen(
                    viewModel = homeViewModel,
                    onOpenCalendar = {
                        navController.navigate(AgendaDestination.CALENDAR.route) { launchSingleTop = true }
                    },
                    onOpenSettings = {
                        navController.navigate(AgendaDestination.SETTINGS.route) { launchSingleTop = true }
                    },
                    onNavigateToTasks = { navigateToTab(AgendaDestination.TASKS) },
                    onNavigateToExams = { navigateToTab(AgendaDestination.EXAMS) }
                )
            }
            composable(AgendaDestination.SCHEDULE.route) {
                val scheduleViewModel: ScheduleViewModel = viewModel(
                    factory = ScheduleViewModel.Factory(
                        scheduleRepository = container.scheduleRepository,
                        subjectRepository = container.subjectRepository
                    )
                )
                ScheduleScreen(viewModel = scheduleViewModel)
            }
            composable(AgendaDestination.TASKS.route) {
                val tasksViewModel: TasksViewModel = viewModel(
                    factory = TasksViewModel.Factory(
                        taskRepository = container.taskRepository,
                        subjectRepository = container.subjectRepository,
                        settingRepository = container.settingRepository,
                        reminderScheduler = container.reminderScheduler
                    )
                )
                TasksScreen(viewModel = tasksViewModel)
            }
            composable(AgendaDestination.PROGRESS.route) {
                val progressViewModel: ProgressViewModel = viewModel(
                    factory = ProgressViewModel.Factory(
                        progressRepository = container.progressRepository,
                        subjectRepository = container.subjectRepository,
                        examRepository = container.examRepository
                    )
                )
                ProgressScreen(viewModel = progressViewModel)
            }
            composable(AgendaDestination.EXAMS.route) {
                val examsViewModel: ExamsViewModel = viewModel(
                    factory = ExamsViewModel.Factory(
                        examRepository = container.examRepository,
                        subjectRepository = container.subjectRepository,
                        settingRepository = container.settingRepository,
                        reminderScheduler = container.reminderScheduler,
                        progressRepository = container.progressRepository
                    )
                )
                ExamsScreen(viewModel = examsViewModel)
            }
            composable(AgendaDestination.CALENDAR.route) {
                val calendarViewModel: CalendarViewModel = viewModel(
                    factory = CalendarViewModel.Factory(
                        taskRepository = container.taskRepository,
                        examRepository = container.examRepository,
                        scheduleRepository = container.scheduleRepository
                    )
                )
                CalendarScreen(
                    viewModel = calendarViewModel,
                    onBack = { navController.popBackStack() }
                )
            }
            composable(AgendaDestination.SETTINGS.route) {
                val settingsViewModel: SettingsViewModel = viewModel(
                    factory = SettingsViewModel.Factory(container = container)
                )
                SettingsScreen(
                    viewModel = settingsViewModel,
                    onBack = { navController.popBackStack() }
                )
            }
        }

        if (showBottomBar) {
            AgendaBottomBar(
                currentRoute = currentRoute,
                onSelectDestination = navigateToTab,
                modifier = Modifier.align(Alignment.BottomCenter)
            )
        }
    }
}
