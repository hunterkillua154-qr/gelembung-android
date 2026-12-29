package com.gelembung.app

import com.gelembung.app.domain.usecase.BubbleGeometryCalculator
import com.gelembung.app.domain.usecase.PointInt
import com.gelembung.app.domain.usecase.WindowRect
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class BubbleGeometryCalculatorTest {

    @Test
    fun `snapToHorizontalEdge snaps left when x is on left half`() {
        val snapped = BubbleGeometryCalculator.snapToHorizontalEdge(
            x = 200,
            y = 400,
            bubbleSizePx = 150,
            screenWidthPx = 1080,
            screenHeightPx = 2200,
            insetLeftPx = 0,
            insetTopPx = 80,
            insetRightPx = 0,
            insetBottomPx = 120
        )
        assertEquals(8, snapped.x)
        assertEquals(400, snapped.y)
    }

    @Test
    fun `snapToHorizontalEdge snaps right when x is on right half`() {
        val snapped = BubbleGeometryCalculator.snapToHorizontalEdge(
            x = 800,
            y = 400,
            bubbleSizePx = 150,
            screenWidthPx = 1080,
            screenHeightPx = 2200,
            insetLeftPx = 0,
            insetTopPx = 80,
            insetRightPx = 0,
            insetBottomPx = 120
        )
        assertEquals(1080 - 150 - 8, snapped.x)
    }

    @Test
    fun `resolveCollision pushes overlapping bubble away`() {
        val result = BubbleGeometryCalculator.resolveCollision(
            targetId = 2L,
            proposed = PointInt(8, 300),
            otherPositions = mapOf(1L to PointInt(8, 300)),
            bubbleSizePx = 150,
            screenWidthPx = 1080,
            screenHeightPx = 2200,
            insetLeftPx = 0,
            insetTopPx = 80,
            insetRightPx = 0,
            insetBottomPx = 120,
            spacingPx = 16
        )
        assertTrue(kotlin.math.abs(result.y - 300) >= 166)
    }

    @Test
    fun `clampWindowRect keeps floating window within insets`() {
        val clamped = BubbleGeometryCalculator.clampWindowRect(
            rect = WindowRect(x = -50, y = 0, width = 5000, height = 5000),
            screenWidthPx = 1080,
            screenHeightPx = 2200,
            insetLeftPx = 0,
            insetTopPx = 80,
            insetRightPx = 0,
            insetBottomPx = 120,
            density = 3f
        )
        assertTrue(clamped.x >= 0)
        assertTrue(clamped.y >= 80)
        assertTrue(clamped.width <= 1080)
        assertTrue(clamped.height <= 2200 - 80 - 120)
    }

    @Test
    fun `calculateInitialWindowRect uses compact side width in landscape`() {
        val rect = BubbleGeometryCalculator.calculateInitialWindowRect(
            screenWidthPx = 2400,
            screenHeightPx = 1080,
            insetLeftPx = 80,
            insetTopPx = 40,
            insetRightPx = 80,
            insetBottomPx = 40,
            density = 3f
        )
        val usableW = 2400 - 160
        val usableH = 1080 - 80
        assertTrue(rect.width <= (usableW * 0.50f).toInt())
        assertTrue(rect.width >= (usableW * 0.30f).toInt())
        assertTrue(rect.height <= usableH)
        assertTrue(rect.x + rect.width / 2 > 1200)
    }

    @Test
    fun `clampWindowRect allows compact height in landscape`() {
        val clamped = BubbleGeometryCalculator.clampWindowRect(
            rect = WindowRect(x = 1200, y = 60, width = 700, height = 580),
            screenWidthPx = 2400,
            screenHeightPx = 1080,
            insetLeftPx = 80,
            insetTopPx = 40,
            insetRightPx = 80,
            insetBottomPx = 40,
            density = 3f
        )
        assertEquals(580, clamped.height)
    }
}
