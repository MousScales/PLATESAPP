# Setting Apple Shared Secret for Firebase Functions

## Quick Setup

1. **Get your App-Specific Shared Secret from App Store Connect:**
   - Go to [App Store Connect](https://appstoreconnect.apple.com/)
   - Select your app
   - Go to **App Information**
   - Scroll to **App-Specific Shared Secret**
   - Click **Generate** if you don't have one yet
   - Copy the secret (it looks like: `a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6`)

2. **Set it in Firebase Functions config:**

   ```bash
   firebase functions:config:set apple.shared_secret="YOUR_SHARED_SECRET_HERE"
   ```

   Replace `YOUR_SHARED_SECRET_HERE` with the actual secret you copied from App Store Connect.

3. **Redeploy your functions:**

   ```bash
   firebase deploy --only functions
   ```

## Example

```bash
firebase functions:config:set apple.shared_secret="a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6"
firebase deploy --only functions
```

## Verify Configuration

To check if it's set correctly:

```bash
firebase functions:config:get
```

You should see:
```json
{
  "apple": {
    "shared_secret": "your-secret-here"
  }
}
```

## Important Notes

- The shared secret is sensitive - never commit it to version control
- If you regenerate the secret in App Store Connect, you'll need to update it in Firebase Functions config
- The `functions.config()` API is deprecated but still works until March 2026
- The code now also supports `APPLE_SHARED_SECRET` environment variable for future migration

## Troubleshooting

If you get "Apple shared secret not configured" error:
1. Make sure you've set it using the command above
2. Make sure you've redeployed the functions after setting it
3. Check that the secret is correct (no extra spaces or quotes)

