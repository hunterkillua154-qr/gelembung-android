package com.arthaku.app.data.local.entity

enum class AssetCategory(val id: String) {
    REKSADANA("REKSADANA"),
    ETF("ETF"),
    BTC("BTC");

    companion object {
        fun fromId(id: String): AssetCategory =
            entries.firstOrNull { it.id == id } ?: REKSADANA
    }
}

enum class TransactionType(val labelId: String) {
    BUY("Beli"),
    SELL("Jual"),
    INITIAL_TOP_UP("Top Up Awal")
}
