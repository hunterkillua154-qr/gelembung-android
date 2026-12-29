package com.arthaku.app

import com.arthaku.app.util.RupiahFormatter
import org.junit.Assert.assertEquals
import org.junit.Test

class RupiahFormatterTest {
    @Test
    fun format_rupiah_uses_indonesian_dots() {
        assertEquals("Rp 1.250.000", RupiahFormatter.format(1_250_000.0))
        assertEquals("Rp 50.000", RupiahFormatter.format(50_000.0))
        assertEquals("+Rp 12.500", RupiahFormatter.format(12_500.0, withSign = true))
        assertEquals("-Rp 5.000", RupiahFormatter.format(-5_000.0))
        assertEquals("Rp ••••", RupiahFormatter.format(1_250_000.0, hideBalance = true))
    }
}
