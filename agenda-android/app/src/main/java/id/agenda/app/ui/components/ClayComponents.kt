package id.agenda.app.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Check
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
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import id.agenda.app.ui.theme.ClayThemeTokens

/**
 * Menggambar permukaan Claymorphism murni dengan Compose Canvas (kompatibel Min SDK 24,
 * tanpa RenderEffect, cepat & ringan saat scrolling):
 * - Bayangan luar lembut bernuansa hijau (bukan hitam)
 * - Badan empuk dengan gradasi volume halus
 * - Highlight dalam kiri atas
 * - Bayangan dalam kanan bawah
 */
fun DrawScope.drawClaySurface(
    baseColor: Color,
    outerShadowColor: Color,
    innerHighlightColor: Color,
    innerShadowColor: Color,
    cornerRadiusDp: Dp,
    shadowElevationDp: Dp = 8.dp,
    isDark: Boolean = false
) {
    val radius = cornerRadiusDp.toPx()
    val maxOffset = shadowElevationDp.toPx()
    val topLeft = Offset.Zero
    val bodySize = size

    // 1. Bayangan luar lembut berlapis bernuansa hijau (3 lapis ringan, tanpa blur shader)
    if (maxOffset > 0f) {
        val alpha1 = if (isDark) 0.22f else 0.14f
        val alpha2 = if (isDark) 0.16f else 0.11f
        val alpha3 = if (isDark) 0.10f else 0.08f

        drawRoundRect(
            color = outerShadowColor.copy(alpha = alpha3),
            topLeft = Offset(maxOffset * 0.25f, maxOffset * 0.95f),
            size = Size(bodySize.width + maxOffset * 0.25f, bodySize.height + maxOffset * 0.25f),
            cornerRadius = CornerRadius(radius + maxOffset * 0.1f, radius + maxOffset * 0.1f)
        )
        drawRoundRect(
            color = outerShadowColor.copy(alpha = alpha2),
            topLeft = Offset(maxOffset * 0.20f, maxOffset * 0.65f),
            size = Size(bodySize.width + maxOffset * 0.10f, bodySize.height + maxOffset * 0.12f),
            cornerRadius = CornerRadius(radius, radius)
        )
        drawRoundRect(
            color = outerShadowColor.copy(alpha = alpha1),
            topLeft = Offset(maxOffset * 0.12f, maxOffset * 0.36f),
            size = bodySize,
            cornerRadius = CornerRadius(radius, radius)
        )
    }

    // 2. Highlight luar atas-kiri sangat halus (hanya terang agar efek lilin menonjol)
    if (!isDark && maxOffset > 0f) {
        drawRoundRect(
            color = Color.White.copy(alpha = 0.60f),
            topLeft = Offset(-maxOffset * 0.24f, -maxOffset * 0.24f),
            size = bodySize,
            cornerRadius = CornerRadius(radius, radius)
        )
    }

    // 3. Badan utama lilin mainan empuk
    val lightTop = if (isDark) {
        lerpColor(baseColor, Color.White, 0.06f)
    } else {
        lerpColor(baseColor, Color.White, 0.16f)
    }
    val shadedBottom = if (isDark) {
        lerpColor(baseColor, Color.Black, 0.14f)
    } else {
        lerpColor(baseColor, outerShadowColor, 0.08f)
    }

    drawRoundRect(
        brush = Brush.linearGradient(
            colors = listOf(lightTop, baseColor, shadedBottom),
            start = Offset.Zero,
            end = Offset(bodySize.width, bodySize.height)
        ),
        topLeft = topLeft,
        size = bodySize,
        cornerRadius = CornerRadius(radius, radius)
    )

    // 4. Inner highlight kiri atas (rim cahaya lembut)
    val rimWidth = (2.5.dp).toPx()
    val inset = rimWidth * 0.6f
    drawRoundRect(
        brush = Brush.linearGradient(
            colors = listOf(
                innerHighlightColor.copy(alpha = if (isDark) 0.34f else 0.78f),
                Color.Transparent
            ),
            start = Offset.Zero,
            end = Offset(bodySize.width * 0.72f, bodySize.height * 0.72f)
        ),
        topLeft = Offset(inset, inset),
        size = Size(
            (bodySize.width - inset * 2f).coerceAtLeast(0f),
            (bodySize.height - inset * 2f).coerceAtLeast(0f)
        ),
        cornerRadius = CornerRadius((radius - inset).coerceAtLeast(0f), (radius - inset).coerceAtLeast(0f)),
        style = Stroke(width = rimWidth)
    )

    // 5. Inner shadow kanan bawah (cekungan empuk di tepi bawah)
    val shadowRim = (3.dp).toPx()
    val sInset = shadowRim * 0.65f
    drawRoundRect(
        brush = Brush.linearGradient(
            colors = listOf(
                Color.Transparent,
                innerShadowColor.copy(alpha = if (isDark) 0.42f else 0.32f)
            ),
            start = Offset(bodySize.width * 0.28f, bodySize.height * 0.28f),
            end = Offset(bodySize.width, bodySize.height)
        ),
        topLeft = Offset(sInset, sInset),
        size = Size(
            (bodySize.width - sInset * 2f).coerceAtLeast(0f),
            (bodySize.height - sInset * 2f).coerceAtLeast(0f)
        ),
        cornerRadius = CornerRadius((radius - sInset).coerceAtLeast(0f), (radius - sInset).coerceAtLeast(0f)),
        style = Stroke(width = shadowRim)
    )
}

