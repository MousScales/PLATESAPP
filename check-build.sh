#!/bin/bash

echo "🔍 Checking React Native Build Configuration..."
echo ""

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
  echo "❌ Error: Run this script from the project root"
  exit 1
fi

echo "1. Checking React Native version..."
grep '"react-native"' package.json

echo ""
echo "2. Checking if react-native-health is installed..."
if grep -q "react-native-health" package.json; then
  echo "✅ react-native-health found in package.json"
else
  echo "❌ react-native-health NOT found in package.json"
fi

echo ""
echo "3. Checking node_modules..."
if [ -d "node_modules/react-native-health" ]; then
  echo "✅ react-native-health exists in node_modules"
else
  echo "❌ react-native-health NOT in node_modules - run: npm install"
fi

echo ""
echo "4. Checking app.json configuration..."
if grep -q '"newArchEnabled": true' app.json; then
  echo "✅ New Architecture is enabled"
else
  echo "⚠️  New Architecture might not be enabled"
fi

if grep -q "NSHealthShareUsageDescription" app.json; then
  echo "✅ HealthKit permissions found in app.json"
else
  echo "❌ HealthKit permissions NOT found in app.json"
fi

echo ""
echo "5. Checking iOS Podfile..."
if [ -f "ios/Podfile" ]; then
  echo "✅ Podfile exists"
  if grep -q "RCT_NEW_ARCH_ENABLED" ios/Podfile; then
    echo "✅ RCT_NEW_ARCH_ENABLED found in Podfile"
  fi
else
  echo "❌ Podfile NOT found - run: npx expo prebuild"
fi

echo ""
echo "6. Checking Podfile.lock..."
if [ -f "ios/Podfile.lock" ]; then
  echo "✅ Podfile.lock exists"
  if grep -qi "RNAppleHealthKit\|health" ios/Podfile.lock; then
    echo "✅ HealthKit pod found in Podfile.lock"
    grep -i "RNAppleHealthKit\|health" ios/Podfile.lock | head -3
  else
    echo "❌ HealthKit pod NOT found in Podfile.lock"
    echo "   Run: cd ios && pod install"
  fi
else
  echo "❌ Podfile.lock NOT found - run: cd ios && pod install"
fi

echo ""
echo "7. Checking Xcode project..."
if [ -f "ios/Plates.xcodeproj/project.pbxproj" ]; then
  echo "✅ Xcode project exists"
  if grep -qi "RNAppleHealthKit\|AppleHealthKit" ios/Plates.xcodeproj/project.pbxproj; then
    echo "✅ HealthKit found in Xcode project"
  else
    echo "⚠️  HealthKit NOT found in Xcode project (might need manual linking)"
  fi
else
  echo "❌ Xcode project NOT found - run: npx expo prebuild"
fi

echo ""
echo "8. Checking for build artifacts..."
if [ -d "ios/build" ]; then
  echo "✅ Build directory exists"
else
  echo "⚠️  Build directory doesn't exist (normal if not built yet)"
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "SUMMARY:"
echo ""
echo "If you see ❌ errors above, fix them first."
echo ""
echo "Next steps:"
echo "1. If pods are missing: cd ios && pod install"
echo "2. Clean build: cd ios && rm -rf build Pods Podfile.lock && pod install"
echo "3. Rebuild: npx expo run:ios"
echo "4. Make sure you see 'Development build' when running: npx expo start --dev-client"
echo ""

