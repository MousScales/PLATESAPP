# How to Check Rest Timer Notification Logs

## Firebase Functions Logs

To check if notifications are being scheduled and sent, you can view the Firebase Functions logs:

### Option 1: Firebase Console
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project: `plates-6dc08`
3. Navigate to **Functions** in the left sidebar
4. Click on **Logs** tab
5. Filter by function name:
   - `scheduleRestTimerNotification` - When a rest timer is started
   - `sendScheduledRestTimerNotifications` - Runs every minute to check for notifications to send

### Option 2: Firebase CLI
```bash
# View all function logs
firebase functions:log

# View logs for specific function
firebase functions:log --only sendScheduledRestTimerNotifications

# View logs in real-time
firebase functions:log --follow
```

### Option 3: Google Cloud Console
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Select project: `plates-6dc08`
3. Navigate to **Cloud Functions** > **Functions**
4. Click on the function name
5. Go to **Logs** tab

## What to Look For

### When Rest Timer Starts:
Look for logs from `scheduleRestTimerNotification`:
- `📅 Scheduling rest timer notification:` - Shows the notification being scheduled
- `✅ Scheduled rest timer notification for user...` - Confirms it was saved to Firestore
- `📝 Notification ID: ...` - The document ID in Firestore

### Every Minute (Scheduled Function):
Look for logs from `sendScheduledRestTimerNotifications`:
- `🔔 Checking for scheduled rest timer notifications...` - Function is running
- `📋 Found X notification(s) matching query` - How many notifications found
- `📝 Checking notification...` - Details about each notification
- `📤 Sending X rest timer notification(s)...` - Actually sending
- `✅ Sent rest timer notification...` - Successfully sent
- `❌ Error...` - Any errors

## Check Firestore Database

You can also check the `scheduledNotifications` collection in Firestore:

1. Go to Firebase Console > Firestore Database
2. Look for collection: `scheduledNotifications`
3. Check documents for:
   - `scheduledFor` - When notification should be sent
   - `sent` - Whether it was sent (should be `true` after sending)
   - `error` - Any error messages
   - `expoPushToken` - User's push token

## Common Issues

### 1. Function Not Deployed
If you see errors like "function not found":
```bash
firebase deploy --only functions:scheduleRestTimerNotification,functions:sendScheduledRestTimerNotifications
```

### 2. Missing Composite Index
If you see errors about missing index:
- Go to Firebase Console > Firestore > Indexes
- Create composite index for:
  - Collection: `scheduledNotifications`
  - Fields: `scheduledFor` (Ascending), `type` (Ascending)

### 3. No Push Token
If notifications aren't being scheduled:
- Check that user has `expoPushToken` in their user document
- The app should register push token on login/startup

### 4. Invalid Push Token
If you see "Invalid push token" errors:
- Token might be expired or invalid
- User needs to re-register their push token

## Testing

To test if notifications work:

1. Start a rest timer in the app (e.g., 2 minutes)
2. Check Firebase Console logs for `scheduleRestTimerNotification` - should see scheduling log
3. Wait for the timer to finish (or check Firestore after scheduled time)
4. Check logs for `sendScheduledRestTimerNotifications` - should see sending log
5. Check Firestore document - `sent` should be `true`

## Debugging Steps

1. **Check if function is being called:**
   - Look for `📤 Scheduling rest timer push notification via Firebase Function...` in app logs
   - Look for `📅 Scheduling rest timer notification:` in Firebase logs

2. **Check if notification is saved:**
   - Look in Firestore `scheduledNotifications` collection
   - Should see document with `sent: false` and `scheduledFor` timestamp

3. **Check if scheduled function is running:**
   - Look for `🔔 Checking for scheduled rest timer notifications...` every minute
   - Should appear in logs even if no notifications to send

4. **Check if notification is sent:**
   - Look for `📤 Sending X rest timer notification(s)...`
   - Check Firestore document - `sent` should change to `true`

5. **Check for errors:**
   - Look for any `❌` error messages
   - Check `error` field in Firestore document