private fun lerpColor(start: Color, end: Color, fraction: Float): Color {
    val t = fraction.coerceIn(0f, 1f)
    return Color(
        red = start.red + (end.red - start.red) * t,
        green = start.green + (end.green - start.green) * t,
        blue = start.blue + (end.blue - start.blue) * t,
        alpha = start.alpha + (end.alpha - start.alpha) * t
    )
}

/**
 * Kartu Claymorphism empuk reusable dengan opsi tekan membal 200ms.
 */
@Composable
fun ClayCard(
    modifier: Modifier = Modifier,
    color: Color = ClayThemeTokens.colors.card,
    cornerRadius: Dp = 26.dp,
    elevation: Dp = 8.dp,
    onClick: (() -> Unit)? = null,
    content: @Composable BoxScope.() -> Unit
) {
    val palette = ClayThemeTokens.colors
    val interactionSource = remember { MutableInteractionSource() }
    val isPressed by interactionSource.collectIsPressedAsState()

    val clickModifier = if (onClick != null) {
        Modifier
            .clip(RoundedCornerShape(cornerRadius))
            .clickable(
                interactionSource = interactionSource,
                indication = null,
                onClick = onClick
            )
    } else {
        Modifier
    }

    Box(
        modifier = modifier
            .drawBehind {
                drawClaySurface(
                    baseColor = color,
                    outerShadowColor = palette.outerShadow,
                    innerHighlightColor = palette.innerHighlight,
                    innerShadowColor = palette.innerShadow,
                    cornerRadiusDp = cornerRadius,
                    shadowElevationDp = if (isPressed && onClick != null) elevation * 0.55f else elevation,
                    isDark = palette.isDark
                )
            }
            .then(clickModifier),
        content = content
    )
}

/**
 * Tombol Claymorphism empuk yang mengempis halus saat ditekan lalu membal (200ms).
 * Target sentuh minimal 48dp.
 */
@Composable
fun ClayButton(
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    color: Color = ClayThemeTokens.colors.primaryGreen,
    contentColor: Color = ClayThemeTokens.colors.onPrimaryGreen,
    cornerRadius: Dp = 26.dp,
    enabled: Boolean = true,
    content: @Composable () -> Unit
) {
    val palette = ClayThemeTokens.colors
    val interactionSource = remember { MutableInteractionSource() }
    val isPressed by interactionSource.collectIsPressedAsState()

    val alpha = if (enabled) 1f else 0.52f
    val buttonHighlight = if (color == palette.primaryGreen) Color(0xFF79B38F) else palette.innerHighlight
    val buttonInnerShadow = if (color == palette.primaryGreen) Color(0xFF214A31) else palette.innerShadow

    Box(
        modifier = modifier
            .defaultMinSize(minHeight = 50.dp)
            .graphicsLayer { this.alpha = alpha }
            .drawBehind {
                drawClaySurface(
                    baseColor = color,
                    outerShadowColor = if (color == palette.primaryGreen) color else palette.outerShadow,
                    innerHighlightColor = buttonHighlight,
                    innerShadowColor = buttonInnerShadow,
                    cornerRadiusDp = cornerRadius,
                    shadowElevationDp = if (isPressed && enabled) 3.dp else 6.dp,
                    isDark = palette.isDark
                )
            }
            .clip(RoundedCornerShape(cornerRadius))
            .clickable(
                enabled = enabled,
                interactionSource = interactionSource,
                indication = null,
                role = Role.Button,
                onClick = onClick
            )
            .padding(horizontal = 20.dp, vertical = 12.dp),
        contentAlignment = Alignment.Center
    ) {
        androidx.compose.runtime.CompositionLocalProvider(
            androidx.compose.material3.LocalContentColor provides contentColor
        ) {
            content()
        }
    }
}

