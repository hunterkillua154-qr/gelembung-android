package com.arthaku.app.data.remote

import com.arthaku.app.data.local.entity.AssetCategory
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

data class MarketPriceSyncResult(
    val btcPriceIdr: Double?,
    val etfQqqPriceIdr: Double?,
    val usdToIdrRate: Double?,
    val fetchedAt: Long = System.currentTimeMillis()
)

object MarketPriceSyncService {

    suspend fun fetchPublicMarketPricesIdr(): MarketPriceSyncResult = withContext(Dispatchers.IO) {
        val btcIdr = fetchBtcIdrFromIndodax() ?: fetchBtcIdrFromCoinGecko()
        val usdIdr = fetchUsdToIdrRate()
        val qqqUsd = fetchQqqUsdPrice()
        val qqqIdr = if (usdIdr != null && qqqUsd != null && usdIdr > 0 && qqqUsd > 0) {
            qqqUsd * usdIdr
        } else {
            null
        }

        MarketPriceSyncResult(
            btcPriceIdr = btcIdr,
            etfQqqPriceIdr = qqqIdr,
            usdToIdrRate = usdIdr,
            fetchedAt = System.currentTimeMillis()
        )
    }

    private fun fetchBtcIdrFromIndodax(): Double? = runCatching {
        val raw = httpGet("https://indodax.com/api/ticker/btcidr")
        val json = JSONObject(raw)
        json.getJSONObject("ticker").getString("last").toDoubleOrNull()?.takeIf { it > 0.0 }
    }.getOrNull()

    private fun fetchBtcIdrFromCoinGecko(): Double? = runCatching {
        val raw = httpGet("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=idr")
        val json = JSONObject(raw)
        json.getJSONObject("bitcoin").getDouble("idr").takeIf { it > 0.0 }
    }.getOrNull()

    private fun fetchUsdToIdrRate(): Double? = runCatching {
        val raw = httpGet("https://open.er-api.com/v6/latest/USD")
        val json = JSONObject(raw)
        json.getJSONObject("rates").getDouble("IDR").takeIf { it > 0.0 }
    }.getOrNull()

    private fun fetchQqqUsdPrice(): Double? = runCatching {
        val raw = httpGet("https://query1.finance.yahoo.com/v8/finance/chart/QQQ?interval=1d&range=1d")
        val json = JSONObject(raw)
        val meta = json.getJSONObject("chart")
            .getJSONArray("result")
            .getJSONObject(0)
            .getJSONObject("meta")
        meta.getDouble("regularMarketPrice").takeIf { it > 0.0 }
    }.getOrNull()

    private fun httpGet(urlString: String): String {
        val conn = (URL(urlString).openConnection() as HttpURLConnection).apply {
            requestMethod = "GET"
            connectTimeout = 8_000
            readTimeout = 8_000
            setRequestProperty("User-Agent", "Arthaku-Android/1.0")
        }
        return try {
            if (conn.responseCode in 200..299) {
                conn.inputStream.bufferedReader(Charsets.UTF_8).use { it.readText() }
            } else {
                ""
            }
        } finally {
            conn.disconnect()
        }
    }

    fun estimateWeeklyReksadanaPrice(
        lastKnownPrice: Double,
        annualReturnPct: Double
    ): Double {
        if (lastKnownPrice <= 0.0) return 1_762.0
        val weeklyRate = (annualReturnPct / 100.0) / 52.0
        return lastKnownPrice * (1.0 + weeklyRate)
    }

    fun assetCategoryOrder(): List<String> = listOf(
        AssetCategory.REKSADANA.id,
        AssetCategory.ETF.id,
        AssetCategory.BTC.id
    )
}
