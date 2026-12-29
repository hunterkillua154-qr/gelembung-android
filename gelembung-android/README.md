# Gelembung — Floating Chat Bubble Launcher (Android Native)

Aplikasi Android native ringan bernama **Gelembung** untuk membuka layanan komunikasi dan media sosial versi web resmi melalui balon mengambang di atas aplikasi lain. Dirancang untuk perangkat Android spesifikasi rendah, RAM terbatas, dan hemat baterai.

> Proyek ini berada di folder terpisah `/gelembung-android/` sehingga tidak menimpa proyek lain di workspace.

## 1. Versi Teknologi & Dependency

| Komponen | Versi |
| --- | --- |
| Compile SDK | `35` |
| Target SDK | `35` |
| Min SDK | `24` |
| Java / JVM Target | `17` |
| Gradle | `8.9` |
| Android Gradle Plugin | `8.7.3` |
| Kotlin | `2.0.21` |
| KSP | `2.0.21-1.0.28` |
| Compose BOM | `2024.12.01` |
| Material 3 | Mengikuti Compose BOM |
| AndroidX Core KTX | `1.15.0` |
| Core SplashScreen | `1.0.1` |
| Lifecycle (runtime/viewmodel/compose) | `2.8.7` |
| Activity Compose | `1.9.3` |
| Navigation Compose | `2.8.5` |
| Room (runtime/ktx/compiler/testing) | `2.6.1` |
| AndroidX WebKit | `1.12.1` |
| Kotlinx Coroutines | `1.9.0` |
| JUnit / AndroidX Test / Espresso | `4.13.2` / `1.2.1` / `3.6.1` |

## 2. Arsitektur & Prinsip Utama

- **MVVM + Repository Pattern + StateFlow + Coroutines** dengan DI manual ringan (`AppContainer`, tanpa Hilt/Koin).
- **Satu Foreground Service (`FloatingService`)** dengan `foregroundServiceType="specialUse"` dan notifikasi persisten minimal beserta tombol **Hentikan**.
- **Satu instance `WebView` aktif (lazy)** yang hanya dibuat saat jendela dibuka dan langsung dihancurkan (`stopLoading`, detach listener, remove parent, `destroy()`) saat jendela ditutup atau diminimalkan. Cookie tetap dipertahankan melalui `CookieManager.flush()`.
- **Keamanan WebView**: validasi URL ketat (`UrlValidator`), HTTPS default, tolak `javascript:`/`file:`/`content:`/`data:`/`intent:` dan host lokal/private, Safe Browsing aktif bila didukung, mixed content nonaktif secara default, tolak error SSL (`handler.cancel()`), tanpa akses file/content provider lokal, debugging WebView nonaktif pada release build.
- **Tanpa Accessibility Service, tanpa root, tanpa polling baterai terus-menerus** (`BatteryReceiver` berbasis `ACTION_BATTERY_CHANGED`).
- **Room Database (`gelembung.db`)** tanpa `fallbackToDestructiveMigration()`.

## 3. Struktur Folder

```text
gelembung-android/
├── settings.gradle.kts
├── build.gradle.kts
├── gradle.properties
├── gradle/
│   ├── libs.versions.toml
│   └── wrapper/gradle-wrapper.properties
├── .github/workflows/android-build.yml
└── app/
    ├── build.gradle.kts
    ├── proguard-rules.pro
    └── src/
        ├── main/
        │   ├── AndroidManifest.xml
        │   ├── res/ (drawable, mipmap-anydpi-v26, values, values-night, xml)
        │   └── java/com/gelembung/app/
        │       ├── GelembungApp.kt
        │       ├── MainActivity.kt
        │       ├── di/AppContainer.kt
        │       ├── data/ (entity, dao, database, repository)
        │       ├── domain/ (model, usecase)
        │       ├── utils/ (AppLogger, PermissionManager, UrlValidator, DeviceInfo, ExternalLauncher)
        │       ├── receiver/BatteryReceiver.kt
        │       ├── webview/ (CookieManagerHandler, WebViewClientHandler, WebViewManager)
        │       ├── overlay/ (BubbleView, BubbleManager, FloatingWindowManager)
        │       ├── service/ (NotificationHelper, FloatingService)
        │       └── presentation/ (state, viewmodel, theme, components, screens)
        ├── test/java/com/gelembung/app/
        └── androidTest/java/com/gelembung/app/
```

## 4. Ringkasan Tahap 1–5 (Seluruhnya Sudah Dibuat)

