package com.arthaku.app.domain.model

enum class LevelTier(
    val levelNumber: Int,
    val title: String,
    val minXp: Int,
    val primaryColorHex: Long,
    val secondaryColorHex: Long,
    val description: String
) {
    PEMULA(
        levelNumber = 1,
        title = "Pemula",
        minXp = 0,
        primaryColorHex = 0xFFCD7F32, // Perunggu
        secondaryColorHex = 0xFF8C5220,
        description = "Langkah awal membangun kebiasaan menabung rutin."
    ),
    PENABUNG(
        levelNumber = 2,
        title = "Penabung",
        minXp = 100,
        primaryColorHex = 0xFFC0C7D6, // Perak
        secondaryColorHex = 0xFF7D879C,
        description = "Ritme menabung bulanan mulai terbentuk dengan mantap."
    ),
    KONSISTEN(
        levelNumber = 3,
        title = "Konsisten",
        minXp = 300,
        primaryColorHex = 0xFFD4AF37, // Emas
        secondaryColorHex = 0xFF947214,
        description = "Setia menjalankan rencana tanpa terpengaruh naik-turun pasar."
    ),
    DISIPLIN(
        levelNumber = 4,
        title = "Disiplin",
        minXp = 600,
        primaryColorHex = 0xFF2ECC8F, // Zamrud
        secondaryColorHex = 0xFF188C5E,
        description = "Konsistensi teruji di berbagai kondisi portofolio."
    ),
    STRATEGIS(
        levelNumber = 5,
        title = "Strategis",
        minXp = 1_000,
        primaryColorHex = 0xFF4F8CFF, // Safir
        secondaryColorHex = 0xFF2858C4,
        description = "Mengelola diversifikasi dan porsi aset dengan kepala dingin."
    ),
    VETERAN(
        levelNumber = 6,
        title = "Veteran",
        minXp = 1_600,
        primaryColorHex = 0xFFA855F7, // Ungu-Emas
        secondaryColorHex = 0xFFD4AF37,
        description = "Pengalaman panjang menjaga komitmen investasi jangka panjang."
    ),
    LEGENDA(
        levelNumber = 7,
        title = "Legenda",
        minXp = 2_500,
        primaryColorHex = 0xFF7CE8FF, // Emas Berlian
        secondaryColorHex = 0xFFD4AF37,
        description = "Puncak ketekunan penabung jangka panjang Arthaku."
    );

    companion object {
        fun fromXp(xp: Int): LevelTier =
            entries.lastOrNull { xp >= it.minXp } ?: PEMULA

        fun nextTierFor(current: LevelTier): LevelTier? =
            entries.firstOrNull { it.levelNumber == current.levelNumber + 1 }
    }
}

enum class BadgeCategory(
    val label: String,
    val accentColorHex: Long
) {
    KONSISTENSI("Konsistensi", 0xFFD4AF37),
    MODAL("Modal", 0xFF2ECC8F),
    DIVERSIFIKASI("Diversifikasi", 0xFF4F8CFF),
    DISIPLIN("Disiplin & Mental", 0xFFF7931A),
    TARGET("Target", 0xFFA855F7)
}

enum class BadgeIconShape {
    FOOTSTEP,
    SHIELD_THREE,
    HALF_MOON,
    CROWN_STAR,
    CLOCK_CHECK,
    COIN_STACK,
    WALLET_GOLD,
    GEM_MILLION,
    VAULT_FIVE,
    TRIO_PRISM,
    BALANCE_SCALE,
    ANCHOR_STORM,
    QUILL_NOTE,
    FLAG_PEAK,
    COMPASS_PLAN,
    LIFEBUOY_SAFE
}

data class BadgeDefinition(
    val id: String,
    val name: String,
    val description: String,
    val requirementText: String,
    val category: BadgeCategory,
    val iconShape: BadgeIconShape,
    val sortOrder: Int
)

