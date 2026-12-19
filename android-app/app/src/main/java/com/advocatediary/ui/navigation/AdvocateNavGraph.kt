package com.advocatediary.ui.navigation

import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.Gavel
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.SettingsBackupRestore
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import com.advocatediary.ui.screens.AddEditCaseScreen
import com.advocatediary.ui.screens.BackupSettingsScreen
import com.advocatediary.ui.screens.CalendarSearchScreen
import com.advocatediary.ui.screens.CaseDetailScreen
import com.advocatediary.ui.screens.DashboardScreen
import com.advocatediary.ui.viewmodel.AdvocateViewModel

sealed class Route(val route: String, val label: String) {
    data object Dashboard : Route("dashboard", "Cause List")
    data object Calendar : Route("calendar", "Calendar")
    data object SearchCases : Route("cases", "All Cases")
    data object Backup : Route("backup", "Backup")
    data object AddEditCase : Route("case/edit?caseId={caseId}", "Edit Case") {
        fun create(caseId: Long? = null) =
            if (caseId == null) "case/edit" else "case/edit?caseId=$caseId"
    }
    data object CaseDetail : Route("case/detail/{caseId}", "Case Profile") {
        fun create(caseId: Long) = "case/detail/$caseId"
    }
}

@Composable
fun AdvocateNavGraph(viewModel: AdvocateViewModel) {
    val navController = rememberNavController()
    val backStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = backStackEntry?.destination?.route

    val showBottomBar = currentRoute in setOf(
        Route.Dashboard.route,
        Route.Calendar.route,
        Route.SearchCases.route,
        Route.Backup.route
    )

    Scaffold(
        bottomBar = {
            if (showBottomBar) {
                NavigationBar {
                    val items = listOf(
                        Triple(Route.Dashboard, Icons.Default.Gavel, "Cause List"),
                        Triple(Route.SearchCases, Icons.Default.Search, "Cases"),
                        Triple(Route.Calendar, Icons.Default.CalendarMonth, "Calendar"),
                        Triple(Route.Backup, Icons.Default.SettingsBackupRestore, "Backup")
                    )
                    items.forEach { (dest, icon, title) ->
                        NavigationBarItem(
                            selected = currentRoute == dest.route,
                            onClick = {
                                navController.navigate(dest.route) {
                                    popUpTo(Route.Dashboard.route) { saveState = true }
                                    launchSingleTop = true
                                    restoreState = true
                                }
                            },
                            icon = { Icon(icon, contentDescription = title) },
                            label = { Text(title) }
                        )
                    }
                }
            }
        }
    ) { innerPadding ->
        NavHost(
            navController = navController,
            startDestination = Route.Dashboard.route,
            modifier = Modifier.padding(innerPadding)
        ) {
            composable(Route.Dashboard.route) {
                DashboardScreen(
                    viewModel = viewModel,
                    onAddCase = { navController.navigate(Route.AddEditCase.create()) },
                    onOpenCase = { id -> navController.navigate(Route.CaseDetail.create(id)) }
                )
            }
            composable(Route.SearchCases.route) {
                CalendarSearchScreen(
                    viewModel = viewModel,
                    initialTab = 1,
                    onOpenCase = { id -> navController.navigate(Route.CaseDetail.create(id)) }
                )
            }
            composable(Route.Calendar.route) {
                CalendarSearchScreen(
                    viewModel = viewModel,
                    initialTab = 0,
                    onOpenCase = { id -> navController.navigate(Route.CaseDetail.create(id)) }
                )
            }
            composable(Route.Backup.route) {
                BackupSettingsScreen(viewModel = viewModel)
            }
            composable(
                route = Route.AddEditCase.route,
                arguments = listOf(
                    navArgument("caseId") {
                        type = NavType.LongType
                        defaultValue = -1L
                    }
                )
            ) { entry ->
                val caseId = entry.arguments?.getLong("caseId")?.takeIf { it > 0 }
                AddEditCaseScreen(
                    viewModel = viewModel,
                    caseId = caseId,
                    onNavigateBack = { navController.popBackStack() }
                )
            }
            composable(
                route = Route.CaseDetail.route,
                arguments = listOf(navArgument("caseId") { type = NavType.LongType })
            ) { entry ->
                val caseId = entry.arguments?.getLong("caseId") ?: return@composable
                CaseDetailScreen(
                    viewModel = viewModel,
                    caseId = caseId,
                    onEditCase = { navController.navigate(Route.AddEditCase.create(caseId)) },
                    onNavigateBack = { navController.popBackStack() }
                )
            }
        }
    }
}
