package id.agenda.app.ui.screens.progress

import id.agenda.app.data.local.entity.SubjectEntity

enum class TargetFeedbackTier {
    MET,
    EXCEEDED,
    BELOW
}

enum class SubjectFeedbackKey {
    MATEMATIKA,
    INDONESIA,
    INGGRIS,
    FISIKA,
    KIMIA,
    BIOLOGI,
    SEJARAH,
    INFORMATIKA,
    UMUM
}

data class TargetFeedbackResult(
    val tier: TargetFeedbackTier,
    val subjectKey: SubjectFeedbackKey,
    val subjectName: String,
    val headline: String,
    val message: String,
    val variationIndex: Int,
    val totalVariations: Int
)

private val MET_HEADLINES = listOf(
    "Yeay, target tercapai!",
    "Selamat ya, berhasil!",
    "Keren, pas di target!",
    "Hore, usahamu terbayar!",
    "Mantap, resmi tercapai!",
    "Bangga banget sama kamu!"
)

private val EXCEEDED_HEADLINES = listOf(
    "WOOHOO!! Melampaui target!",
    "Luar biasa!! Jauh di atas target!",
    "JUARA BANGET!! Pecah rekor target!",
    "Hebat banget, melesat tinggi!",
    "Spektakuler!! Lampaui targetmu!",
    "Keren maksimal, di luar ekspektasi!"
)

private val BELOW_HEADLINES = listOf(
    "Pelan-pelan, kamu pasti bisa!",
    "Belum sampai, tapi terus melangkah!",
    "Tidak apa-apa, yuk bangkit lagi!",
    "Prosesmu tetap sangat berarti!",
    "Satu langkah lagi makin dekat!",
    "Jangan menyerah, tetap semangat ya!"
)

