const functions = require('firebase-functions');
const admin = require('firebase-admin');
const { Expo } = require('expo-server-sdk');
const axios = require('axios');

// Note: For now, we're using the legacy functions.config() API which works until Dec 2025
// The secret is also stored in Secret Manager for future migration
// To migrate: Use firebase-functions v2 and defineSecret() with runWith()

// Initialize Firebase Admin (if not already initialized)
if (!admin.apps.length) {
  admin.initializeApp();
}

// Initialize Expo SDK
const expo = new Expo();

// Apple's receipt validation endpoints
const APPLE_SANDBOX_URL = 'https://sandbox.itunes.apple.com/verifyReceipt';
const APPLE_PRODUCTION_URL = 'https://buy.itunes.apple.com/verifyReceipt';

/**
 * Validates Apple receipt with Apple's servers
 */
async function validateReceiptWithApple(receiptData, password) {
  try {
    // Try production first
    const productionResponse = await axios.post(APPLE_PRODUCTION_URL, {
      'receipt-data': receiptData,
      'password': password,
      'exclude-old-transactions': true
    });

    // If production returns 21007, it's a sandbox receipt
    if (productionResponse.data.status === 21007) {
      console.log('📱 Receipt is from sandbox, trying sandbox validation');
      const sandboxResponse = await axios.post(APPLE_SANDBOX_URL, {
        'receipt-data': receiptData,
        'password': password,
        'exclude-old-transactions': true
      });
      return sandboxResponse.data;
    }

    return productionResponse.data;
  } catch (error) {
    console.error('❌ Error validating receipt with Apple:', error);
    // Provide more detailed error information
    if (error.response) {
      console.error('❌ Apple API response error:', {
        status: error.response.status,
        statusText: error.response.statusText,
        data: error.response.data
      });
      throw new Error(`Apple receipt validation failed: ${error.response.status} - ${JSON.stringify(error.response.data)}`);
    } else if (error.request) {
      console.error('❌ No response from Apple API:', error.request);
      throw new Error('No response from Apple receipt validation service');
    } else {
      throw new Error(`Receipt validation error: ${error.message}`);
    }
  }
}

/**
 * Checks if subscription is active based on Apple's validation response
 */
