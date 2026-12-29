package com.gelembung.app.domain.model

enum class PresetCompatibilityNote {
    WHATSAPP_LINKED_DEVICE,
    MAY_LIMIT_WEBVIEW,
    STANDARD_WEB
}

data class ServicePreset(
    val id: String,
    val name: String,
    val url: String,
    val iconKey: String,
    val suggestedPackageName: String,
    val defaultType: BubbleType,
    val note: PresetCompatibilityNote
)

/**
 * Daftar preset layanan komunikasi/sosial resmi menggunakan ikon generik (tanpa logo merek dagang).
 */
object ServicePresets {
    val ALL: List<ServicePreset> = listOf(
        ServicePreset(
            id = "whatsapp_web",
            name = "WhatsApp Web",
            url = "https://web.whatsapp.com",
            iconKey = "chat",
            suggestedPackageName = "com.whatsapp",
            defaultType = BubbleType.WEB,
            note = PresetCompatibilityNote.WHATSAPP_LINKED_DEVICE
        ),
        ServicePreset(
            id = "telegram_web",
            name = "Telegram Web",
            url = "https://web.telegram.org",
            iconKey = "megaphone",
            suggestedPackageName = "org.telegram.messenger",
            defaultType = BubbleType.WEB,
            note = PresetCompatibilityNote.STANDARD_WEB
        ),
        ServicePreset(
            id = "instagram",
            name = "Instagram",
            url = "https://www.instagram.com",
            iconKey = "camera",
            suggestedPackageName = "com.instagram.android",
            defaultType = BubbleType.WEB,
            note = PresetCompatibilityNote.MAY_LIMIT_WEBVIEW
        ),
        ServicePreset(
            id = "x_twitter",
            name = "X (Twitter)",
            url = "https://x.com",
            iconKey = "globe",
            suggestedPackageName = "com.twitter.android",
            defaultType = BubbleType.WEB,
            note = PresetCompatibilityNote.MAY_LIMIT_WEBVIEW
        ),
        ServicePreset(
            id = "facebook",
            name = "Facebook",
            url = "https://m.facebook.com",
            iconKey = "group",
            suggestedPackageName = "com.facebook.katana",
            defaultType = BubbleType.WEB,
            note = PresetCompatibilityNote.MAY_LIMIT_WEBVIEW
        ),
        ServicePreset(
            id = "messenger",
            name = "Messenger",
            url = "https://www.messenger.com",
            iconKey = "forum",
            suggestedPackageName = "com.facebook.orca",
            defaultType = BubbleType.APP_SHORTCUT,
            note = PresetCompatibilityNote.MAY_LIMIT_WEBVIEW
        ),
        ServicePreset(
            id = "discord",
            name = "Discord",
            url = "https://discord.com/app",
            iconKey = "forum",
            suggestedPackageName = "com.discord",
            defaultType = BubbleType.WEB,
            note = PresetCompatibilityNote.MAY_LIMIT_WEBVIEW
        ),
        ServicePreset(
            id = "email_web",
            name = "Web Mail",
            url = "https://mail.google.com",
            iconKey = "mail",
            suggestedPackageName = "",
            defaultType = BubbleType.WEB,
            note = PresetCompatibilityNote.MAY_LIMIT_WEBVIEW
        )
    )
}
