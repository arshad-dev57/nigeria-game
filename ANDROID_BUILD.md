# Android Packaging & Build Guide — Sunstone Sprint

This project is built with **Vite + React + Three.js** and includes Android-ready viewport configuration (`viewport-fit=cover`, safe-area CSS insets, `touch-action: none`, `overscroll-behavior: none`), `/public/manifest.webmanifest`, and `/capacitor.config.json`.

> **Note:** An `.apk` or `.aab` binary has **not** been generated inside this web preview container because the Android SDK, Gradle, and Java JDK are not installed here. Follow the steps below on your local machine (or CI runner) to build an installable Android APK or Play Store AAB.

---

## Prerequisites
1. **Node.js 20+** and `npm`
2. **Java Development Kit (JDK 17 or 21)**
3. **Android Studio** (with **Android SDK Platform 34/35**, **Android SDK Build-Tools**, and **Android Emulator** or a USB-debugging Android phone)

---

## Step-by-Step: Generate an Installable Android APK with Capacitor

1. **Build the production web bundle (`dist/`)**:
   ```bash
   npm install
   npm run build
   ```

2. **Install Capacitor & add the Android native project**:
   ```bash
   npm install @capacitor/core @capacitor/android
   npm install -D @capacitor/cli
   npx cap add android
   ```
   *(Capacitor reads `capacitor.config.json` automatically with `appId: "com.sunstonesprint.game"`, `appName: "Sunstone Sprint"`, and `webDir: "dist"`.)*

3. **Lock Android screen orientation to Portrait (recommended)**:
   In the generated `android/app/src/main/AndroidManifest.xml`, add `android:screenOrientation="portrait"` to the `<activity>` tag:
   ```xml
   <activity
       android:name=".MainActivity"
       android:screenOrientation="portrait"
       android:configChanges="orientation|keyboardHidden|keyboard|screenSize|locale|smallestScreenSize|screenLayout|uiMode"
       ... >
   ```

4. **Sync web assets to Android**:
   ```bash
   npm run build && npx cap sync android
   ```

5. **Build a Debug APK (for direct testing on your Android phone)**:
   - Either open the project in Android Studio (`npx cap open android`) and click **Build → Build Bundle(s) / APK(s) → Build APK(s)**,
   - Or run Gradle from the `android/` directory:
     ```bash
     cd android
     ./gradlew assembleDebug
     ```
   The output APK will be at:
   `android/app/build/outputs/apk/debug/app-debug.apk`

6. **Build a Signed Release APK / AAB (for distribution / Google Play)**:
   - Generate an upload keystore using `keytool` (or **Build → Generate Signed Bundle / APK** in Android Studio).
   - Configure `signingConfigs` in `android/app/build.gradle` (never commit keystore passwords to git).
   - Run `./gradlew bundleRelease` (`.aab`) or `./gradlew assembleRelease` (`.apk`).
