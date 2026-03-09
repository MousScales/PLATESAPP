# Fix PhaseScriptExecution Error - Final Steps

## ✅ What I Fixed

1. **Removed `react-native-health` plugin from `app.json`**
   - The plugin was referencing a package that isn't installed
   - This was causing build script failures

2. **Updated `HomeScreen.js` to use `healthServiceNew`**
   - Changed import from `healthService` to `healthServiceNew`
   - This uses `@kingstinct/react-native-healthkit` which is installed

## 🔧 Next Steps (Run These Commands)

Run these commands in your terminal (outside of Cursor):

```bash
cd /Users/mo/Downloads/Plates-updates

# 1. Clean and regenerate iOS project
npx expo prebuild --clean --platform ios

# 2. Install pods
cd ios
pod install
cd ..

# 3. Clean Xcode build folder (if needed)
# Open Xcode, then: Product > Clean Build Folder (Shift+Cmd+K)

# 4. Try building again
npx expo run:ios
```

## 🐛 If PhaseScriptExecution Error Persists

1. **Check Xcode Build Logs:**
   - Open Xcode
   - Go to View > Navigators > Show Issue Navigator (Cmd+5)
   - Click on the red error
   - Look at the build log to see which script failed

2. **Common Script Names:**
   - "Bundle React Native code and images"
   - "[CP] Check Pods Manifest.lock"
   - "Start Packager"
   - "Run Script" (for various pods)

3. **Quick Fixes:**
   ```bash
   # Clean everything
   cd ios
   rm -rf build Pods Podfile.lock DerivedData
   cd ..
   
   # Rebuild
   npx expo prebuild --clean --platform ios
   cd ios && pod install && cd ..
   npx expo run:ios
   ```

4. **Check Node.js Path:**
   - The `.xcode.env` file should have: `export NODE_BINARY=$(command -v node)`
   - Verify: `which node` should return `/usr/local/bin/node` or similar

## 📝 What Changed

- `app.json`: Removed `react-native-health` plugin (lines 131-137)
- `src/screens/HomeScreen.js`: Changed import to use `healthServiceNew`

The build should now work since we're using the correct package (`@kingstinct/react-native-healthkit`) that's actually installed.