function checkSubscriptionStatus(validationResult, productId) {
  try {
    const { status, receipt } = validationResult;
    
    if (status !== 0) {
      console.log('❌ Receipt validation failed with status:', status);
      return {
        isActive: false,
        error: `Receipt validation failed: ${status}`,
        status,
        subscription: null
      };
    }

    // Check receipt structure - Apple can return data in different places
    // Try latest_receipt_info first (most common for subscriptions)
    let latestReceiptInfo = receipt.latest_receipt_info || [];
    let inAppReceipts = receipt.receipt?.in_app || [];
    
    console.log('📋 Receipt structure check:', {
      hasLatestReceiptInfo: latestReceiptInfo.length > 0,
      hasInApp: inAppReceipts.length > 0,
      latestReceiptInfoCount: latestReceiptInfo.length,
      inAppCount: inAppReceipts.length,
      receiptKeys: Object.keys(receipt),
      hasReceiptReceipt: !!receipt.receipt,
      pendingRenewalInfo: receipt.pending_renewal_info?.length || 0
    });
    
    // If latest_receipt_info is empty, check alternative structures
    if (latestReceiptInfo.length === 0 && receipt.receipt) {
      // Try alternative structure
      if (receipt.receipt.in_app && Array.isArray(receipt.receipt.in_app)) {
        inAppReceipts = receipt.receipt.in_app;
        console.log('📋 Found in_app in receipt.receipt:', inAppReceipts.length);
      }
      // Check if receipt.receipt is an array itself
      if (Array.isArray(receipt.receipt)) {
        inAppReceipts = receipt.receipt;
        console.log('📋 receipt.receipt is an array:', inAppReceipts.length);
      }
    }
    
    // Also check pending_renewal_info - this contains active subscription info even if latest_receipt_info is empty
    // pending_renewal_info has product_id and auto_renew_status which can help identify active subscriptions
    const pendingRenewalInfo = receipt.pending_renewal_info || [];
    const hasMatchingRenewalInfo = pendingRenewalInfo.some(item => item.product_id === productId);
    console.log('📋 Pending renewal info check:', {
      count: pendingRenewalInfo.length,
      hasMatchingProduct: hasMatchingRenewalInfo,
      productIds: pendingRenewalInfo.map(item => item.product_id)
    });
    
    // Combine both arrays and filter for our product (case-insensitive product_id matching)
    const allSubscriptions = [...latestReceiptInfo, ...inAppReceipts]
      .filter(item => {
        if (!item || !item.product_id) return false;
        // Case-insensitive matching
        return item.product_id.toLowerCase() === productId.toLowerCase();
      });

    console.log('📋 Subscriptions matching productId', productId, ':', allSubscriptions.length);

    if (allSubscriptions.length === 0) {
      // Log available product IDs for debugging
      const allProductIds = [...latestReceiptInfo, ...inAppReceipts]
        .filter(item => item && item.product_id)
        .map(item => item.product_id)
        .filter((id, index, self) => self.indexOf(id) === index);
      
      console.log('❌ Subscription not found in receipt. Available product IDs:', allProductIds.length > 0 ? allProductIds : 'none');
      console.log('📋 Looking for productId:', productId);
      console.log('📋 Full receipt structure keys:', Object.keys(receipt));
      if (receipt.receipt) {
        console.log('📋 receipt.receipt keys:', Object.keys(receipt.receipt));
        console.log('📋 receipt.receipt type:', typeof receipt.receipt, Array.isArray(receipt.receipt) ? '(array)' : '(object)');
      }
      
      // If we have pending_renewal_info with matching product, subscription might be active but not in latest_receipt_info
      // This can happen for very recent purchases or when receipt structure is different
      if (hasMatchingRenewalInfo) {
        const renewalInfo = pendingRenewalInfo.find(item => item.product_id === productId);
        console.log('⚠️ Found matching product in pending_renewal_info, but not in latest_receipt_info');
        console.log('📋 Renewal info:', renewalInfo);
        
        // If auto_renew_status is "1" (on), subscription is likely active
        if (renewalInfo.auto_renew_status === '1') {
          console.log('✅ Auto-renewal is ON, subscription is likely active');
          // Return active status based on renewal info
          // Note: We can't get expiration date from renewal info alone, so we'll return active
          // The client-side check will verify with purchase history
          return {
            isActive: true,
            subscription: null,
            expiresDate: null,
            purchaseDate: null,
            isCancelled: false,
            note: 'Subscription found in pending_renewal_info only'
          };
        }
      }
      
      // Log a sample of the receipt structure for debugging
      console.log('📋 Receipt sample (first 500 chars):', JSON.stringify(receipt).substring(0, 500));
      return {
        isActive: false,
        error: allProductIds.length > 0 
          ? `Subscription not found in receipt. Available products: ${allProductIds.join(', ')}`
          : 'No subscriptions found in receipt',
        subscription: null // Explicitly set to null to prevent undefined errors
      };
    }

    // Sort by expires_date_ms (most recent expiration first)
    allSubscriptions.sort((a, b) => {
      const aExpires = parseInt(a.expires_date_ms || 0);
      const bExpires = parseInt(b.expires_date_ms || 0);
      return bExpires - aExpires;
    });

    // Get the most recent subscription
    const latestSubscription = allSubscriptions[0];
    
    // Check if subscription is active
    const now = Math.floor(Date.now() / 1000);
    const expiresDateMs = parseInt(latestSubscription.expires_date_ms);
    
    if (!expiresDateMs || isNaN(expiresDateMs)) {
      console.log('❌ Invalid expiration date in subscription');
      return {
        isActive: false,
        error: 'Invalid expiration date',
        subscription: latestSubscription
      };
    }

    const expiresDate = expiresDateMs / 1000;
    const isActive = expiresDate > now;

    // Check cancellation status - Apple provides cancellation_date_ms when subscription is cancelled
    const cancellationDateMs = latestSubscription.cancellation_date_ms;
    let isCancelled = false;
    if (cancellationDateMs) {
      const cancellationDate = parseInt(cancellationDateMs) / 1000;
      // Subscription is cancelled if cancellation date exists (even if in future)
      // Apple sets this when user cancels, even if subscription is still active until expiration
      isCancelled = true;
      console.log('⚠️ Subscription cancelled on:', new Date(cancellationDate * 1000).toISOString());
    }

    // Check pending_renewal_info for cancellation status (reuse the one declared earlier)
    const renewalInfo = pendingRenewalInfo.find(item => item.product_id === productId);
    if (renewalInfo) {
      // auto_renew_status: "0" = off (cancelled), "1" = on (active)
      if (renewalInfo.auto_renew_status === '0') {
        isCancelled = true;
        console.log('⚠️ Auto-renewal is OFF (subscription cancelled)');
      }
      // expiration_intent: indicates why subscription expired (if applicable)
      if (renewalInfo.expiration_intent) {
        console.log('⚠️ Expiration intent:', renewalInfo.expiration_intent);
        // 1 = Customer cancelled, 2 = Billing error, 3 = Customer declined price increase, etc.
        if (renewalInfo.expiration_intent === '1') {
          isCancelled = true;
        }
      }
    }

    // Check if in grace period (for expired but still accessible subscriptions)
    // Grace period occurs when subscription expired due to billing issue but Apple still allows access
    // Check for grace_period_expires_date_ms which Apple provides for subscriptions in billing retry
    const gracePeriodExpiresMs = latestSubscription.grace_period_expires_date_ms;
    let isInGracePeriod = false;
    
    if (gracePeriodExpiresMs) {
      const gracePeriodExpires = parseInt(gracePeriodExpiresMs) / 1000;
      isInGracePeriod = gracePeriodExpires > now;
      console.log('📋 Grace period check:', {
        gracePeriodExpires: new Date(gracePeriodExpires * 1000).toISOString(),
        now: new Date(now * 1000).toISOString(),
        isInGracePeriod
      });
    }
    
    // Also check for intro offer or trial period (these are different from grace period but should be considered)
    const isIntroOrTrial = latestSubscription.is_in_intro_offer_period === 'true' ||
                           latestSubscription.is_trial_period === 'true';

    // Final active status: 
    // - Not expired AND not cancelled, OR
    // - Expired but in grace period AND not cancelled
    // Even if subscription hasn't expired yet, if it's cancelled, it's not active
    const finalIsActive = (!isCancelled && (isActive || isInGracePeriod));

    console.log('🔍 Subscription check details:', {
      productId: latestSubscription.product_id,
      expiresDate: new Date(expiresDate * 1000).toISOString(),
      now: new Date(now * 1000).toISOString(),
      isActive: finalIsActive,
      isExpired: !isActive,
      isCancelled,
      isInGracePeriod,
      isIntroOrTrial,
      expiresDateMs,
      cancellationDateMs: latestSubscription.cancellation_date_ms,
      gracePeriodExpiresMs: latestSubscription.grace_period_expires_date_ms
    });

    return {
      isActive: finalIsActive,
      subscription: latestSubscription,
      expiresDate: new Date(expiresDate * 1000),
      purchaseDate: new Date(parseInt(latestSubscription.purchase_date_ms || 0)),
      isCancelled,
      isInGracePeriod
    };

  } catch (error) {
    console.error('❌ Error checking subscription status:', error);
    return {
      isActive: false,
      error: error.message
    };
  }
}