private fun poolFor(key: SubjectFeedbackKey, tier: TargetFeedbackTier): List<String> = when (key) {
    SubjectFeedbackKey.MATEMATIKA -> when (tier) {
        TargetFeedbackTier.MET -> listOf(
            "Hitunganmu tepat sasaran! Target Matematika berhasil kamu taklukkan dengan keren.",
            "Semua latihan soal yang kamu kerjakan akhirnya membuahkan hasil manis di Matematika!",
            "Logika dan ketelitianmu mantap banget. Selamat merayakan target Matematika yang tercapai!",
            "Langkah demi langkah rumus yang kamu pelajari berhasil membawamu sampai target. Keren!",
            "Angka-angka kali ini berpihak padamu! Rayakan dulu keberhasilan Matematika hari ini ya.",
            "Target Matematika resmi tercapai! Rasa percaya dirimu pasti makin tinggi sekarang."
        )
        TargetFeedbackTier.EXCEEDED -> listOf(
            "Luar biasa! Nilaimu bukan cuma tembus target Matematika, tapi melesat jauh lebih tinggi!",
            "Pesta kecil dulu! Strategi berhitung dan latihanmu di Matematika sukses besar melampaui target!",
            "Wah, soal-soal tersulit pun berhasil kamu libas. Pencapaian Matematika yang super membanggakan!",
            "Rumus, ketelitian, dan fokusmu menyatu sempurna! Kamu sukses melampaui target Matematika dengan gemilang!",
            "Benar-benar bintang Matematika hari ini! Skor melampaui target ini pantas banget dirayakan meriah!",
            "Kerja kerasmu memecahkan angka berbuah skor istimewa. Jauh di atas target, luar biasa!"
        )
        TargetFeedbackTier.BELOW -> listOf(
            "Matematika memang butuh waktu untuk terbiasa. Kesalahan hari ini jadi petunjuk biar makin paham besok.",
            "Jangan sedih dulu ya. Coba cek satu dua nomor yang keliru, dari situ kamu bakal jauh lebih kuat.",
            "Belum tembus target bukan berarti tidak mampu. Setiap latihan soal sedang melatih cara berpikirmu.",
            "Tarik napas dulu, istirahat sebentar. Besok ulangi rumus dasarnya pelan-pelan, kamu pasti bisa mengejar!",
            "Nilai Matematika bisa naik dengan konsisten latihan sedikit demi sedikit. Tetap percaya diri ya!",
            "Kamu sudah berani mencoba soal yang menantang. Tinggal perbaiki beberapa langkah kecil, target pasti terkejar!"
        )
    }
    SubjectFeedbackKey.INDONESIA -> when (tier) {
        TargetFeedbackTier.MET -> listOf(
            "Selamat! Pemahaman teks dan ketepatan bahasamu sukses mengantar ke target Bahasa Indonesia.",
            "Kerja rapi banget! Target Bahasa Indonesia tercapai lewat bacaan dan tulisanmu yang tertata.",
            "Hore, ide-idemu tersampaikan dengan baik! Rayakan target Bahasa Indonesia yang sudah diraih.",
            "Ketelitian membaca soal dan menyusun kalimatmu berhasil banget. Target tercapai dengan indah!",
            "Mantap! Target Bahasa Indonesia berhasil kamu amankan dengan usaha yang sangat baik.",
            "Paragraf demi paragraf yang kamu pelajari akhirnya terbayar. Selamat atas pencapaianmu!"
        )
        TargetFeedbackTier.EXCEEDED -> listOf(
            "Spektakuler! Kemampuan literasi dan analisismu melesat jauh melewati target Bahasa Indonesia!",
            "Wah, luar biasa banget! Kepekaanmu terhadap makna teks membawa nilai jauh di atas target!",
            "Selamat merayakan kemenangan besar! Pilihan kata dan ketelitianmu di Bahasa Indonesia benar-benar bersinar!",
            "Keren maksimal! Bukan sekadar memenuhi target, kamu sukses mencetak skor istimewa di Bahasa Indonesia!",
            "Tepuk tangan meriah! Pemahaman bacaanmu tajam banget sampai sukses melampaui target!",
            "Luar biasa membanggakan! Teruskan kebiasaan membaca dan menulis apikmu yang baru saja mencetak skor tinggi ini!"
        )
        TargetFeedbackTier.BELOW -> listOf(
            "Tidak apa-apa kalau kali ini belum pas di target. Membaca sedikit lebih pelan akan sangat membantu nanti.",
            "Kemampuan memahami teks terus berkembang setiap kali kamu berlatih. Yuk tetap semangat di Bahasa Indonesia!",
            "Jangan kecil hati ya. Coba tandai ide pokok saat latihan nanti supaya jawabanmu makin tepat sasaran.",
            "Belum mencapai target hari ini hanyalah jeda kecil. Pengalamanmu sekarang bakal bikin tulisanmu makin kuat.",
            "Istirahat sejenak dulu, lalu pelajari lagi bagian yang sempat bikin bingung. Kamu pasti bisa naik!",
            "Setiap kata yang kamu pelajari tetap menambah bekalmu. Semangat mengejar target di kesempatan berikutnya!"
        )
    }
    SubjectFeedbackKey.INGGRIS -> when (tier) {
        TargetFeedbackTier.MET -> listOf(
            "Awesome! Kosakata dan pemahaman Bahasa Inggrismu berhasil menembus target hari ini.",
            "Selamat ya! Konsistensimu berlatih Bahasa Inggris sukses membawamu tepat sampai target.",
            "Way to go! Bacaan dan grammar yang kamu pelajari akhirnya berbuah manis sesuai target!",
            "Keren banget! Target Bahasa Inggris resmi tercapai, saatnya bangga sama diri sendiri.",
            "Kerja keras menghafal vocab dan latihan reading terbayar lunas. Selamat merayakan ya!",
            "Mantap! Percaya dirimu di Bahasa Inggris makin layak bersinar setelah capai target ini."
        )
        TargetFeedbackTier.EXCEEDED -> listOf(
            "Superb! Skor Bahasa Inggrismu sukses melampaui target dengan sangat gemilang!",
            "Wohoo, luar biasa! Kosakata dan feeling bahasamu benar-benar tajam sampai melesat di atas target!",
            "So proud of you! Kamu bukan hanya lolos target, tapi bersinar terang melampaui target Bahasa Inggris!",
            "Pesta kecil wajib nih! Usaha berlatih Bahasa Inggris membawa hasil jauh lebih tinggi dari perkiraan!",
            "Keren banget! Pemahamanmu di setiap teks Bahasa Inggris terbukti luar biasa melampaui target!",
            "Juara! Pertahankan rasa ingin tahumu di Bahasa Inggris, skor tinggi ini bukti kemampuanmu hebat!"
        )
        TargetFeedbackTier.BELOW -> listOf(
            "Belajar bahasa asing itu butuh proses yang sabar. Satu dua kosakata baru tiap hari saja sudah kemajuan besar!",
            "Jangan berkecil hati ya! Salah grammar atau vocab hari ini justru bikin kamu makin ingat di ujian berikutnya.",
            "Kamu sudah berani berproses di Bahasa Inggris. Yuk lanjut pelan-pelan lewat bacaan atau lagu yang kamu suka.",
            "Belum tembus target sekarang bukan akhir cerita. Terus akrabkan telinga dan mata dengan Bahasa Inggris ya!",
            "Tarik napas dulu, lalu cek bagian mana yang perlu diulang. Sedikit lagi kamu pasti sampai target!",
            "Keep going! Setiap latihan kecil di Bahasa Inggris sedang membangun rasa percaya dirimu."
        )
    }
    SubjectFeedbackKey.FISIKA -> when (tier) {
        TargetFeedbackTier.MET -> listOf(
            "Selamat! Logika dan pemahaman konsep Fisikamu berhasil mengantar tepat sampai target!",
            "Mantap banget! Usaha menghitung gaya, energi, dan rumus Fisika akhirnya terbayar manis.",
            "Hore, target Fisika resmi tercapai! Ketekunanmu memahami konsep benar-benar terlihat.",
            "Kerja luar biasa! Soal-soal Fisika yang cukup rumit berhasil kamu lewati sesuai target.",
            "Saatnya merayakan! Kamu sukses membuktikan bahwa Fisika bisa kamu taklukkan dengan baik.",
            "Keren sekali! Catatan dan latihan konsep Fisikamu berhasil membawa hasil pas di target."
        )
        TargetFeedbackTier.EXCEEDED -> listOf(
            "Energi kemenangan penuh! Skor Fisikamu melesat jauh melampaui target yang kamu pasang!",
            "Wah, luar biasa sekali! Pemahaman konsep dan hitungan Fisikamu benar-benar di atas rata-rata!",
            "Spektakuler! Soal-soal penuh logika di Fisika sukses kamu kalahkan dengan skor melampaui target!",
            "Tepuk tangan meriah! Kombinasi logika dan ketelitianmu di Fisika mencetak hasil yang super membanggakan!",
            "Benar-benar melampaui ekspektasi! Kamu sudah siap jadi andalan di kelas Fisika, selamat ya!",
            "Fantastis! Semua waktu belajarmu menguraikan konsep Fisika terbayar berlipat ganda!"
        )
        TargetFeedbackTier.BELOW -> listOf(
            "Fisika memang penuh tantangan, tapi bukan mustahil dikuasai. Mulai dari memahami konsep dasarnya dulu ya.",
            "Jangan menyerah gara-gara satu nilai ini. Coba gambar sketsa soal saat latihan supaya lebih mudah terbayang.",
            "Belum sampai target hari ini tetap bagian dari proses belajar. Kamu sudah berusaha dengan sangat baik!",
            "Ambil jeda sebentar biar pikiran segar lagi. Ulangi satu contoh soal per hari saja sudah bikin beda besar!",
            "Setiap kekeliruan satuan atau rumus bakal bikin kamu jauh lebih teliti nanti. Yuk semangat lagi!",
            "Percaya sama prosesmu ya! Dengan latihan bertahap, target Fisika pasti bisa kamu kejar."
        )
    }
    SubjectFeedbackKey.KIMIA -> when (tier) {
        TargetFeedbackTier.MET -> listOf(
            "Selamat! Ketelitianmu memahami reaksi dan hitungan Kimia berhasil mencapai target!",
            "Reaksi terbaik hari ini: usahamu plus ketekunan sama dengan target Kimia tercapai!",
            "Hore! Konsep unsur dan rumus Kimia yang kamu pelajari akhirnya membuahkan hasil manis.",
            "Keren banget! Target Kimia resmi kamu raih lewat persiapan yang mantap.",
            "Mantap sekali! Rayakan pencapaian Kimia hari ini sebelum lanjut ke bab berikutnya ya.",
            "Usaha belajarmu di Kimia terbayar tepat sasaran. Bangga banget sama hasilmu!"
        )
        TargetFeedbackTier.EXCEEDED -> listOf(
            "Ledakan prestasi! Skor Kimiamu melesat jauh melampaui target yang kamu tetapkan!",
            "Luar biasa hebat! Penyetaraan reaksi dan analisis Kimiamu sukses mencetak hasil super tinggi!",
            "Wah, keren maksimal! Kamu menaklukkan soal-soal Kimia dengan skor jauh di atas target!",
            "Pesta kecil dulu! Ketelitianmu di Kimia benar-benar sempurna dan sukses melampaui target!",
            "Spektakuler! Kombinasi hafalan konsep dan hitungan Kimiamu menghasilkan skor luar biasa!",
            "Benar-benar bersinar! Pencapaian Kimia yang jauh di atas target ini sangat layak kamu rayakan meriah!"
        )
        TargetFeedbackTier.BELOW -> listOf(
            "Kimia punya banyak detail kecil, jadi wajar kalau butuh waktu lebih untuk benar-benar klik.",
            "Jangan kecewa ya. Coba rangkum rumus dan reaksi inti di kartu catatan kecil biar lebih ringan diingat.",
            "Belum sampai target sekarang bukan berarti gagal. Kamu sudah berani menaklukkan materi yang menantang!",
            "Istirahat sejenak dulu, lalu cek lagi langkah hitungan yang kemarin terlewat. Kamu pasti bisa naik!",
            "Pelan-pelan saja, pemahaman Kimia akan makin menyatu setiap kali kamu mengulang latihan.",
            "Tetap semangat ya! Satu langkah perbaikan di ulangan berikutnya sudah bisa membawamu dekat ke target."
        )
    }
    SubjectFeedbackKey.BIOLOGI -> when (tier) {
        TargetFeedbackTier.MET -> listOf(
            "Selamat! Pemahamanmu tentang konsep kehidupan di Biologi sukses menembus target!",
            "Keren banget! Rangkuman dan ketelitianmu belajar Biologi akhirnya berbuah sesuai target.",
            "Hore, target Biologi resmi tercapai! Semua istilah dan proses yang kamu pelajari terbayar manis.",
            "Mantap sekali! Kamu membuktikan bahwa belajar teratur di Biologi membuahkan hasil nyata.",
            "Saatnya senyum lebar dan merayakan! Target Biologi berhasil kamu amankan hari ini.",
            "Bangga banget! Konsistensimu memahami materi Biologi mengantar tepat sampai tujuan."
        )
        TargetFeedbackTier.EXCEEDED -> listOf(
            "Bertumbuh makin subur! Nilai Biologimu mekar jauh melampaui target yang kamu impikan!",
            "Luar biasa banget! Ingatan dan pemahaman proses Biologimu tajam sekali sampai melesat di atas target!",
            "Wohoo, prestasi gemilang! Kamu benar-benar menguasai materi Biologi dengan skor istimewa!",
            "Tepuk tangan meriah! Kerja kerasmu merangkum dan memahami Biologi melampaui target dengan keren!",
            "Spektakuler! Setiap detail sistem dan istilah Biologi berhasil kamu kuasai jauh di atas target!",
            "Hebat maksimal! Rayakan pencapaian Biologi yang luar biasa membanggakan ini ya!"
        )
        TargetFeedbackTier.BELOW -> listOf(
            "Istilah di Biologi memang banyak banget, jadi wajar kalau ada yang belum langsung nempel.",
            "Jangan sedih ya. Coba ubah materi jadi peta konsep atau gambar sederhana biar makin seru dihafal.",
            "Belum mencapai target hari ini bukan tanda kamu tidak mampu. Setiap bacaan tetap menempel di ingatanmu.",
            "Tarik napas pelan dan beri dirimu waktu istirahat. Besok ulangi sedikit demi sedikit ya, kamu pasti bisa!",
            "Sama seperti proses alam, kemajuan belajarmu butuh waktu untuk bertumbuh. Tetap semangat!",
            "Ayo tetap percaya diri! Ulangan berikutnya jadi kesempatan bagus untuk menaikkan nilai Biologimu."
        )
    }
    SubjectFeedbackKey.SEJARAH -> when (tier) {
        TargetFeedbackTier.MET -> listOf(
            "Selamat! Alur waktu dan pemahamanmu di Sejarah sukses mengantar tepat sampai target!",
            "Keren banget! Kamu berhasil merangkai peristiwa penting Sejarah hingga mencapai targetmu.",
            "Hore, target Sejarah resmi tercapai! Wawasanmu makin luas dan usahamu terbayar manis.",
            "Mantap sekali! Ketekunanmu membaca dan memahami sebab-akibat Sejarah membuahkan hasil bagus.",
            "Rayakan hari ini ya! Target Sejarah berhasil kamu catat sebagai bagian dari kemenanganmu.",
            "Bangga banget! Setiap catatan linimasa yang kamu buat benar-benar membantu capai target."
        )
        TargetFeedbackTier.EXCEEDED -> listOf(
            "Mencetak sejarah baru! Nilaimu melesat jauh melampaui target yang kamu pasang!",
            "Luar biasa keren! Pemahamanmu tentang tokoh dan peristiwa Sejarah benar-benar di atas target!",
            "Wohoo, skor gemilang! Kamu menguasai alur cerita Sejarah dengan hasil super membanggakan!",
            "Tepuk tangan meriah! Bukan hanya mencapai target, kamu sukses bersinar terang di Sejarah!",
            "Spektakuler! Ketajaman analisismu di Sejarah membawa nilai jauh lebih tinggi dari ekspektasi!",
            "Hebat banget! Jadikan skor Sejarah yang melampaui target ini sebagai bab kemenangan paling seru!"
        )
        TargetFeedbackTier.BELOW -> listOf(
            "Mengingat banyak peristiwa dan tanggal memang perlu kebiasaan. Tidak apa-apa kalau belum pas di target.",
            "Jangan patah semangat ya. Coba pahami Sejarah seperti alur cerita seru supaya lebih mudah diingat.",
            "Belum sampai target kali ini cuma satu bab kecil dari perjalananmu. Masih banyak peluang untuk bersinar!",
            "Ambil jeda sebentar, lalu tandai garis besar sebab-akibatnya. Kamu pasti jauh lebih siap nanti!",
            "Belajar Sejarah mengajarkan kita terus bertumbuh dari pengalaman. Yuk bangkit lebih percaya diri!",
            "Semangat terus ya! Sedikit perbaikan di persiapan berikutnya bakal bikin nilai Sejarahmu naik."
        )
    }
    SubjectFeedbackKey.INFORMATIKA -> when (tier) {
        TargetFeedbackTier.MET -> listOf(
            "Berhasil dieksekusi tanpa error! Target Informatika resmi tercapai hari ini, selamat!",
            "Keren banget! Logika dan pemecahan masalahmu di Informatika tepat mengenai target.",
            "Hore, target tercapai! Alur berpikirmu yang rapi sukses membuahkan hasil manis di Informatika.",
            "Mantap sekali! Latihan logika dan algoritma yang kamu tekuni terbayar lunas sesuai target.",
            "Mission accomplished! Rayakan dulu target Informatika yang sudah berhasil kamu kunci.",
            "Bangga banget! Kemampuan analisis dan ketelitianmu di Informatika benar-benar terlihat."
        )
        TargetFeedbackTier.EXCEEDED -> listOf(
            "Performance maksimal! Skor Informatikamu melesat jauh melampaui target dengan sempurna!",
            "Luar biasa! Logika tajam dan solusi rapi buatanmu sukses mencetak skor jauh di atas target!",
            "Wohoo, level up! Bukan sekadar lolos target, kamu benar-benar unggul di Informatika!",
            "Tepuk tangan meriah! Kemampuan problem solving kamu sukses menembus batas target Informatika!",
            "Spektakuler! Semua latihan berpikir sistematis menghasilkan skor yang super membanggakan!",
            "Juara banget! Pertahankan semangat eksplorasimu di Informatika, hasil tinggi ini bukti kamu hebat!"
        )
        TargetFeedbackTier.BELOW -> listOf(
            "Anggap saja ini fase debugging! Kesalahan hari ini justru kasih petunjuk jelas biar nanti makin akurat.",
            "Jangan berkecil hati ya. Pecah materi Informatika jadi langkah-langkah kecil supaya lebih ringan dipahami.",
            "Belum mencapai target sekarang itu biasa banget dalam proses belajar logika. Kamu tetap hebat sudah mencoba!",
            "Istirahat sejenak biar pikiran fresh lagi. Saat diulang nanti, alurnya pasti jauh lebih mudah terlihat!",
            "Setiap percobaan melatih cara berpikirmu jadi makin tajam. Yuk semangat untuk uji coba berikutnya!",
            "Tetap percaya diri ya! Sedikit latihan tambahan bakal bikin skor Informatikamu melesat naik."
        )
    }
    SubjectFeedbackKey.UMUM -> when (tier) {
        TargetFeedbackTier.MET -> listOf(
            "Selamat! Target {mapel} akhirnya berhasil kamu raih dengan penuh usaha. Keren banget!",
            "Hore, target {mapel} tercapai! Semua persiapan yang kamu jalani terbayar manis hari ini.",
            "Mantap sekali! Bangga banget melihat konsistensimu di {mapel} sampai tepat di target.",
            "Kerja bagus! Saatnya merayakan sebentar keberhasilanmu di {mapel} sebelum lanjut belajar lagi.",
            "Target {mapel} resmi dikunci! Ini bukti nyata kalau usahamu tidak pernah sia-sia.",
            "Yeay, berhasil! Pertahankan ritme belajarmu yang sudah sangat baik di {mapel} ya."
        )
        TargetFeedbackTier.EXCEEDED -> listOf(
            "Luar biasa banget! Nilai {mapel} kamu sukses melesat jauh melampaui target!",
            "Wohoo, prestasi gemilang! Kamu benar-benar bersinar dan melampaui target di {mapel}!",
            "Tepuk tangan meriah! Kerja kerasmu di {mapel} berbuah skor istimewa di atas ekspektasi!",
            "Spektakuler! Bukan cuma memenuhi target, kamu sukses mencetak pencapaian keren di {mapel}!",
            "Hebat maksimal! Pencapaian {mapel} yang melampaui target ini pantas banget dirayakan!",
            "Bangga setengah mati! Teruskan semangat belajarmu yang luar biasa di {mapel} ya!"
        )
        TargetFeedbackTier.BELOW -> listOf(
            "Tidak apa-apa kalau target {mapel} belum tercapai kali ini. Usahamu tetap sangat berharga!",
            "Jangan berkecil hati ya. Setiap proses di {mapel} sedang membawamu makin dekat ke tujuan.",
            "Tarik napas dulu dan beri apresiasi untuk dirimu sendiri. Besok kita kejar target {mapel} lagi!",
            "Belum sampai hari ini cuma jeda kecil. Pelan-pelan perbaiki bagian yang kurang, kamu pasti bisa!",
            "Tetap semangat ya! Nilai {mapel} ini bukan batas kemampuanmu, masih banyak kesempatan lebih baik.",
            "Kamu sudah berjuang dengan baik di {mapel}. Terus percaya diri, langkah selanjutnya bakal lebih kuat!"
        )
    }
}

