# Fix Firebase API Key Error

## The Problem
You're getting this error: `Firebase: Error (auth/api-key-not-valid.-please-pass-a-valid-api-key.)`

## Solution Steps

### Step 1: Get Fresh Firebase Configuration

1. **Go to Firebase Console**: https://console.firebase.google.com/project/plates-6dc08

2. **Get Project Settings**:
   - Click the gear icon (⚙️) next to "Project Overview"
   - Select "Project settings"

3. **Get Web App Config**:
   - Scroll down to "Your apps" section
   - If you don't see a web app, click "Add app" → Web (</>) → Register app
   - Click on your web app
   - Copy the `firebaseConfig` object

### Step 2: Update Your Configuration

Replace the values in `src/config/firebase.js` with your fresh config:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_NEW_API_KEY",
  authDomain: "plates-6dc08.firebaseapp.com",
  projectId: "plates-6dc08",
  storageBucket: "plates-6dc08.appspot.com", // Note: might be different
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID",
  measurementId: "YOUR_MEASUREMENT_ID" // optional
};
```

### Step 3: Enable Authentication

1. In Firebase Console, go to **"Authentication"**
2. Click **"Get started"**
3. Go to **"Sign-in method"** tab
4. Click **"Email/Password"**
5. Toggle **"Enable"**
6. Click **"Save"**

### Step 4: Test the Connection

1. Run your app: `npm start`
2. Check the login screen - it should show "Firebase connected ✅"
3. Try creating an account or signing in

## Alternative: Create New Firebase Project

If the above doesn't work, create a fresh Firebase project:

1. Go to https://console.firebase.google.com/
2. Click "Create a project"
3. Follow the setup wizard
4. Add a web app
5. Copy the new configuration
6. Update `src/config/firebase.js`

## Common Issues

- **API Key Restrictions**: Check if your API key has restrictions in Google Cloud Console
- **Project ID Mismatch**: Make sure the project ID matches exactly
- **Authentication Not Enabled**: Ensure Email/Password auth is enabled
- **Wrong App Type**: Make sure you're using the web app config, not iOS/Android

## Test Your Fix

The login screen will now show the Firebase connection status. If you see "Firebase connected ✅", you're good to go!
