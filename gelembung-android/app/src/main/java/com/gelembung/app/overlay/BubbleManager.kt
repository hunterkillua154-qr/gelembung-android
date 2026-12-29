package com.gelembung.app.overlay

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.text.TextUtils
import android.util.TypedValue
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.view.WindowManager
import android.view.animation.DecelerateInterpolator
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.core.content.ContextCompat
import com.gelembung.app.R
import com.gelembung.app.domain.model.AppSetting
import com.gelembung.app.domain.model.BubbleItem
import com.gelembung.app.domain.model.BubbleType
import com.gelembung.app.domain.usecase.BubbleGeometryCalculator
import com.gelembung.app.domain.usecase.PointInt
import com.gelembung.app.utils.AppLogger
import com.gelembung.app.utils.DeviceInfo
import com.gelembung.app.utils.PermissionManager
import kotlin.math.abs

/**
 * Mengelola balon mengambang dalam satu WindowManager dan satu Foreground Service.
 * Mendukung dua mode:
 * 1. Terpisah: setiap aplikasi memiliki balon sendiri di tepi layar.
 * 2. Satu balon utama (grouped): 1 balon lingkaran menampilkan menu vertikal ringkas
 *    ke bawah berisi 3-8+ aplikasi saat diketuk, lalu langsung menutup menu setelah dipilih.
 */
