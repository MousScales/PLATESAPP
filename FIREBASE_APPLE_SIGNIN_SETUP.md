# Firebase Apple Sign-In Setup Guide

## Issue
You're getting logged in as anonymous instead of with Apple because the Firebase project isn't configured for Apple Sign-In with the correct bundle ID.

## Solution
You need to configure Apple Sign-In in your Firebase Console:

### Step 1: Go to Firebase Console
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project: `plates-6dc08`

### Step 2: Enable Apple Sign-In
1. Go to **Authentication** → **Sign-in method**
2. Find **Apple** in the providers list
3. Click on **Apple** to configure it

### Step 3: Configure Apple Sign-In
1. **Enable Apple Sign-In**: Toggle the switch to enable
2. **Service ID**: This should be your bundle ID: `com.digaifounder.plates`
3. **Apple Team ID**: You need to get this from your Apple Developer account
4. **Key ID**: You need to create a key in your Apple Developer account
5. **Private Key**: Download the private key from Apple Developer account

### Step 4: Get Apple Developer Information
You need to get these from your Apple Developer account:

1. **Apple Team ID**:
   - Go to [Apple Developer](https://developer.apple.com/)
   - Go to **Account** → **Membership**
   - Copy your **Team ID**

2. **Create a Key for Apple Sign-In**:
   - Go to [Apple Developer](https://developer.apple.com/)
   - Go to **Certificates, Identifiers & Profiles**
   - Go to **Keys** → **Create a new key**
   - Check **Sign In with Apple**
   - Download the key file (.p8 file)
   - Copy the **Key ID**

3. **Configure App ID**:
   - Go to **Identifiers** → **App IDs**
   - Find your app: `com.digaifounder.plates`
   - Edit it and enable **Sign In with Apple**
   - Save the configuration

### Step 5: Upload Private Key to Firebase
1. In Firebase Console, paste your **Apple Team ID**
2. Paste your **Key ID**
3. Upload the **Private Key** file (.p8 file)

### Step 6: Test
After configuration, try Apple Sign-In again. It should now authenticate with Apple instead of falling back to anonymous.

## Alternative: Use Anonymous Sign-In for Now
If you want to continue using anonymous sign-in for now, the app will work fine. The user will be authenticated and can complete onboarding, but they won't be signed in with their Apple ID.

## Troubleshooting
- Make sure the bundle ID matches exactly: `com.digaifounder.plates`
- Make sure the Apple Team ID is correct
- Make sure the Key ID is correct
- Make sure the private key is valid and not expired
- Make sure Sign In with Apple is enabled for your App ID in Apple Developer Console

## Current Status
- ✅ App is configured for Apple Sign-In
- ✅ Bundle ID is correct: `com.digaifounder.plates`
- ❌ Firebase project needs Apple Sign-In configuration
- ✅ Fallback to anonymous sign-in is working
