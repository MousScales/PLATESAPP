# Deploy Rest Timer Notification Function

## Issue
The scheduled function `sendScheduledRestTimerNotifications` is not deployed, so notifications are scheduled but never sent.

## Solution: Deploy the Function

### Step 1: Deploy the Scheduled Function

Run this command to deploy ONLY the scheduled function:

```bash
firebase deploy --only functions:sendScheduledRestTimerNotifications
```

### Step 2: Verify Deployment

After deployment, check:

1. **Firebase Console > Functions**
   - Look for `sendScheduledRestTimerNotifications` in the list
   - Status should be "Active"

2. **Check Logs**
   - Go to Functions > Logs
   - Search for: `sendScheduledRestTimerNotifications`
   - You should see `🔔 Checking for scheduled rest timer notifications...` every minute

### Step 3: Test

1. Start a rest timer in the app (e.g., 30 seconds)
2. Wait 1-2 minutes after timer finishes
3. Check logs - should see notification being sent
4. Check Firestore `scheduledNotifications` collection - `sent` should be `true`

## Alternative: Deploy All Functions

If you want to deploy all functions at once:

```bash
firebase deploy --only functions
```

## Troubleshooting

### If deployment fails with "already in progress":
- Wait a few minutes for the previous deployment to finish
- Then try again

### If function doesn't appear in Firebase Console:
- Check that you're in the correct Firebase project
- Verify the function name matches exactly: `sendScheduledRestTimerNotifications`

### If function runs but doesn't send notifications:
- Check Firestore for documents in `scheduledNotifications` collection
- Verify `expoPushToken` is valid in user document
- Check logs for error messages

## Expected Behavior After Deployment

Once deployed, you should see logs like this **every minute**:

```
🔔 Checking for scheduled rest timer notifications...
⏰ Current time: 2026-01-27T17:56:00.000Z
🔍 Querying notifications with scheduledFor <= 2026-01-27T17:56:00.000Z
📋 Found X notification(s) matching query
```

If notifications are found:
```
📤 Sending X rest timer notification(s)...
✅ Sent rest timer notification [ID] to user [userId]
```
