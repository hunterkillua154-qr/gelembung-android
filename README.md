
name: Build Gelembung Android APK

on:
  push:
    branches: [ main, master ]
  workflow_dispatch:

jobs:
  build:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '17'

      - name: Set up Gradle
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.9'

      - name: Build Gelembung APK
        run: |
          if [ -f "settings.gradle.kts" ]; then
            APP_DIR="."
            APK_PATH="app/build/outputs/apk/debug/app-debug.apk"
          elif [ -f "gelembung-android/settings.gradle.kts" ]; then
            APP_DIR="gelembung-android"
            APK_PATH="gelembung-android/app/build/outputs/apk/debug/app-debug.apk"
          else
            echo "ERROR: settings.gradle.kts tidak ditemukan. Isi repo saat ini:"
            ls -la
            exit 1
          fi
          echo "APK_PATH=$APK_PATH" >> "$GITHUB_ENV"

          SDK_DIR="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-/usr/local/lib/android/sdk}}"
          if [ -x "$SDK_DIR/cmdline-tools/latest/bin/sdkmanager" ]; then
            yes | "$SDK_DIR/cmdline-tools/latest/bin/sdkmanager" --licenses > /dev/null || true
            "$SDK_DIR/cmdline-tools/latest/bin/sdkmanager" "platforms;android-35" "build-tools;35.0.0" > /dev/null
          fi
          echo "sdk.dir=$SDK_DIR" > "$APP_DIR/local.properties"

          gradle -p "$APP_DIR" testDebugUnitTest --stacktrace
          gradle -p "$APP_DIR" assembleDebug --stacktrace

      - name: Upload Debug APK
        uses: actions/upload-artifact@v4
        with:
          name: gelembung-debug-apk
          path: ${{ env.APK_PATH }}
          if-no-files-found: error