class BubbleManager(
    private val context: Context,
    private val onBubbleTap: (BubbleItem) -> Unit,
    private val onBubbleLongPress: (BubbleItem) -> Unit,
    private val onPositionCommitted: (Long, Float, Float) -> Unit,
    private val onPositionsBatchCommitted: (Map<Long, Pair<Float, Float>>) -> Unit
) {
    private val tag = "BubbleManager"
    private val windowManager = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    private val mainHandler = Handler(Looper.getMainLooper())
    private val touchSlop = ViewConfiguration.get(context).scaledTouchSlop

    private data class BubbleEntry(
        var item: BubbleItem,
        val view: BubbleView,
        val params: WindowManager.LayoutParams,
        var edgeX: Int = params.x,
        var isTucked: Boolean = false,
        var peekRunnable: Runnable? = null,
        var tuckAnimator: ValueAnimator? = null
    )

    private val entries = LinkedHashMap<Long, BubbleEntry>()
    private var currentItems: List<BubbleItem> = emptyList()
    private var currentSetting: AppSetting = AppSetting()
    private var activeHighlightId: Long? = null
    private val unreadCounts = HashMap<Long, Int>()

    // Menu vertikal ringkas ke bawah saat mode 1 balon utama aktif
    private var menuOverlayView: FrameLayout? = null
    private var isMenuOpen = false

    fun syncBubbles(items: List<BubbleItem>, setting: AppSetting) {
        if (!PermissionManager.canDrawOverlays(context)) {
            removeAll()
            return
        }

        val previousGrouped = currentSetting.bubblesGrouped
        currentItems = items
        currentSetting = setting

        if (!setting.allBubblesEnabled || items.isEmpty()) {
            removeAll()
            return
        }

        // Jika mode berubah antara terpisah dan 1 balon utama, reset view agar tidak ada duplikat
        if (previousGrouped != setting.bubblesGrouped) {
            closeMenu()
            removeAllBubbleViewsOnly()
        }

        if (setting.bubblesGrouped) {
            syncSingleMainBubble(items, setting)
        } else {
            closeMenu()
            syncSeparateBubbles(items, setting)
        }
    }

    private fun syncSingleMainBubble(items: List<BubbleItem>, setting: AppSetting) {
        val screen = DeviceInfo.getScreenBounds(context)
        val bubbleSizePx = screen.dpToPx(setting.bubbleSize)
        val primaryItem = items.first()

        // Pastikan hanya 1 balon utama yang tampil di layar
        val extras = entries.keys.filter { it != primaryItem.id }
        extras.forEach { removeBubble(it) }

        val displayBadgeCount = if (setting.badgeDetectionEnabled) {
            unreadCounts.values.sum().takeIf { it > 0 }
        } else {
            items.size.takeIf { it > 1 }
        }

        val existing = entries[primaryItem.id]
        if (existing == null) {
            val baseX = primaryItem.positionX.toInt()
            val baseY = if (primaryItem.positionY <= 0f) {
                screen.insetTopPx + screen.dpToPx(96)
            } else {
                primaryItem.positionY.toInt()
            }
            val snapped = if (setting.snapToEdge) {
                BubbleGeometryCalculator.snapToHorizontalEdge(
                    baseX, baseY, bubbleSizePx,
                    screen.widthPx, screen.heightPx,
                    screen.insetLeftPx, screen.insetTopPx, screen.insetRightPx, screen.insetBottomPx
                )
            } else {
                BubbleGeometryCalculator.clampBubblePosition(
                    baseX, baseY, bubbleSizePx,
                    screen.widthPx, screen.heightPx,
                    screen.insetLeftPx, screen.insetTopPx, screen.insetRightPx, screen.insetBottomPx
                )
            }
            addBubbleView(
                item = primaryItem,
                position = snapped,
                sizePx = bubbleSizePx,
                setting = setting,
                overrideIconKey = "forum",
                overrideBadgeCount = displayBadgeCount,
                isMainGroupBubble = true
            )
        } else {
            existing.item = primaryItem
            existing.view.bind(
                item = primaryItem.copy(icon = "forum"),
                sizeDp = setting.bubbleSize,
                opacity = setting.bubbleOpacity,
                unreadCount = displayBadgeCount
            )
            existing.view.setHighlighted(isMenuOpen || activeHighlightId != null)
            val clamped = BubbleGeometryCalculator.clampBubblePosition(
                existing.edgeX, existing.params.y, bubbleSizePx,
                screen.widthPx, screen.heightPx,
                screen.insetLeftPx, screen.insetTopPx, screen.insetRightPx, screen.insetBottomPx
            )
            existing.edgeX = clamped.x
            existing.params.width = bubbleSizePx
            existing.params.height = bubbleSizePx
            existing.params.y = clamped.y
            if (isMenuOpen || activeHighlightId != null) {
                cancelPendingPeek(existing)
                existing.isTucked = false
                existing.params.x = clamped.x
            } else if (existing.isTucked) {
                existing.params.x = calculateTuckedX(clamped.x, bubbleSizePx, screen)
            } else {
                existing.params.x = clamped.x
                schedulePeekIfIdle(existing, isMainGroupBubble = true)
            }
            safeUpdateViewLayout(existing.view, existing.params)
        }

        if (isMenuOpen) {
            closeMenu()
            openCompactVerticalMenu()
        }
    }

    private fun syncSeparateBubbles(items: List<BubbleItem>, setting: AppSetting) {
        val screen = DeviceInfo.getScreenBounds(context)
        val bubbleSizePx = screen.dpToPx(setting.bubbleSize)
        val activeIds = items.map { it.id }.toSet()

        val toRemove = entries.keys.filter { it !in activeIds }
        toRemove.forEach { removeBubble(it) }

        val otherPositions = HashMap<Long, PointInt>()
        items.forEachIndexed { index, item ->
            val existing = entries[item.id]
            val baseX = item.positionX.toInt()
            val baseY = if (item.positionY <= 0f) {
                screen.insetTopPx + screen.dpToPx(84 + index * (setting.bubbleSize + 12))
            } else {
                item.positionY.toInt()
            }

            if (existing == null) {
                val resolved = BubbleGeometryCalculator.resolveCollision(
                    targetId = item.id,
                    proposed = PointInt(baseX, baseY),
                    otherPositions = otherPositions,
                    bubbleSizePx = bubbleSizePx,
                    screenWidthPx = screen.widthPx,
                    screenHeightPx = screen.heightPx,
                    insetLeftPx = screen.insetLeftPx,
                    insetTopPx = screen.insetTopPx,
                    insetRightPx = screen.insetRightPx,
                    insetBottomPx = screen.insetBottomPx
                )
                val finalPos = if (setting.snapToEdge) {
                    BubbleGeometryCalculator.snapToHorizontalEdge(
                        resolved.x, resolved.y, bubbleSizePx,
                        screen.widthPx, screen.heightPx,
                        screen.insetLeftPx, screen.insetTopPx, screen.insetRightPx, screen.insetBottomPx
                    )
                } else {
                    resolved
                }
                otherPositions[item.id] = finalPos
                addBubbleView(
                    item = item,
                    position = finalPos,
                    sizePx = bubbleSizePx,
                    setting = setting,
                    overrideIconKey = null,
                    overrideBadgeCount = if (setting.badgeDetectionEnabled) unreadCounts[item.id] else null,
                    isMainGroupBubble = false
                )
            } else {
                existing.item = item
                existing.view.bind(
                    item = item,
                    sizeDp = setting.bubbleSize,
                    opacity = setting.bubbleOpacity,
                    unreadCount = if (setting.badgeDetectionEnabled) unreadCounts[item.id] else null
                )
                existing.view.setHighlighted(item.id == activeHighlightId)
                val clamped = BubbleGeometryCalculator.clampBubblePosition(
                    existing.edgeX, existing.params.y, bubbleSizePx,
                    screen.widthPx, screen.heightPx,
                    screen.insetLeftPx, screen.insetTopPx, screen.insetRightPx, screen.insetBottomPx
                )
                existing.edgeX = clamped.x
                existing.params.width = bubbleSizePx
                existing.params.height = bubbleSizePx
                existing.params.y = clamped.y
                if (item.id == activeHighlightId) {
                    cancelPendingPeek(existing)
                    existing.isTucked = false
                    existing.params.x = clamped.x
                } else if (existing.isTucked) {
                    existing.params.x = calculateTuckedX(clamped.x, bubbleSizePx, screen)
                } else {
                    existing.params.x = clamped.x
                    schedulePeekIfIdle(existing, isMainGroupBubble = false)
                }
                otherPositions[item.id] = clamped
                safeUpdateViewLayout(existing.view, existing.params)
            }
        }
    }

    /**
     * Menampilkan menu pilihan aplikasi vertikal ringkas (lebar 168dp) tepat di bawah balon utama.
     * Jika ruang di bawah tidak cukup, menu otomatis bergeser ke atas agar tidak terpotong.
     */
    private fun openCompactVerticalMenu() {
        if (!PermissionManager.canDrawOverlays(context)) return
        if (currentItems.isEmpty()) return
        val anchorEntry = entries.values.firstOrNull() ?: return

        closeMenu()

        val screen = DeviceInfo.getScreenBounds(context)
        val density = screen.density
        val bubbleSizePx = screen.dpToPx(currentSetting.bubbleSize)
        val menuWidthPx = (168f * density).toInt()
        val maxMenuHeightPx = (324f * density).toInt() // Cukup ~8 baris ringkas tanpa terlalu tinggi
        val rowHeightPx = (38f * density).toInt()
        val gapPx = (8f * density).toInt()

        val greenPrimary = ContextCompat.getColor(context, R.color.gelembung_green_primary)
        val borderColor = ContextCompat.getColor(context, R.color.gelembung_green_container)
        val textDark = ContextCompat.getColor(context, R.color.gelembung_text_dark)
        val textMuted = Color.parseColor("#4B6355")

        val estimatedMenuHeight = (currentItems.size * rowHeightPx + (12 * density).toInt())
            .coerceAtMost(maxMenuHeightPx)

        val anchorEdgeX = anchorEntry.edgeX
        val isLeftSide = anchorEdgeX + bubbleSizePx / 2 < screen.widthPx / 2
        val menuX = if (isLeftSide) {
            anchorEdgeX.coerceIn(
                screen.insetLeftPx + (8 * density).toInt(),
                (screen.widthPx - screen.insetRightPx - menuWidthPx - (8 * density).toInt()).coerceAtLeast(0)
            )
        } else {
            (anchorEdgeX + bubbleSizePx - menuWidthPx).coerceIn(
                screen.insetLeftPx + (8 * density).toInt(),
                (screen.widthPx - screen.insetRightPx - menuWidthPx - (8 * density).toInt()).coerceAtLeast(0)
            )
        }

        val belowY = anchorEntry.params.y + bubbleSizePx + gapPx
        val maxBottomY = screen.heightPx - screen.insetBottomPx - (8 * density).toInt()
        val menuY = if (belowY + estimatedMenuHeight <= maxBottomY) {
            belowY
        } else {
            (anchorEntry.params.y - estimatedMenuHeight - gapPx)
                .coerceAtLeast(screen.insetTopPx + (8 * density).toInt())
        }

        // Lapisan penuh transparan ringan untuk menutup menu saat pengguna mengetuk area luar
        val backdrop = FrameLayout(context).apply {
            setBackgroundColor(Color.TRANSPARENT)
            setOnClickListener { closeMenu() }
        }

        val card = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            background = GradientDrawable().apply {
                setColor(Color.WHITE)
                cornerRadius = 14f * density
                setStroke((1f * density).toInt().coerceAtLeast(1), borderColor)
            }
            setPadding((6 * density).toInt(), (6 * density).toInt(), (6 * density).toInt(), (6 * density).toInt())
            isClickable = true
        }

        val scrollView = ScrollView(context).apply {
            isVerticalScrollBarEnabled = false
        }
        val listLayout = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
        }

        currentItems.forEach { item ->
            val row = LinearLayout(context).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
                setPadding((6 * density).toInt(), (4 * density).toInt(), (6 * density).toInt(), (4 * density).toInt())
                minimumHeight = rowHeightPx
                background = GradientDrawable().apply {
                    cornerRadius = 10f * density
                    setColor(
                        if (item.id == activeHighlightId) borderColor else Color.TRANSPARENT
                    )
                }
                setOnClickListener {
                    closeMenu()
                    onBubbleTap(item)
                }
            }

            val iconCircle = FrameLayout(context).apply {
                background = GradientDrawable().apply {
                    shape = GradientDrawable.OVAL
                    setColor(greenPrimary)
                }
            }
            val iconImg = ImageView(context).apply {
                setImageResource(BubbleView.resolveIconDrawable(item.icon))
                setColorFilter(Color.WHITE)
                scaleType = ImageView.ScaleType.FIT_CENTER
            }
            val iconSmall = (14 * density).toInt()
            iconCircle.addView(iconImg, FrameLayout.LayoutParams(iconSmall, iconSmall, Gravity.CENTER))

            val circleSize = (26 * density).toInt()
            row.addView(
                iconCircle,
                LinearLayout.LayoutParams(circleSize, circleSize).apply {
                    marginEnd = (8 * density).toInt()
                }
            )

            val label = TextView(context).apply {
                text = item.name
                setTextColor(textDark)
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 12.5f)
                setTypeface(typeface, Typeface.NORMAL)
                maxLines = 1
                ellipsize = TextUtils.TruncateAt.END
            }
            row.addView(label, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))

            if (item.bubbleType == BubbleType.APP_SHORTCUT) {
                val hint = TextView(context).apply {
                    text = "App"
                    setTextColor(textMuted)
                    setTextSize(TypedValue.COMPLEX_UNIT_SP, 9.5f)
                    setPadding((4 * density).toInt(), 0, 0, 0)
                }
                row.addView(hint)
            }

            listLayout.addView(
                row,
                LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, rowHeightPx)
            )
        }

        scrollView.addView(
            listLayout,
            FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.WRAP_CONTENT)
        )
        card.addView(
            scrollView,
            LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT)
        )

        val cardParams = FrameLayout.LayoutParams(
            menuWidthPx,
            if (currentItems.size * rowHeightPx > maxMenuHeightPx) maxMenuHeightPx else FrameLayout.LayoutParams.WRAP_CONTENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            leftMargin = menuX
            topMargin = menuY
        }
        backdrop.addView(card, cardParams)

        val windowType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        } else {
            @Suppress("DEPRECATION")
            WindowManager.LayoutParams.TYPE_PHONE
        }
        val overlayParams = WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.MATCH_PARENT,
            windowType,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            PixelFormat.TRANSLUCENT
        )

        try {
            windowManager.addView(backdrop, overlayParams)
            menuOverlayView = backdrop
            isMenuOpen = true
            untuckBubble(anchorEntry, animate = true)
            anchorEntry.view.setHighlighted(true)
        } catch (e: WindowManager.BadTokenException) {
            AppLogger.e(tag, "BadTokenException saat membuka menu balon", e)
        } catch (e: SecurityException) {
            AppLogger.e(tag, "Izin overlay dicabut saat membuka menu balon", e)
        } catch (e: RuntimeException) {
            AppLogger.e(tag, "Gagal membuka menu pilihan balon", e)
        }
    }

    fun closeMenu() {
        val view = menuOverlayView
        menuOverlayView = null
        isMenuOpen = false
        if (view != null) {
            try {
                windowManager.removeView(view)
            } catch (e: IllegalArgumentException) {
                AppLogger.w(tag, "Overlay menu balon sudah dilepas sebelumnya", e)
            } catch (e: RuntimeException) {
                AppLogger.w(tag, "Gagal melepas overlay menu balon", e)
            }
        }
        if (currentSetting.bubblesGrouped) {
            entries.values.firstOrNull()?.let { entry ->
                entry.view.setHighlighted(activeHighlightId != null)
                schedulePeekIfIdle(entry, isMainGroupBubble = true)
            }
        }
    }

    fun setHighlightedBubble(bubbleId: Long?) {
        activeHighlightId = bubbleId
        if (currentSetting.bubblesGrouped) {
            entries.values.firstOrNull()?.let { entry ->
                val active = isMenuOpen || bubbleId != null
                entry.view.setHighlighted(active)
                if (active) {
                    untuckBubble(entry, animate = true)
                } else {
                    schedulePeekIfIdle(entry, isMainGroupBubble = true)
                }
            }
        } else {
            entries.forEach { (id, entry) ->
                val active = id == bubbleId
                entry.view.setHighlighted(active)
                if (active) {
                    untuckBubble(entry, animate = true)
                } else {
                    schedulePeekIfIdle(entry, isMainGroupBubble = false)
                }
            }
        }
    }

    fun updateBadgeCount(bubbleId: Long, count: Int?) {
        if (count == null || count <= 0) {
            unreadCounts.remove(bubbleId)
        } else {
            unreadCounts[bubbleId] = count
        }
        if (currentSetting.bubblesGrouped) {
            val total = unreadCounts.values.sum().takeIf { it > 0 }
                ?: currentItems.size.takeIf { it > 1 }
            entries.values.firstOrNull()?.view?.setUnreadCount(total)
        } else {
            entries[bubbleId]?.view?.setUnreadCount(count)
        }
    }

    fun clearAllBadges() {
        unreadCounts.clear()
        if (currentSetting.bubblesGrouped) {
            val count = currentItems.size.takeIf { it > 1 }
            entries.values.firstOrNull()?.view?.setUnreadCount(count)
        } else {
            entries.values.forEach { it.view.setUnreadCount(null) }
        }
    }

    fun onConfigurationChanged() {
        closeMenu()
        if (entries.isEmpty()) return
        val screen = DeviceInfo.getScreenBounds(context)
        val bubbleSizePx = screen.dpToPx(currentSetting.bubbleSize)
        entries.values.forEach { entry ->
            cancelPendingPeek(entry)
            val adjusted = if (currentSetting.snapToEdge) {
                BubbleGeometryCalculator.snapToHorizontalEdge(
                    entry.edgeX, entry.params.y, bubbleSizePx,
                    screen.widthPx, screen.heightPx,
                    screen.insetLeftPx, screen.insetTopPx, screen.insetRightPx, screen.insetBottomPx
                )
            } else {
                BubbleGeometryCalculator.clampBubblePosition(
                    entry.edgeX, entry.params.y, bubbleSizePx,
                    screen.widthPx, screen.heightPx,
                    screen.insetLeftPx, screen.insetTopPx, screen.insetRightPx, screen.insetBottomPx
                )
            }
            entry.edgeX = adjusted.x
            entry.params.y = adjusted.y
            entry.isTucked = false
            entry.params.x = adjusted.x
            safeUpdateViewLayout(entry.view, entry.params)
            schedulePeekIfIdle(entry, isMainGroupBubble = currentSetting.bubblesGrouped)
        }
    }

    fun removeAll() {
        closeMenu()
        mainHandler.removeCallbacksAndMessages(null)
        removeAllBubbleViewsOnly()
    }

    private fun removeAllBubbleViewsOnly() {
        val keys = entries.keys.toList()
        keys.forEach { removeBubble(it) }
    }

    fun getVisibleCount(): Int = entries.size

    private fun addBubbleView(
        item: BubbleItem,
        position: PointInt,
        sizePx: Int,
        setting: AppSetting,
        overrideIconKey: String?,
        overrideBadgeCount: Int?,
        isMainGroupBubble: Boolean
    ) {
        val view = BubbleView(context, item.id).apply {
            val displayItem = if (overrideIconKey != null) item.copy(icon = overrideIconKey) else item
            bind(displayItem, setting.bubbleSize, setting.bubbleOpacity, overrideBadgeCount)
            setHighlighted(if (isMainGroupBubble) isMenuOpen || activeHighlightId != null else item.id == activeHighlightId)
        }

        val params = createOverlayParams(sizePx, position.x, position.y)
        val entry = BubbleEntry(item = item, view = view, params = params)
        attachTouchListener(entry, isMainGroupBubble = isMainGroupBubble)

        try {
            windowManager.addView(view, params)
            entries[item.id] = entry
            schedulePeekIfIdle(entry, isMainGroupBubble = isMainGroupBubble)
        } catch (e: WindowManager.BadTokenException) {
            AppLogger.e(tag, "BadTokenException saat menambahkan balon overlay", e)
        } catch (e: SecurityException) {
            AppLogger.e(tag, "Izin overlay dicabut saat menambahkan balon", e)
        } catch (e: IllegalArgumentException) {
            AppLogger.e(tag, "WindowManager menolak view balon duplikat", e)
        }
    }

    private fun removeBubble(id: Long) {
        val entry = entries.remove(id) ?: return
        cancelPendingPeek(entry)
        entry.view.cancelAnimations()
        entry.view.setOnTouchListener(null)
        try {
            windowManager.removeView(entry.view)
        } catch (e: IllegalArgumentException) {
            AppLogger.w(tag, "View balon id=$id sudah dilepas sebelumnya", e)
        } catch (e: RuntimeException) {
            AppLogger.w(tag, "Gagal melepas view balon id=$id", e)
        }
    }

    private fun attachTouchListener(entry: BubbleEntry, isMainGroupBubble: Boolean) {
        var initialX = 0
        var initialY = 0
        var initialTouchX = 0f
        var initialTouchY = 0f
        var isDragging = false
        var longPressTriggered = false
        var wasTuckedOnDown = false

        val longPressRunnable = Runnable {
            if (!isDragging) {
                longPressTriggered = true
                closeMenu()
                onBubbleLongPress(entry.item)
            }
        }

        entry.view.setOnTouchListener { _, event ->
            when (event.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    wasTuckedOnDown = entry.isTucked
                    if (wasTuckedOnDown) {
                        untuckBubble(entry, animate = true)
                    } else {
                        cancelPendingPeek(entry)
                    }
                    initialX = entry.edgeX
                    initialY = entry.params.y
                    initialTouchX = event.rawX
                    initialTouchY = event.rawY
                    isDragging = false
                    longPressTriggered = false
                    entry.view.setPressedVisual(true)
                    mainHandler.postDelayed(
                        longPressRunnable,
                        ViewConfiguration.getLongPressTimeout().toLong()
                    )
                    true
                }

                MotionEvent.ACTION_MOVE -> {
                    val dx = (event.rawX - initialTouchX).toInt()
                    val dy = (event.rawY - initialTouchY).toInt()
                    if (!isDragging && (abs(dx) > touchSlop || abs(dy) > touchSlop)) {
                        isDragging = true
                        mainHandler.removeCallbacks(longPressRunnable)
                        cancelPendingPeek(entry)
                        entry.isTucked = false
                        closeMenu()
                    }
                    if (isDragging) {
                        val screen = DeviceInfo.getScreenBounds(context)
                        val bubbleSizePx = screen.dpToPx(currentSetting.bubbleSize)
                        val clamped = BubbleGeometryCalculator.clampBubblePosition(
                            x = initialX + dx,
                            y = initialY + dy,
                            bubbleSizePx = bubbleSizePx,
                            screenWidthPx = screen.widthPx,
                            screenHeightPx = screen.heightPx,
                            insetLeftPx = screen.insetLeftPx,
                            insetTopPx = screen.insetTopPx,
                            insetRightPx = screen.insetRightPx,
                            insetBottomPx = screen.insetBottomPx
                        )
                        entry.edgeX = clamped.x
                        entry.params.x = clamped.x
                        entry.params.y = clamped.y
                        safeUpdateViewLayout(entry.view, entry.params)
                    }
                    true
                }

                MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                    mainHandler.removeCallbacks(longPressRunnable)
                    entry.view.setPressedVisual(false)
                    if (event.actionMasked == MotionEvent.ACTION_UP && !isDragging && !longPressTriggered) {
                        entry.view.performClick()
                        if (wasTuckedOnDown) {
                            // Sentuhan pertama saat ngumpet hanya mengeluarkan balon agar aman dari kepencet tak sengaja
                            schedulePeekIfIdle(entry, isMainGroupBubble = isMainGroupBubble)
                        } else if (isMainGroupBubble && currentItems.size > 1) {
                            if (isMenuOpen) closeMenu() else openCompactVerticalMenu()
                        } else {
                            onBubbleTap(entry.item)
                            schedulePeekIfIdle(entry, isMainGroupBubble = isMainGroupBubble)
                        }
                    } else if (isDragging) {
                        val screen = DeviceInfo.getScreenBounds(context)
                        val bubbleSizePx = screen.dpToPx(currentSetting.bubbleSize)
                        val proposed = PointInt(entry.params.x, entry.params.y)
                        val snapped = if (currentSetting.snapToEdge) {
                            BubbleGeometryCalculator.snapToHorizontalEdge(
                                proposed.x, proposed.y, bubbleSizePx,
                                screen.widthPx, screen.heightPx,
                                screen.insetLeftPx, screen.insetTopPx, screen.insetRightPx, screen.insetBottomPx
                            )
                        } else {
                            proposed
                        }

                        val finalPos = if (isMainGroupBubble) {
                            val batch = currentItems.associate { it.id to (snapped.x.toFloat() to snapped.y.toFloat()) }
                            if (batch.isNotEmpty()) onPositionsBatchCommitted(batch)
                            snapped
                        } else {
                            val otherPositions = entries
                                .filterKeys { it != entry.item.id }
                                .mapValues { PointInt(it.value.edgeX, it.value.params.y) }
                            val resolved = BubbleGeometryCalculator.resolveCollision(
                                targetId = entry.item.id,
                                proposed = snapped,
                                otherPositions = otherPositions,
                                bubbleSizePx = bubbleSizePx,
                                screenWidthPx = screen.widthPx,
                                screenHeightPx = screen.heightPx,
                                insetLeftPx = screen.insetLeftPx,
                                insetTopPx = screen.insetTopPx,
                                insetRightPx = screen.insetRightPx,
                                insetBottomPx = screen.insetBottomPx
                            )
                            onPositionCommitted(entry.item.id, resolved.x.toFloat(), resolved.y.toFloat())
                            resolved
                        }
                        entry.edgeX = finalPos.x
                        entry.params.x = finalPos.x
                        entry.params.y = finalPos.y
                        safeUpdateViewLayout(entry.view, entry.params)
                        schedulePeekIfIdle(entry, isMainGroupBubble = isMainGroupBubble)
                        AppLogger.d(tag, "Posisi balon id=${entry.item.id} diperbarui (${finalPos.x}, ${finalPos.y})")
                    } else {
                        schedulePeekIfIdle(entry, isMainGroupBubble = isMainGroupBubble)
                    }
                    true
                }

                else -> false
            }
        }
    }

    private fun calculateTuckedX(
        edgeX: Int,
        bubbleSizePx: Int,
        screen: com.gelembung.app.utils.ScreenBounds
    ): Int {
        val tuckOffset = (bubbleSizePx * EDGE_TUCK_RATIO).toInt()
        val isLeftSide = edgeX + bubbleSizePx / 2 < screen.widthPx / 2
        return if (isLeftSide) {
            edgeX - tuckOffset - 8
        } else {
            edgeX + tuckOffset + 8
        }
    }

    private fun isEntryIdleForPeek(entry: BubbleEntry, isMainGroupBubble: Boolean): Boolean {
        val isActive = if (isMainGroupBubble) {
            isMenuOpen || activeHighlightId != null
        } else {
            entry.item.id == activeHighlightId
        }
        return !isActive && entries.containsKey(entry.item.id)
    }

    private fun schedulePeekIfIdle(entry: BubbleEntry, isMainGroupBubble: Boolean) {
        cancelPendingPeek(entry)
        if (!isEntryIdleForPeek(entry, isMainGroupBubble)) return
        val runnable = Runnable {
            entry.peekRunnable = null
            if (!isEntryIdleForPeek(entry, isMainGroupBubble)) return@Runnable
            tuckBubble(entry)
        }
        entry.peekRunnable = runnable
        mainHandler.postDelayed(runnable, PEEK_IDLE_DELAY_MS)
    }

    private fun cancelPendingPeek(entry: BubbleEntry) {
        entry.peekRunnable?.let { mainHandler.removeCallbacks(it) }
        entry.peekRunnable = null
        entry.tuckAnimator?.cancel()
        entry.tuckAnimator = null
    }

    private fun tuckBubble(entry: BubbleEntry) {
        val screen = DeviceInfo.getScreenBounds(context)
        val bubbleSizePx = screen.dpToPx(currentSetting.bubbleSize)
        val targetX = calculateTuckedX(entry.edgeX, bubbleSizePx, screen)
        entry.isTucked = true
        animateBubbleX(entry, targetX)
    }

    private fun untuckBubble(entry: BubbleEntry, animate: Boolean) {
        cancelPendingPeek(entry)
        entry.isTucked = false
        if (animate) {
            animateBubbleX(entry, entry.edgeX)
        } else {
            entry.params.x = entry.edgeX
            safeUpdateViewLayout(entry.view, entry.params)
        }
    }

    private fun animateBubbleX(entry: BubbleEntry, targetX: Int) {
        entry.tuckAnimator?.cancel()
        val startX = entry.params.x
        if (startX == targetX) return
        entry.tuckAnimator = ValueAnimator.ofInt(startX, targetX).apply {
            duration = PEEK_ANIM_DURATION_MS
            interpolator = DecelerateInterpolator()
            addUpdateListener { anim ->
                entry.params.x = anim.animatedValue as Int
                safeUpdateViewLayout(entry.view, entry.params)
            }
            start()
        }
    }

    companion object {
        private const val EDGE_TUCK_RATIO = 0.45f
        private const val PEEK_IDLE_DELAY_MS = 2200L
        private const val PEEK_ANIM_DURATION_MS = 180L
    }

    private fun safeUpdateViewLayout(view: BubbleView, params: WindowManager.LayoutParams) {
        try {
            if (view.isAttachedToWindow) {
                windowManager.updateViewLayout(view, params)
            }
        } catch (e: IllegalArgumentException) {
            AppLogger.w(tag, "View balon belum/sudah tidak terpasang saat update layout", e)
        } catch (e: RuntimeException) {
            AppLogger.w(tag, "Gagal memperbarui layout balon", e)
        }
    }

    private fun createOverlayParams(sizePx: Int, x: Int, y: Int): WindowManager.LayoutParams {
        val windowType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        } else {
            @Suppress("DEPRECATION")
            WindowManager.LayoutParams.TYPE_PHONE
        }

        return WindowManager.LayoutParams(
            sizePx,
            sizePx,
            windowType,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            this.x = x
            this.y = y
        }
    }
}
