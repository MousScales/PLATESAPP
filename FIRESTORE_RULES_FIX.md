# Fix Firestore Permissions Error

## The Problem
You're getting: `Missing or insufficient permissions` when trying to access Firestore data.

## Quick Fix Steps

### 1. Go to Firebase Console
1. Open: https://console.firebase.google.com/project/plates-6dc08
2. Click **"Firestore Database"** in the left sidebar
3. Click **"Rules"** tab

### 2. Update Security Rules
Replace the current rules with these:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Allow users to read/write their own data
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    match /workouts/{workoutId} {
      allow read, write: if request.auth != null && 
        request.auth.uid == resource.data.userId;
    }
    
    match /exercises/{exerciseId} {
      allow read, write: if request.auth != null && 
        request.auth.uid == resource.data.userId;
    }
    
    match /savedFoods/{foodId} {
      allow read, write: if request.auth != null && 
        request.auth.uid == resource.data.userId;
    }
    
    match /bodyAnalysis/{analysisId} {
      allow read, write: if request.auth != null && 
        request.auth.uid == resource.data.userId;
    }
    
    match /routines/{routineId} {
      allow read, write: if request.auth != null && 
        request.auth.uid == resource.data.userId;
    }
    
    match /progress/{progressId} {
      allow read, write: if request.auth != null && 
        request.auth.uid == resource.data.userId;
    }
    
    // Public food database (read-only for all users)
    match /foods/{foodId} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

### 3. Publish Rules
1. Click **"Publish"** button
2. Confirm the changes

### 4. Test Your App
1. Run your app: `npm start`
2. Sign in with your account
3. Try accessing the Gym Progress screen
4. The permissions error should be gone!

## What These Rules Do

- **Users can only access their own data** (based on userId)
- **Authenticated users can read/write** their workouts, routines, etc.
- **Food database is public** (anyone can read, only authenticated users can write)
- **Security**: Users can't access other users' data

## Alternative: Temporary Test Mode (NOT for production)

If you want to test quickly, you can temporarily use these rules (but change them back for production):

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;
    }
  }
}
```

**⚠️ WARNING: This allows anyone to read/write all data. Only use for testing!**

## Test Your Fix

After updating the rules, you should see:
- ✅ No more "Missing or insufficient permissions" errors
- ✅ Your routines and workouts load properly
- ✅ You can create, edit, and delete data

Let me know if you need help with any of these steps!