1. **Tahap 1**: Setup Gradle, Manifest minimal (`INTERNET`, `ACCESS_NETWORK_STATE`, `SYSTEM_ALERT_WINDOW`, `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_SPECIAL_USE`, `POST_NOTIFICATIONS`), `PermissionManager`, `NotificationHelper`, `FloatingService` dasar, Room DB (`bubbles`, `app_settings`), DAO, Repository, DI manual, tema hijau Material 3.
2. **Tahap 2**: CRUD daftar balon, preset resmi dengan ikon generik, URL kustom + `UrlValidator`, mode `WEB` & `APP_SHORTCUT`, `BubbleView`, `BubbleManager` (drag, edge snap, collision detection, grouping/ungrouping, simpan & pulihkan posisi).
3. **Tahap 3**: `FloatingWindowManager` (drag header, resize sudut kanan bawah, minimize, close, reload, browser eksternal, loading bar, error panel, banner konfirmasi deep link) + `WebViewManager` (lazy, maksimal 1 instance, `CookieManagerHandler`, `WebViewClientHandler` aman & crash recovery).
4. **Tahap 4**: `BatteryReceiver` event-driven, `BatteryPolicyEvaluator` (peringatan ambang default 15%, auto-disable opt-in), statistik resource estimasi (RAM proses, status WebView, balon aktif, baterai), badge unread opsional dari judul tab halaman (tanpa scraping), `OnboardingScreen` lengkap.
5. **Tahap 5**: `SettingsScreen` lengkap (terang/gelap/sistem, ukuran, transparansi, edge snap, grouping, baterai, notifikasi, izin overlay, izin HTTP kustom, bersihkan cache tanpa menghapus cookie), `AboutScreen`, R8/ProGuard, unit tests, instrumented Room tests, dan CI workflow GitHub Actions.

## 5. Cara Build & Memasang APK

### Via Android Studio
1. Buka folder `gelembung-android` di Android Studio (Koala/Ladybug atau lebih baru dengan JDK 17).
2. Biarkan Gradle Sync selesai.
3. Jalankan unit test: `./gradlew testDebugUnitTest` (atau `gradle testDebugUnitTest` jika memakai Gradle 8.9 sistem).
4. Bangun Debug APK: `./gradlew assembleDebug` → output di `app/build/outputs/apk/debug/app-debug.apk`.
5. Bangun Release APK (R8 aktif): `./gradlew assembleRelease` (tambahkan `signingConfigs` keystore Anda untuk pemasangan langsung).
6. Pasang ke HP Android via ADB:
   ```bash
   adb install -r app/build/outputs/apk/debug/app-debug.apk
   ```

## 6. Checklist Pengujian & Keterbatasan Transparan

- **Status verifikasi di lingkungan pembuatan ini**: Java/Gradle/Android SDK dan emulator tidak tersedia di container web ini, sehingga **kompilasi Gradle, pembuatan APK Debug/Release, R8, dan pengujian runtime di perangkat/emulator belum dijalankan**.
- Silakan jalankan checklist berikut di Android Studio / perangkat fisik:
  - [ ] Gradle Sync & `assembleDebug` / `assembleRelease` berhasil tanpa error.
  - [ ] `testDebugUnitTest` lulus (URL validator, geometri, kebijakan baterai, repository).
  - [ ] `connectedDebugAndroidTest` lulus (`GelembungDatabaseTest`).
  - [ ] Izin overlay diminta dengan benar dan pencabutan izin saat service aktif menghentikan service secara aman.
  - [ ] Hanya 1 notifikasi Foreground Service muncul dan tombol **Hentikan** menutup seluruh balon.
  - [ ] Drag, edge snap, collision detection, tumpuk/pisah balon, dan pemulihan posisi setelah restart service berfungsi.
  - [ ] Hanya 1 WebView aktif; minimize/close menghancurkan WebView dan cookie login tetap bertahan saat dibuka ulang.
  - [ ] Mode terang, gelap, sistem, mode hemat baterai, dan peringatan ambang baterai berfungsi.
- **Catatan layanan pihak ketiga**: Beberapa layanan (Instagram, X, Facebook, Messenger, Discord, Gmail) dapat membatasi login di WebView atau meminta aplikasi asli. WhatsApp Web memakai mekanisme perangkat tertaut tersendiri. Penggunaan `foregroundServiceType="specialUse"` perlu ditinjau sesuai kebijakan Google Play jika didistribusikan ke Play Store.
