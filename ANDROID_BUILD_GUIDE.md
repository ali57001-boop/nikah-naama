# Nikah Naama - Android Build Guide (Android Studio)

This guide will help you build the Nikah Naama app as a standalone Android APK that you can install on any Android phone or publish to the Google Play Store.

---

## Prerequisites

Install these on your computer (Windows/Mac/Linux):

1. **Node.js** (version 18 or later) - Download from https://nodejs.org
2. **Android Studio** - Download from https://developer.android.com/studio
3. **Java Development Kit (JDK) 17** - Android Studio usually includes this
4. **Git** - Download from https://git-scm.com

---

## Step 1: Download the Project

Download all the project files from Replit:
- Click the three dots menu in the file panel on Replit
- Select "Download as ZIP"
- Extract the ZIP file to a folder on your computer (e.g., `C:\NikahNaama` or `~/NikahNaama`)

---

## Step 2: Install Dependencies

Open a terminal/command prompt in the project folder and run:

```bash
npm install
```

---

## Step 3: Set the API Domain

The app needs to know where your backend server is running. Create a file called `.env` in the project root:

```
EXPO_PUBLIC_DOMAIN=nikah-ledger--ali57001.replit.app
```

Replace `nikah-ledger--ali57001.replit.app` with your actual Replit deployment domain. This tells the Android app to connect to your backend server on Replit.

---

## Step 4: Generate the Android Project

Run this command to create the native Android project:

```bash
npx expo prebuild --platform android
```

This creates an `android/` folder with all the Android Studio project files.

---

## Step 5: Open in Android Studio

1. Open **Android Studio**
2. Click **"Open"** (or File > Open)
3. Navigate to the `android/` folder inside your project and select it
4. Wait for Android Studio to sync and download Gradle dependencies (this may take 5-10 minutes the first time)

---

## Step 6: Configure Signing (For Release Build)

To install the APK on phones or publish to Play Store, you need a signing key.

### Generate a Keystore:

Open a terminal and run:

```bash
keytool -genkeypair -v -storetype PKCS12 -keystore nikahnaama-release.keystore -alias nikahnaama -keyalg RSA -keysize 2048 -validity 10000
```

It will ask for:
- **Keystore password**: Choose a strong password (remember it!)
- **Your name, organization, city, etc.**: Fill in your details
- **Key password**: Press Enter to use the same as keystore password

Move the generated `nikahnaama-release.keystore` file to the `android/app/` folder.

### Configure Gradle for signing:

Edit `android/gradle.properties` and add these lines at the bottom:

```
MYAPP_UPLOAD_STORE_FILE=nikahnaama-release.keystore
MYAPP_UPLOAD_KEY_ALIAS=nikahnaama
MYAPP_UPLOAD_STORE_PASSWORD=your_keystore_password
MYAPP_UPLOAD_KEY_PASSWORD=your_key_password
```

Edit `android/app/build.gradle` and add the signing config inside the `android { }` block:

```gradle
android {
    ...
    signingConfigs {
        release {
            storeFile file(MYAPP_UPLOAD_STORE_FILE)
            storePassword MYAPP_UPLOAD_STORE_PASSWORD
            keyAlias MYAPP_UPLOAD_KEY_ALIAS
            keyPassword MYAPP_UPLOAD_KEY_PASSWORD
        }
    }
    buildTypes {
        release {
            ...
            signingConfig signingConfigs.release
        }
    }
}
```

---

## Step 7: Build the APK

### Option A: Build from Android Studio

1. In Android Studio, go to **Build > Generate Signed Bundle / APK**
2. Select **APK**
3. Choose your keystore file and enter passwords
4. Select **release** build type
5. Click **Finish**
6. The APK will be at: `android/app/build/outputs/apk/release/app-release.apk`

### Option B: Build from Command Line

```bash
cd android
./gradlew assembleRelease
```

The APK will be at: `android/app/build/outputs/apk/release/app-release.apk`

### Option C: Build AAB for Play Store

```bash
cd android
./gradlew bundleRelease
```

The AAB will be at: `android/app/build/outputs/bundle/release/app-release.aab`

---

## Step 8: Install on Your Phone

### Direct Install (APK):
1. Copy the `app-release.apk` to your Android phone
2. Open the file on your phone
3. Allow "Install from unknown sources" if prompted
4. Install and open the app

### Share via WhatsApp/Email:
- Send the APK file to anyone via WhatsApp, email, or any file sharing app
- They can download and install it on their Android phone

---

## Step 9: Publish to Google Play Store (Optional)

1. Create a **Google Play Developer account** at https://play.google.com/console (one-time $25 fee)
2. Create a new app in Play Console
3. Upload the **AAB file** (not APK) from Step 7 Option C
4. Fill in the store listing:
   - App name: **Nikah Naama**
   - Short description: **Digital Islamic Marriage Registration System**
   - Full description: Describe all features
   - Screenshots: Take screenshots from the app
   - App icon: Use the icon from `assets/images/icon.png`
   - Category: **Social** or **Lifestyle**
   - Content rating: Complete the questionnaire
5. Submit for review (takes 1-7 days)

---

## Alternative: Build Without Android Studio (EAS Build)

If you prefer not to use Android Studio, you can use Expo's cloud build service:

```bash
# Install EAS CLI
npm install -g eas-cli

# Login to Expo account (create one at expo.dev if needed)
eas login

# Build Android APK
eas build --platform android --profile preview

# Build Android AAB (for Play Store)
eas build --platform android --profile production
```

For EAS builds, create an `eas.json` file in your project root:

```json
{
  "build": {
    "preview": {
      "android": {
        "buildType": "apk"
      }
    },
    "production": {
      "android": {
        "buildType": "app-bundle"
      }
    }
  }
}
```

EAS will build the app in the cloud and give you a download link for the APK/AAB.

---

## App Configuration Reference

These are already configured in `app.json`:

| Setting | Value |
|---------|-------|
| App Name | Nikah Naama |
| Package Name | com.nikahnaama |
| Version | 1.0.0 |
| Version Code | 1 |
| Orientation | Portrait |
| Splash Background | #0D3B2E (Dark Green) |
| Permissions | Camera, Storage, Internet |

---

## Troubleshooting

### "SDK location not found"
Create a `local.properties` file in the `android/` folder:
```
sdk.dir=C:\\Users\\YOUR_USERNAME\\AppData\\Local\\Android\\Sdk
```
(On Mac: `sdk.dir=/Users/YOUR_USERNAME/Library/Android/sdk`)

### Build fails with memory error
Edit `android/gradle.properties` and increase memory:
```
org.gradle.jvmargs=-Xmx4096m
```

### App crashes on launch
Make sure the `.env` file has the correct `EXPO_PUBLIC_DOMAIN` pointing to your deployed backend.

### API calls fail
The backend must be running and accessible. Your Replit deployment must be published and active.

---

## Important Notes

- The Android app connects to your Replit backend for all data. The backend must be deployed and running.
- Keep your keystore file safe! If you lose it, you cannot update the app on Play Store.
- Increment `versionCode` in `app.json` before each Play Store update.
- The app works offline for browsing cached data, but needs internet for new registrations and updates.
