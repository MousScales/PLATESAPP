# Apple HealthKit Integration Setup

This guide explains how to set up Apple HealthKit integration for step tracking in the Plates app.

## Prerequisites

- iOS device (HealthKit is iOS only)
- Xcode installed
- Apple Developer account

## Installation Steps

### 1. Install the Package

```bash
npm install react-native-health
```

### 2. Configure HealthKit in app.json

The HealthKit permissions and plugin have already been added to `app.json`:
- `NSHealthShareUsageDescription` - For reading health data
- `NSHealthUpdateUsageDescription` - For updating health data
- HealthKit entitlements configured
- `react-native-health` plugin configured

### 3. Run Prebuild

Since this is an Expo app, you need to generate native code:

```bash
npx expo prebuild --clean
```

### 4. Configure HealthKit in Xcode

1. Open your project in Xcode:
   ```bash
   open ios/Plates.xcworkspace
   ```

2. Select the "Plates" target

3. Go to "Signing & Capabilities" tab

4. Click "+ Capability"

5. Add "HealthKit"

6. Make sure "HealthKit" capability is enabled

### 5. Link the Native Module

After running prebuild, install pods:

```bash
cd ios
pod install
cd ..
```

### 6. **IMPORTANT: Rebuild the App**

**You MUST rebuild the app** - Native modules don't work with Expo Go or hot reload. You need a development build:

**Option A: Local Development Build**
```bash
npx expo run:ios
```

**Option B: EAS Development Build**
```bash
npx eas-cli build --platform ios --profile development
```

Then install the build on your device and run:
```bash
npx expo start --dev-client
```

**⚠️ Important Notes:**
- Native modules like `react-native-health` **DO NOT work** in Expo Go
- You **MUST** use a development build (created with `expo run:ios` or EAS)
- After adding a native module, you **MUST rebuild** - hot reload won't work
- If you see `NativeModules: []` in logs, it means you're not using a development build

### 7. **Troubleshooting: NativeModules is Empty**

If `NativeModules` is empty even after rebuilding:

1. **Check Xcode Linking:**
   - Open `ios/Plates.xcworkspace` in Xcode
   - Select the "Plates" target
   - Go to "Build Phases" > "Link Binary With Libraries"
   - Verify `libRNAppleHealthKit.a` or `RNAppleHealthKit.framework` is listed
   - If missing, click "+" and add it manually

2. **Verify Pod Installation:**
   ```bash
   cd ios
   grep -i "RNAppleHealthKit" Podfile.lock
   ```
   Should show the pod is installed.

3. **Clean Rebuild:**
   ```bash
   cd ios
   rm -rf build Pods Podfile.lock
   pod install
   cd ..
   npx expo run:ios
   ```

4. **Check New Architecture Compatibility:**
   - `react-native-health` may have issues with New Architecture
   - If problems persist, check the module's GitHub issues for New Architecture support

## Usage

The HealthKit integration is already set up in the app:

1. **HealthService** (`src/services/healthService.js`) - Handles all HealthKit operations
2. **StepsWidget** - Displays today's steps from HealthKit
3. **HomeScreen** - Automatically loads steps when the screen is focused

## Features

- ✅ Reads step count from Apple Health
- ✅ Displays steps in the scrollable widgets section
- ✅ Updates automatically when screen is focused
- ✅ Shows loading state while fetching data
- ✅ Handles permissions gracefully

## Permissions

When the app first requests HealthKit access, users will see a permission dialog. They need to grant "Read" access to:
- Step Count
- Distance Walking/Running

## Troubleshooting

### Steps showing as 0

1. Check if HealthKit permission was granted in iOS Settings > Privacy & Security > Health > Plates
2. Make sure you have step data in the Health app
3. Check console logs for any errors

### Module not found error

1. Make sure `react-native-health` is installed: `npm install react-native-health`
2. Run `npx expo prebuild --clean`
3. Rebuild the app

### HealthKit capability not showing

1. Make sure you're using a physical iOS device (HealthKit doesn't work in simulator)
2. Verify HealthKit capability is added in Xcode
3. Check that your Apple Developer account has HealthKit enabled

## Notes

- HealthKit only works on physical iOS devices, not in the simulator
- The app requests read-only access to step data
- Steps are updated when the HomeScreen is focused
- The default step goal is 10,000 steps (can be customized later)

