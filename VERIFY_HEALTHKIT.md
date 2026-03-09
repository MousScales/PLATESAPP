# Verify HealthKit Module is Built

The `NativeModules` being empty suggests the module isn't being compiled into your app. Let's verify:

## Step 1: Check if Module is in Podfile.lock

```bash
cd ios
grep -i "RNAppleHealthKit" Podfile.lock
```

If you see it listed, the pod is installed. If not, run:
```bash
pod install
```

## Step 2: Verify in Xcode

1. **Open Xcode:**
   ```bash
   open ios/Plates.xcworkspace
   ```

2. **Check if module is in project:**
   - In the left sidebar, look for `Pods` > `Development Pods` > `RNAppleHealthKit`
   - If it's NOT there, the module isn't being linked

3. **Check Build Phases:**
   - Select "Plates" target
   - Go to "Build Phases" tab
   - Expand "Link Binary With Libraries"
   - Look for `libRNAppleHealthKit.a` or `RNAppleHealthKit.framework`
   - If missing, the module isn't linked

4. **Check Build Settings:**
   - Search for "RNAppleHealthKit"
   - Should see it in "Other Linker Flags" or similar

## Step 3: Check Build Logs

1. In Xcode, go to **Product** > **Build** (Cmd+B)
2. Check the build log for any errors about `RNAppleHealthKit`
3. Look for warnings like "module not found" or "undefined symbol"

## Step 4: Verify New Architecture Compatibility

The `react-native-health` module uses the **old React Native bridge** (not TurboModules). With New Architecture enabled, this might cause issues.

**Option A: Try Disabling New Architecture Temporarily**

1. Set `"newArchEnabled": false` in `app.json`
2. Run `npx expo prebuild --clean`
3. Run `cd ios && pod install && cd ..`
4. Rebuild: `npx expo run:ios`

**⚠️ WARNING:** This will break `react-native-reanimated` which requires New Architecture!

**Option B: Use Alternative Package**

Consider switching to `@kingstinct/react-native-healthkit` which:
- Uses Swift (more modern)
- Better New Architecture support
- TypeScript support

To switch:
```bash
npm uninstall react-native-health
npm install @kingstinct/react-native-healthkit
```

Then update `src/services/healthService.js` to use the new API.

## Step 5: Manual Linking (Last Resort)

If autolinking failed:

1. In Xcode, select "Plates" target
2. Go to "Build Phases" > "Link Binary With Libraries"
3. Click "+" button
4. Search for "RNAppleHealthKit"
5. Add it manually

## Most Likely Issue

Given that `NativeModules` is completely empty (not just missing HealthKit), this suggests:
1. **The app wasn't rebuilt after adding the module** - Run `npx expo run:ios` again
2. **You're still using Expo Go** - Check that you see "Development build" when running `npx expo start --dev-client`
3. **The build is corrupted** - Clean everything and rebuild from scratch

## Quick Test

Run this in your app console:
```javascript
console.log('NativeModules:', Object.keys(require('react-native').NativeModules));
```

If this shows an empty array `[]`, then NO native modules are loading, which means the React Native bridge itself isn't working properly. This is a bigger issue than just HealthKit.

