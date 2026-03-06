# Fix CocoaPods Xcode Compatibility Issue

## Problem
CocoaPods 1.16.2 doesn't support Xcode project version 70 (from Xcode 26.2).

## Solution

### Option 1: Update CocoaPods (Recommended)
Run these commands in your terminal:

```bash
# Update CocoaPods
sudo gem update cocoapods

# Update xcodeproj gem
sudo gem update xcodeproj

# Then try building again
npx expo run:ios
```

### Option 2: Use Bundler (Alternative)
If you have bundler installed:

```bash
# Create Gemfile if it doesn't exist
bundle init

# Add to Gemfile
echo "gem 'cocoapods', '~> 1.16'" >> Gemfile
echo "gem 'xcodeproj', '~> 1.25'" >> Gemfile

# Install
bundle install

# Use bundler to run pod install
bundle exec pod install --project-directory=ios
```

### Option 3: Install Latest CocoaPods via Homebrew
```bash
brew install cocoapods
```

### Option 4: Use EAS Build (Cloud Build)
If local builds continue to have issues, use EAS Build:

```bash
# Install EAS CLI if not already installed
npm install -g eas-cli

# Configure EAS
eas build:configure

# Build for iOS
eas build --platform ios --profile development
```

## After Fixing CocoaPods

Once CocoaPods is updated, you can build the app:

```bash
# Install npm packages (including react-native-purchases)
npm install

# Build iOS app
npx expo run:ios
```

## Verify Installation

After building, RevenueCat should work. You should see in logs:
- ✅ RevenueCat configured for iOS at app startup
- ✅ react-native-purchases loaded successfully
- ✅ Available packages: [number]

Instead of:
- ⚠️ RevenueCat SDK not available