/**
 * Checkbox Claymorphism empuk: cekung lembut saat belum dicentang,
 * membal & terisi warna matcha/persik saat selesai (200ms). Target sentuh 48x48dp.
 */
@Composable
fun ClayCheckbox(
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
    modifier: Modifier = Modifier,
    checkedColor: Color = ClayThemeTokens.colors.matcha,
    checkmarkColor: Color = ClayThemeTokens.colors.inkOnPastel,
    contentDescription: String = "Tandai selesai"
) {
    val palette = ClayThemeTokens.colors

    Box(
        modifier = modifier
            .size(48.dp)
            .clickable(
                role = Role.Checkbox,
                onClick = { onCheckedChange(!checked) }
            ),
        contentAlignment = Alignment.Center
    ) {
        Box(
            modifier = Modifier
                .size(28.dp)
                .drawBehind {
                    if (checked) {
                        drawClaySurface(
                            baseColor = checkedColor,
                            outerShadowColor = palette.outerShadow,
                            innerHighlightColor = Color.White,
                            innerShadowColor = palette.innerShadow,
                            cornerRadiusDp = 10.dp,
                            shadowElevationDp = 3.dp,
                            isDark = palette.isDark
                        )
                    } else {
                        // Efek cekung empuk (inner shadow kiri atas + highlight kanan bawah)
                        val r = 10.dp.toPx()
                        drawRoundRect(
                            color = if (palette.isDark) Color(0xFF1A281F) else Color(0xFFE3EFDC),
                            cornerRadius = CornerRadius(r, r)
                        )
                        drawRoundRect(
                            brush = Brush.linearGradient(
                                colors = listOf(
                                    palette.innerShadow.copy(alpha = if (palette.isDark) 0.55f else 0.42f),
                                    Color.Transparent
                                ),
                                start = Offset.Zero,
                                end = Offset(size.width * 0.8f, size.height * 0.8f)
                            ),
                            cornerRadius = CornerRadius(r, r),
                            style = Stroke(width = 2.5.dp.toPx())
                        )
                        drawRoundRect(
                            brush = Brush.linearGradient(
                                colors = listOf(
                                    Color.Transparent,
                                    palette.innerHighlight.copy(alpha = if (palette.isDark) 0.25f else 0.72f)
                                ),
                                start = Offset(size.width * 0.3f, size.height * 0.3f),
                                end = Offset(size.width, size.height)
                            ),
                            cornerRadius = CornerRadius(r, r),
                            style = Stroke(width = 2.dp.toPx())
                        )
                    }
                },
            contentAlignment = Alignment.Center
        ) {
            if (checked) {
                Icon(
                    imageVector = Icons.Rounded.Check,
                    contentDescription = contentDescription,
                    tint = checkmarkColor,
                    modifier = Modifier.size(18.dp)
                )
            }
        }
    }
}

/**
 * TextField Claymorphism cekung lembut (kompatibel Min SDK 24 via Canvas).
 */
