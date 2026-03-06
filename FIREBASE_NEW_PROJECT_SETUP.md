# Create New Firebase Project - Step by Step

## Why Create a New Project?
The current API key is being rejected by Firebase, likely due to:
- API key restrictions in Google Cloud Console
- Project configuration issues
- Authentication not properly enabled

## Step-by-Step Setup

### 1. Create New Firebase Project

1. Go to: https://console.firebase.google.com/
2. Click **"Create a project"**
3. **Project name**: `plates-app-new`
4. **Enable Google Analytics**: Yes (recommended)
5. Click **"Create project"**
6. Wait for project to be created

### 2. Add Web Application

1. Click the **web icon** `</>` to add a web app
2. **App nickname**: `Plates Web App`
3. **Check "Also set up Firebase Hosting"** (optional)
4. Click **"Register app"**
5. **Copy the entire `firebaseConfig` object** - you'll need this!

### 3. Enable Authentication

1. In the left sidebar, click **"Authentication"**
2. Click **"Get started"**
3. Go to **"Sign-in method"** tab
4. Click **"Email/Password"**
5. Toggle **"Enable"** (first option)
6. Click **"Save"**

### 4. Set Up Firestore Database

1. In the left sidebar, click **"Firestore Database"**
2. Click **"Create database"**
3. Choose **"Start in test mode"** (for development)
4. Select a location (choose closest to you)
5. Click **"Done"**

### 5. Update Your App Configuration

Once you have the new `firebaseConfig`, replace the values in `src/config/firebase.js`:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_NEW_API_KEY",
  authDomain: "your-new-project.firebaseapp.com",
  projectId: "your-new-project-id",
  storageBucket: "your-new-project.appspot.com",
  messagingSenderId: "YOUR_NEW_SENDER_ID",
  appId: "YOUR_NEW_APP_ID",
  measurementId: "YOUR_NEW_MEASUREMENT_ID" // optional
};
```

### 6. Test Your Setup

1. Run your app: `npm start`
2. Check the login screen - should show "Firebase connected ✅"
3. Try creating an account
4. Test signing in/out

## Alternative: Fix Current Project

If you prefer to fix the current project:

1. Go to: https://console.cloud.google.com/
2. Select your project: `plates-6dc08`
3. Go to **"APIs & Services"** → **"Credentials"**
4. Find your API key
5. Click on it to edit
6. Check **"Application restrictions"** - should be "None"
7. Check **"API restrictions"** - should include "Firebase Authentication API"

## Quick Test

After updating the config, the login screen will show:
- ✅ "Firebase connected ✅" = Working
- ❌ "Firebase error: ..." = Still needs fixing

Let me know what you see after following these steps!
