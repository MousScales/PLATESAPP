import React, { useEffect } from 'react';
import { Platform, Linking, AppState } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { ThemeProvider } from './src/context/ThemeContext';
import { FirebaseProvider } from './src/context/FirebaseContext';
import { WorkoutProvider } from './src/context/WorkoutContext';
import { SubscriptionProvider } from './src/context/SubscriptionContext';
import { WeightUnitProvider } from './src/context/WeightUnitContext';
import AuthWrapper from './src/components/AuthWrapper';

// Try to import react-native-purchases with error handling
let Purchases = null;
let LOG_LEVEL = null;

try {
  const purchasesModule = require('react-native-purchases');
  Purchases = purchasesModule.default || purchasesModule;
  LOG_LEVEL = purchasesModule.LOG_LEVEL;
  console.log('✅ react-native-purchases loaded in App.js');
} catch (error) {
  console.warn('⚠️ react-native-purchases not available in App.js:', error.message);
  console.warn('⚠️ RevenueCat requires a development build. Run: npx expo run:ios or npx expo run:android');
}

export default function App() {
  useEffect(() => {
    // Initialize RevenueCat SDK at app startup (only if available)
    if (Purchases && LOG_LEVEL) {
      try {
        Purchases.setLogLevel(LOG_LEVEL.VERBOSE);

        // Platform-specific API keys
        const iosApiKey = 'appl_CWCQVdjjAjMntriWIEMfkkIEYzX';
        const androidApiKey = 'test_xImyNqjRIttyUcefhBnqwdXeSgu'; // Update when you have Android key

        if (Platform.OS === 'ios') {
          Purchases.configure({ apiKey: iosApiKey });
          console.log('✅ RevenueCat configured for iOS at app startup');
        } else if (Platform.OS === 'android') {
          Purchases.configure({ apiKey: androidApiKey });
          console.log('✅ RevenueCat configured for Android at app startup');
        }
      } catch (error) {
        console.error('❌ Error configuring RevenueCat in App.js:', error);
      }
    } else {
      console.warn('⚠️ RevenueCat SDK not available - install react-native-purchases and rebuild');
    }

    // Handle iOS Quick Action (Haptic Touch shortcut)
    if (Platform.OS === 'ios') {
      const handleAppStateChange = (nextAppState) => {
        if (nextAppState === 'active') {
          // Check if app was opened via Quick Action
          // This will be handled by native code, but we can also check for URL
          Linking.getInitialURL().then((url) => {
            if (url && url.includes('feedback')) {
              // Open feedback form
              Linking.openURL('https://forms.gle/iGA37hNtovgVTVQN9');
            }
          });
        }
      };

      const subscription = AppState.addEventListener('change', handleAppStateChange);

      // Also check initial URL
      Linking.getInitialURL().then((url) => {
        if (url && url.includes('feedback')) {
          Linking.openURL('https://forms.gle/iGA37hNtovgVTVQN9');
        }
      });

      return () => {
        subscription?.remove();
      };
    }
  }, []);

  return (
    <FirebaseProvider>
      <ThemeProvider>
        <WorkoutProvider>
          <SubscriptionProvider>
            <WeightUnitProvider>
              <AuthWrapper />
              <StatusBar style="light" />
            </WeightUnitProvider>
          </SubscriptionProvider>
        </WorkoutProvider>
      </ThemeProvider>
    </FirebaseProvider>
  );
}
