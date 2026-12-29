package com.arthaku.app.ui.navigation

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AccountBalanceWallet
import androidx.compose.material.icons.outlined.AddCircleOutline
import androidx.compose.material.icons.outlined.AutoGraph
import androidx.compose.material.icons.outlined.Dashboard
import androidx.compose.material.icons.outlined.Person
import androidx.compose.ui.graphics.vector.ImageVector

sealed class ArthakuRoute(val route: String) {
    data object Splash : ArthakuRoute("splash")
    data object Beranda : ArthakuRoute("beranda")
    data object Catat : ArthakuRoute("catat")
    data object Portofolio : ArthakuRoute("portofolio")
    data object Simulasi : ArthakuRoute("simulasi")
    data object Pengaturan : ArthakuRoute("pengaturan")
    data object ProfilPencapaian : ArthakuRoute("profil_pencapaian")
}

data class BottomNavItem(
    val route: ArthakuRoute,
    val label: String,
    val icon: ImageVector
)

val ArthakuBottomNavItems = listOf(
    BottomNavItem(
        route = ArthakuRoute.Beranda,
        label = "Beranda",
        icon = Icons.Outlined.Dashboard
    ),
    BottomNavItem(
        route = ArthakuRoute.Catat,
        label = "Catat",
        icon = Icons.Outlined.AddCircleOutline
    ),
    BottomNavItem(
        route = ArthakuRoute.Portofolio,
        label = "Portofolio",
        icon = Icons.Outlined.AccountBalanceWallet
    ),
    BottomNavItem(
        route = ArthakuRoute.Simulasi,
        label = "Simulasi",
        icon = Icons.Outlined.AutoGraph
    ),
    BottomNavItem(
        route = ArthakuRoute.ProfilPencapaian,
        label = "Profil",
        icon = Icons.Outlined.Person
    )
)
