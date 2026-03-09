/**
 * Firebase Function to check for inactive users and send push notifications
 * 
 * This function should be added to your existing functions/index.js file
 * or deployed as a separate function.
 * 
 * Prerequisites:
 * 1. Install expo-server-sdk: npm install expo-server-sdk
 * 2. Deploy: firebase deploy --only functions:checkInactiveUsers
 */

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
  } catch (error) {
    console.error('❌ Error in checkInactiveUsers function:', error);
    return null;
  }
});

module.exports = { checkInactiveUsers: exports.checkInactiveUsers };

