package com.gelembung.app.overlay

import android.content.Context
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.util.TypedValue
import android.view.Gravity
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.TextView
import androidx.core.content.ContextCompat
import com.gelembung.app.R
import com.gelembung.app.domain.model.BubbleItem

/**
 * View balon lingkaran ringan (default 56dp) menggunakan drawable vektor generik
 * tanpa bitmap besar, tanpa gradien berat, dan tanpa animasi berjalan.
 */
class BubbleView(
    context: Context,
    val bubbleId: Long
) : FrameLayout(context) {

    private val circleBackground: GradientDrawable = GradientDrawable().apply {
        shape = GradientDrawable.OVAL
        setColor(ContextCompat.getColor(context, R.color.gelembung_green_primary))
        setStroke(dpToPx(2), Color.WHITE)
    }

    private val iconView: ImageView = ImageView(context).apply {
        scaleType = ImageView.ScaleType.FIT_CENTER
        setColorFilter(Color.WHITE)
    }

    private val badgeBackground: GradientDrawable = GradientDrawable().apply {
        shape = GradientDrawable.OVAL
        setColor(ContextCompat.getColor(context, R.color.gelembung_error))
        setStroke(dpToPx(1), Color.WHITE)
    }

    private val badgeView: TextView = TextView(context).apply {
        background = badgeBackground
        setTextColor(Color.WHITE)
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 10f)
        setTypeface(typeface, Typeface.BOLD)
        gravity = Gravity.CENTER
        visibility = GONE
    }

    private var baseOpacity: Float = 0.92f
    private var isHighlightedState: Boolean = false
    private var isPressedState: Boolean = false

    init {
        background = circleBackground
        val iconParams = LayoutParams(dpToPx(24), dpToPx(24), Gravity.CENTER)
        addView(iconView, iconParams)

        val badgeSize = dpToPx(18)
        val badgeParams = LayoutParams(badgeSize, badgeSize, Gravity.TOP or Gravity.END)
        addView(badgeView, badgeParams)

        isClickable = true
        isFocusable = false
        applyVisualState(animate = false)
    }

    fun bind(item: BubbleItem, sizeDp: Int, opacity: Float, unreadCount: Int?) {
        contentDescription = item.name
        baseOpacity = opacity.coerceIn(0.4f, 1.0f)
        iconView.setImageResource(resolveIconDrawable(item.icon))

        val iconSizePx = dpToPx((sizeDp * 0.44f).toInt().coerceAtLeast(20))
        iconView.layoutParams = (iconView.layoutParams as LayoutParams).apply {
            width = iconSizePx
            height = iconSizePx
            gravity = Gravity.CENTER
        }

        if (unreadCount != null && unreadCount > 0) {
            badgeView.text = if (unreadCount > 9) "9+" else unreadCount.toString()
            badgeView.visibility = VISIBLE
        } else {
            badgeView.visibility = GONE
        }
        applyVisualState(animate = false)
    }

    fun setHighlighted(highlighted: Boolean) {
        if (isHighlightedState == highlighted) return
        isHighlightedState = highlighted
        val colorRes = if (highlighted) R.color.gelembung_green_dark else R.color.gelembung_green_primary
        circleBackground.setColor(ContextCompat.getColor(context, colorRes))
        applyVisualState(animate = true)
    }

    fun setPressedVisual(pressed: Boolean) {
        if (isPressedState == pressed) return
        isPressedState = pressed
        applyVisualState(animate = true)
    }

    private fun applyVisualState(animate: Boolean) {
        val targetScale = when {
            isPressedState -> SCALE_PRESSED
            isHighlightedState -> SCALE_ACTIVE
            else -> SCALE_IDLE
        }
        val targetAlpha = when {
            isPressedState -> 1.0f
            isHighlightedState -> baseOpacity
            else -> (baseOpacity * IDLE_ALPHA_FACTOR).coerceAtLeast(0.32f)
        }

        animate().cancel()
        if (animate) {
            animate()
                .scaleX(targetScale)
                .scaleY(targetScale)
                .alpha(targetAlpha)
                .setDuration(SCALE_ANIM_DURATION_MS)
                .start()
        } else {
            scaleX = targetScale
            scaleY = targetScale
            alpha = targetAlpha
        }
    }

    fun cancelAnimations() {
        animate().cancel()
    }

    fun setUnreadCount(count: Int?) {
        if (count != null && count > 0) {
            badgeView.text = if (count > 9) "9+" else count.toString()
            badgeView.visibility = VISIBLE
        } else {
            badgeView.visibility = GONE
        }
    }

    private fun dpToPx(dp: Int): Int {
        return (dp * resources.displayMetrics.density + 0.5f).toInt()
    }

    companion object {
        private const val SCALE_IDLE = 0.84f
        private const val SCALE_ACTIVE = 1.0f
        private const val SCALE_PRESSED = 1.08f
        private const val IDLE_ALPHA_FACTOR = 0.82f
        private const val SCALE_ANIM_DURATION_MS = 120L

        fun resolveIconDrawable(iconKey: String): Int {
            return when (iconKey) {
                "chat" -> R.drawable.ic_bubble_chat
                "globe" -> R.drawable.ic_bubble_globe
                "group" -> R.drawable.ic_bubble_group
                "mail" -> R.drawable.ic_bubble_mail
                "forum" -> R.drawable.ic_bubble_forum
                "camera" -> R.drawable.ic_bubble_camera
                "megaphone" -> R.drawable.ic_bubble_megaphone
                "shortcut" -> R.drawable.ic_bubble_shortcut
                else -> R.drawable.ic_bubble_chat
            }
        }
    }
}
