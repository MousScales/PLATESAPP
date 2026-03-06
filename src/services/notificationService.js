import { Platform } from 'react-native';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

// Try to import expo-notifications, but handle gracefully if native module isn't available
let Notifications = null;
try {
  Notifications = require('expo-notifications');
  // Configure how notifications are handled when app is in foreground
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });
} catch (error) {
  console.warn('⚠️ expo-notifications native module not available. Push notifications will be disabled until app is rebuilt.');
  console.warn('💡 To enable notifications, rebuild your app with: eas build --profile development');
}

class NotificationService {
  constructor() {
    this.expoPushToken = null;
    this.notificationListener = null;
    this.responseListener = null;
    this.navigationRef = null; // Store navigation reference for handling notification taps
  }
  
  // Set navigation reference so we can navigate from notifications
  setNavigationRef(ref) {
    this.navigationRef = ref;
  }

  // Request notification permissions
  async requestPermissions() {
    try {
      if (!Notifications) {
        console.warn('⚠️ expo-notifications not available - native module not loaded');
        return false;
      }

      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.warn('⚠️ Notification permissions not granted');
        return false;
      }

      console.log('✅ Notification permissions granted');
      return true;
    } catch (error) {
      console.error('❌ Error requesting notification permissions:', error);
      return false;
    }
  }

  // Register for push notifications and get Expo push token
  async registerForPushNotifications() {
    try {
      if (!Notifications) {
        console.warn('⚠️ expo-notifications not available - native module not loaded');
        return null;
      }

      // Request permissions first
      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        return null;
      }

      // Get device push token
      const tokenData = await Notifications.getExpoPushTokenAsync({
        projectId: '543c1703-47d5-4fe0-8b8e-449a25f8335e', // From app.json
      });

      this.expoPushToken = tokenData.data;
      console.log('✅ Expo push token:', this.expoPushToken);
      return this.expoPushToken;
    } catch (error) {
      console.error('❌ Error registering for push notifications:', error);
      // If it's the native module error, provide helpful message
      if (error.message && error.message.includes('ExpoPushTokenManager')) {
        console.warn('💡 Rebuild your app with: eas build --profile development');
      }
      return null;
    }
  }

  // Save push token to Firestore for a user
  async savePushTokenToFirestore(userId, token) {
    try {
      if (!userId || !token) {
        console.warn('⚠️ Cannot save push token: missing userId or token');
        return false;
      }

      const tokenRef = doc(db, 'users', userId);
      const userDoc = await getDoc(tokenRef);

      if (userDoc.exists()) {
        // Update existing user document with push token
        await setDoc(
          tokenRef,
          {
            expoPushToken: token,
            pushTokenUpdatedAt: new Date().toISOString(),
          },
          { merge: true }
        );
      } else {
        // Create user document with push token
        await setDoc(tokenRef, {
          expoPushToken: token,
          pushTokenUpdatedAt: new Date().toISOString(),
        });
      }

      console.log('✅ Push token saved to Firestore for user:', userId);
      return true;
    } catch (error) {
      console.error('❌ Error saving push token to Firestore:', error);
      return false;
    }
  }

  // Initialize notifications for a user
  async initializeForUser(userId) {
    try {
      // Register for push notifications
      const token = await this.registerForPushNotifications();
      if (token) {
        // Save token to Firestore
        await this.savePushTokenToFirestore(userId, token);
      }

      // Set up notification listeners
      this.setupNotificationListeners();

      return token;
    } catch (error) {
      console.error('❌ Error initializing notifications:', error);
      return null;
    }
  }

  // Set up notification listeners
  setupNotificationListeners() {
    if (!Notifications) {
      console.warn('⚠️ Cannot setup notification listeners - native module not available');
      return;
    }

    // Listener for notifications received while app is foregrounded
    this.notificationListener = Notifications.addNotificationReceivedListener(notification => {
      console.log('📬 Notification received:', notification);
    });

    // Listener for when user taps on or interacts with a notification
    this.responseListener = Notifications.addNotificationResponseReceivedListener(async response => {
      console.log('👆 Notification tapped:', response);
      const notificationData = response.notification.request.content.data;
      
      // Handle notification tap - navigate to appropriate screen
      if (notificationData) {
        if (notificationData.screen === 'NewSubscription' || notificationData.type === 'sale_offer') {
          console.log('🔥 Sale notification tapped - setting flag to show sale screen');
          
          // Import AsyncStorage
          const AsyncStorage = require('@react-native-async-storage/async-storage').default;
          
          // Set flag to show sale screen
          await AsyncStorage.setItem('showSaleScreen', 'true');
          
          // The AuthWrapper will detect this flag and show the sale screen
          console.log('✅ Sale flag set, blocking modal will show sale screen');
        }
      }
    });
  }

  // Remove notification listeners
  removeNotificationListeners() {
    if (this.notificationListener) {
      Notifications.removeNotificationSubscription(this.notificationListener);
      this.notificationListener = null;
    }
    if (this.responseListener) {
      Notifications.removeNotificationSubscription(this.responseListener);
      this.responseListener = null;
    }
  }

  // Get current push token
  getPushToken() {
    return this.expoPushToken;
  }

  // Schedule a local notification (for testing)
  async scheduleLocalNotification(title, body, data = {}) {
    try {
      if (!Notifications) {
        console.warn('⚠️ Cannot schedule notification - native module not available');
        return;
      }

      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data,
          sound: true,
        },
        trigger: null, // Show immediately
      });
    } catch (error) {
      console.error('❌ Error scheduling local notification:', error);
    }
  }

  // Schedule daily step goal reminder at 7pm
  async scheduleStepGoalReminder() {
    try {
      if (!Notifications) {
        console.warn('⚠️ Cannot schedule step goal reminder - native module not available');
        return null;
      }

      // Cancel any existing step goal reminders first
      await this.cancelStepGoalReminder();

      // Schedule daily notification at 7pm
      // Using 'daily' trigger type for recurring daily notifications
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Daily Steps Goal',
          body: 'You haven\'t met your daily steps goal yet. Keep moving!',
          data: { type: 'step_goal_reminder' },
          sound: true,
        },
        trigger: {
          type: 'daily',
          hour: 19, // 7pm
          minute: 0,
        },
      });

      console.log('✅ Scheduled step goal reminder for 7pm daily');
      return notificationId;
    } catch (error) {
      console.error('❌ Error scheduling step goal reminder:', error);
      return null;
    }
  }

  // Cancel step goal reminder
  async cancelStepGoalReminder() {
    try {
      if (!Notifications) {
        return;
      }

      // Get all scheduled notifications
      const scheduledNotifications = await Notifications.getAllScheduledNotificationsAsync();
      
      // Cancel any step goal reminder notifications
      for (const notification of scheduledNotifications) {
        if (notification.content?.data?.type === 'step_goal_reminder') {
          await Notifications.cancelScheduledNotificationAsync(notification.identifier);
          console.log('✅ Cancelled step goal reminder:', notification.identifier);
        }
      }
    } catch (error) {
      console.error('❌ Error cancelling step goal reminder:', error);
    }
  }

  // Check if step goal is met and update notification accordingly
  async updateStepGoalReminder(currentSteps, goal) {
    try {
      if (!Notifications) {
        return;
      }

      const now = new Date();
      const currentHour = now.getHours();
      
      // If it's before 7pm and goal is met, cancel today's notification
      // The daily repeating notification will still fire tomorrow if needed
      if (currentSteps >= goal && currentHour < 19) {
        await this.cancelStepGoalReminder();
        // Re-schedule for tomorrow (the daily repeating will handle future days)
        // But we need to schedule it again so it fires tomorrow if goal isn't met
        // Actually, since it's repeating, we just need to cancel and let it re-schedule
        // But repeating notifications can't be partially cancelled
        // So we'll cancel and re-schedule if goal isn't met
        console.log('✅ Step goal met, cancelled 7pm reminder');
      } 
      // If it's before 7pm and goal is not met, ensure notification is scheduled
      else if (currentSteps < goal && currentHour < 19) {
        // Check if notification is already scheduled
        const scheduledNotifications = await Notifications.getAllScheduledNotificationsAsync();
        const hasReminder = scheduledNotifications.some(
          n => n.content?.data?.type === 'step_goal_reminder'
        );
        
        if (!hasReminder) {
          await this.scheduleStepGoalReminder();
          console.log('✅ Step goal not met, scheduled 7pm reminder');
        }
      }
      // If it's 7pm or after, don't do anything (notification already fired or was cancelled)
    } catch (error) {
      console.error('❌ Error updating step goal reminder:', error);
    }
  }

  // Send push notification when someone likes your post
  async sendLikeNotification(recipientUserId, likerUsername) {
    try {
      console.log('📤 Attempting to send like notification...');
      console.log('   Recipient:', recipientUserId);
      console.log('   Liker:', likerUsername);
      
      // Get recipient's push token from Firestore
      const userRef = doc(db, 'users', recipientUserId);
      const userDoc = await getDoc(userRef);
      
      if (!userDoc.exists()) {
        console.log('❌ User document does not exist for:', recipientUserId);
        return false;
      }
      
      const userData = userDoc.data();
      console.log('📋 User data exists:', {
        hasToken: !!userData.expoPushToken,
        token: userData.expoPushToken ? '***' + userData.expoPushToken.slice(-10) : 'none'
      });
      
      if (!userData.expoPushToken) {
        console.log('❌ No push token found for user:', recipientUserId);
        console.log('💡 User needs to log in again after rebuilding the app to register for notifications');
        return false;
      }

      const pushToken = userData.expoPushToken;
      console.log('✅ Push token found, sending notification...');

      // Send push notification via Expo's Push API
      const message = {
        to: pushToken,
        sound: 'default',
        title: 'Someone liked your post !',
        body: `${likerUsername} liked your post`,
        data: { type: 'like', userId: recipientUserId },
      };

      const response = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(message),
      });

      const result = await response.json();
      console.log('✅ Like notification sent successfully!');
      console.log('   Response:', JSON.stringify(result, null, 2));
      return true;
    } catch (error) {
      console.error('❌ Error sending like notification:', error);
      console.error('   Error details:', error.message);
      return false;
    }
  }

  // Send push notification when someone follows you
  async sendFollowNotification(recipientUserId, followerUsername) {
    try {
      console.log('📤 Attempting to send follow notification...');
      console.log('   Recipient:', recipientUserId);
      console.log('   Follower:', followerUsername);
      
      // Get recipient's push token from Firestore
      const userRef = doc(db, 'users', recipientUserId);
      const userDoc = await getDoc(userRef);
      
      if (!userDoc.exists()) {
        console.log('❌ User document does not exist for:', recipientUserId);
        return false;
      }
      
      const userData = userDoc.data();
      console.log('📋 User data exists:', {
        hasToken: !!userData.expoPushToken,
        token: userData.expoPushToken ? '***' + userData.expoPushToken.slice(-10) : 'none'
      });
      
      if (!userData.expoPushToken) {
        console.log('❌ No push token found for user:', recipientUserId);
        console.log('💡 User needs to log in again after rebuilding the app to register for notifications');
        return false;
      }

      const pushToken = userData.expoPushToken;
      console.log('✅ Push token found, sending notification...');

      // Send push notification via Expo's Push API
      const message = {
        to: pushToken,
        sound: 'default',
        title: 'New Follower',
        body: `${followerUsername} started following you`,
        data: { type: 'follow', userId: recipientUserId },
      };

      const response = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(message),
      });

      const result = await response.json();
      console.log('✅ Follow notification sent successfully!');
      console.log('   Response:', JSON.stringify(result, null, 2));
      return true;
    } catch (error) {
      console.error('❌ Error sending follow notification:', error);
      console.error('   Error details:', error.message);
      return false;
    }
  }
}

export default new NotificationService();

