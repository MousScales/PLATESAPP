# Fix Rest Timer Notification Issue

## Problem
Notifications are being scheduled successfully, but they're not being sent. The scheduled function `sendScheduledRestTimerNotifications` is not appearing in logs.

## Solution Steps

### 1. Deploy the Scheduled Function
The scheduled function might not be deployed. Deploy it:

```bash
firebase deploy --only functions:sendScheduledRestTimerNotifications
```

### 2. Check if Composite Index is Needed
The query uses two `where` clauses which requires a composite index:

```javascript
.where('scheduledFor', '<=', nowTimestamp)
.where('type', '==', 'restTimer')
```

**Check for index error:**
- Go to Firebase Console > Firestore > Indexes
- Look for any errors or missing indexes
- If you see an error link, click it to create the index automatically

**Or create the index manually:**
1. Go to Firebase Console > Firestore > Indexes
2. Click "Create Index"
3. Collection ID: `scheduledNotifications`
4. Add fields:
   - `scheduledFor` (Ascending)
   - `type` (Ascending)
5. Click "Create"

### 3. Check Scheduled Function Logs
Search for logs from the scheduled function specifically:

**In Firebase Console:**
1. Go to Functions > Logs
2. Search for: `sendScheduledRestTimerNotifications`
3. Or filter by: `resource.labels.function_name="sendScheduledRestTimerNotifications"`

**Using Firebase CLI:**
```bash
firebase functions:log --only sendScheduledRestTimerNotifications
```

### 4. Verify Function is Running
The function should run every minute. Check if you see:
- `🔔 Checking for scheduled rest timer notifications...` every minute
- Even if there are no notifications, you should see this log

### 5. Check Firestore Documents
1. Go to Firestore Database
2. Open `scheduledNotifications` collection
3. Check if documents exist with:
   - `scheduledFor` timestamp (should be in the past if timer finished)
   - `sent: false` (should be `true` after sending)
   - `type: "restTimer"`

### 6. Alternative: Simplify Query (Temporary Fix)
If the composite index is causing issues, we can temporarily query without the `type` filter and filter in code:

```javascript
// Get all notifications scheduled for now or in the past
const notificationsSnapshot = await db.collection('scheduledNotifications')
  .where('scheduledFor', '<=', nowTimestamp)
  .limit(100)
  .get();

// Filter by type in code
const restTimerNotifications = notificationsSnapshot.docs
  .filter(doc => doc.data().type === 'restTimer' && doc.data().sent !== true);
```

## Quick Test

1. **Start a rest timer** (e.g., 30 seconds)
2. **Check Firestore** - should see a document in `scheduledNotifications`
3. **Wait 1-2 minutes** after timer finishes
4. **Check logs** for `sendScheduledRestTimerNotifications`
5. **Check Firestore document** - `sent` should be `true`

## Expected Logs

When working correctly, you should see:

**Every minute:**
```
🔔 Checking for scheduled rest timer notifications...
⏰ Current time: 2026-01-27T17:51:00.000Z
🔍 Querying notifications with scheduledFor <= 2026-01-27T17:51:00.000Z
📋 Found X notification(s) matching query
```

**When notifications are found:**
```
📤 Sending X rest timer notification(s)...
📤 Processing notification [ID] for user [userId]
📲 Sending push notification to token: ExponentPushToken[...]
✅ Sent rest timer notification [ID] to user [userId]
```
