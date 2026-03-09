# Firebase Functions Configuration Migration Guide

## Overview

The `functions.config()` API is deprecated and will be removed after December 31, 2025. This guide shows you how to migrate to the modern parameterized configuration approach.

## What Changed?

### Old Method (Deprecated):
```bash
firebase functions:config:set apple.shared_secret="YOUR_SECRET"
```

### New Method (Recommended):
```bash
firebase functions:secrets:set APPLE_SHARED_SECRET
```

## Migration Steps

### Option 1: Using Firebase Secrets (Recommended for Sensitive Data)

Since the Apple shared secret is sensitive, we'll use Firebase Secrets Manager:

1. **Set the secret:**
   ```bash
   firebase functions:secrets:set APPLE_SHARED_SECRET
   ```
   When prompted, paste your Apple shared secret.

2. **Grant access to the secret:**
   ```bash
   firebase functions:secrets:access APPLE_SHARED_SECRET
   ```

3. **Deploy your functions:**
   ```bash
   firebase deploy --only functions
   ```

### Option 2: Using Environment Variables (For Non-Sensitive Data)

If you prefer environment variables:

1. **Create a `.env` file in the `functions/` directory:**
   ```bash
   cd functions
   echo "APPLE_SHARED_SECRET=your-secret-here" > .env
   ```

2. **Add `.env` to `.gitignore`** (if not already there):
   ```
   functions/.env
   ```

3. **Install dotenv** (if using file-based approach):
   ```bash
   cd functions
   npm install dotenv
   ```

4. **Load in your code:**
   ```javascript
   require('dotenv').config();
   const secret = process.env.APPLE_SHARED_SECRET;
   ```

## Current Implementation

The code has been updated to use **parameterized configuration** which:
- ✅ Works with both v1 and v2 Firebase Functions
- ✅ Validates configuration at deploy time
- ✅ Falls back to legacy `functions.config()` for backward compatibility
- ✅ Prompts for missing values during deployment

## Code Changes

The code now uses:
```javascript
const { defineString } = require('firebase-functions/params');
const appleSharedSecret = defineString('APPLE_SHARED_SECRET');

// Usage:
const secret = appleSharedSecret.value() || functions.config().apple?.shared_secret;
```

## Setting Your Apple Shared Secret

### Method 1: Using Firebase Secrets (Recommended)

```bash
# Set the secret (you'll be prompted to enter it)
firebase functions:secrets:set APPLE_SHARED_SECRET

# Deploy
firebase deploy --only functions
```

### Method 2: Using Legacy Config (Works until Dec 2025)

```bash
# Still works but deprecated
firebase functions:config:set apple.shared_secret="YOUR_SECRET"
firebase deploy --only functions
```

## Benefits of New Approach

1. **Security**: Secrets are stored in Google Secret Manager, not in plain text
2. **Validation**: Configuration is validated at deploy time
3. **Type Safety**: Strongly-typed parameters reduce errors
4. **Future-Proof**: Won't break after December 2025

## Troubleshooting

### "Secret not found" error:
- Make sure you've set the secret: `firebase functions:secrets:set APPLE_SHARED_SECRET`
- Make sure you've deployed after setting: `firebase deploy --only functions`

### "Parameter not defined" error:
- The code will automatically prompt you during deployment
- Or set it manually: `firebase functions:secrets:set APPLE_SHARED_SECRET`

## References

- [Firebase Functions Configuration Documentation](https://firebase.google.com/docs/functions/config-env)
- [Firebase Secrets Manager](https://firebase.google.com/docs/functions/secrets)




