# Widget Implementation Summary

## What Was Added

### 1. Package Dependencies
- Added `@bacons/apple-targets` to `package.json`
- Added plugin to `app.json`

### 2. Widget Configuration
- Created `targets/widget/expo-target.config.js` - Widget configuration
- Set up app group: `group.com.digaifounder.plates`
- Configured widget colors and icon

### 3. Widget Swift Files
- `targets/widget/index.swift` - Widget bundle entry point
- `targets/widget/PlatesMacroWidget.swift` - Macro tracking widget
- `targets/widget/PlatesWorkoutWidget.swift` - Workout statistics widget

### 4. Widget Data Service
- Created `src/services/widgetDataService.js` - Service to sync app data to widgets
- Integrated into `HomeScreen.js` to update macros when foods are loaded
- Integrated into `workoutTrackingService.js` to update workout stats

### 5. App Configuration
- Added app group entitlement to `app.json`
- Added `@bacons/apple-targets` plugin to `app.json`

## Widget Features

### PlatesMacroWidget
Displays:
- Today's calories with progress bar
- Protein, carbs, and fat with individual progress bars
- Goals vs. actual values
- Available in 3 sizes: Small, Medium, Large

### PlatesWorkoutWidget
Displays:
- Workouts completed today
- Total workouts
- Hours worked out this week
- Total workout hours
- Available in 3 sizes: Small, Medium, Large

## Files Created/Modified

### New Files:
1. `targets/widget/expo-target.config.js`
2. `targets/widget/index.swift`
3. `targets/widget/PlatesMacroWidget.swift`
4. `targets/widget/PlatesWorkoutWidget.swift`
5. `src/services/widgetDataService.js`
6. `WIDGET_SETUP.md`
7. `WIDGET_IMPLEMENTATION_SUMMARY.md`

### Modified Files:
1. `package.json` - Added `@bacons/apple-targets` dependency
2. `app.json` - Added plugin and app group entitlement
3. `src/screens/HomeScreen.js` - Added widget data sync
4. `src/services/workoutTrackingService.js` - Added widget data sync

## Next Steps

1. **Install the package:**
   ```bash
   npm install
   ```

2. **Create native module** (see `WIDGET_SETUP.md` for details):
   - Create Expo module or native bridge to access UserDefaults with app groups
   - This is required for widgets to access shared data

3. **Run prebuild:**
   ```bash
   npx expo prebuild --clean
   ```

4. **Configure in Xcode:**
   - Add App Groups capability to app target
   - Add App Groups capability to widget extension targets
   - Ensure bundle identifiers match

5. **Build and test:**
   ```bash
   npx expo run:ios
   ```

## Important Notes

- Widgets require iOS 14.0+
- App groups must be configured in both app and widget targets
- Native module is required to write to UserDefaults with app groups
- Widgets update on a schedule (hourly by default)
- Test on a physical device for best results

## Data Flow

1. User logs food → `HomeScreen.js` calculates today's macros → `WidgetDataService.updateMacroData()` → Native module → UserDefaults (app group) → Widget reads data
2. User completes workout → `WorkoutTrackingService` saves session → `WidgetDataService.updateWorkoutData()` → Native module → UserDefaults (app group) → Widget reads data

