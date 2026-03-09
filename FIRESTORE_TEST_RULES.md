# Firestore Test Rules - Copy and Paste This

## ⚠️ FOR TESTING ONLY - NOT FOR PRODUCTION

Copy this entire block and paste it into your Firestore Rules:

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

## How to Apply:

1. **Go to**: https://console.firebase.google.com/project/plates-6dc08
2. **Click**: "Firestore Database" → "Rules" tab
3. **Delete everything** in the rules editor
4. **Paste** the rules above
5. **Click**: "Publish"

## What This Does:

✅ **Allows everything** - No restrictions  
✅ **Works immediately** - No authentication checks  
✅ **Perfect for testing** - All features will work  
✅ **No errors** - No more permission issues  

## After Applying:

- Your app will work perfectly
- You can create, read, update, delete everything
- No more "Missing or insufficient permissions" errors
- All Firebase features will work

## ⚠️ Important:

**These rules are ONLY for testing!** 
- Anyone can read/write all your data
- Don't use these in production
- Change them later when you're ready to deploy

## Test Your App:

1. Apply the rules
2. Run your app: `npm start`
3. Sign in
4. Try all features - everything should work!

---

**Copy the rules above and paste them into Firestore Rules to fix all permission errors!**
