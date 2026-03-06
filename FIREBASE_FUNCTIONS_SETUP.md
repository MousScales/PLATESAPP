# Firebase Functions Setup for Subscription Validation

This document explains how to set up Firebase Functions to validate Apple subscription receipts.

## Files Created

1. **`src/services/appleSubscriptionService.js`** - Client-side service that:
   - Gets purchase history from Apple
   - Finds latest subscription purchase
   - Calls Firebase Function to validate with Apple servers

2. **`src/services/subscriptionGuard.js`** - Caching layer that:
   - Caches results for 1 minute
   - Prevents concurrent checks
   - Provides force refresh option

3. **`src/context/SubscriptionContext.js`** - Updated to use subscription guard

## Firebase Functions Setup

You need to create a Firebase Function to validate receipts. Create a `functions` directory in your project root:

### 1. Create `functions/index.js`

```javascript
const functions = require('firebase-functions');
const axios = require('axios');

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
    throw error;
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
        status
      };
    }

    const latestReceiptInfo = receipt.latest_receipt_info;
    if (!latestReceiptInfo || latestReceiptInfo.length === 0) {
      console.log('❌ No receipt info found');
      return {
        isActive: false,
        error: 'No receipt info found'
      };
    }

    const subscription = latestReceiptInfo.find(item => 
      item.product_id === productId
    );

    if (!subscription) {
      console.log('❌ Subscription not found in receipt');
      return {
        isActive: false,
        error: 'Subscription not found in receipt'
      };
    }

    const now = Math.floor(Date.now() / 1000);
    const expiresDate = parseInt(subscription.expires_date_ms) / 1000;
    const isActive = expiresDate > now;

    return {
      isActive,
      subscription,
      expiresDate: new Date(expiresDate * 1000),
      purchaseDate: new Date(parseInt(subscription.purchase_date_ms))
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

    // Get app-specific shared secret from Firebase Functions config
    const sharedSecret = functions.config().apple?.shared_secret;
    if (!sharedSecret) {
      throw new functions.https.HttpsError('internal', 'Apple shared secret not configured');
    }

    console.log('🔍 Validating receipt for user:', context.auth.uid);
    console.log('📦 Product ID:', productId);

    const validationResult = await validateReceiptWithApple(receiptData, sharedSecret);
    const subscriptionStatus = checkSubscriptionStatus(validationResult, productId);

    // If subscription is active, save to Firestore
    if (subscriptionStatus.isActive) {
      const admin = require('firebase-admin');
      const db = admin.firestore();
      
      await db.collection('users').doc(context.auth.uid)
        .collection('subscription').doc('apple').set({
          productId: subscriptionStatus.subscription.product_id,
          purchaseDate: subscriptionStatus.purchaseDate,
          expiresDate: subscriptionStatus.expiresDate,
          isActive: true,
          lastVerified: admin.firestore.FieldValue.serverTimestamp(),
          platform: 'apple',
          transactionId: subscriptionStatus.subscription.transaction_id,
          originalTransactionId: subscriptionStatus.subscription.original_transaction_id
        });
      
      console.log('✅ Subscription saved to Firestore for user:', context.auth.uid);
    }

    return {
      success: true,
      isActive: subscriptionStatus.isActive,
      subscription: subscriptionStatus.subscription,
      expiresDate: subscriptionStatus.expiresDate,
      purchaseDate: subscriptionStatus.purchaseDate,
      error: subscriptionStatus.error
    };

  } catch (error) {
    console.error('❌ Error in validateAppleReceipt function:', error);
    throw new functions.https.HttpsError('internal', error.message);
  }
});
```

### 2. Create `functions/package.json`

```json
{
  "name": "functions",
  "description": "Cloud Functions for Firebase",
  "scripts": {
    "serve": "firebase emulators:start --only functions",
    "shell": "firebase functions:shell",
    "start": "npm run shell",
    "deploy": "firebase deploy --only functions",
    "logs": "firebase functions:log"
  },
  "engines": {
    "node": "18"
  },
  "main": "index.js",
  "dependencies": {
    "firebase-admin": "^11.8.0",
    "firebase-functions": "^4.3.1",
    "axios": "^1.6.0"
  },
  "devDependencies": {
    "firebase-functions-test": "^3.1.0"
  },
  "private": true
}
```

### 3. Initialize Firebase Functions

```bash
cd functions
npm install
```

### 4. Set Apple Shared Secret

Get your App-Specific Shared Secret from App Store Connect:
1. Go to App Store Connect
2. Select your app
3. Go to "App Information"
4. Scroll to "App-Specific Shared Secret"
5. Copy the secret

Set it in Firebase Functions config:

```bash
firebase functions:config:set apple.shared_secret="YOUR_SHARED_SECRET_HERE"
```

### 5. Deploy Functions

```bash
firebase deploy --only functions
```

## How It Works

1. **Client-side (`appleSubscriptionService.js`)**:
   - Gets purchase history from Apple using `expo-in-app-purchases`
   - Finds the latest subscription purchase
   - Extracts receipt data
   - Calls Firebase Function `validateAppleReceipt`

2. **Server-side (Firebase Function)**:
   - Validates receipt with Apple's servers
   - Checks if subscription is active
   - Saves subscription status to Firestore
   - Returns validation result

3. **Caching (`subscriptionGuard.js`)**:
   - Caches results for 1 minute
   - Prevents concurrent checks
   - Provides fallback to Firestore if Apple validation fails

4. **Context (`SubscriptionContext.js`)**:
   - Uses subscription guard for all checks
   - Provides subscription status to the app
   - Handles periodic checks and app state changes

## Testing

1. Make a test purchase in sandbox
2. The app will automatically validate the receipt
3. Check Firestore: `users/{userId}/subscription/apple`
4. Verify the subscription status is saved correctly

## Notes

- The function handles both production and sandbox receipts
- Subscription status is cached for 1 minute to reduce API calls
- If Apple validation fails, it falls back to Firestore
- The subscription is saved to Firestore for offline checks





