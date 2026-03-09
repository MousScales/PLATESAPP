# HealthKit Troubleshooting Guide

## Current Issue: NativeModules is Empty

Your logs show:
- ✅ `executionEnvironment: bare` (correct - development build)
- ❌ `NativeModules: {}` (empty - this is the problem)
- ❌ `appOwnership: null` (suspicious - should be "standalone" or "expo" in dev build)

## Root Cause

Even though you're in a bare build, `NativeModules` is completely empty. This means:
1. Native modules aren't being registered
2. The module might not be linked in Xcode
3. There might be a build configuration issue

## Solution Steps

### Step 1: Verify New Architecture is Enabled

Your `app.json` should have:
```json
"newArchEnabled": true
```

This is required because `react-native-reanimated` needs it.

### Step 2: Clean Everything

```bash
cd ios
rm -rf build Pods Podfile.lock
cd ..
```

### Step 3: Run Prebuild

```bash
npx expo prebuild --clean
```

This regenerates the iOS project with all native modules.

### Step 4: Install Pods

```bash
cd ios
pod install
cd ..
```

**If you get an error about reanimated requiring New Architecture:**
- Make sure `app.json` has `"newArchEnabled": true`
- Check that `ios/Podfile.properties.json` has `"newArchEnabled": true`

### Step 5: Verify Module is Linked in Xcode

1. Open `ios/Plates.xcworkspace` in Xcode
2. Select the "Plates" target
3. Go to "Build Phases" > "Link Binary With Libraries"
4. Look for `libRNAppleHealthKit.a` or `RNAppleHealthKit.framework`
5. If it's missing, click "+" and search for "RNAppleHealthKit"

### Step 6: Rebuild the App

```bash
npx expo run:ios
```

**Important:** This creates a new development build. You cannot use Expo Go.

### Step 7: Run with Dev Client

After the build completes, run:
```bash
npx expo start --dev-client
```

You should see "Development build" in the terminal, NOT "Expo Go".

## Verification

After rebuilding, check the console logs. You should see:
- ✅ `NativeModules` has entries (not empty)
- ✅ `Available NativeModules: [...]` shows multiple modules
- ✅ `Found RNAppleHealthKit in NativeModules` or similar

## If Still Not Working

1. **Check Xcode Build Logs:**
   - Open Xcode
   - Product > Build (Cmd+B)
   - Check for any errors about RNAppleHealthKit

2. **Verify Pod Installation:**
   ```bash
   cd ios
   grep -i "RNAppleHealthKit" Podfile.lock
   ```
   Should show the pod is installed.

3. **Check Module Compatibility:**
   - `react-native-health` version 1.19.0 should work with React Native 0.81.5
   - If issues persist, check the module's GitHub for New Architecture compatibility

4. **Try Manual Linking:**
   - In Xcode, go to Build Phases > Link Binary With Libraries
   - Add `libRNAppleHealthKit.a` manually if autolinking failed

## Alternative: Check if Module Needs TurboModules

With New Architecture enabled, some modules use TurboModules instead of NativeModules. The code already checks for this, but if the module isn't compatible with New Architecture, you might need to:
- Check the module's GitHub issues
- Consider using a different HealthKit library
- Or temporarily disable New Architecture (but this breaks reanimated)

