# Metro Bundler Cache Issue Fix

The workout images are not loading because Metro bundler needs to be restarted with cache cleared.

## Solution:

1. Stop the current Metro bundler (Ctrl+C in the terminal running `expo start`)

2. Clear Metro cache and restart:
   ```bash
   npx expo start --clear
   ```

   OR

   ```bash
   npm start -- --reset-cache
   ```

3. If that doesn't work, try:
   ```bash
   rm -rf node_modules/.cache
   npx expo start --clear
   ```

The images are correctly placed in `assets/workouts/` and the require paths in `src/utils/workoutImageMap.js` are correct. Metro just needs to rebuild its asset map.


