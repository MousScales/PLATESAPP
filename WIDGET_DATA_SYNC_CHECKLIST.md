# Widget Data Sync Checklist

## ✅ What's Already Set Up

The code is already configured to sync macro data to widgets! Here's what's in place:

1. **Widget Data Service** (`src/services/widgetDataService.js`) - Calculates and syncs macros
2. **HomeScreen Integration** - Updates widget data when foods are loaded
3. **Native Module** (`modules/expo-widget-data/`) - Writes to shared UserDefaults
4. **Widget Code** - Reads from shared UserDefaults

## 🔧 Setup Steps (If Not Done Yet)

### 1. Verify Native Module is Built

After running `npx expo prebuild --clean`, make sure the native module is included:

```bash
# Check if the module exists
ls -la modules/expo-widget-data/ios/ExpoWidgetDataModule.swift
```

### 2. Configure App Groups in Xcode

**CRITICAL:** This is required for widgets to access the data!

1. Open your project in Xcode:
   ```bash
   open ios/Plates.xcworkspace
   ```

2. **For the main app target:**
   - Select "Plates" target
   - Go to "Signing & Capabilities" tab
   - Click "+ Capability"
   - Add "App Groups"
   - Add: `group.com.digaifounder.plates`

3. **For EACH widget extension target:**
   - Select "PlatesCalorieWidget" target
   - Add "App Groups" capability
   - Add: `group.com.digaifounder.plates`

### 3. Verify Data Flow

The data syncs automatically when:
- You open the HomeScreen (loads logged foods)
- You log new food
- You complete a workout

## 🧪 Testing

### Test 1: Check Console Logs

When you log food, you should see in the console:
```
📱 Widget: Updating macro data { calories: ..., protein: ..., carbs: ..., fat: ... }
✅ Reloaded all macro widget timelines
```

### Test 2: Verify UserDefaults

In Xcode, you can add a breakpoint in the widget's `loadMacroData()` function to verify data is being read.

### Test 3: Manual Test

1. Log some food in the app
2. Wait a few seconds
3. Check the widget - it should update (may take up to 1 hour for automatic refresh, or you can remove and re-add the widget)

## 🐛 Troubleshooting

### Widget shows 0 or default values

**Check:**
1. App Groups are configured in Xcode for ALL targets
2. The app group ID matches exactly: `group.com.digaifounder.plates`
3. You've logged food in the app (widget won't show data if no food is logged)
4. The native module is built (run `npx expo prebuild --clean`)

### Widget not updating

**Solutions:**
1. Remove and re-add the widget (forces immediate refresh)
2. Check Xcode console for errors
3. Verify the native module is working (check for "✅ Reloaded all macro widget timelines" in logs)
4. Make sure you're testing on a physical device (simulator may have limitations)

### Native module not found error

**Fix:**
1. Run `npx expo prebuild --clean`
2. Rebuild in Xcode
3. Make sure `modules/expo-widget-data/` exists

## 📊 Data Flow Summary

```
User logs food
    ↓
HomeScreen.js loads foods
    ↓
WidgetDataService.calculateTodayMacros() calculates totals
    ↓
WidgetDataService.updateMacroData() saves to native module
    ↓
ExpoWidgetDataModule writes to UserDefaults (app group)
    ↓
Widget reads from UserDefaults and displays
```

## ✅ Quick Verification

Run this in your app's console to manually trigger an update:

```javascript
// In HomeScreen or any screen
import { WidgetDataService } from '../services/widgetDataService';

// Test with sample data
await WidgetDataService.updateMacroData(
  { calories: 500, protein: 30, carbs: 50, fat: 20 },
  { calories: 2500, protein: 150, carbs: 300, fat: 80 }
);
```

Then check your widget - it should show the updated values!

