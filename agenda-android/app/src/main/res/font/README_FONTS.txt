FONT OFFLINE "AGENDA" — NUNITO

Type.kt saat ini menggunakan FontFamily.SansSerif agar APK tetap ringan dan
langsung bisa di-build tanpa error resource karena file biner .ttf belum disertakan.

Untuk menggunakan font Nunito 100% offline:
1. Unduh file .ttf statis dari Google Fonts (https://fonts.google.com/specimen/Nunito):
   - nunito_regular.ttf (400)
   - nunito_medium.ttf (500)
   - nunito_semibold.ttf (600)
   - nunito_extrabold.ttf (800)
   (Tip ukuran kecil: cukup sertakan 3-4 bobot di atas, jangan tambahkan variable font besar jika tidak perlu.)
2. Simpan ke direktori ini: app/src/main/res/font/.
3. Buka ui/theme/Type.kt lalu aktifkan blok FontFamily(Font(R.font.*)) yang sudah disiapkan di komentar.
