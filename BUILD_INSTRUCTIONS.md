# Build Instructions for RevenueCat Integration

## Current Status
✅ RevenueCat code is fully integrated
✅ Package added to package.json
✅ Error handling in place
⚠️ Need to build app to compile native module

## Option 1: Use npx to Run EAS (No Global Install Needed)

Since global npm install has permission issues, use npx:

```bash
# Build iOS development build
npx eas-cli build --platform ios --profile development

# Or for preview build (simulator)
npx eas-cli build --platform ios --profile preview
```

## Option 2: Fix CocoaPods and Build Locally

### Step 1: Update CocoaPods
Run in your terminal:
```bash
sudo gem update cocoapods
sudo gem update xcodeproj
```

Or install via Homebrew:
```bash
brew install cocoapods
```

### Step 2: Install npm packages
```bash
npm install
```

### Step 3: Build iOS app
```bash
npx expo run:ios
```

## Option 3: Install EAS CLI Globally (If Permissions Allow)

If you can fix npm permissions:
```bash
# Try with sudo (if needed)
sudo npm install -g eas-cli

# Or install via Homebrew
brew install eas-cli

# Then run
eas build --platform ios --profile development
```

## After Building

Once the app is built with the native module:

1. **RevenueCat will initialize** - You'll see:
   - ✅ RevenueCat configured for iOS at app startup
   - ✅ react-native-purchases loaded successfully

2. **Packages will load** - Subscription screen will show:
   - Available packages from RevenueCat
   - Dynamic pricing
   - Free trial information

3. **Subscriptions will work** - Users can:
   - Purchase subscriptions
   - Restore purchases
   - See subscription status

## Troubleshooting

### If CocoaPods still fails:
- Try: `sudo gem install xcodeproj -v 1.25.0`
- Or use EAS Build (cloud) instead of local build

### If EAS CLI not found:
- Use `npx eas-cli` instead of `eas`
- Or install locally: `npm install eas-cli` (in project)

### If RevenueCat still shows "not available":
- Make sure you ran `npm install` after adding the package
- Rebuild the app (native modules need compilation)
- Check that you're not using Expo Go (needs dev build)


