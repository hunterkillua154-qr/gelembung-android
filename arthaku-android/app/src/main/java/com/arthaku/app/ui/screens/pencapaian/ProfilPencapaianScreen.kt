package com.arthaku.app.ui.screens.pencapaian

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.sizeIn
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.EmojiEvents
import androidx.compose.material.icons.outlined.LocalFireDepartment
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material.icons.outlined.MilitaryTech
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.arthaku.app.domain.model.BadgeStatus
import com.arthaku.app.ui.components.AnimatedProgressBar
import com.arthaku.app.ui.components.AnimatedXpText
import com.arthaku.app.ui.components.BadgeMedalIcon
import com.arthaku.app.ui.components.BentoCard
import com.arthaku.app.ui.components.LevelShieldIcon
import com.arthaku.app.ui.theme.ArthakuThemeTokens
import com.arthaku.app.ui.theme.HeroSerifFontFamily
import com.arthaku.app.ui.theme.luxuryGoldTextBrush
import com.arthaku.app.ui.theme.luxuryHeroValueBrush
import com.arthaku.app.ui.viewmodel.ArthakuUiState
import com.arthaku.app.util.RupiahFormatter
import java.text.NumberFormat
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

private enum class BadgeFilter(val label: String) {
    ALL("Semua"),
    UNLOCKED("Terbuka"),
    LOCKED("Terkunci")
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ProfilPencapaianScreen(
    uiState: ArthakuUiState,
    onOpenPengaturan: () -> Unit,
    modifier: Modifier = Modifier
) {
    val tokens = ArthakuThemeTokens.colors
    val achievements = uiState.achievements
    val hide = uiState.settings.hideBalances
    var selectedFilter by remember { mutableStateOf(BadgeFilter.ALL) }
    var selectedBadge by remember { mutableStateOf<BadgeStatus?>(null) }

    val filteredBadges = remember(achievements.badges, selectedFilter) {
        when (selectedFilter) {
            BadgeFilter.ALL -> achievements.badges
            BadgeFilter.UNLOCKED -> achievements.badges.filter { it.isUnlocked }
            BadgeFilter.LOCKED -> achievements.badges.filter { !it.isUnlocked }
        }
    }

    val dateFormatter = remember {
        SimpleDateFormat("d MMM yyyy", Locale("id", "ID"))
    }
    val xpFormatter = remember {
        NumberFormat.getIntegerInstance(Locale("id", "ID"))
    }

    LazyVerticalGrid(
        columns = GridCells.Fixed(2),
        contentPadding = PaddingValues(16.dp),
        horizontalArrangement = Arrangement.spacedBy(12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
        modifier = modifier
            .fillMaxSize()
            .background(tokens.background)
    ) {
        // 0. Baris judul Profil & tombol fitur Pengaturan
        item(span = { GridItemSpan(2) }) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "Profil & Pencapaian",
                        style = MaterialTheme.typography.titleLarge.copy(
                            fontFamily = HeroSerifFontFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 20.sp,
                            brush = luxuryHeroValueBrush(tokens.isDark)
                        )
                    )
                    Text(
                        text = "Level, streak, dan koleksi lencana",
                        style = MaterialTheme.typography.labelSmall,
                        color = tokens.textSecondary
                    )
                }
                OutlinedButton(
                    onClick = onOpenPengaturan,
                    shape = RoundedCornerShape(14.dp),
                    border = BorderStroke(1.dp, tokens.goldBorder),
                    modifier = Modifier.sizeIn(minWidth = 48.dp, minHeight = 48.dp)
                ) {
                    Icon(
                        imageVector = Icons.Outlined.Settings,
                        contentDescription = null,
                        tint = tokens.goldAccent,
                        modifier = Modifier.size(18.dp)
                    )
                    Spacer(modifier = Modifier.size(6.dp))
                    Text(
                        text = "Pengaturan",
                        style = MaterialTheme.typography.labelLarge,
                        color = tokens.goldAccent
                    )
                }
            }
        }
            // 1. Header Level dengan lingkaran bercahaya emas
            item(span = { GridItemSpan(2) }) {
                BentoCard(isHero = true) {
                    Column(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Box(
                            modifier = Modifier
                                .size(104.dp)
                                .clip(CircleShape)
                                .background(tokens.goldAccent.copy(alpha = 0.12f)),
                            contentAlignment = Alignment.Center
                        ) {
                            LevelShieldIcon(
                                tier = achievements.currentLevel,
                                showGlow = true,
                                modifier = Modifier.size(88.dp)
                            )
                        }
                        Spacer(modifier = Modifier.height(12.dp))
                        Text(
                            text = "LEVEL ${achievements.currentLevel.levelNumber}",
                            style = MaterialTheme.typography.labelLarge,
                            color = tokens.goldAccent
                        )
                        Spacer(modifier = Modifier.height(2.dp))
                        Text(
                            text = achievements.currentLevel.title,
                            style = MaterialTheme.typography.headlineMedium.copy(
                                brush = luxuryHeroValueBrush(tokens.isDark)
                            ),
                            fontWeight = FontWeight.Bold
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = "Poin Pencapaian",
                            style = MaterialTheme.typography.labelSmall,
                            color = tokens.textSecondary
                        )
                        AnimatedXpText(
                            targetXp = achievements.totalXp,
                            style = MaterialTheme.typography.titleLarge.copy(
                                fontFamily = HeroSerifFontFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 22.sp,
                                fontFeatureSettings = "tnum"
                            ),
                            color = tokens.goldAccent,
                            brush = luxuryGoldTextBrush(tokens.isDark)
                        )
                        Spacer(modifier = Modifier.height(14.dp))

                        AnimatedProgressBar(
                            progress = achievements.levelProgressFraction,
                            color = tokens.goldAccent,
                            trackColor = tokens.hairlineBorder,
                            height = 9.dp
                        )
                        Spacer(modifier = Modifier.height(8.dp))
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text(
                                text = achievements.currentLevel.description,
                                style = MaterialTheme.typography.labelSmall,
                                color = tokens.textSecondary,
                                modifier = Modifier.weight(1f)
                            )
                            Spacer(modifier = Modifier.size(8.dp))
                            Text(
                                text = if (achievements.nextLevel != null) {
                                    "${xpFormatter.format(achievements.xpNeededForNextLevel)} XP ke ${achievements.nextLevel.title}"
                                } else {
                                    "Level Tertinggi Tercapai"
                                },
                                style = MaterialTheme.typography.labelSmall,
                                fontWeight = FontWeight.SemiBold,
                                color = tokens.goldAccent,
                                textAlign = TextAlign.End
                            )
                        }
                    }
                }
            }

            // 2. Bagian Statistik Bento Kecil
            item {
                MiniStatBento(
                    title = "Streak Saat Ini",
                    value = "${achievements.currentStreakMonths} bulan",
                    accentColor = Color(0xFFF7931A),
                    leadingIcon = {
                        Icon(
                            imageVector = Icons.Outlined.LocalFireDepartment,
                            contentDescription = null,
                            tint = Color(0xFFF7931A),
                            modifier = Modifier.size(18.dp)
                        )
                    }
                )
            }
            item {
                MiniStatBento(
                    title = "Rekor Streak",
                    value = "${achievements.bestStreakMonths} bulan",
                    accentColor = tokens.goldAccent,
                    leadingIcon = {
                        Icon(
                            imageVector = Icons.Outlined.EmojiEvents,
                            contentDescription = null,
                            tint = tokens.goldAccent,
                            modifier = Modifier.size(18.dp)
                        )
                    }
                )
            }
            item {
                MiniStatBento(
                    title = "Total Bulan Menabung",
                    value = "${achievements.totalSavingMonths} bulan",
                    accentColor = tokens.profit
                )
            }
            item {
                MiniStatBento(
                    title = "Total Modal Masuk",
                    value = RupiahFormatter.formatCompact(uiState.overview.totalInvestedCapitalIdr, hideBalance = hide),
                    accentColor = Color(0xFF4F8CFF)
                )
            }
            item(span = { GridItemSpan(2) }) {
                BentoCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Outlined.MilitaryTech,
                                contentDescription = null,
                                tint = tokens.goldAccent,
                                modifier = Modifier.size(20.dp)
                            )
                            Text(
                                text = "Lencana Terbuka",
                                style = MaterialTheme.typography.titleMedium,
                                color = tokens.textPrimary
                            )
                        }
                        Text(
                            text = "${achievements.unlockedCount}/${achievements.totalBadgeCount}",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                            color = tokens.goldAccent
                        )
                    }
                }
            }

            // 3. Keadaan kosong jika belum ada pencapaian sama sekali
            if (achievements.unlockedCount == 0 && achievements.totalXp == 0) {
                item(span = { GridItemSpan(2) }) {
                    BentoCard(elevated = true) {
                        Text(
                            text = "Perjalananmu dimulai dari satu pembelian.",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.SemiBold,
                            color = tokens.goldAccent,
                            textAlign = TextAlign.Center,
                            modifier = Modifier.fillMaxWidth()
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = "Catat pembelian pertamamu untuk membuka lencana Langkah Pertama dan mengumpulkan Poin Pencapaian.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = tokens.textSecondary,
                            textAlign = TextAlign.Center,
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                }
            }

            // 4. Judul Koleksi Lencana + Filter Chip
            item(span = { GridItemSpan(2) }) {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        text = "Koleksi Lencana",
                        style = MaterialTheme.typography.titleLarge,
                        fontWeight = FontWeight.Bold,
                        color = tokens.textPrimary
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        BadgeFilter.entries.forEach { filter ->
                            val selected = selectedFilter == filter
                            FilterChip(
                                selected = selected,
                                onClick = { selectedFilter = filter },
                                label = { Text(filter.label) },
                                colors = FilterChipDefaults.filterChipColors(
                                    selectedContainerColor = tokens.goldAccent.copy(alpha = 0.2f),
                                    selectedLabelColor = tokens.goldAccent
                                )
                            )
                        }
                    }
                }
            }

            // 5. Grid 2 Kolom Koleksi Lencana
            if (filteredBadges.isEmpty()) {
                item(span = { GridItemSpan(2) }) {
                    BentoCard {
                        Text(
                            text = if (selectedFilter == BadgeFilter.UNLOCKED) {
                                "Belum ada lencana terbuka. Teruskan menabung rutin!"
                            } else {
                                "Selamat! Semua lencana telah berhasil kamu buka."
                            },
                            style = MaterialTheme.typography.bodyMedium,
                            color = tokens.textSecondary,
                            textAlign = TextAlign.Center,
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                }
            } else {
                items(filteredBadges, key = { it.definition.id }) { status ->
                    BadgeCollectionCard(
                        status = status,
                        formattedDate = status.unlockedAt?.let { dateFormatter.format(Date(it)) },
                        onClick = { selectedBadge = status }
                    )
                }
        }
    }

    // Bottom Sheet detail lencana
    val activeDetail = selectedBadge
    if (activeDetail != null) {
        ModalBottomSheet(
            onDismissRequest = { selectedBadge = null },
            sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
            containerColor = tokens.cardSurface
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .navigationBarsPadding()
                    .padding(horizontal = 24.dp, vertical = 12.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                BadgeMedalIcon(
                    badge = activeDetail.definition,
                    isUnlocked = activeDetail.isUnlocked,
                    modifier = Modifier.size(104.dp)
                )
                Spacer(modifier = Modifier.height(14.dp))
                Text(
                    text = activeDetail.definition.category.label.uppercase(Locale("id", "ID")),
                    style = MaterialTheme.typography.labelMedium,
                    fontWeight = FontWeight.Bold,
                    color = if (activeDetail.isUnlocked) {
                        Color(activeDetail.definition.category.accentColorHex)
                    } else {
                        tokens.textSecondary
                    }
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = activeDetail.definition.name,
                    style = MaterialTheme.typography.headlineSmall,
                    fontWeight = FontWeight.Bold,
                    color = tokens.textPrimary,
                    textAlign = TextAlign.Center
                )
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = activeDetail.definition.description,
                    style = MaterialTheme.typography.bodyMedium,
                    color = tokens.textSecondary,
                    textAlign = TextAlign.Center
                )
                Spacer(modifier = Modifier.height(16.dp))

                Surface(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(16.dp),
                    color = tokens.elevatedCardSurface,
                    border = BorderStroke(1.dp, tokens.hairlineBorder)
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text("Syarat", style = MaterialTheme.typography.labelMedium, color = tokens.textSecondary)
                            Text(
                                text = activeDetail.definition.requirementText,
                                style = MaterialTheme.typography.labelMedium,
                                fontWeight = FontWeight.SemiBold,
                                color = tokens.textPrimary,
                                textAlign = TextAlign.End,
                                modifier = Modifier.weight(1f).padding(start = 12.dp)
                            )
                        }
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text("Progres", style = MaterialTheme.typography.labelMedium, color = tokens.textSecondary)
                            Text(
                                text = if (activeDetail.isUnlocked) "Selesai (+25 XP)" else activeDetail.progressText,
                                style = MaterialTheme.typography.labelMedium,
                                fontWeight = FontWeight.SemiBold,
                                color = if (activeDetail.isUnlocked) tokens.goldAccent else tokens.textPrimary
                            )
                        }
                        if (!activeDetail.isUnlocked) {
                            AnimatedProgressBar(
                                progress = activeDetail.progressFraction,
                                color = tokens.goldAccent,
                                trackColor = tokens.hairlineBorder,
                                height = 6.dp
                            )
                        }
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text("Status", style = MaterialTheme.typography.labelMedium, color = tokens.textSecondary)
                            Text(
                                text = if (activeDetail.isUnlocked && activeDetail.unlockedAt != null) {
                                    "Didapat ${dateFormatter.format(Date(activeDetail.unlockedAt))}"
                                } else {
                                    "Belum terbuka"
                                },
                                style = MaterialTheme.typography.labelMedium,
                                fontWeight = FontWeight.SemiBold,
                                color = if (activeDetail.isUnlocked) tokens.profit else tokens.textSecondary
                            )
                        }
                    }
                }
                Spacer(modifier = Modifier.height(20.dp))
            }
        }
    }
}

