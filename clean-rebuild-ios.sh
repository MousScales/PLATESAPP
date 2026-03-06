#!/bin/bash

# Clean rebuild script for iOS after removing react-native-health plugin

set -e

echo "🧹 Cleaning iOS build artifacts..."

# Navigate to project root
cd "$(dirname "$0")"

# Clean iOS build folder
echo "1️⃣ Removing iOS build folder..."
rm -rf ios/build

# Clean Pods
echo "2️⃣ Removing Pods..."
rm -rf ios/Pods
rm -f ios/Podfile.lock

# Clean derived data (optional but recommended)
echo "3️⃣ Cleaning Xcode derived data..."
rm -rf ~/Library/Developer/Xcode/DerivedData/Plates-*

# Clean node_modules/.cache
echo "4️⃣ Cleaning Expo cache..."
rm -rf node_modules/.cache

# Regenerate iOS project
echo "5️⃣ Regenerating iOS project with Expo prebuild..."
npx expo prebuild --clean --platform ios

# Install pods
echo "6️⃣ Installing CocoaPods dependencies..."
cd ios
pod install
cd ..

echo ""
echo "✅ Clean rebuild complete!"
echo ""
echo "Next steps:"
echo "1. Open Xcode and clean build folder: Product > Clean Build Folder (Shift+Cmd+K)"
echo "2. Build: npx expo run:ios"
echo ""

