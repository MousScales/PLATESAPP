# Clean Rebuild Instructions for RevenueCat

The native module `react-native-purchases` is installed but not properly linked. Follow these steps to fix it:

## Step 1: Clean Build Artifacts

Run these commands in your terminal:

```bash
cd /Users/mo/Downloads/Plates-updates

# Clean iOS build
rm -rf ios/build
rm -rf ios/Pods
rm -rf ios/Podfile.lock
rm -rf ~/Library/Developer/Xcode/DerivedData/Plates-*

# Clean node modules (optional but recommended)
rm -rf node_modules
npm install
```

## Step 2: Reinstall Pods

```bash
cd ios
pod install
cd ..
```

## Step 3: Clean and Rebuild in Xcode (Recommended)

1. Open Xcode:
   ```bash
   open ios/Plates.xcworkspace
   ```

2. In Xcode:
   - Product → Clean Build Folder (Shift+Cmd+K)
   - Product → Build (Cmd+B)

3. Close Xcode

## Step 4: Rebuild with Expo

```bash
npx expo run:ios --clean
```

The `--clean` flag ensures a fresh build.

## Alternative: If Still Not Working

If the module still isn't found, try:

1. **Check if module is in node_modules:**
   ```bash
   ls -la node_modules/react-native-purchases
   ```

2. **Verify autolinking:**
   ```bash
   npx react-native config
   ```

3. **Manual linking check:**
   - Open `ios/Plates.xcworkspace` in Xcode
   - Check if `RNPurchases` appears in the "Libraries" section
   - Check if it's linked in Build Phases → Link Binary With Libraries

## Expected Result

After a successful rebuild, you should see:
- ✅ `react-native-purchases loaded successfully` (no warnings)
- ✅ `RevenueCat configured for iOS at app startup`
- ✅ No `NativeEventEmitter` errors

## Troubleshooting

If you still see `NativeEventEmitter` errors:

1. **Check Xcode version compatibility:**
   - RevenueCat requires Xcode 14.0+
   - Check: `xcodebuild -version`

2. **Verify CocoaPods version:**
   ```bash
   pod --version
   ```
   Should be 1.11.0 or higher

3. **Check for conflicting modules:**
   - Make sure you're not using both `expo-in-app-purchases` and `react-native-purchases` simultaneously

4. **Try EAS Build instead:**
   ```bash
   npx eas-cli build --platform ios --profile development --local
   ```


