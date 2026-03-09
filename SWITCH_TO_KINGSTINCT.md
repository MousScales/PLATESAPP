# Switching to @kingstinct/react-native-healthkit

This package has better New Architecture support and uses Swift, which should work better with your setup.

## Step 1: Remove Old Package

```bash
npm uninstall react-native-health
```

## Step 2: Install New Package

```bash
npm install @kingstinct/react-native-healthkit
```

## Step 3: Update app.json

Remove `react-native-health` from plugins and add the new one (if needed). Actually, this package might not need a plugin - check its docs.

## Step 4: Clean and Rebuild

```bash
cd ios
rm -rf build Pods Podfile.lock
cd ..
npx expo prebuild --clean
cd ios
pod install
cd ..
npx expo run:ios
```

## Step 5: Update HealthService

The API is different, so we'll need to update `src/services/healthService.js` to use the new package's API.

