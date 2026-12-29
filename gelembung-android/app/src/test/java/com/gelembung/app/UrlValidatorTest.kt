package com.gelembung.app

import com.gelembung.app.utils.UrlValidationError
import com.gelembung.app.utils.UrlValidationResult
import com.gelembung.app.utils.UrlValidator
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class UrlValidatorTest {

    @Test
    fun `valid https url passes`() {
        val result = UrlValidator.validate("https://web.whatsapp.com")
        assertTrue(result is UrlValidationResult.Valid)
        val valid = result as UrlValidationResult.Valid
        assertEquals("https://web.whatsapp.com", valid.normalizedUrl)
        assertFalse(valid.isHttpWarning)
    }

    @Test
    fun `bare domain normalizes to https`() {
        val result = UrlValidator.validate("web.telegram.org")
        assertTrue(result is UrlValidationResult.Valid)
        assertEquals("https://web.telegram.org", (result as UrlValidationResult.Valid).normalizedUrl)
    }

    @Test
    fun `empty url fails`() {
        val result = UrlValidator.validate("   ")
        assertEquals(UrlValidationResult.Invalid(UrlValidationError.EMPTY), result)
    }

    @Test
    fun `dangerous schemes are blocked`() {
        val samples = listOf(
            "javascript:alert(1)",
            "file:///etc/passwd",
            "content://com.android.contacts/contacts",
            "data:text/html,<h1>Hi</h1>",
            "intent://example.com#Intent;end"
        )
        samples.forEach { sample ->
            val result = UrlValidator.validate(sample, allowHttp = true)
            assertEquals(
                "Expected SCHEME_BLOCKED for $sample",
                UrlValidationResult.Invalid(UrlValidationError.SCHEME_BLOCKED),
                result
            )
        }
    }

    @Test
    fun `http blocked by default and allowed with warning when enabled`() {
        val blocked = UrlValidator.validate("http://example.com", allowHttp = false)
        assertEquals(UrlValidationResult.Invalid(UrlValidationError.HTTP_DISABLED), blocked)

        val allowed = UrlValidator.validate("http://example.com", allowHttp = true)
        assertTrue(allowed is UrlValidationResult.Valid)
        assertTrue((allowed as UrlValidationResult.Valid).isHttpWarning)
    }

    @Test
    fun `local and private hosts are blocked`() {
        val locals = listOf(
            "https://localhost/admin",
            "https://127.0.0.1",
            "https://192.168.1.1",
            "https://10.0.0.1"
        )
        locals.forEach { host ->
            val result = UrlValidator.validate(host)
            assertEquals(
                "Expected LOCAL_HOST_BLOCKED for $host",
                UrlValidationResult.Invalid(UrlValidationError.LOCAL_HOST_BLOCKED),
                result
            )
        }
    }
}
