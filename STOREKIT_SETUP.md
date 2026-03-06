# StoreKit Configuration File Setup for Testing

## Why "N/A" Prices?

If you see "N/A" for prices in your paywall, it means StoreKit can't fetch product information from App Store Connect. This is normal when:
- Products aren't approved yet in App Store Connect
- You're testing in development/simulator
- Products aren't properly linked

## Solution: Use StoreKit Configuration File

For testing, you can create a StoreKit Configuration file that provides mock product data.

### Step 1: Create StoreKit Configuration File

1. Open your project in Xcode:
   ```bash
   open ios/Plates.xcworkspace
   ```

2. In Xcode:
   - Right-click on your project in the navigator
   - Select **New File...**
   - Choose **StoreKit Configuration File**
   - Name it `Products.storekit`
   - Make sure it's added to your app target

### Step 2: Add Products to StoreKit File

1. In Xcode, select `Products.storekit`
2. Click the **+** button to add products
3. Add two products:

   **Product 1:**
   - **Product ID**: `plates_monthly`
   - **Type**: Auto-Renewable Subscription
   - **Display Name**: Plates Monthly
   - **Price**: Set your monthly price (e.g., $9.99)
   - **Duration**: 1 Month

   **Product 2:**
   - **Product ID**: `plates_yearly`
   - **Type**: Auto-Renewable Subscription
   - **Display Name**: Plates Yearly
   - **Price**: Set your yearly price (e.g., $79.99)
   - **Duration**: 1 Year

### Step 3: Configure Xcode Scheme

1. In Xcode, go to **Product** → **Scheme** → **Edit Scheme...**
2. Select **Run** in the left sidebar
3. Go to the **Options** tab
4. Under **StoreKit Configuration**, select `Products.storekit`
5. Click **Close**

### Step 4: Rebuild and Test

1. Clean build folder: **Product** → **Clean Build Folder** (Shift+Cmd+K)
2. Rebuild: **Product** → **Build** (Cmd+B)
3. Run the app
4. Prices should now show correctly!

## Alternative: Wait for App Store Connect Approval

If you prefer to use real products:
1. Make sure products are "Ready to Submit" in App Store Connect
2. Products must be approved (can take 24-48 hours)
3. Use a sandbox test account for testing

## Verify Product IDs Match

Make sure your StoreKit Configuration file uses the same product IDs as RevenueCat:
- `plates_monthly` (not `monthly`)
- `plates_yearly` (not `yearly`)

These must match exactly what's configured in:
- RevenueCat Products section
- App Store Connect (when ready)
- StoreKit Configuration file


