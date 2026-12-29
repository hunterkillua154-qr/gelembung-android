package com.gelembung.app.domain.usecase

import kotlin.math.abs
import kotlin.math.roundToInt

data class PointInt(val x: Int, val y: Int)

data class WindowRect(
    val x: Int,
    val y: Int,
    val width: Int,
    val height: Int
)

/**
 * Kalkulator geometri murni untuk posisi balon, edge snapping, collision detection,
 * pengelompokan balon, dan ukuran jendela mengambang agar selalu aman dalam batas layar.
 */
object BubbleGeometryCalculator {

    fun clampBubblePosition(
        x: Int,
        y: Int,
        bubbleSizePx: Int,
        screenWidthPx: Int,
        screenHeightPx: Int,
        insetLeftPx: Int,
        insetTopPx: Int,
        insetRightPx: Int,
        insetBottomPx: Int,
        marginPx: Int = 8
    ): PointInt {
        val minX = insetLeftPx + marginPx
        val maxX = (screenWidthPx - insetRightPx - bubbleSizePx - marginPx).coerceAtLeast(minX)
        val minY = insetTopPx + marginPx
        val maxY = (screenHeightPx - insetBottomPx - bubbleSizePx - marginPx).coerceAtLeast(minY)
        return PointInt(
            x = x.coerceIn(minX, maxX),
            y = y.coerceIn(minY, maxY)
        )
    }

    fun snapToHorizontalEdge(
        x: Int,
        y: Int,
        bubbleSizePx: Int,
        screenWidthPx: Int,
        screenHeightPx: Int,
        insetLeftPx: Int,
        insetTopPx: Int,
        insetRightPx: Int,
        insetBottomPx: Int,
        marginPx: Int = 8
    ): PointInt {
        val clamped = clampBubblePosition(
            x = x,
            y = y,
            bubbleSizePx = bubbleSizePx,
            screenWidthPx = screenWidthPx,
            screenHeightPx = screenHeightPx,
            insetLeftPx = insetLeftPx,
            insetTopPx = insetTopPx,
            insetRightPx = insetRightPx,
            insetBottomPx = insetBottomPx,
            marginPx = marginPx
        )
        val centerX = clamped.x + bubbleSizePx / 2
        val midScreenX = insetLeftPx + (screenWidthPx - insetLeftPx - insetRightPx) / 2
        val snappedX = if (centerX < midScreenX) {
            insetLeftPx + marginPx
        } else {
            (screenWidthPx - insetRightPx - bubbleSizePx - marginPx).coerceAtLeast(insetLeftPx + marginPx)
        }
        return PointInt(snappedX, clamped.y)
    }

    /**
     * Menghindari tumpang-tindih antar balon agar setiap balon tetap mudah diketuk.
     */
    fun resolveCollision(
        targetId: Long,
        proposed: PointInt,
        otherPositions: Map<Long, PointInt>,
        bubbleSizePx: Int,
        screenWidthPx: Int,
        screenHeightPx: Int,
        insetLeftPx: Int,
        insetTopPx: Int,
        insetRightPx: Int,
        insetBottomPx: Int,
        spacingPx: Int = 12
    ): PointInt {
        var current = clampBubblePosition(
            proposed.x, proposed.y, bubbleSizePx,
            screenWidthPx, screenHeightPx,
            insetLeftPx, insetTopPx, insetRightPx, insetBottomPx
        )
        val minDistance = bubbleSizePx + spacingPx
        val minY = insetTopPx + 8
        val maxY = (screenHeightPx - insetBottomPx - bubbleSizePx - 8).coerceAtLeast(minY)

        repeat(otherPositions.size.coerceAtMost(8) + 2) {
            var moved = false
            for ((id, other) in otherPositions) {
                if (id == targetId) continue
                val dx = abs(current.x - other.x)
                val dy = abs(current.y - other.y)
                if (dx < bubbleSizePx && dy < minDistance) {
                    val pushDown = current.y >= other.y
                    val candidateY = if (pushDown) other.y + minDistance else other.y - minDistance
                    val nextY = when {
                        candidateY in minY..maxY -> candidateY
                        other.y + minDistance <= maxY -> other.y + minDistance
                        other.y - minDistance >= minY -> other.y - minDistance
                        else -> current.y
                    }
                    if (nextY != current.y) {
                        current = current.copy(y = nextY)
                        moved = true
                    }
                }
            }
            if (!moved) return current
        }
        return current
    }

    /**
     * Menghitung posisi tumpukan rapi saat mode kelompok aktif (satu balon utama + offset kecil).
     */
    fun computeGroupedPositions(
        bubbleIds: List<Long>,
        anchor: PointInt,
        bubbleSizePx: Int,
        screenWidthPx: Int,
        screenHeightPx: Int,
        insetLeftPx: Int,
        insetTopPx: Int,
        insetRightPx: Int,
        insetBottomPx: Int,
        stackOffsetPx: Int = 10
    ): Map<Long, PointInt> {
        val result = LinkedHashMap<Long, PointInt>()
        val isLeftSide = anchor.x < screenWidthPx / 2
        bubbleIds.forEachIndexed { index, id ->
            val offsetX = if (isLeftSide) index * stackOffsetPx else -index * stackOffsetPx
            result[id] = clampBubblePosition(
                x = anchor.x + offsetX,
                y = anchor.y + (index * stackOffsetPx / 2),
                bubbleSizePx = bubbleSizePx,
                screenWidthPx = screenWidthPx,
                screenHeightPx = screenHeightPx,
                insetLeftPx = insetLeftPx,
                insetTopPx = insetTopPx,
                insetRightPx = insetRightPx,
                insetBottomPx = insetBottomPx
            )
        }
        return result
    }

