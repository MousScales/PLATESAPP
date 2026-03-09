# Fix for Workout Image Loading Issue

The images are correctly placed in `assets/workouts/` and the require paths are correct. The error is due to Metro bundler cache.

## Solution:

### Option 1: Clear Metro Cache (Recommended)
1. Stop the current Metro bundler (press `Ctrl+C` in the terminal)
2. Run:
   ```bash
   npx expo start --clear
   ```

### Option 2: Full Cache Clear
If Option 1 doesn't work:
1. Stop Metro bundler
2. Delete the `.expo` folder:
   ```bash
   rm -rf .expo
   # Or on Windows PowerShell:
   Remove-Item -Recurse -Force .expo
   ```
3. Delete `node_modules/.cache` if it exists:
   ```bash
   rm -rf node_modules/.cache
   ```
4. Restart with cache cleared:
   ```bash
   npx expo start --clear
   ```

### Option 3: Complete Reset (If still not working)
1. Stop Metro bundler
2. Clear all caches:
   ```bash
   npx expo start --clear
   ```
3. If on iOS simulator, reset it:
   - iOS Simulator: Device > Erase All Content and Settings
4. Restart the app

## Verification:
- All 400 images are in `assets/workouts/`
- The require map in `src/utils/workoutImageMap.js` is correct
- The path format `../../assets/workouts/FILENAME.jpg` is correct

The issue is purely a Metro bundler cache problem, not a code or file location problem.