@Composable
private fun MiniStatBento(
    title: String,
    value: String,
    accentColor: Color,
    leadingIcon: (@Composable () -> Unit)? = null
) {
    val tokens = ArthakuThemeTokens.colors
    BentoCard(contentPadding = 14.dp) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            if (leadingIcon != null) leadingIcon()
            Text(
                text = title,
                style = MaterialTheme.typography.labelSmall,
                color = tokens.textSecondary,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }
        Spacer(modifier = Modifier.height(6.dp))
        Text(
            text = value,
            style = MaterialTheme.typography.titleLarge.copy(
                fontFamily = HeroSerifFontFamily,
                fontWeight = FontWeight.Bold,
                fontFeatureSettings = "tnum"
            ),
            color = accentColor,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
    }
}

@Composable
private fun BadgeCollectionCard(
    status: BadgeStatus,
    formattedDate: String?,
    onClick: () -> Unit
) {
    val tokens = ArthakuThemeTokens.colors
    val unlocked = status.isUnlocked

    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = 212.dp)
            .clickable(onClick = onClick),
        shape = RoundedCornerShape(20.dp),
        color = if (unlocked) tokens.elevatedCardSurface else tokens.cardSurface,
        border = BorderStroke(
            width = 1.dp,
            color = if (unlocked) tokens.goldBorder else tokens.hairlineBorder.copy(alpha = 0.7f)
        )
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(min = 212.dp)
                .padding(14.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.SpaceBetween
        ) {
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                modifier = Modifier.fillMaxWidth()
            ) {
                Box(
                    modifier = Modifier.size(64.dp),
                    contentAlignment = Alignment.Center
                ) {
                    BadgeMedalIcon(
                        badge = status.definition,
                        isUnlocked = unlocked,
                        modifier = Modifier.fillMaxSize()
                    )
                    if (!unlocked) {
                        Box(
                            modifier = Modifier
                                .align(Alignment.BottomEnd)
                                .size(22.dp)
                                .clip(CircleShape)
                                .background(tokens.elevatedCardSurface),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(
                                imageVector = Icons.Outlined.Lock,
                                contentDescription = "Lencana terkunci",
                                tint = tokens.textSecondary,
                                modifier = Modifier.size(13.dp)
                            )
                        }
                    }
                }

                Spacer(modifier = Modifier.height(10.dp))

                Text(
                    text = status.definition.name,
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.Bold,
                    color = if (unlocked) tokens.goldAccent else tokens.textPrimary,
                    textAlign = TextAlign.Center,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis
                )

                Spacer(modifier = Modifier.height(4.dp))

                if (unlocked) {
                    Text(
                        text = formattedDate ?: "Terbuka",
                        style = MaterialTheme.typography.labelSmall,
                        color = tokens.profit,
                        textAlign = TextAlign.Center
                    )
                } else {
                    Text(
                        text = status.definition.requirementText,
                        style = MaterialTheme.typography.labelSmall.copy(lineHeight = 14.sp),
                        color = tokens.textSecondary,
                        textAlign = TextAlign.Center,
                        maxLines = 3,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }

            if (!unlocked) {
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = 8.dp)
                ) {
                    AnimatedProgressBar(
                        progress = status.progressFraction,
                        color = tokens.textSecondary.copy(alpha = 0.7f),
                        trackColor = tokens.hairlineBorder.copy(alpha = 0.5f),
                        height = 4.dp
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = status.progressText,
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.SemiBold,
                        color = tokens.textSecondary,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            } else {
                Spacer(modifier = Modifier.height(4.dp))
            }
        }
    }
}