private val REGEX_MATEMATIKA = Regex("\\b(mtk|matem\\w*)\\b")
private val REGEX_INDONESIA = Regex("\\b(ind|indo|indonesia|b\\.?\\s*indo|bahasa\\s+indonesia)\\b")
private val REGEX_INGGRIS = Regex("\\b(ing|english|b\\.?\\s*ing|bahasa\\s+inggris)\\b")
private val REGEX_FISIKA = Regex("\\b(fis|fisika)\\b")
private val REGEX_KIMIA = Regex("\\b(kim|kimia)\\b")
private val REGEX_BIOLOGI = Regex("\\b(bio|biologi)\\b")
private val REGEX_SEJARAH = Regex("\\b(sej|sejarah)\\b")
private val REGEX_INFORMATIKA = Regex("\\b(inf|informatika|komputer|tik)\\b")

fun resolveSubjectFeedbackKey(subject: SubjectEntity?): SubjectFeedbackKey {
    if (subject == null) return SubjectFeedbackKey.UMUM
    val raw = "${subject.shortCode} ${subject.name}".lowercase()
    return when {
        REGEX_MATEMATIKA.containsMatchIn(raw) -> SubjectFeedbackKey.MATEMATIKA
        REGEX_INDONESIA.containsMatchIn(raw) -> SubjectFeedbackKey.INDONESIA
        REGEX_INGGRIS.containsMatchIn(raw) -> SubjectFeedbackKey.INGGRIS
        REGEX_FISIKA.containsMatchIn(raw) -> SubjectFeedbackKey.FISIKA
        REGEX_KIMIA.containsMatchIn(raw) -> SubjectFeedbackKey.KIMIA
        REGEX_BIOLOGI.containsMatchIn(raw) -> SubjectFeedbackKey.BIOLOGI
        REGEX_SEJARAH.containsMatchIn(raw) -> SubjectFeedbackKey.SEJARAH
        REGEX_INFORMATIKA.containsMatchIn(raw) -> SubjectFeedbackKey.INFORMATIKA
        else -> SubjectFeedbackKey.UMUM
    }
}

