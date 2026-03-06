# RevenueCat Integration Setup Guide

## Installation

1. **Install the RevenueCat SDK:**
   ```bash
   npm install react-native-purchases
   ```

2. **For iOS, you'll need to run:**
   ```bash
   cd ios && pod install && cd ..
   ```

3. **Rebuild your app:**
   ```bash
   npx expo run:ios
   # or
   npx expo run:android
   ```

## RevenueCat Dashboard Configuration

1. **Go to RevenueCat Dashboard:** https://app.revenuecat.com

2. **Create/Select Your Project**

3. **Add Your App:**
   - Go to "Apps" → "Add App"
   - Select iOS and/or Android
   - Enter your bundle ID

4. **Configure Products:**
   - Go to "Products" → "Add Product"
   - Create your subscription products (monthly and yearly)
   - Match the product IDs in App Store Connect / Google Play Console

5. **Create Entitlement:**
   - Go to "Entitlements" → "Add Entitlement"
   - Name it `premium` (or update the `ENTITLEMENT_ID` in `revenueCatService.js`)

6. **Create Offering:**
   - Go to "Offerings" → "Add Offering"
   - Name it (e.g., "default")
   - Add your packages (monthly and yearly)
   - Set it as the "Current Offering"

7. **Get Your API Keys:**
   - Go to "API Keys" in RevenueCat dashboard
   - Copy your iOS and Android API keys
   - Update them in `src/services/revenueCatService.js`:
     ```javascript
     const IOS_API_KEY = 'your_ios_api_key_here';
     const ANDROID_API_KEY = 'your_android_api_key_here';
     ```

## Current Configuration

The service is currently configured with:
- **API Key:** `test_xImyNqjRIttyUcefhBnqwdXeSgu` (test key from image)
- **Entitlement ID:** `premium` (update this to match your RevenueCat entitlement)

## Update API Keys

Edit `src/services/revenueCatService.js` and replace:
- `IOS_API_KEY` with your actual iOS API key from RevenueCat
- `ANDROID_API_KEY` with your actual Android API key from RevenueCat
- `ENTITLEMENT_ID` with your entitlement ID (if different from 'premium')

## Testing

1. **Sandbox Testing:**
   - Use sandbox test accounts in App Store Connect / Google Play Console
   - RevenueCat will automatically handle sandbox purchases

2. **Check Subscription Status:**
   - The app will automatically check subscription status on launch
   - Use the "Restore Purchase" button to restore existing subscriptions

## Migration Notes

- The old `expo-in-app-purchases` service is still in the codebase but not used
- All subscription checks now go through RevenueCat
- Subscription status is cached and refreshed periodically
- Purchase listeners are set up for real-time updates

## Troubleshooting

1. **Packages not loading:**
   - Check that you've created an Offering in RevenueCat
   - Verify the Offering is set as "Current"
   - Check that packages are added to the Offering

2. **Purchases not working:**
   - Verify API keys are correct
   - Check that products exist in App Store Connect / Google Play Console
   - Ensure products are approved and available

3. **Subscription status not updating:**
   - Check RevenueCat webhooks are configured
   - Verify entitlement ID matches your RevenueCat configuration
   - Check app logs for RevenueCat errors


