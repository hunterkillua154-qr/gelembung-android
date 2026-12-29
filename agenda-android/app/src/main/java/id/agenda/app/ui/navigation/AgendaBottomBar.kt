package id.agenda.app.ui.navigation

import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.agenda.app.ui.components.drawClaySurface
import id.agenda.app.ui.theme.ClayThemeTokens

/**
 * Bottom navigation bar mengambang berbentuk clay lembut (sudut 32dp).
 * Beranda, Jadwal, PR, Progres, Ulangan.
 */
@Composable
fun AgendaBottomBar(
    currentRoute: String?,
    onSelectDestination: (AgendaDestination) -> Unit,
    modifier: Modifier = Modifier
) {
    val palette = ClayThemeTokens.colors

    Box(
        modifier = modifier
            .fillMaxWidth()
            .windowInsetsPadding(WindowInsets.navigationBars)
            .padding(horizontal = 14.dp, vertical = 12.dp)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .height(68.dp)
                .drawBehind {
                    drawClaySurface(
                        baseColor = palette.card,
                        outerShadowColor = palette.outerShadow,
                        innerHighlightColor = palette.innerHighlight,
                        innerShadowColor = palette.innerShadow,
                        cornerRadiusDp = 32.dp,
                        shadowElevationDp = 10.dp,
                        isDark = palette.isDark
                    )
                }
                .padding(horizontal = 6.dp, vertical = 6.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(2.dp)
        ) {
            AgendaDestination.bottomBarItems.forEach { destination ->
                val isSelected = currentRoute == destination.route
                val interactionSource = remember { MutableInteractionSource() }

                val pillColor = if (destination == AgendaDestination.EXAMS) {
                    palette.peach
                } else {
                    palette.matcha
                }
                val contentColor = if (isSelected) palette.inkOnPastel else palette.mutedText

                Box(
                    modifier = Modifier
                        .weight(1f)
                        .height(56.dp)
                        .then(
                            if (isSelected) {
                                Modifier.drawBehind {
                                    drawClaySurface(
                                        baseColor = pillColor,
                                        outerShadowColor = palette.outerShadow,
                                        innerHighlightColor = Color.White,
                                        innerShadowColor = palette.innerShadow,
                                        cornerRadiusDp = 24.dp,
                                        shadowElevationDp = 3.dp,
                                        isDark = palette.isDark
                                    )
                                }
                            } else {
                                Modifier
                            }
                        )
                        .clip(RoundedCornerShape(24.dp))
                        .clickable(
                            interactionSource = interactionSource,
                            indication = null,
                            onClick = { onSelectDestination(destination) }
                        ),
                    contentAlignment = Alignment.Center
                ) {
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.Center
                    ) {
                        Icon(
                            imageVector = destination.icon,
                            contentDescription = stringResource(id = destination.labelRes),
                            tint = contentColor,
                            modifier = Modifier.size(20.dp)
                        )
                        Text(
                            text = stringResource(id = destination.labelRes),
                            style = MaterialTheme.typography.labelSmall.copy(
                                fontSize = 10.sp,
                                fontWeight = if (isSelected) FontWeight.Bold else FontWeight.SemiBold
                            ),
                            color = contentColor,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                            modifier = Modifier.padding(top = 2.dp)
                        )
                    }
                }
            }
        }
    }
}