fun classifyTargetTier(score: Float, targetScore: Float): TargetFeedbackTier = when {
    score > targetScore -> TargetFeedbackTier.EXCEEDED
    score == targetScore -> TargetFeedbackTier.MET
    else -> TargetFeedbackTier.BELOW
}

fun getTargetFeedback(
    subject: SubjectEntity?,
    score: Float,
    targetScore: Float,
    variationSeed: Int = 0
): TargetFeedbackResult {
    val tier = classifyTargetTier(score, targetScore)
    val subjectKey = resolveSubjectFeedbackKey(subject)
    val pool = poolFor(subjectKey, tier)
    val headlines = when (tier) {
        TargetFeedbackTier.MET -> MET_HEADLINES
        TargetFeedbackTier.EXCEEDED -> EXCEEDED_HEADLINES
        TargetFeedbackTier.BELOW -> BELOW_HEADLINES
    }
    val safeIndex = ((variationSeed % pool.size) + pool.size) % pool.size
    val headlineIdx = ((variationSeed % headlines.size) + headlines.size) % headlines.size
    val subjectName = subject?.name ?: "mata pelajaran ini"
    return TargetFeedbackResult(
        tier = tier,
        subjectKey = subjectKey,
        subjectName = subjectName,
        headline = headlines[headlineIdx],
        message = pool[safeIndex].replace("{mapel}", subjectName),
        variationIndex = safeIndex,
        totalVariations = pool.size
    )
}
