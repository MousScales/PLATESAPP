# Fix "Build service could not create build operation" Error

This error means Xcode's build system is stuck or locked. Here's how to fix it:

## Quick Fixes (Try in Order)

### 1. Quit Xcode Completely

- Press Cmd+Q to quit Xcode (don't just close the window)
- Wait a few seconds
- Reopen Xcode

### 2. Clean Derived Data

```bash
rm -rf ~/Library/Developer/Xcode/DerivedData
```

Then reopen Xcode.

### 3. Kill Xcode Processes

```bash
killall Xcode
killall com.apple.CoreSimulator.CoreSimulatorService
```

Wait a few seconds, then reopen Xcode.

### 4. Clean Build Folder in Xcode

1. Open Xcode
2. Product → Clean Build Folder (Shift+Cmd+K)
3. Wait for it to complete
4. Try building again

### 5. Restart Build System

1. In Xcode, go to: **Product** → **Clean Build Folder** (Shift+Cmd+K)
2. Then: **File** → **Close Workspace**
3. Quit Xcode completely (Cmd+Q)
4. Reopen the workspace

### 6. Full Clean

```bash
# Kill all Xcode processes
killall Xcode
killall com.apple.CoreSimulator.CoreSimulatorService

# Clean derived data
rm -rf ~/Library/Developer/Xcode/DerivedData

# Clean iOS build folder
cd ios
rm -rf build
cd ..

# Wait a few seconds
sleep 3

# Reopen Xcode
open ios/Plates.xcworkspace
```

### 7. If Still Failing - Restart Mac

Sometimes the build service gets completely stuck and needs a system restart.

## Prevention

- Don't run multiple builds at once
- Wait for builds to complete before starting new ones
- Close Xcode properly (Cmd+Q) instead of force quitting

## Alternative: Build from Command Line

If Xcode is still stuck, try building from terminal:

```bash
cd ios
xcodebuild -workspace Plates.xcworkspace -scheme Plates -configuration Debug
```

Or use Expo:

```bash
npx expo run:ios
```

