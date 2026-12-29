# Konfigurasi ProGuard / R8 untuk Gelembung

# Pertahankan informasi baris untuk debugging crash stack trace
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile

# Room Database entities, DAO, dan konstruktor
-keep class com.gelembung.app.data.entity.** { *; }
-keep class * extends androidx.room.RoomDatabase
-dontwarn androidx.room.paging.**

# WebView callbacks & AndroidX WebKit
-keepclassmembers class com.gelembung.app.webview.** {
    public *;
    protected *;
}
-keepclassmembers class * extends android.webkit.WebViewClient {
    public *;
}
-keepclassmembers class * extends android.webkit.WebChromeClient {
    public *;
}

# Kotlin Coroutines
-dontwarn kotlinx.coroutines.**

# Hapus log debug pada build release
-assumenosideeffects class android.util.Log {
    public static int d(...);
    public static int v(...);
    public static int i(...);
}
