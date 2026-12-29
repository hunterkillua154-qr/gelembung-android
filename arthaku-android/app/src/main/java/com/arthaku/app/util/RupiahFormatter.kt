package com.arthaku.app.util

import java.text.NumberFormat
import java.util.Locale
import kotlin.math.abs
import kotlin.math.roundToLong

object RupiahFormatter {
    private val indonesiaLocale = Locale("id", "ID")

    fun format(amount: Double, hideBalance: Boolean = false, withSign: Boolean = false): String {
        if (hideBalance) return "Rp ••••"
        val rounded = amount.roundToLong()
        val absValue = abs(rounded)
        val formatter = NumberFormat.getIntegerInstance(indonesiaLocale)
        val formattedNumber = formatter.format(absValue)
        val prefix = when {
            rounded < 0 -> "-Rp "
            withSign && rounded > 0 -> "+Rp "
            else -> "Rp "
        }
        return "$prefix$formattedNumber"
    }

    fun formatPercent(pct: Double, withSign: Boolean = true): String {
        val sign = when {
            pct > 0.005 && withSign -> "+"
            pct < -0.005 -> "-"
            else -> ""
        }
        return String.format(indonesiaLocale, "%s%.2f%%", sign, abs(pct))
    }

    fun formatUnits(units: Double, decimals: Int = 6): String {
        return String.format(indonesiaLocale, "%.${decimals}f", units)
            .trimEnd('0')
            .trimEnd(',')
    }

    fun formatCompact(amount: Double, hideBalance: Boolean = false): String {
        if (hideBalance) return "Rp ••••"
        val absVal = abs(amount)
        return when {
            absVal >= 1_000_000.0 -> String.format(indonesiaLocale, "Rp %.1f jt", amount / 1_000_000.0)
                .replace(",0 jt", " jt")
            absVal >= 1_000.0 -> String.format(indonesiaLocale, "Rp %.0f rb", amount / 1_000.0)
            else -> format(amount)
        }
    }
}
