# Subscription Check and Blocking System - Complete Explanation

## Overview
This app uses **RevenueCat** to manage subscriptions and blocks access to the main app until a user has an active subscription. The system checks subscription status in real-time and automatically shows/hides a paywall modal.

---

## Architecture Components

### 1. **App.js** - Initial Setup
- **Purpose**: Initialize RevenueCat SDK at app startup
- **What it does**:
  - Imports `react-native-purchases` (RevenueCat SDK)
  - Configures RevenueCat with platform-specific API keys (iOS/Android)
  - Sets up logging level
  - Wraps app in `SubscriptionProvider` context

**Key Code**:
```javascript
// Configure RevenueCat at startup
Purchases.setLogLevel(LOG_LEVEL.VERBOSE);
if (Platform.OS === 'ios') {
  Purchases.configure({ apiKey: IOS_API_KEY });
}
```

---

### 2. **RevenueCat Service** (`src/services/revenueCatService.js`)
- **Purpose**: Wrapper around RevenueCat SDK for subscription operations
- **Key Methods**:

#### `configure(userId)`
- Sets user ID in RevenueCat (links purchases to Firebase user)
- Refreshes customer info from RevenueCat servers

#### `hasActiveSubscription()`
- **How it works**:
  1. Calls `Purchases.getCustomerInfo()` to get latest subscription status
  2. Checks if `customerInfo.entitlements.active['premium']` exists
  3. Returns `true` if entitlement exists, `false` otherwise
- **Entitlement ID**: `'premium'` (configured in RevenueCat dashboard)

#### `getSubscriptionInfo()`
- Returns detailed subscription info (expiration date, willRenew, isCancelled, etc.)

#### `setupPurchaseListener(callback)`
- Sets up real-time listener for subscription changes
- Fires when: purchase completes, subscription cancels, subscription expires
- Automatically refreshes subscription status when changes detected

---

### 3. **SubscriptionContext** (`src/context/SubscriptionContext.js`)
- **Purpose**: Global state management for subscription status
- **State Variables**:
  - `hasActiveSubscription`: `null` (not checked), `true` (active), `false` (inactive)
  - `isChecking`: `true` while checking, `false` when done
  - `subscriptionInfo`: Detailed subscription info object

#### `checkSubscription(userId, showLoading)`
- **Flow**:
  1. Prevents concurrent checks (uses `isCheckingRef`)
  2. Configures RevenueCat with user ID
  3. Calls `revenueCatService.hasActiveSubscription()`
  4. Updates `hasActiveSubscription` state
  5. Gets subscription info
  6. Returns `true`/`false`

#### Automatic Checks:
- **On Mount**: Checks immediately when userId is available
- **Periodic**: Checks every 5 minutes
- **Foreground**: Checks when app comes to foreground
- **Real-time**: Listens to RevenueCat customer info updates

#### `refreshSubscription(optimistic)`
- **Optimistic mode**: Immediately sets subscription to active (for instant UI update after purchase)
- **Normal mode**: Forces fresh check from RevenueCat servers

---

### 4. **AuthWrapper** (`src/components/AuthWrapper.js`)
- **Purpose**: Main gatekeeper - decides what to show based on subscription status
- **Logic Flow**:

```javascript
// After onboarding is complete:
const showSubscriptionModal = !isCheckingSubscription && hasActiveSubscription === false;

return (
  <>
    {/* Show main app if: subscribed OR still checking */}
    {(hasActiveSubscription === true || (hasActiveSubscription === null && isCheckingSubscription)) && 
      <AppNavigator />
    }
    
    {/* Show blocking paywall if: NOT checking AND explicitly false */}
    <Modal visible={showSubscriptionModal} ...>
      <SubscriptionScreen blocking={true} />
    </Modal>
  </>
);
```

**Key Rules**:
- **Show main app** when: `hasActiveSubscription === true` OR (`hasActiveSubscription === null` AND `isChecking === true`)
- **Show paywall** when: `hasActiveSubscription === false` AND `isChecking === false`
- **Paywall is non-dismissible**: `onRequestClose` is blocked

---

### 5. **SubscriptionScreen** (`src/screens/SubscriptionScreen.js`)
- **Purpose**: Paywall UI for purchasing subscriptions
- **Auto-close Logic**:
  - Checks subscription status on mount
  - If `hasActiveSubscription === true`, immediately closes/navigates back
  - Prevents showing paywall to subscribed users

---

## Complete Flow Diagram

```
App Startup
    ↓
App.js: Configure RevenueCat SDK
    ↓
SubscriptionProvider: Initialize context
    ↓
SubscriptionContext: Check subscription (hasActiveSubscription = null initially)
    ↓
    ├─→ If userId exists:
    │       ↓
    │   revenueCatService.configure(userId)
    │       ↓
    │   revenueCatService.hasActiveSubscription()
    │       ↓
    │   Purchases.getCustomerInfo()
    │       ↓
    │   Check: customerInfo.entitlements.active['premium']
    │       ↓
    │   ┌─────────────────┬─────────────────┐
    │   │                 │                 │
    │   true            false             null
    │   │                 │                 │
    │   ↓                 ↓                 ↓
    │   hasActiveSubscription = true
    │   hasActiveSubscription = false
    │   hasActiveSubscription = false (default)
    │
    ↓
AuthWrapper: Decide what to show
    ↓
    ├─→ hasActiveSubscription === true
    │       ↓
    │   Show: <AppNavigator /> (Main App)
    │
    ├─→ hasActiveSubscription === false && !isChecking
    │       ↓
    │   Show: <Modal><SubscriptionScreen blocking={true} /></Modal>
    │
    └─→ hasActiveSubscription === null && isChecking
            ↓
        Show: <AppNavigator /> (while checking)
```

