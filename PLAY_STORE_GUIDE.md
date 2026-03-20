# Nikah Naama - Google Play Store Publishing Guide

## Prerequisites

- A computer (Windows, Mac, or Linux)
- Node.js installed (download from https://nodejs.org)
- A Google account
- $25 one-time fee for Google Play Developer account

---

## STEP 1: Download Your Project

1. In Replit, click the three dots menu (⋮) on the Files panel
2. Click "Download as ZIP"
3. Extract the ZIP file to a folder on your computer (e.g., `C:\nikah-naama` or `~/nikah-naama`)

---

## STEP 2: Install Required Tools

Open a terminal/command prompt and run these commands:

```bash
# Install EAS CLI (Expo Application Services)
npm install -g eas-cli

# Navigate to your project folder
cd nikah-naama

# Install project dependencies
npm install
```

---

## STEP 3: Create an Expo Account

1. Go to https://expo.dev
2. Click "Sign Up" and create a free account
3. In your terminal, log in:

```bash
eas login
```

Enter your Expo username and password when prompted.

---

## STEP 4: Build a Test APK First (Recommended)

Before uploading to Play Store, test the app on your Android phone:

```bash
eas build --platform android --profile preview
```

- This builds an APK file you can install directly on your phone
- The build runs on Expo's cloud servers (takes 10-20 minutes)
- Once done, you'll get a download link for the APK
- Transfer the APK to your phone and install it to test

---

## STEP 5: Build the Production App Bundle

Once you're happy with the test APK, build the production version:

```bash
eas build --platform android --profile production
```

- This creates an `.aab` (Android App Bundle) file
- Google Play Store requires `.aab` format (not APK)
- The build takes 10-20 minutes
- Download the `.aab` file when the build completes

---

## STEP 6: Create a Google Play Developer Account

1. Go to https://play.google.com/console
2. Sign in with your Google account
3. Pay the one-time $25 registration fee
4. Fill in your developer profile information
5. Complete identity verification (may take 1-2 days)

---

## STEP 7: Create Your App on Google Play Console

1. In Google Play Console, click "Create app"
2. Fill in the details:
   - **App name**: Nikah Naama
   - **Default language**: English
   - **App or Game**: App
   - **Free or Paid**: Free (or Paid if you want)
3. Accept the declarations and click "Create app"

---

## STEP 8: Prepare Store Listing

In the Google Play Console, go to your app and fill in:

### Main Store Listing
- **Short description** (80 chars max):
  `Digital Islamic Marriage Registration - Nikah certificates, Matrimony & Jobs`

- **Full description** (4000 chars max):
  ```
  Nikah Naama is a comprehensive digital Islamic marriage registration system that simplifies the nikah process for masjids, couples, and administrators.

  Key Features:
  - Digital Nikah Registration with Aadhaar verification
  - Beautiful Islamic-themed Nikah Certificates
  - Print and Share certificates as PDF
  - Masjid Registration and Management
  - Matrimony section for marriage proposals
  - Masjid Job Board for Aalim, Hafiz, Qari, Mufti, and Muezzin positions
  - Job Seeker profiles for qualified candidates
  - Admin panel for complete management
  - UPI Payment integration for masjid registration
  - Duplicate marriage prevention using Aadhaar

  User Types:
  1. Admin - Manage masjids, verify payments, oversee registrations
  2. Masjid Authorities - Register nikah, post job vacancies, manage proposals
  3. Couples - Search and view nikah certificates
  4. Job Seekers - Create profiles for masjid positions

  Secure, trusted, and designed with Islamic aesthetics.
  ```

### Screenshots (Required)
- You need at least 2 phone screenshots
- Take screenshots from your test APK on your phone
- Recommended: Take 4-8 screenshots showing key features:
  1. Home screen
  2. Nikah Registration form
  3. Nikah Certificate
  4. Masjid Dashboard
  5. Matrimony page
  6. Jobs page
  7. Job Seeker Profile
  8. Admin Dashboard

### App Icon
- 512x512 PNG icon (your app already has one at `assets/images/icon.png`)
- Upload this as the app icon

### Feature Graphic
- 1024x500 PNG image
- You can create one using Canva (free) with Islamic green theme and app name

### Categories
- **Category**: Social
- **Tags**: Islamic, Marriage, Nikah, Certificate, Masjid

---

## STEP 9: Upload the App Bundle

1. In Google Play Console, go to **Production** > **Releases**
2. Click "Create new release"
3. Upload the `.aab` file you built in Step 5
4. Add release notes:
   ```
   Version 1.0.0
   - Digital Nikah Registration
   - Islamic Nikah Certificates with Print/Share
   - Masjid Registration with UPI Payment
   - Matrimony Proposals
   - Masjid Job Board
   - Job Seeker Profiles
   ```
5. Click "Review release" then "Start rollout to Production"

---

## STEP 10: Complete Required Information

Google requires you to fill in several sections before publishing:

### Content Rating
- Go to **Policy** > **App content** > **Content rating**
- Fill out the IARC questionnaire (takes 2 minutes)
- Your app will likely get an "Everyone" rating

### Privacy Policy
- You need a privacy policy URL
- You can create a free one at https://www.freeprivacypolicy.com
- Host it on a free website or add it to your Replit deployment

### Data Safety
- Go to **Policy** > **App content** > **Data safety**
- Declare what data your app collects:
  - Personal info (name, phone, email, Aadhaar)
  - Photos
  - Mark that data is stored locally on device
  - Mark that data is not shared with third parties

### Target Audience
- Select "18 and above" (marriage-related app)

---

## STEP 11: Submit for Review

1. Make sure all sections show green checkmarks
2. Click "Submit for review"
3. Google's review typically takes 1-7 days
4. You'll receive an email when your app is approved

---

## Updating Your App Later

When you make changes to your app:

1. Update the version in `app.json`:
   - Change `"version": "1.0.0"` to `"1.0.1"`
   - Change `"versionCode": 1` to `2`

2. Build a new production bundle:
   ```bash
   eas build --platform android --profile production
   ```

3. Upload the new `.aab` to Google Play Console under a new release

---

## Important Files for Play Store

These files are already configured in your project:

| File | Purpose |
|------|---------|
| `app.json` | App name, package ID, version, icons, permissions |
| `eas.json` | Build configuration for preview (APK) and production (AAB) |
| `assets/images/icon.png` | App icon (1024x1024) |
| `assets/images/splash-icon.png` | Splash screen image |
| `assets/images/android-icon-foreground.png` | Android adaptive icon foreground |
| `assets/images/android-icon-background.png` | Android adaptive icon background |

---

## Costs Summary

| Item | Cost |
|------|------|
| Expo account | Free |
| EAS Build (free tier) | Free (30 builds/month) |
| Google Play Developer | $25 (one-time) |
| **Total** | **$25** |

---

## Need Help?

- Expo docs: https://docs.expo.dev
- EAS Build docs: https://docs.expo.dev/build/introduction
- Google Play Console help: https://support.google.com/googleplay/android-developer
