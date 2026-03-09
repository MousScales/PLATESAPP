# RevenueCat Products Setup Guide

## Current Status ✅
- ✅ RevenueCat SDK is working and loaded
- ✅ Native module is properly linked
- ✅ SDK is configured and running
- ❌ API Key needs to be updated (using test key)
- ❌ Products not configured in RevenueCat dashboard
- ❌ Products not created in App Store Connect

## Step 1: Get Your RevenueCat API Keys

1. Go to [RevenueCat Dashboard](https://app.revenuecat.com/)
2. Select your project (or create one)
3. Go to **Project Settings** → **API Keys**
4. Copy your **Public App-Specific API Key** for iOS (starts with `appl_`)
5. Copy your **Public App-Specific API Key** for Android (starts with `goog_`)

## Step 2: Update API Keys in Code

Update these files with your actual API keys:

### `App.js` (lines 32-33):
```javascript
const iosApiKey = 'appl_YOUR_IOS_KEY_HERE';
const androidApiKey = 'goog_YOUR_ANDROID_KEY_HERE';
```

### `src/services/revenueCatService.js` (lines 25-26):
```javascript
const IOS_API_KEY = 'appl_YOUR_IOS_KEY_HERE';
const ANDROID_API_KEY = 'goog_YOUR_ANDROID_KEY_HERE';
```

## Step 3: Create Products in App Store Connect

1. Go to [App Store Connect](https://appstoreconnect.apple.com/)
2. Select your app
3. Go to **Features** → **In-App Purchases**
4. Click **+** to create a new subscription
5. Create two subscription groups (or use one group with two products):

### Monthly Subscription:
- **Product ID**: `monthly` (or `plates_monthly`)
- **Type**: Auto-Renewable Subscription
- **Subscription Group**: Create new group "Plates Subscriptions"
- **Duration**: 1 Month
- **Price**: Set your monthly price

### Yearly Subscription:
- **Product ID**: `yearly` (or `plates_yearly`)
- **Type**: Auto-Renewable Subscription
- **Subscription Group**: Same group as monthly ("Plates Subscriptions")
- **Duration**: 1 Year
- **Price**: Set your yearly price

**Important**: 
- Product IDs must match what you configure in RevenueCat
- Products must be in "Ready to Submit" status
- For testing, you can use Sandbox accounts

## Step 4: Configure Products in RevenueCat Dashboard

1. Go to [RevenueCat Dashboard](https://app.revenuecat.com/)
2. Select your project
3. Go to **Products** tab
4. Click **+ Add Product**
5. Add your products:
   - **Product ID**: `monthly` (must match App Store Connect)
   - **Store**: App Store
   - **Type**: Subscription
6. Repeat for `yearly` product

## Step 5: Create Entitlement

1. In RevenueCat Dashboard, go to **Entitlements** tab
2. Click **+ Add Entitlement**
3. Create entitlement:
   - **Identifier**: `premium` (must match `ENTITLEMENT_ID` in code)
   - **Display Name**: Premium Access

## Step 6: Attach Products to Entitlement

1. Go to **Entitlements** → `premium`
2. Under **Products**, click **+ Attach Product**
3. Attach both `monthly` and `yearly` products

## Step 7: Create Offering

1. Go to **Offerings** tab
2. Click **+ Add Offering**
3. Create offering:
   - **Identifier**: `default` (or any name)
   - **Display Name**: Premium Subscription
4. Under **Packages**, add:
   - **Monthly Package**: Select `monthly` product
   - **Yearly Package**: Select `yearly` product
5. Click **Make Default** to set as current offering

## Step 8: For Testing (StoreKit Configuration File)

If you want to test without App Store Connect products:

1. In Xcode, go to **File** → **New** → **File**
2. Select **StoreKit Configuration File**
3. Add your products:
   - Product ID: `monthly`
   - Product ID: `yearly`
4. Save as `Products.storekit`
5. In Xcode scheme, go to **Edit Scheme** → **Run** → **Options**
6. Set **StoreKit Configuration** to your `.storekit` file

## Step 9: Verify Setup

After completing all steps:

1. Restart your app
2. Check logs - you should see:
   - ✅ `RevenueCat configured for iOS at app startup`
   - ✅ No API key errors
   - ✅ Offerings loaded successfully
   - ✅ Packages available

## Troubleshooting

### "API Key not recognized"
- Make sure you're using the **Public App-Specific API Key** (starts with `appl_` for iOS)
- Not the secret key or project API key

### "Products not found"
- Verify product IDs match exactly in:
  - App Store Connect
  - RevenueCat Dashboard
  - Your code
- Products must be in "Ready to Submit" status in App Store Connect
- For testing, use StoreKit Configuration file

### "Offerings empty"
- Make sure you created an Offering in RevenueCat
- Make sure the Offering is set as "Default"
- Make sure products are attached to the entitlement
- Make sure packages are added to the offering

## Current Product IDs in Code

Based on the logs, RevenueCat is looking for:
- `monthly`
- `yearly`

Make sure these match your App Store Connect product IDs exactly!