---

## Subscription Check Triggers

1. **Initial Load**: When user logs in and userId becomes available
2. **Periodic**: Every 5 minutes automatically
3. **Foreground**: When app comes to foreground (detects cancellations)
4. **Real-time**: RevenueCat listener fires on subscription changes
5. **After Purchase**: `refreshSubscription(true)` called optimistically
6. **Manual**: Can be triggered via `checkSubscription()` from context

---

## Blocking Logic Details

### State Values:
- `hasActiveSubscription = null`: Haven't checked yet (show app while checking)
- `hasActiveSubscription = true`: User has active subscription (show app)
- `hasActiveSubscription = false`: User does NOT have subscription (show paywall)

### Paywall Visibility:
```javascript
const showSubscriptionModal = !isCheckingSubscription && hasActiveSubscription === false;
```

**Only shows paywall when**:
- ✅ Subscription check is complete (`!isCheckingSubscription`)
- ✅ AND subscription is explicitly false (`hasActiveSubscription === false`)

**Never shows paywall when**:
- ❌ Still checking (`isChecking === true`)
- ❌ User is subscribed (`hasActiveSubscription === true`)
- ❌ Status is unknown (`hasActiveSubscription === null`)

---

## Purchase Flow

1. User taps subscription package in `SubscriptionScreen`
2. Calls `revenueCatService.purchasePackage(package)`
3. RevenueCat handles Apple/Google purchase flow
4. On success:
   - Calls `refreshSubscription(true)` (optimistic update)
   - Sets `hasActiveSubscription = true` immediately
   - Paywall closes automatically
   - Background verification happens after

---

## Cancellation Detection

1. **Real-time**: RevenueCat listener detects when subscription cancels
2. **Periodic**: 5-minute checks detect expired/cancelled subscriptions
3. **Foreground**: Check on app resume detects cancellations
4. **Status Check**: `willRenew === false` indicates cancelled (but still active until expiration)

When cancelled:
- `hasActiveSubscription` remains `true` until expiration date
- `subscriptionInfo.isCancelled = true`
- `subscriptionInfo.willRenew = false`
- After expiration: `hasActiveSubscription` becomes `false`, paywall shows

---

## Key Implementation Details

### 1. Three-State System
- Uses `null`, `true`, `false` to distinguish:
  - Not checked yet (`null`)
  - Checked and active (`true`)
  - Checked and inactive (`false`)

### 2. Optimistic Updates
- After purchase, immediately set to `true` for instant UI update
- Background verification happens after to confirm

### 3. Concurrent Check Prevention
- Uses `isCheckingRef` to prevent multiple simultaneous checks
- Returns cached result if check already in progress

### 4. Timeout Protection
- 10-second timeout prevents indefinite loading
- Falls back to `false` if check takes too long

### 5. Error Handling
- If RevenueCat SDK unavailable: Allows app access (for development)
- If check fails: Defaults to `false` (shows paywall to be safe)

---

## RevenueCat Configuration Requirements

1. **Entitlement ID**: `'premium'` (must match RevenueCat dashboard)
2. **Products**: `plates_monthly`, `plates_yearly` (must exist in App Store Connect)
3. **API Keys**: 
   - iOS: `appl_CWCQVdjjAjMntriWIEMfkkIEYzX`
   - Android: `test_xImyNqjRIttyUcefhBnqwdXeSgu`
4. **User Identification**: Uses Firebase user UID to link purchases

---

## Files Involved

1. `App.js` - RevenueCat initialization
2. `src/services/revenueCatService.js` - RevenueCat SDK wrapper
3. `src/context/SubscriptionContext.js` - Subscription state management
4. `src/components/AuthWrapper.js` - Main blocking logic
5. `src/screens/SubscriptionScreen.js` - Paywall UI
6. `src/screens/HomeScreen.js` - Additional navigation guard

---

## Testing Checklist

- ✅ Subscribed user: Should see main app, never see paywall
- ✅ Non-subscribed user: Should see blocking paywall modal
- ✅ After purchase: Paywall should close immediately
- ✅ After cancellation: Should detect and show paywall after expiration
- ✅ App foreground: Should check subscription status
- ✅ Network issues: Should timeout and default to showing paywall

---

## Summary

The system uses a **three-state subscription check** (`null`, `true`, `false`) with **RevenueCat** as the source of truth. The **AuthWrapper** component acts as the gatekeeper, showing either the main app or a non-dismissible paywall modal based on subscription status. Checks happen automatically on mount, periodically, on foreground, and via real-time listeners. The paywall automatically closes when a subscription is detected, and the system detects cancellations in real-time.


