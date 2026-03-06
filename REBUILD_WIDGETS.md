# Rebuild Widgets - Fix Data Sync Issue

## Problem
The widgets aren't showing changes and data isn't syncing because the native module needs to be rebuilt.

## Solution - Rebuild Steps

### 1. Clean and Rebuild Native Code
```bash
cd /Users/mo/Downloads/Plates-updates
npx expo prebuild --clean
```

### 2. Open Xcode
```bash
open ios/Plates.xcworkspace
```

### 3. In Xcode:
1. **Clean Build Folder**: Press `Cmd + Shift + K`
2. **Clean Derived Data**: 
   - Go to Xcode → Preferences → Locations
   - Click the arrow next to Derived Data path
   - Delete the Plates folder
3. **Build**: Press `Cmd + B` to build
4. **Run**: Press `Cmd + R` to run

### 4. Verify Native Module
After building, check the console logs. You should see:
- ✅ `ExpoWidgetData.setMacroData is available` (no more warnings)
- ✅ Widget data syncing messages

### 5. Test Widgets
1. Add widgets to home screen
2. Log some food in the app
3. Widgets should update automatically

## What Was Fixed

1. **Native Module Export**: Fixed the module export to properly bind functions
2. **Error Handling**: Improved error handling in widgetDataService
3. **Widget Code**: All widget code is correct and ready

## If Still Not Working

1. Make sure App Groups are configured in Xcode:
   - Main app target → Signing & Capabilities → App Groups
   - Widget extension target → Signing & Capabilities → App Groups
   - Both should have: `group.com.digaifounder.plates`

2. Check Xcode console for any build errors

3. Verify the module is being built:
   - In Xcode, check if `ExpoWidgetDataModule.swift` is in the build

4. Force widget reload:
   - Long press widget → Edit Widget → Remove
   - Add widget again

