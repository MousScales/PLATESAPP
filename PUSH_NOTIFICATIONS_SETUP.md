# Push Notifications Setup Guide

This guide explains how to set up push notifications for users who haven't logged food or workouts in a few days.

## Overview

The system consists of:
1. **Client-side**: Register for push notifications and save tokens to Firestore
2. **Firebase Function**: Scheduled function that checks for inactive users and sends notifications
3. **Expo Push Notification Service**: Handles delivery of notifications

## Important: APN Configuration

**You do NOT need to manually configure APN (Apple Push Notification service).**

Since you're using **EAS Build**, Expo automatically handles:
- ✅ APN certificate/key generation and management
- ✅ Conversion from Expo Push Tokens to APN/FCM tokens
- ✅ All the underlying push notification infrastructure

When you build with `eas build`, Expo automatically sets up everything needed for push notifications. You just need to:
1. Build your app with EAS (which you're already doing)
2. Use Expo Push Tokens (which the code already does)
3. Send notifications via Expo's API (which the Firebase Function does)

**No manual APN configuration required!** 🎉

## 1. Install Dependencies

```bash
npm install expo-notifications
```

## 2. Update app.json

Add notification permissions to `app.json`:

```json
{
  "expo": {
    "plugins": [
      [
        "expo-notifications",
        {
          "icon": "./assets/blackicon.png",
          "color": "#111827",
          "sounds": []
        }
      ]
    ],
    "ios": {
      "infoPlist": {
        "NSUserNotificationsUsageDescription": "This app uses notifications to remind you to log your meals and workouts."
      }
    },
    "android": {
      "permissions": [
        "android.permission.RECEIVE_BOOT_COMPLETED",
        "android.permission.VIBRATE"
      ]
    }
  }
}
```

## 3. Firebase Function Setup

Create a Firebase Function that runs on a schedule to check for inactive users.

### Create `functions/index.js` (or add to existing)

Add this function to your existing `functions/index.js`:

```javascript
const functions = require('firebase-functions');
const admin = require('firebase-admin');
const { Expo } = require('expo-server-sdk');

// Initialize Expo SDK
const expo = new Expo();

// Helper function to send push notification
async function sendPushNotification(pushToken, title, body, data = {}) {
  try {
    // Check that the token is a valid Expo push token
    if (!Expo.isExpoPushToken(pushToken)) {
      console.error(`❌ Invalid Expo push token: ${pushToken}`);
      return false;
    }

    // Construct the message
    const messages = [{
      to: pushToken,
      sound: 'default',
      title,
      body,
      data,
      priority: 'high',
    }];

    // Send the notification
    const chunks = expo.chunkPushNotifications(messages);
    const tickets = [];

    for (const chunk of chunks) {
      try {
        const ticketChunk = await expo.sendPushNotificationsAsync(chunk);
        tickets.push(...ticketChunk);
      } catch (error) {
        console.error('❌ Error sending push notification chunk:', error);
      }
    }

    // Check for errors
    for (const ticket of tickets) {
      if (ticket.status === 'error') {
        console.error(`❌ Error sending notification: ${ticket.message}`);
        if (ticket.details && ticket.details.error) {
          console.error('Error details:', ticket.details.error);
        }
      }
    }

    return true;
  } catch (error) {
    console.error('❌ Error in sendPushNotification:', error);
    return false;
  }
}

// Helper function to get days since last activity
function getDaysSince(date) {
  if (!date) return Infinity;
  const lastActivity = date.toDate ? date.toDate() : new Date(date);
  const now = new Date();
  const diffTime = Math.abs(now - lastActivity);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
}

// Scheduled function to check for inactive users and send notifications
exports.checkInactiveUsers = functions.pubsub.schedule('every 24 hours').timeZone('America/New_York').onRun(async (context) => {
  console.log('🔍 Checking for inactive users...');
  
  const db = admin.firestore();
  const now = new Date();
  const DAYS_THRESHOLD = 3; // Send notification if inactive for 3+ days

  try {
    // Get all users
    const usersSnapshot = await db.collection('users').get();
    const notificationsToSend = [];

    for (const userDoc of usersSnapshot.docs) {
      const userId = userDoc.id;
      const userData = userDoc.data();
      const expoPushToken = userData.expoPushToken;

      // Skip if no push token
      if (!expoPushToken) {
        continue;
      }

      // Check last food log
      const foodLogsSnapshot = await db.collection('loggedFoods')
        .where('userId', '==', userId)
        .orderBy('date', 'desc')
        .limit(1)
        .get();

      let lastFoodDate = null;
      if (!foodLogsSnapshot.empty) {
        const lastFood = foodLogsSnapshot.docs[0].data();
        lastFoodDate = lastFood.date || lastFood.timestamp;
      }

      // Check last workout
      const workoutsSnapshot = await db.collection('workouts')
        .where('userId', '==', userId)
        .orderBy('date', 'desc')
        .limit(1)
        .get();

      let lastWorkoutDate = null;
      if (!workoutsSnapshot.empty) {
        const lastWorkout = workoutsSnapshot.docs[0].data();
        lastWorkoutDate = lastWorkout.date || lastWorkout.timestamp;
      }

      // Calculate days since last activity
      const daysSinceFood = getDaysSince(lastFoodDate);
      const daysSinceWorkout = getDaysSince(lastWorkoutDate);
      const daysSinceActivity = Math.min(daysSinceFood, daysSinceWorkout);

      // Check if user should receive a notification
      if (daysSinceActivity >= DAYS_THRESHOLD) {
        // Check if we've already sent a notification recently (avoid spam)
        const lastNotificationSent = userData.lastInactivityNotificationSent;
        if (lastNotificationSent) {
          const lastSentDate = lastNotificationSent.toDate ? lastNotificationSent.toDate() : new Date(lastNotificationSent);
          const daysSinceLastNotification = Math.ceil((now - lastSentDate) / (1000 * 60 * 60 * 24));
          
          // Only send if we haven't sent one in the last 2 days
          if (daysSinceLastNotification < 2) {
            continue;
          }
        }

        // Determine notification message
        let title, body;
        if (daysSinceFood >= DAYS_THRESHOLD && daysSinceWorkout >= DAYS_THRESHOLD) {
          title = 'Time to get back on track!';
          body = `You haven't logged any meals or workouts in ${Math.floor(daysSinceActivity)} days. Let's get back to it!`;
        } else if (daysSinceFood >= DAYS_THRESHOLD) {
          title = 'Don't forget to log your meals!';
          body = `You haven't logged any meals in ${Math.floor(daysSinceFood)} days. Keep tracking your nutrition!`;
        } else if (daysSinceWorkout >= DAYS_THRESHOLD) {
          title = 'Time for a workout!';
          body = `You haven't logged any workouts in ${Math.floor(daysSinceWorkout)} days. Let's get moving!`;
        }

        notificationsToSend.push({
          userId,
          expoPushToken,
          title,
          body,
          daysSinceActivity,
        });
      }
    }

    console.log(`📬 Found ${notificationsToSend.length} users to notify`);

    // Send notifications
    for (const notification of notificationsToSend) {
      try {
        const sent = await sendPushNotification(
          notification.expoPushToken,
          notification.title,
          notification.body,
          {
            type: 'inactivity_reminder',
            userId: notification.userId,
          }
        );

        if (sent) {
          // Update user document to track last notification sent
          await db.collection('users').doc(notification.userId).update({
            lastInactivityNotificationSent: admin.firestore.FieldValue.serverTimestamp(),
          });
          console.log(`✅ Sent notification to user: ${notification.userId}`);
        }
      } catch (error) {
        console.error(`❌ Error sending notification to user ${notification.userId}:`, error);
      }
    }

    console.log('✅ Finished checking inactive users');
    return null;
});