object BadgeCatalog {
    val all: List<BadgeDefinition> = listOf(
        // Konsistensi (1-5)
        BadgeDefinition(
            id = "LANGKAH_PERTAMA",
            name = "Langkah Pertama",
            description = "Setiap portofolio besar selalu dimulai dari satu catatan pembelian pertama.",
            requirementText = "Catat pembelian pertama",
            category = BadgeCategory.KONSISTENSI,
            iconShape = BadgeIconShape.FOOTSTEP,
            sortOrder = 1
        ),
        BadgeDefinition(
            id = "TIGA_BULAN_TEGUH",
            name = "Tiga Bulan Teguh",
            description = "Tiga bulan berturut-turut disiplin mengisi seluruh pos rencana bulanan.",
            requirementText = "3 bulan beruntun beli lengkap",
            category = BadgeCategory.KONSISTENSI,
            iconShape = BadgeIconShape.SHIELD_THREE,
            sortOrder = 2
        ),
        BadgeDefinition(
            id = "SETENGAH_TAHUN",
            name = "Setengah Tahun",
            description = "Setengah tahun menjaga kebiasaan menabung rutin tanpa terputus.",
            requirementText = "6 bulan beruntun beli lengkap",
            category = BadgeCategory.KONSISTENSI,
            iconShape = BadgeIconShape.HALF_MOON,
            sortOrder = 3
        ),
        BadgeDefinition(
            id = "SETAHUN_PENUH",
            name = "Setahun Penuh",
            description = "Dua belas bulan penuh ketekunan membangun aset masa depan.",
            requirementText = "12 bulan beruntun beli lengkap",
            category = BadgeCategory.KONSISTENSI,
            iconShape = BadgeIconShape.CROWN_STAR,
            sortOrder = 4
        ),
        BadgeDefinition(
            id = "TEPAT_WAKTU",
            name = "Tepat Waktu",
            description = "Sigap mengeksekusi rencana DCA dalam 24 jam setelah pengingat bulanan.",
            requirementText = "Centang Sudah Beli <=24 jam setelah pengingat, 3 kali",
            category = BadgeCategory.KONSISTENSI,
            iconShape = BadgeIconShape.CLOCK_CHECK,
            sortOrder = 5
        ),
        // Modal (6-9)
        BadgeDefinition(
            id = "MODAL_100K",
            name = "Rp100 Ribu Pertama",
            description = "Tonggak pertama modal investasi terkumpul dari tabungan rutinmu.",
            requirementText = "Total modal masuk Rp100.000",
            category = BadgeCategory.MODAL,
            iconShape = BadgeIconShape.COIN_STACK,
            sortOrder = 6
        ),
        BadgeDefinition(
            id = "MODAL_500K",
            name = "Setengah Juta",
            description = "Modal terus bertumbuh menuju setengah juta rupiah pertama.",
            requirementText = "Total modal masuk Rp500.000",
            category = BadgeCategory.MODAL,
            iconShape = BadgeIconShape.WALLET_GOLD,
            sortOrder = 7
        ),
        BadgeDefinition(
            id = "MODAL_1M",
            name = "Juta Pertama",
            description = "Pencapaian manis: satu juta rupiah modal investasi resmi terkumpul!",
            requirementText = "Total modal masuk Rp1.000.000",
            category = BadgeCategory.MODAL,
            iconShape = BadgeIconShape.GEM_MILLION,
            sortOrder = 8
        ),
        BadgeDefinition(
            id = "MODAL_5M",
            name = "Lima Juta",
            description = "Ketekunan kecil setiap bulan akhirnya menembus angka lima juta rupiah.",
            requirementText = "Total modal masuk Rp5.000.000",
            category = BadgeCategory.MODAL,
            iconShape = BadgeIconShape.VAULT_FIVE,
            sortOrder = 9
        ),
        // Diversifikasi (10-11)
        BadgeDefinition(
            id = "TIGA_SERANGKAI",
            name = "Tiga Serangkai",
            description = "Membeli Reksadana, ETF, dan Bitcoin dalam satu bulan yang sama.",
            requirementText = "Beli ketiga aset dalam satu bulan",
            category = BadgeCategory.DIVERSIFIKASI,
            iconShape = BadgeIconShape.TRIO_PRISM,
            sortOrder = 10
        ),
        BadgeDefinition(
            id = "SEIMBANG",
            name = "Seimbang",
            description = "Semua pos aset terjaga rapi sesuai rencana alokasi targetmu.",
            requirementText = "Porsi aktual semua aset dalam jarak 3 poin dari target",
            category = BadgeCategory.DIVERSIFIKASI,
            iconShape = BadgeIconShape.BALANCE_SCALE,
            sortOrder = 11
        ),
        // Disiplin & Mental (12-13)
        BadgeDefinition(
            id = "TAHAN_BANTING",
            name = "Tahan Banting",
            description = "Tetap tenang membeli saat harga portofolio sedang merah.",
            requirementText = "Tetap membeli pada bulan ketika portofolio sedang rugi",
            category = BadgeCategory.DISIPLIN,
            iconShape = BadgeIconShape.ANCHOR_STORM,
            sortOrder = 12
        ),
        BadgeDefinition(
            id = "PENULIS_ALASAN",
            name = "Penulis Alasan",
            description = "Mencatat alasan dan refleksi di balik keputusan investasimu.",
            requirementText = "Isi kolom catatan pada 5 transaksi",
            category = BadgeCategory.DISIPLIN,
            iconShape = BadgeIconShape.QUILL_NOTE,
            sortOrder = 13
        ),
        // Target (14-16)
        BadgeDefinition(
            id = "TARGET_TERCAPAI",
            name = "Target Tercapai",
            description = "Berhasil mewujudkan satu tujuan tabungan hingga 100%.",
            requirementText = "Selesaikan 1 target tabungan",
            category = BadgeCategory.TARGET,
            iconShape = BadgeIconShape.FLAG_PEAK,
            sortOrder = 14
        ),
        BadgeDefinition(
            id = "PERENCANA",
            name = "Perencana",
            description = "Punya arah yang jelas dimulai dengan menetapkan target pertamamu.",
            requirementText = "Buat target tabungan pertama",
            category = BadgeCategory.TARGET,
            iconShape = BadgeIconShape.COMPASS_PLAN,
            sortOrder = 15
        ),
        BadgeDefinition(
            id = "DANA_AMAN",
            name = "Dana Aman",
            description = "Fondasi keuangan kuat: dana darurat mencapai 100% target.",
            requirementText = "Dana darurat mencapai 100% target",
            category = BadgeCategory.TARGET,
            iconShape = BadgeIconShape.LIFEBUOY_SAFE,
            sortOrder = 16
        )
    )

    fun byId(id: String): BadgeDefinition? = all.firstOrNull { it.id == id }
}

data class BadgeStatus(
    val definition: BadgeDefinition,
    val isUnlocked: Boolean,
    val unlockedAt: Long?,
    val progressText: String,
    val progressFraction: Float
)

data class AchievementSnapshot(
    val totalXp: Int,
    val currentLevel: LevelTier,
    val nextLevel: LevelTier?,
    val levelProgressFraction: Float,
    val xpIntoCurrentLevel: Int,
    val xpNeededForNextLevel: Int,
    val currentStreakMonths: Int,
    val bestStreakMonths: Int,
    val totalSavingMonths: Int,
    val unlockedCount: Int,
    val totalBadgeCount: Int,
    val badges: List<BadgeStatus>,
    val latestUnlockedBadges: List<BadgeStatus>
)

sealed class CelebrationEvent {
    data class BadgeUnlocked(val badge: BadgeDefinition) : CelebrationEvent()
    data class LevelUp(val newLevel: LevelTier, val totalXp: Int) : CelebrationEvent()
}
