# Fix PhaseScriptExecution Error

This error occurs when a build script fails. Common causes and fixes:

## Quick Fixes

### 1. Check Node.js Path

The script needs to find Node.js. Create/update `.xcode.env`:

```bash
cd ios
echo 'export NODE_BINARY=$(command -v node)' > .xcode.env
cat .xcode.env
```

Should show: `export NODE_BINARY=/usr/local/bin/node` (or wherever node is)

### 2. Verify Node is Installed

```bash
which node
node --version
```

If not found, install Node.js or add it to PATH.

### 3. Check Podfile.lock Sync

```bash
cd ios
pod install
```

This ensures Podfile.lock is in sync.

### 4. Clean Build Folder

In Xcode:
- Product → Clean Build Folder (Shift+Cmd+K)
- Close Xcode
- Delete derived data: `rm -rf ~/Library/Developer/Xcode/DerivedData`
- Reopen Xcode and rebuild

### 5. Check Build Logs

In Xcode:
1. Open the Issue Navigator (Cmd+5)
2. Click on the error
3. Expand "PhaseScriptExecution" to see which script failed
4. Check the error message

### 6. Common Script Issues

**If it's the React Native bundle script:**
- Make sure `node_modules` exists: `npm install`
- Check `.xcode.env` exists and has correct Node path

**If it's the CocoaPods script:**
- Run `pod install` again
- Check Podfile.lock exists

**If it's the Expo configure script:**
- Make sure Expo CLI is installed: `npm install -g @expo/cli`
- Or use npx: The script should use npx automatically

### 7. Full Clean Rebuild

```bash
cd ios
rm -rf build Pods Podfile.lock
cd ..
rm -rf node_modules
npm install
cd ios
pod install
cd ..
npx expo run:ios
```

## Check Which Script Failed

The error message should tell you which script. Common ones:
- `[CP] Check Pods Manifest.lock` - Run `pod install`
- `Start Packager` or `Bundle React Native` - Check Node.js path
- `[CP] Copy Pods Resources` - Pod installation issue
- `expo-configure-project.sh` - Expo configuration issue

## If Still Failing

Share the full error message from Xcode's Issue Navigator so we can identify the exact script and fix it.