/**
 * Firebase function to validate Apple receipt
 * Uses modern parameterized configuration for the Apple shared secret
 */
exports.validateAppleReceipt = functions.https.onCall(async (data, context) => {
  try {
    if (!context.auth) {
      throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { receiptData, productId } = data;
    
    if (!receiptData || !productId) {
      throw new functions.https.HttpsError('invalid-argument', 'receiptData and productId are required');
    }

    // Get app-specific shared secret
    // Currently using legacy functions.config() (works until Dec 2025)
    // Also stored in Secret Manager (APPLE_SHARED_SECRET) for future migration
    const sharedSecret = process.env.APPLE_SHARED_SECRET || functions.config().apple?.shared_secret;
    if (!sharedSecret) {
      throw new functions.https.HttpsError(
        'internal',
        'Apple shared secret not configured. Set it using: firebase functions:config:set apple.shared_secret="YOUR_SECRET"'
      );
    }

    console.log('🔍 Validating receipt for user:', context.auth.uid);
    console.log('📦 Product ID:', productId);
    console.log('📝 Receipt data length:', receiptData?.length || 0);

    const validationResult = await validateReceiptWithApple(receiptData, sharedSecret);
    console.log('📋 Apple validation response status:', validationResult?.status);
    console.log('📋 Receipt has latest_receipt_info:', !!validationResult?.receipt?.latest_receipt_info);
    console.log('📋 Receipt has in_app:', !!validationResult?.receipt?.receipt?.in_app);
    
    const subscriptionStatus = checkSubscriptionStatus(validationResult, productId);
    console.log('✅ Subscription status check result:', {
      isActive: subscriptionStatus.isActive,
      error: subscriptionStatus.error,
      expiresDate: subscriptionStatus.expiresDate,
      isCancelled: subscriptionStatus.isCancelled
    });

    // Always save subscription status to Firestore (active or inactive)
    // This helps track cancellation and expiration
    const db = admin.firestore();
    
    // Only save if we have subscription data
    if (subscriptionStatus.subscription) {
      await db.collection('users').doc(context.auth.uid)
        .collection('subscription').doc('apple').set({
          productId: subscriptionStatus.subscription.product_id || productId,
          purchaseDate: subscriptionStatus.purchaseDate || null,
          expiresDate: subscriptionStatus.expiresDate || null,
          isActive: subscriptionStatus.isActive,
          isCancelled: subscriptionStatus.isCancelled || false,
          lastVerified: admin.firestore.FieldValue.serverTimestamp(),
          platform: 'apple',
          transactionId: subscriptionStatus.subscription.transaction_id || null,
          originalTransactionId: subscriptionStatus.subscription.original_transaction_id || null,
          cancellationDate: subscriptionStatus.subscription.cancellation_date_ms 
            ? new Date(parseInt(subscriptionStatus.subscription.cancellation_date_ms))
            : null,
          error: subscriptionStatus.error || null
        }, { merge: true });
      
      if (subscriptionStatus.isActive) {
        console.log('✅ Active subscription saved to Firestore for user:', context.auth.uid);
      } else {
        console.log('📝 Subscription status saved to Firestore (inactive/cancelled) for user:', context.auth.uid);
      }
    } else {
      // Save error state if subscription not found
      await db.collection('users').doc(context.auth.uid)
        .collection('subscription').doc('apple').set({
          productId: productId,
          isActive: false,
          lastVerified: admin.firestore.FieldValue.serverTimestamp(),
          platform: 'apple',
          error: subscriptionStatus.error || 'Subscription not found in receipt'
        }, { merge: true });
      console.log('⚠️ Subscription not found, saved error state to Firestore');
    }

    return {
      success: true,
      isActive: subscriptionStatus.isActive,
      subscription: subscriptionStatus.subscription || null,
      expiresDate: subscriptionStatus.expiresDate || null,
      purchaseDate: subscriptionStatus.purchaseDate || null,
      error: subscriptionStatus.error || null,
      isCancelled: subscriptionStatus.isCancelled || false
    };

  } catch (error) {
    console.error('❌ Error in validateAppleReceipt function:', error);
    throw new functions.https.HttpsError('internal', error.message);
  }
});

// Helper function to send push notification
async function sendPushNotification(pushToken, title, body, data = {}) {
  try {
    // Check that the token is a valid Expo push token
    if (!Expo.isExpoPushToken(pushToken)) {
      console.error(`❌ Invalid Expo push token: ${pushToken}`);
      return false;
    }

    console.log(`📤 Constructing push notification message:`, { title, body, tokenPrefix: pushToken.substring(0, 20) });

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
    let hasErrors = false;

    for (const chunk of chunks) {
      try {
        console.log(`📦 Sending chunk of ${chunk.length} notification(s)...`);
        const ticketChunk = await expo.sendPushNotificationsAsync(chunk);
        tickets.push(...ticketChunk);
        console.log(`✅ Received ${ticketChunk.length} ticket(s) from Expo`);
      } catch (error) {
        console.error('❌ Error sending push notification chunk:', error);
        hasErrors = true;
      }
    }

    // Check for errors in tickets
    for (const ticket of tickets) {
      if (ticket.status === 'error') {
        hasErrors = true;
        console.error(`❌ Error in notification ticket: ${ticket.message}`);
        if (ticket.details && ticket.details.error) {
          console.error('Error details:', ticket.details.error);
        }
      } else if (ticket.status === 'ok') {
        console.log(`✅ Notification ticket OK, receipt ID: ${ticket.id}`);
      }
    }

    if (hasErrors) {
      console.error('❌ Some errors occurred while sending push notification');
      return false;
    }

    console.log('✅ Push notification sent successfully');
    return true;
  } catch (error) {
    console.error('❌ Error in sendPushNotification:', error);
    console.error('Error stack:', error.stack);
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

// HTTP function to schedule rest timer push notification
exports.scheduleRestTimerNotification = functions.https.onCall(async (data, context) => {
  // Verify user is authenticated
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
  }

  const { durationInSeconds } = data;
  const userId = context.auth.uid;

  if (!durationInSeconds || durationInSeconds <= 0) {
    throw new functions.https.HttpsError('invalid-argument', 'Duration must be a positive number');
  }

  try {
    const db = admin.firestore();
    
    // Get user's push token
    const userDoc = await db.collection('users').doc(userId).get();
    if (!userDoc.exists) {
      throw new functions.https.HttpsError('not-found', 'User not found');
    }

    const userData = userDoc.data();
    const expoPushToken = userData.expoPushToken;

    if (!expoPushToken) {
      throw new functions.https.HttpsError('failed-precondition', 'User does not have a push token');
    }

    // Calculate when to send the notification
    const notificationTime = new Date(Date.now() + (durationInSeconds * 1000));
    const now = new Date();
    
    console.log(`📅 Scheduling rest timer notification:`, {
      userId,
      durationInSeconds,
      currentTime: now.toISOString(),
      scheduledFor: notificationTime.toISOString(),
      timeUntilNotification: `${durationInSeconds} seconds`,
      hasPushToken: !!expoPushToken,
      pushTokenPrefix: expoPushToken ? expoPushToken.substring(0, 20) + '...' : 'none'
    });
    
    // Store the scheduled notification in Firestore
    const notificationRef = await db.collection('scheduledNotifications').add({
      userId,
      expoPushToken,
      title: 'Rest Time Over!',
      body: 'get back to work!',
      scheduledFor: admin.firestore.Timestamp.fromDate(notificationTime),
      type: 'restTimer',
      sent: false, // Initialize as false so the query can find it
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    console.log(`✅ Scheduled rest timer notification for user ${userId} in ${durationInSeconds} seconds`);
    console.log(`📝 Notification ID: ${notificationRef.id}, Scheduled for: ${notificationTime.toISOString()}`);
    console.log(`⏰ Notification will be checked by scheduled function at: ${new Date(Math.ceil(notificationTime.getTime() / 60000) * 60000).toISOString()}`);
    
    return { 
      success: true, 
      scheduledFor: notificationTime.toISOString(),
      notificationId: notificationRef.id
    };
  } catch (error) {
    console.error('❌ Error scheduling rest timer notification:', error);
    throw new functions.https.HttpsError('internal', error.message);
  }
});

// Scheduled function to send rest timer notifications
// Runs every 1 minute (minimum interval supported by Cloud Scheduler)
// Using cron format: */1 * * * * means every minute
exports.sendScheduledRestTimerNotifications = functions.pubsub.schedule('*/1 * * * *').timeZone('UTC').onRun(async (context) => {
  console.log('🔔 Checking for scheduled rest timer notifications...');
  console.log('⏰ Current time:', new Date().toISOString());
  
  const db = admin.firestore();
  const now = Date.now();
  
  try {
    // Get all notifications scheduled for now or in the past
    const nowTimestamp = admin.firestore.Timestamp.fromDate(new Date(now));
    console.log('🔍 Querying notifications with scheduledFor <=', nowTimestamp.toDate().toISOString());
    
    // Query for rest timer notifications that haven't been sent
    // Try composite query first (requires index), fallback to simple query if it fails
    let notificationsSnapshot;
    try {
      notificationsSnapshot = await db.collection('scheduledNotifications')
        .where('scheduledFor', '<=', nowTimestamp)
        .where('type', '==', 'restTimer')
        .limit(100)
        .get();
    } catch (queryError) {
      // If composite query fails (missing index), try simpler query
      if (queryError.code === 9 || queryError.message?.includes('index')) {
        console.warn('⚠️ Composite index missing, using fallback query');
        console.warn('💡 Create composite index for: scheduledNotifications (scheduledFor ASC, type ASC)');
        
        // Fallback: query all scheduled notifications and filter by type in code
        notificationsSnapshot = await db.collection('scheduledNotifications')
          .where('scheduledFor', '<=', nowTimestamp)
          .limit(100)
          .get();
      } else {
        throw queryError;
      }
    }

    console.log(`📋 Found ${notificationsSnapshot.docs.length} notification(s) matching query`);

    const notificationsToSend = [];
    
    for (const doc of notificationsSnapshot.docs) {
      const notificationData = doc.data();
      
      // Filter by type if we used fallback query
      if (notificationData.type !== 'restTimer') {
        continue;
      }
      
      console.log(`📝 Checking notification ${doc.id}:`, {
        scheduledFor: notificationData.scheduledFor?.toDate()?.toISOString(),
        sent: notificationData.sent,
        type: notificationData.type,
        userId: notificationData.userId,
        hasToken: !!notificationData.expoPushToken
      });
      
      // Only include notifications that haven't been sent yet
      if (notificationData.sent !== true) {
        notificationsToSend.push({
          id: doc.id,
          expoPushToken: notificationData.expoPushToken,
          title: notificationData.title || 'Rest Time Over!',
          body: notificationData.body || 'get back to work!',
          data: { type: 'restTimer' },
          userId: notificationData.userId,
        });
      } else {
        console.log(`⏭️ Skipping notification ${doc.id} - already sent`);
      }
    }

    if (notificationsToSend.length === 0) {
      console.log('✅ No rest timer notifications to send');
      return null;
    }

    console.log(`📤 Sending ${notificationsToSend.length} rest timer notification(s)...`);

    // Send notifications
    for (const notification of notificationsToSend) {
      try {
        console.log(`📤 Processing notification ${notification.id} for user ${notification.userId}`);
        
        // Validate push token
        if (!notification.expoPushToken) {
          console.error(`❌ No push token for notification ${notification.id}`);
          await db.collection('scheduledNotifications').doc(notification.id).update({
            sent: false,
            error: 'No push token',
            lastAttempt: admin.firestore.FieldValue.serverTimestamp(),
          });
          continue;
        }
        
        if (!Expo.isExpoPushToken(notification.expoPushToken)) {
          console.error(`❌ Invalid push token for notification ${notification.id}:`, notification.expoPushToken);
          await db.collection('scheduledNotifications').doc(notification.id).update({
            sent: false,
            error: 'Invalid push token',
            lastAttempt: admin.firestore.FieldValue.serverTimestamp(),
          });
          continue;
        }

        console.log(`📲 Sending push notification to token: ${notification.expoPushToken.substring(0, 20)}...`);
        const sent = await sendPushNotification(
          notification.expoPushToken,
          notification.title,
          notification.body,
          notification.data
        );
        
        if (sent) {
          // Mark as sent
          await db.collection('scheduledNotifications').doc(notification.id).update({
            sent: true,
            sentAt: admin.firestore.FieldValue.serverTimestamp(),
          });
          console.log(`✅ Sent rest timer notification ${notification.id} to user ${notification.userId}`);
        } else {
          console.error(`❌ Failed to send notification ${notification.id}`);
          await db.collection('scheduledNotifications').doc(notification.id).update({
            sent: false,
            error: 'Failed to send notification',
            lastAttempt: admin.firestore.FieldValue.serverTimestamp(),
          });
        }
      } catch (error) {
        console.error(`❌ Error sending notification ${notification.id}:`, error);
        console.error('Error stack:', error.stack);
        // Mark as failed but don't delete (for debugging)
        await db.collection('scheduledNotifications').doc(notification.id).update({
          sent: false,
          error: error.message,
          lastAttempt: admin.firestore.FieldValue.serverTimestamp(),
        });
      }
    }

    console.log('✅ Finished processing rest timer notifications');
    return null;
  } catch (error) {
    console.error('❌ Error in sendScheduledRestTimerNotifications:', error);
    console.error('Error stack:', error.stack);
    return null;
  }
});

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
          title = "Don't forget to log your meals!";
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

// Daily notification at 12pm to motivate users
exports.sendDailyMotivation = functions.pubsub.schedule('0 12 * * *').timeZone('America/New_York').onRun(async (context) => {
  console.log('📬 Sending daily motivation notifications...');
  
  const db = admin.firestore();
  const now = new Date();
  
  // Get today's date string in YYYY-MM-DD format (matching how dates are stored)
  const todayDateString = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  try {
    // Get all users with push tokens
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

      // Check if user has active subscription
      const subscriptionDoc = await db.collection('users')
        .doc(userId)
        .collection('subscription')
        .doc('apple')
        .get();

      const subscriptionData = subscriptionDoc.data();
      const hasActiveSubscription = subscriptionData?.isActive === true;

      // Skip if user is not subscribed
      if (!hasActiveSubscription) {
        console.log(`⏭️ Skipping user ${userId} - no active subscription`);
        continue;
      }

      // Check if user has logged food today (date is stored as string YYYY-MM-DD)
      const todayFoodLogs = await db.collection('loggedFoods')
        .where('userId', '==', userId)
        .where('date', '==', todayDateString)
        .limit(1)
        .get();

      const hasTrackedToday = !todayFoodLogs.empty;

      notificationsToSend.push({
        userId,
        expoPushToken,
        hasTrackedToday,
      });
    }

    console.log(`📬 Sending daily motivation to ${notificationsToSend.length} users`);

    // Send notifications
    for (const notification of notificationsToSend) {
      try {
        let title, body;
        
        if (!notification.hasTrackedToday) {
          // User hasn't tracked calories today
          title = 'Don\'t forget to calculate your macros';
          body = 'Make sure to log your meals and track your macros today!';
        } else {
          // User has tracked, send motivation
          title = 'Get at it today!';
          body = 'Time to crush your goals. Let\'s get at it today!';
        }

        const sent = await sendPushNotification(
          notification.expoPushToken,
          title,
          body,
          {
            type: 'daily_motivation',
            userId: notification.userId,
          }
        );

        if (sent) {
          console.log(`✅ Sent daily motivation to user: ${notification.userId}`);
        }
      } catch (error) {
        console.error(`❌ Error sending daily motivation to user ${notification.userId}:`, error);
      }
    }

    console.log('✅ Finished sending daily motivation notifications');
    return null;
  } catch (error) {
    console.error('❌ Error in sendDailyMotivation function:', error);
    return null;
  }
});

// Daily step goal reminder at 7pm
exports.sendStepGoalReminder = functions.pubsub.schedule('0 19 * * *').timeZone('America/New_York').onRun(async (context) => {
  console.log('📬 Sending step goal reminder notifications...');
  
  const db = admin.firestore();
  const now = new Date();
  
  // Get today's date string in YYYY-MM-DD format (matching how dates are stored)
  const todayDateString = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  try {
    // Get all users with push tokens
    const usersSnapshot = await db.collection('users').get();
    const notificationsToSend = [];

    for (const userDoc of usersSnapshot.docs) {
      const userId = userDoc.id;
      const userData = userDoc.data();
      const expoPushToken = userData.expoPushToken;
      const stepsGoal = userData.stepsGoal || 10000; // Default to 10000 if not set

      // Skip if no push token
      if (!expoPushToken) {
        continue;
      }

      // Check if user has active subscription
      const subscriptionDoc = await db.collection('users')
        .doc(userId)
        .collection('subscription')
        .doc('apple')
        .get();

      const subscriptionData = subscriptionDoc.data();
      const hasActiveSubscription = subscriptionData?.isActive === true;

      // Skip if user is not subscribed
      if (!hasActiveSubscription) {
        console.log(`⏭️ Skipping user ${userId} - no active subscription`);
        continue;
      }

      // Get today's steps from Firebase
      const stepsDocId = `${userId}_${todayDateString}`;
      const stepsDoc = await db.collection('steps').doc(stepsDocId).get();
      
      let currentSteps = 0;
      if (stepsDoc.exists()) {
        const stepsData = stepsDoc.data();
        currentSteps = stepsData.steps || 0;
      }

      // Only send notification if user hasn't met their step goal
      if (currentSteps < stepsGoal) {
        notificationsToSend.push({
          userId,
          expoPushToken,
          currentSteps,
          stepsGoal,
        });
      }
    }

    console.log(`📬 Sending step goal reminders to ${notificationsToSend.length} users`);

    // Send notifications
    for (const notification of notificationsToSend) {
      try {
        const title = 'Daily Steps Goal';
        const body = `You haven't met your daily steps goal yet. Keep moving! (${notification.currentSteps.toLocaleString()}/${notification.stepsGoal.toLocaleString()} steps)`;

        const sent = await sendPushNotification(
          notification.expoPushToken,
          title,
          body,
          {
            type: 'step_goal_reminder',
            userId: notification.userId,
          }
        );

        if (sent) {
          console.log(`✅ Sent step goal reminder to user: ${notification.userId}`);
        }
      } catch (error) {
        console.error(`❌ Error sending step goal reminder to user ${notification.userId}:`, error);
      }
    }

    console.log('✅ Finished sending step goal reminder notifications');
    return null;
  } catch (error) {
    console.error('❌ Error in sendStepGoalReminder function:', error);
    return null;
  }
});

// Import the sale notification function
const { sendSaleNotifications } = require("./sendSaleNotifications");
exports.sendSaleNotifications = sendSaleNotifications;