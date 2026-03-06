# iOS Widget Setup Guide

This guide explains how to set up iOS widgets for the Plates app using `@bacons/apple-targets`.

## Prerequisites

1. Install the required package:
```bash
npm install @bacons/apple-targets
```

2. Make sure you have:
   - Xcode installed
   - An Apple Developer account
   - iOS 14.0+ target

## Setup Steps

### 1. Install Dependencies

Run:
```bash
npm install
```

### 2. Configure App Groups

The app group `group.com.digaifounder.plates` has been added to `app.json`. Make sure this matches your bundle identifier pattern.

### 3. Create Native Module for UserDefaults Access

The widget needs access to shared UserDefaults. You'll need to create a native module to bridge React Native to UserDefaults with app groups.

#### Option A: Using Expo Modules (Recommended)

Create a new Expo module at `modules/expo-widget-data/`:

1. Create the module structure:
```bash
mkdir -p modules/expo-widget-data
cd modules/expo-widget-data
```

2. Create `expo-module.config.json`:
```json
{
  "platforms": ["ios"],
  "ios": {
    "modules": ["ExpoWidgetDataModule"]
  }
}
```

3. Create the Swift module file `ios/ExpoWidgetDataModule.swift`:
```swift
import ExpoModulesCore
import Foundation

public class ExpoWidgetDataModule: Module {
    private let appGroupId = "group.com.digaifounder.plates"
    
    public func definition() -> ModuleDefinition {
        Name("ExpoWidgetData")
        
        Function("setMacroData") { (data: [String: Any]) -> Void in
            guard let sharedDefaults = UserDefaults(suiteName: self.appGroupId) else {
                return
            }
            
            if let calories = data["todayCalories"] as? Double {
                sharedDefaults.set(calories, forKey: "todayCalories")
            }
            if let protein = data["todayProtein"] as? Double {
                sharedDefaults.set(protein, forKey: "todayProtein")
            }
            if let carbs = data["todayCarbs"] as? Double {
                sharedDefaults.set(carbs, forKey: "todayCarbs")
            }
            if let fat = data["todayFat"] as? Double {
                sharedDefaults.set(fat, forKey: "todayFat")
            }
            if let caloriesGoal = data["caloriesGoal"] as? Double {
                sharedDefaults.set(caloriesGoal, forKey: "caloriesGoal")
            }
            if let proteinGoal = data["proteinGoal"] as? Double {
                sharedDefaults.set(proteinGoal, forKey: "proteinGoal")
            }
            if let carbsGoal = data["carbsGoal"] as? Double {
                sharedDefaults.set(carbsGoal, forKey: "carbsGoal")
            }
            if let fatGoal = data["fatGoal"] as? Double {
                sharedDefaults.set(fatGoal, forKey: "fatGoal")
            }
            
            sharedDefaults.synchronize()
            
            // Reload widget timeline
            #if canImport(WidgetKit)
            WidgetCenter.shared.reloadTimelines(ofKind: "PlatesMacroWidget")
            #endif
        }
        
        Function("setWorkoutData") { (data: [String: Any]) -> Void in
            guard let sharedDefaults = UserDefaults(suiteName: self.appGroupId) else {
                return
            }
            
            if let workoutsToday = data["workoutsToday"] as? Int {
                sharedDefaults.set(workoutsToday, forKey: "workoutsToday")
            }
            if let totalWorkouts = data["totalWorkouts"] as? Int {
                sharedDefaults.set(totalWorkouts, forKey: "totalWorkouts")
            }
            if let totalHours = data["totalHours"] as? Double {
                sharedDefaults.set(totalHours, forKey: "totalHours")
            }
            if let thisWeekHours = data["thisWeekHours"] as? Double {
                sharedDefaults.set(thisWeekHours, forKey: "thisWeekHours")
            }
            
            sharedDefaults.synchronize()
            
            // Reload widget timeline
            #if canImport(WidgetKit)
            WidgetCenter.shared.reloadTimelines(ofKind: "PlatesWorkoutWidget")
            #endif
        }
    }
}
```

#### Option B: Manual Native Bridge

If you prefer not to use Expo modules, you can create a native bridge manually following React Native's native module documentation.

### 4. Update Widget Data Service

Once the native module is created, update `src/services/widgetDataService.js` to use it:

```javascript
import * as ExpoWidgetData from 'expo-widget-data';

// In updateMacroData:
await ExpoWidgetData.setMacroData({
  todayCalories: macroData.calories,
  todayProtein: macroData.protein,
  // ... etc
});
```

### 5. Build the App

After setting up the native module:

1. Run prebuild to generate native code:
```bash
npx expo prebuild --clean
```

2. Open in Xcode:
```bash
open ios/plates.xcworkspace
```

3. In Xcode:
   - Select your app target
   - Go to "Signing & Capabilities"
   - Add "App Groups" capability
   - Add `group.com.digaifounder.plates`
   - Do the same for the widget extension targets

4. Build and run:
```bash
npx expo run:ios
```

## Widget Features

### PlatesMacroWidget
- Shows today's calories, protein, carbs, and fat
- Displays progress bars for each macro
- Available in small, medium, and large sizes

### PlatesWorkoutWidget
- Shows workouts today, total workouts, and hours
- Displays workout statistics
- Available in small, medium, and large sizes

## Testing Widgets

1. Run the app on a physical device (widgets don't work in simulator for all features)
2. Add widgets to your home screen:
   - Long press on home screen
   - Tap the "+" button
   - Search for "Plates"
   - Select the widget size you want

## Troubleshooting

### Widget not showing data
- Make sure app groups are configured in both app and widget targets
- Check that the app group ID matches exactly
- Verify data is being saved to UserDefaults

### Widget not updating
- Widgets update on a schedule (hourly by default)
- You can manually reload by removing and re-adding the widget
- Check that `WidgetCenter.shared.reloadTimelines()` is being called

### Build errors
- Make sure `@bacons/apple-targets` is installed
- Run `npx expo prebuild --clean` to regenerate native files
- Check that all Swift files are included in the widget target

## Next Steps

1. Customize widget appearance in `targets/widget/PlatesMacroWidget.swift` and `PlatesWorkoutWidget.swift`
2. Add more widget types (e.g., weekly progress, meal suggestions)
3. Implement interactive widgets (iOS 17+)
4. Add widget deep linking to open specific screens in the app