    /**
     * Memisahkan balon secara vertikal rapi di sepanjang tepi layar.
     */
    fun computeUngroupedPositions(
        bubbleIds: List<Long>,
        anchorX: Int,
        startY: Int,
        bubbleSizePx: Int,
        screenWidthPx: Int,
        screenHeightPx: Int,
        insetLeftPx: Int,
        insetTopPx: Int,
        insetRightPx: Int,
        insetBottomPx: Int,
        spacingPx: Int = 12
    ): Map<Long, PointInt> {
        val result = LinkedHashMap<Long, PointInt>()
        val snappedStart = snapToHorizontalEdge(
            x = anchorX,
            y = startY,
            bubbleSizePx = bubbleSizePx,
            screenWidthPx = screenWidthPx,
            screenHeightPx = screenHeightPx,
            insetLeftPx = insetLeftPx,
            insetTopPx = insetTopPx,
            insetRightPx = insetRightPx,
            insetBottomPx = insetBottomPx
        )
        val step = bubbleSizePx + spacingPx
        bubbleIds.forEachIndexed { index, id ->
            result[id] = clampBubblePosition(
                x = snappedStart.x,
                y = snappedStart.y + index * step,
                bubbleSizePx = bubbleSizePx,
                screenWidthPx = screenWidthPx,
                screenHeightPx = screenHeightPx,
                insetLeftPx = insetLeftPx,
                insetTopPx = insetTopPx,
                insetRightPx = insetRightPx,
                insetBottomPx = insetBottomPx
            )
        }
        return result
    }

    /**
     * Menghitung ukuran awal floating window proporsional dengan layar dan system insets.
     * Pada mode miring (landscape), jendela dibuat ringkas (~40% lebar layar, maks 50%)
     * di sisi kanan agar area tengah layar/game tetap leluasa.
     */
    fun calculateInitialWindowRect(
        screenWidthPx: Int,
        screenHeightPx: Int,
        insetLeftPx: Int,
        insetTopPx: Int,
        insetRightPx: Int,
        insetBottomPx: Int,
        density: Float
    ): WindowRect {
        val usableW = (screenWidthPx - insetLeftPx - insetRightPx).coerceAtLeast(1)
        val usableH = (screenHeightPx - insetTopPx - insetBottomPx).coerceAtLeast(1)
        val isLandscape = usableW > usableH
        val marginPx = (12 * density).roundToInt()

        if (isLandscape) {
            val minW = (200 * density).roundToInt().coerceAtMost(usableW)
            val maxInitialW = (usableW * 0.50f).roundToInt().coerceAtLeast(minW)
            val minH = (180 * density).roundToInt().coerceAtMost(usableH)
            val maxH = (usableH - marginPx * 2).coerceAtLeast(minH)

            val targetW = (usableW * 0.40f).roundToInt().coerceIn(minW, maxInitialW)
            val targetH = (usableH * 0.78f).roundToInt().coerceIn(minH, maxH)

            val x = (insetLeftPx + usableW - targetW - marginPx).coerceAtLeast(insetLeftPx + marginPx)
            val y = insetTopPx + ((usableH - targetH) / 2).coerceAtLeast(marginPx)

            return WindowRect(x = x, y = y, width = targetW, height = targetH)
        }

        val minW = (260 * density).roundToInt().coerceAtMost(usableW)
        val minH = (320 * density).roundToInt().coerceAtMost(usableH)

        val targetW = (usableW * 0.90f).roundToInt().coerceIn(minW, (usableW - marginPx * 2).coerceAtLeast(minW))
        val targetH = (usableH * 0.68f).roundToInt().coerceIn(minH, (usableH - marginPx * 2).coerceAtLeast(minH))

        val x = insetLeftPx + (usableW - targetW) / 2
        val y = insetTopPx + ((usableH - targetH) / 3).coerceAtLeast(marginPx)

        return WindowRect(x = x, y = y, width = targetW, height = targetH)
    }

    fun clampWindowRect(
        rect: WindowRect,
        screenWidthPx: Int,
        screenHeightPx: Int,
        insetLeftPx: Int,
        insetTopPx: Int,
        insetRightPx: Int,
        insetBottomPx: Int,
        density: Float
    ): WindowRect {
        val usableW = (screenWidthPx - insetLeftPx - insetRightPx).coerceAtLeast(1)
        val usableH = (screenHeightPx - insetTopPx - insetBottomPx).coerceAtLeast(1)
        val isLandscape = usableW > usableH
        val marginPx = (8 * density).roundToInt()

        val minW = ((if (isLandscape) 200 else 240) * density).roundToInt().coerceAtMost(usableW)
        val minH = ((if (isLandscape) 180 else 280) * density).roundToInt().coerceAtMost(usableH)
        val maxW = (usableW - marginPx * 2).coerceAtLeast(minW)
        val maxH = (usableH - marginPx * 2).coerceAtLeast(minH)

        val clampedW = rect.width.coerceIn(minW, maxW)
        val clampedH = rect.height.coerceIn(minH, maxH)

        val minX = insetLeftPx + marginPx
        val maxX = (screenWidthPx - insetRightPx - clampedW - marginPx).coerceAtLeast(minX)
        val minY = insetTopPx + marginPx
        val maxY = (screenHeightPx - insetBottomPx - clampedH - marginPx).coerceAtLeast(minY)

        return WindowRect(
            x = rect.x.coerceIn(minX, maxX),
            y = rect.y.coerceIn(minY, maxY),
            width = clampedW,
            height = clampedH
        )
    }
}
