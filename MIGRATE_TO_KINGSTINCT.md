# Migrate to @kingstinct/react-native-healthkit

## Why Switch?

- ✅ Better New Architecture support
- ✅ Uses Swift (more modern)
- ✅ TypeScript support
- ✅ Better maintained
- ✅ Simpler API

## Migration Steps

### 1. Remove Old Package

```bash
npm uninstall react-native-health
```

### 2. Install New Package

```bash
npm install @kingstinct/react-native-healthkit
```

### 3. Update app.json

Remove `react-native-health` from the plugins array (if it's there). The new package should autolink.

### 4. Clean Everything

```bash
cd ios
rm -rf build Pods Podfile.lock
cd ..
rm -rf node_modules/.cache
```

### 5. Rebuild

```bash
npx expo prebuild --clean
cd ios
pod install
cd ..
npx expo run:ios
```

### 6. Update Code

I've created `src/services/healthServiceNew.js` with the new API. After testing, you can:

1. Replace `src/services/healthService.js` with the new version
2. Or update the import in `HomeScreen.js` to use the new service

## API Differences

The new package uses promises instead of callbacks, which is cleaner:

**Old (react-native-health):**
```javascript
healthKit.getStepCount(options, (error, results) => {
  // callback
});
```

**New (@kingstinct/react-native-healthkit):**
```javascript
const steps = await HealthKit.getSamples('StepCount', options);
```

## Testing

After migration, check the console logs. You should see:
- ✅ HealthKit module found in NativeModules
- ✅ No "NativeModules is empty" errors
- ✅ Steps loading successfully

