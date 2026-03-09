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

/**
 * Scheduled function to check for users who completed onboarding 2 hours ago
 * and haven't subscribed yet, then send them a sale notification
 * 
 * Runs every hour
 */
exports.sendSaleNotifications = functions.pubsub
  .schedule('every 1 hours')
  .timeZone('America/New_York')
  .onRun(async (context) => {
    try {
      console.log('🕐 Checking for users eligible for sale notification...');
      
      const now = new Date();
      const twoHoursAgo = new Date(now.getTime() - (2 * 60 * 60 * 1000)); // 2 hours ago
      const twoHoursAgoPlus10Min = new Date(now.getTime() - (2 * 60 * 60 * 1000) + (10 * 60 * 1000)); // 2 hours ago + 10 min buffer
      
      console.log(`📅 Looking for users who completed onboarding between ${twoHoursAgo.toISOString()} and ${twoHoursAgoPlus10Min.toISOString()}`);
      
      // Query Firestore for users who:
      // 1. Completed onboarding around 2 hours ago (within a 10-minute window)
      // 2. Haven't been sent the sale notification yet
      const usersRef = admin.firestore().collection('users');
      const snapshot = await usersRef
        .where('onboardingCompletedAt', '>=', twoHoursAgo.toISOString())
        .where('onboardingCompletedAt', '<=', twoHoursAgoPlus10Min.toISOString())
        .get();
      
      if (snapshot.empty) {
        console.log('✅ No users found who need sale notification');
        return null;
      }
      
      console.log(`📋 Found ${snapshot.size} users who completed onboarding ~2 hours ago`);
      
      let sentCount = 0;
      let skippedCount = 0;
      
      // Process each user
      for (const doc of snapshot.docs) {
        const userId = doc.id;
        const userData = doc.data();
        
        try {
          // Check if user already has active subscription
          const subscriptionDoc = await admin.firestore()
            .collection('subscriptions')
            .doc(userId)
            .get();
          
          if (subscriptionDoc.exists) {
            const subscriptionData = subscriptionDoc.data();
            
            // Check if subscription is active
            if (subscriptionData.isActive === true) {
              console.log(`⏭️ User ${userId} already has active subscription, skipping`);
              skippedCount++;
              continue;
            }
          }
          
          // Check if we've already sent the sale notification
          if (userData.saleNotificationSentAt) {
            console.log(`⏭️ User ${userId} already received sale notification, skipping`);
            skippedCount++;
            continue;
          }
          
          // Check if user has push token
          if (!userData.expoPushToken) {
            console.log(`⏭️ User ${userId} has no push token, skipping`);
            skippedCount++;
            continue;
          }
          
          // Send the sale notification
          const success = await sendPushNotification(
            userData.expoPushToken,
            'Limited Time: 50% OFF!',
            'Get Plates Premium for 50% off - offer ends soon!',
            { 
              screen: 'NewSubscription',
              type: 'sale_offer',
              userId: userId 
            }
          );
          
          if (success) {
            // Mark that we've sent the notification
            await usersRef.doc(userId).update({
              saleNotificationSentAt: now.toISOString()
            });
            
            console.log(`✅ Sale notification sent to user ${userId}`);
            sentCount++;
          } else {
            console.error(`❌ Failed to send sale notification to user ${userId}`);
          }
          
        } catch (error) {
          console.error(`❌ Error processing user ${userId}:`, error);
        }
      }
      
      console.log(`✅ Sale notification check complete: ${sentCount} sent, ${skippedCount} skipped`);
      return null;
      
    } catch (error) {
      console.error('❌ Error in sendSaleNotifications function:', error);
      return null;
    }
  });