@Composable
fun ClayTextField(
    value: String,
    onValueChange: (String) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    placeholder: String = "",
    singleLine: Boolean = true,
    minLines: Int = 1,
    isError: Boolean = false,
    supportingText: String? = null
) {
    val palette = ClayThemeTokens.colors
    Column(modifier = modifier.fillMaxWidth()) {
        if (label.isNotBlank()) {
            Text(
                text = label,
                style = MaterialTheme.typography.labelMedium,
                color = if (isError) palette.peach else palette.mutedText
            )
            Spacer(modifier = Modifier.height(6.dp))
        }

        Box(
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(min = if (singleLine) 52.dp else 84.dp)
                .drawBehind {
                    val r = 20.dp.toPx()
                    val base = if (palette.isDark) Color(0xFF1A2920) else Color(0xFFE6F1DE)
                    drawRoundRect(
                        color = base,
                        cornerRadius = CornerRadius(r, r)
                    )
                    // Inner shadow kiri atas (tampak cekung)
                    drawRoundRect(
                        brush = Brush.linearGradient(
                            colors = listOf(
                                (if (isError) palette.peach else palette.innerShadow)
                                    .copy(alpha = if (palette.isDark) 0.50f else 0.45f),
                                Color.Transparent
                            ),
                            start = Offset.Zero,
                            end = Offset(size.width * 0.7f, size.height * 0.7f)
                        ),
                        cornerRadius = CornerRadius(r, r),
                        style = Stroke(width = 3.dp.toPx())
                    )
                    // Inner highlight kanan bawah
                    drawRoundRect(
                        brush = Brush.linearGradient(
                            colors = listOf(
                                Color.Transparent,
                                palette.innerHighlight.copy(alpha = if (palette.isDark) 0.25f else 0.78f)
                            ),
                            start = Offset(size.width * 0.3f, size.height * 0.3f),
                            end = Offset(size.width, size.height)
                        ),
                        cornerRadius = CornerRadius(r, r),
                        style = Stroke(width = 2.dp.toPx())
                    )
                }
                .padding(horizontal = 16.dp, vertical = 14.dp),
            contentAlignment = if (singleLine) Alignment.CenterStart else Alignment.TopStart
        ) {
            if (value.isEmpty() && placeholder.isNotEmpty()) {
                Text(
                    text = placeholder,
                    style = MaterialTheme.typography.bodyMedium,
                    color = palette.mutedText.copy(alpha = 0.72f)
                )
            }
            BasicTextField(
                value = value,
                onValueChange = onValueChange,
                singleLine = singleLine,
                minLines = minLines,
                textStyle = TextStyle(
                    fontFamily = MaterialTheme.typography.bodyLarge.fontFamily,
                    fontSize = MaterialTheme.typography.bodyLarge.fontSize,
                    fontWeight = FontWeight.Medium,
                    color = palette.text
                ),
                cursorBrush = SolidColor(MaterialTheme.colorScheme.primary),
                modifier = Modifier.fillMaxWidth()
            )
        }

        if (!supportingText.isNullOrBlank()) {
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = supportingText,
                style = MaterialTheme.typography.bodySmall,
                color = if (isError) palette.peach else palette.mutedText
            )
        }
    }
}

/**
 * Label pil warna pastel (matcha / persik / kuning) — selalu memakai teks gelap #21352A.
 */
@Composable
fun ClayTagBadge(
    text: String,
    backgroundColor: Color,
    modifier: Modifier = Modifier
) {
    val palette = ClayThemeTokens.colors
    Box(
        modifier = modifier
            .drawBehind {
                drawClaySurface(
                    baseColor = backgroundColor,
                    outerShadowColor = palette.outerShadow,
                    innerHighlightColor = Color.White,
                    innerShadowColor = palette.innerShadow,
                    cornerRadiusDp = 14.dp,
                    shadowElevationDp = 2.dp,
                    isDark = palette.isDark
                )
            }
            .padding(horizontal = 10.dp, vertical = 5.dp),
        contentAlignment = Alignment.Center
    ) {
        Text(
            text = text,
            style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
            color = palette.inkOnPastel,
            maxLines = 1
        )
    }
}

/**
 * Pemisah titik-titik lembut bergaya clay.
 */
@Composable
fun ClayDotSeparator(
    modifier: Modifier = Modifier,
    dotColor: Color = ClayThemeTokens.colors.matcha
) {
    Canvas(
        modifier = modifier
            .fillMaxWidth()
            .height(6.dp)
    ) {
        val gap = 14.dp.toPx()
        var x = 4.dp.toPx()
        val cy = size.height / 2f
        while (x < size.width - 4.dp.toPx()) {
            drawCircle(color = dotColor.copy(alpha = 0.55f), radius = 2.dp.toPx(), center = Offset(x, cy))
            x += gap
        }
    }
}