module.exports = { checkInactiveUsers: exports.checkInactiveUsers };
```

### Update `functions/package.json`

Add `expo-server-sdk` dependency:

```json
{
  "dependencies": {
    "firebase-admin": "^11.8.0",
    "firebase-functions": "^4.3.1",
    "expo-server-sdk": "^3.7.0"
  }
}
```

Install dependencies:

```bash
cd functions
npm install
```

### Deploy the Function

```bash
firebase deploy --only functions:checkInactiveUsers
```

## 4. Integrate Notification Service in App

### Update `src/context/FirebaseContext.js`

Add notification initialization when user logs in:

```javascript
import notificationService from '../services/notificationService';

// In FirebaseProvider, after user is authenticated:
useEffect(() => {
  if (user && isAuthenticated) {
    // Initialize notifications for user
    notificationService.initializeForUser(user.uid);
  } else {
    // Remove notification listeners when user logs out
    notificationService.removeNotificationListeners();
  }
}, [user, isAuthenticated]);
```

## 5. Testing

### Test Local Notifications

You can test local notifications in your app:

```javascript
import notificationService from '../services/notificationService';

// Schedule a test notification
await notificationService.scheduleLocalNotification(
  'Test Notification',
  'This is a test notification!'
);
```

### Test Push Notifications

1. Make sure you've registered for push notifications
2. Check that the token is saved in Firestore: `users/{userId}/expoPushToken`
3. Manually trigger the function or wait for the scheduled run
4. Check Firebase Functions logs for any errors

## 6. Customization

### Change Notification Threshold

Edit the `DAYS_THRESHOLD` constant in the Firebase Function:

```javascript
const DAYS_THRESHOLD = 3; // Change to desired number of days
```

### Change Notification Frequency

Edit the schedule in the Firebase Function:

```javascript
// Every 24 hours
exports.checkInactiveUsers = functions.pubsub.schedule('every 24 hours')...

// Every 12 hours
exports.checkInactiveUsers = functions.pubsub.schedule('every 12 hours')...

// Daily at 9 AM
exports.checkInactiveUsers = functions.pubsub.schedule('0 9 * * *')...
```

### Customize Notification Messages

Edit the title and body in the Firebase Function based on your preferences.

## 7. Troubleshooting

### Notifications not received

1. Check that permissions are granted
2. Verify push token is saved in Firestore
3. Check Firebase Functions logs for errors
4. Ensure `expo-server-sdk` is installed in functions

### Function not running

1. Check Firebase Functions logs
2. Verify the schedule is correct
3. Ensure the function is deployed

### Invalid token errors

1. Tokens expire - users need to re-register
2. Check that tokens are valid Expo push tokens
3. Verify token format in Firestore

## Notes

- Notifications are sent via Expo's push notification service
- The function runs on a schedule (every 24 hours by default)
- Users won't receive duplicate notifications within 2 days
- The function checks both food logs and workouts
- Notifications are personalized based on which activity is missing

