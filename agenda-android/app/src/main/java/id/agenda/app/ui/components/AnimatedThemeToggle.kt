package id.agenda.app.ui.components

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.DarkMode
import androidx.compose.material.icons.outlined.WbSunny
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.unit.dp
import id.agenda.app.core.DevicePerformanceUtils

private val LightTrackColor = Color(0xFFFFF8E8)
private val LightBorderColor = Color(0xFF315F4A).copy(alpha = 0.16f)
private val LightIndicatorColor = Color(0xFFE7C36B)
private val LightActiveSunColor = Color(0xFF806126)
private val LightInactiveMoonColor = Color(0xFF315F4A)

private val DarkTrackColor = Color(0xFF151C2B)
private val DarkBorderColor = Color(0xFFC9B6E8).copy(alpha = 0.24f)
private val DarkIndicatorColor = Color(0xFFC9B6E8)
private val DarkActiveMoonColor = Color(0xFF29384A)
private val DarkInactiveSunColor = Color(0xFFE7C36B)

/**
 * Pill-shaped animated Light/Dark theme switch with Sun and Moon icons.
 * Uses transform/alpha animations and respects system Reduce Motion settings.
 */
@Composable
fun AnimatedThemeToggle(
    isDark: Boolean,
    onToggle: (Boolean) -> Unit,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val view = LocalView.current
    val shouldAnimate = remember(context, view.isInEditMode) {
        !view.isInEditMode && DevicePerformanceUtils.shouldRunMascotAnimation(context)
    }

    val slideSpecDp = if (shouldAnimate) {
        tween<androidx.compose.ui.unit.Dp>(durationMillis = 280, easing = FastOutSlowInEasing)
    } else {
        snap()
    }
    val iconFloatSpec = if (shouldAnimate) {
        tween<Float>(durationMillis = 260, easing = FastOutSlowInEasing)
    } else {
        snap()
    }
    val colorSpec = if (shouldAnimate) {
        tween<Color>(durationMillis = 300, easing = FastOutSlowInEasing)
    } else {
        snap()
    }

    val indicatorOffset by animateDpAsState(
        targetValue = if (isDark) 38.dp else 0.dp,
        animationSpec = slideSpecDp,
        label = "theme_toggle_indicator_offset"
    )
    val trackColor by animateColorAsState(
        targetValue = if (isDark) DarkTrackColor else LightTrackColor,
        animationSpec = colorSpec,
        label = "theme_toggle_track_color"
    )
    val borderColor by animateColorAsState(
        targetValue = if (isDark) DarkBorderColor else LightBorderColor,
        animationSpec = colorSpec,
        label = "theme_toggle_border_color"
    )
    val indicatorColor by animateColorAsState(
        targetValue = if (isDark) DarkIndicatorColor else LightIndicatorColor,
        animationSpec = colorSpec,
        label = "theme_toggle_indicator_color"
    )
    val sunColor by animateColorAsState(
        targetValue = if (isDark) DarkInactiveSunColor else LightActiveSunColor,
        animationSpec = colorSpec,
        label = "theme_toggle_sun_color"
    )
    val moonColor by animateColorAsState(
        targetValue = if (isDark) DarkActiveMoonColor else LightInactiveMoonColor,
        animationSpec = colorSpec,
        label = "theme_toggle_moon_color"
    )

    val sunAlpha by animateFloatAsState(
        targetValue = if (isDark) 0.45f else 1f,
        animationSpec = iconFloatSpec,
        label = "theme_toggle_sun_alpha"
    )
    val sunScale by animateFloatAsState(
        targetValue = if (isDark) 0.88f else 1f,
        animationSpec = iconFloatSpec,
        label = "theme_toggle_sun_scale"
    )
    val moonAlpha by animateFloatAsState(
        targetValue = if (isDark) 1f else 0.45f,
        animationSpec = iconFloatSpec,
        label = "theme_toggle_moon_alpha"
    )
    val moonScale by animateFloatAsState(
        targetValue = if (isDark) 1f else 0.88f,
        animationSpec = iconFloatSpec,
        label = "theme_toggle_moon_scale"
    )

    val interactionSource = remember { MutableInteractionSource() }

    Box(
        modifier = modifier
            .width(80.dp)
            .height(42.dp)
            .clip(CircleShape)
            .background(trackColor)
            .border(width = 1.dp, color = borderColor, shape = CircleShape)
            .semantics {
                role = Role.Switch
                contentDescription = "Ganti tema terang atau gelap"
                stateDescription = if (isDark) "Dark Mode aktif" else "Light Mode aktif"
            }
            .toggleable(
                value = isDark,
                interactionSource = interactionSource,
                indication = null,
                role = Role.Switch,
                onValueChange = onToggle
            )
            .padding(4.dp)
    ) {
        Box(
            modifier = Modifier
                .size(34.dp)
                .graphicsLayer {
                    translationX = indicatorOffset.toPx()
                }
                .clip(CircleShape)
                .background(indicatorColor)
        )

        Row(
            modifier = Modifier.fillMaxSize(),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                modifier = Modifier
                    .weight(1f)
                    .size(34.dp),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = Icons.Outlined.WbSunny,
                    contentDescription = null,
                    tint = sunColor,
                    modifier = Modifier
                        .size(18.dp)
                        .graphicsLayer {
                            alpha = sunAlpha
                            scaleX = sunScale
                            scaleY = sunScale
                        }
                )
            }
            Box(
                modifier = Modifier
                    .weight(1f)
                    .size(34.dp),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = Icons.Outlined.DarkMode,
                    contentDescription = null,
                    tint = moonColor,
                    modifier = Modifier
                        .size(17.dp)
                        .graphicsLayer {
                            alpha = moonAlpha
                            scaleX = moonScale
                            scaleY = moonScale
                        }
                )
            }
        }
    }
}
