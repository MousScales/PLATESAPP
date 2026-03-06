# 🔥 Sale Notification System

## Overview
This system automatically sends a **50% OFF** sale notification to users **2 hours after they complete onboarding** if they haven't subscribed yet.

## How It Works

### 1. **User Completes Onboarding**
When a user finishes the onboarding process in `OnboardingGoalsScreen.js`:
- A timestamp `onboardingCompletedAt` is saved to their Firestore document
- User is directed to the subscription screen
- If they don't subscribe, they're eligible for the sale notification

### 2. **Firebase Function Checks Hourly**
The Cloud Function `sendSaleNotifications` runs **every hour** and:
- Looks for users who completed onboarding ~2 hours ago (within a 10-minute window)
- Checks if they have an active subscription
- Checks if they've already received the sale notification
- Sends the notification if eligible

### 3. **User Receives Push Notification**
The notification says:
- **Title**: Limited Time: 50% OFF!
- **Body**: Get Plates Premium for 50% off - offer ends soon!

### 4. **User Taps Notification**
When tapped, the notification:
- Opens the app
- Navigates to `NewSubscriptionScreen`
- Shows the sale pricing (Monthly: $5.99, Yearly: $24.99)

### 5. **User Subscribes**
When user completes purchase:
- `hasSubscribed` flag is set to true
- Future sale notifications are prevented

## Files Modified

### Client-Side
1. **`src/screens/OnboardingGoalsScreen.js`**
   - Added `onboardingCompletedAt` timestamp when saving user data

2. **`src/screens/NewSubscriptionScreen.js`**
   - Added logic to mark user as subscribed when purchase completes
   - Sets `hasSubscribed: true` and `subscribedAt` timestamp

3. **`src/services/notificationService.js`**
   - Added navigation reference storage
   - Added handler to open `NewSubscriptionScreen` when sale notification is tapped

4. **`src/navigation/AppNavigator.js`**
   - Sets navigation reference in notificationService
   - Enables deep linking from push notifications

### Backend (Firebase Functions)
1. **`functions/sendSaleNotifications.js`** (NEW FILE)
   - Scheduled function that runs every hour
   - Queries for eligible users
   - Sends push notifications via Expo
   - Marks users as notified

2. **`functions/index.js`**
   - Imports and exports the sale notification function

## Firestore Data Structure

### Users Collection
```javascript
{
  userId: {
    onboardingCompletedAt: "2025-01-09T10:00:00.000Z",
    saleNotificationSentAt: "2025-01-09T12:00:00.000Z", // Set after notification sent
    hasSubscribed: true, // Set after user subscribes
    subscribedAt: "2025-01-09T12:30:00.000Z",
    expoPushToken: "ExponentPushToken[...]",
    // ... other user data
  }
}
```

### Subscriptions Collection
```javascript
{
  userId: {
    isActive: true,
    expirationDate: "2026-01-09T12:30:00.000Z",
    // ... subscription details
  }
}
```

## Deployment

### Deploy Firebase Functions
```bash
cd functions
firebase deploy --only functions:sendSaleNotifications
```

### Test the Function
```bash
# Trigger function manually for testing
firebase functions:shell
> sendSaleNotifications()
```

## Testing Locally

### 1. Simulate User Flow
1. Complete onboarding (don't subscribe)
2. Wait 2 hours OR manually trigger the function
3. Check logs to see if notification was sent

### 2. Check Firebase Function Logs
```bash
firebase functions:log --only sendSaleNotifications
```

### 3. View Notification in App
- Make sure you have push notifications enabled
- Check that app has valid Expo push token
- Tap notification to test navigation

## Important Notes

### Timing
- Function runs **every hour**
- Looks for users who completed onboarding **2 hours ago** (±10 min window)
- This means users receive notification between 2h and 2h10m after onboarding

### Preventing Duplicates
- Users are only notified **once** (via `saleNotificationSentAt` flag)
- Subscribed users are **never** notified (checked via subscriptions collection)
- Users who subscribe immediately get `hasSubscribed: true`

### Push Token Requirements
- Users must have registered for push notifications
- Expo push token must be saved in Firestore
- Token is saved automatically on login/app launch

## Troubleshooting

### Notification Not Received
1. Check user has push token: `users/{userId}/expoPushToken`
2. Check function logs: `firebase functions:log`
3. Verify timing: Must be exactly 2 hours after onboarding
4. Check notification permissions on device

### Notification Doesn't Open Screen
1. Verify `navigationRef` is set in AppNavigator
2. Check notification data includes `screen: 'NewSubscription'`
3. Look for errors in console when tapping notification

### Function Not Running
1. Check deployment: `firebase functions:list`
2. Verify schedule: Should show "every 1 hours"
3. Check function logs for errors
4. Ensure billing is enabled on Firebase project

## Future Enhancements

### Possible Improvements
- A/B test different notification times (1h, 2h, 3h, 24h)
- Test different notification copy
- Add notification for 7 days after onboarding if still not subscribed
- Track conversion rates from notifications
- Add notification preferences in settings

### Analytics to Track
- How many users receive the notification
- How many users tap the notification
- How many users subscribe after receiving notification
- Conversion rate from notification to subscription

## Cost Considerations

### Firebase Functions
- **Free Tier**: 125K invocations/month, 40K GB-seconds/month
- Running hourly = 720 invocations/month
- Well within free tier limits ✅

### Expo Push Notifications
- **Free**: Unlimited push notifications
- No cost for sending notifications ✅

## Support

If you have questions or issues:
1. Check Firebase console for function logs
2. Check app logs for notification handling
3. Verify Firestore data structure matches documentation
4. Test with manual function trigger first
