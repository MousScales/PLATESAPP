// Health Service for Apple HealthKit integration
// This service reads step data from Apple Health

import { Platform, NativeModules, TurboModuleRegistry } from 'react-native';
import Constants from 'expo-constants';

// Debug: Log all available info on module load
// IMPORTANT: Check NativeModules after a delay to ensure React Native bridge is initialized
if (__DEV__) {
  // Immediate check
  console.log('🔍 HealthService Debug Info (Immediate):');
  console.log('Platform.OS:', Platform.OS);
  console.log('Expo Constants.executionEnvironment:', Constants.executionEnvironment);
  console.log('Expo Constants.appOwnership:', Constants.appOwnership);
  
  // Check NativeModules using require to avoid timing issues
  try {
    const RN = require('react-native');
    const modules = Object.keys(RN.NativeModules || {});
    console.log('NativeModules (via require):', modules.length, 'modules');
    console.log('First 10 modules:', modules.slice(0, 10));
    console.log('Has AppleHealthKit:', !!RN.NativeModules?.AppleHealthKit);
    console.log('Has RNAppleHealthKit:', !!RN.NativeModules?.RNAppleHealthKit);
  } catch (e) {
    console.error('Error checking NativeModules:', e);
  }
  
  // Delayed check after React Native bridge initializes
  setTimeout(() => {
    console.log('🔍 HealthService Debug Info (Delayed 1s):');
    const allModules = Object.keys(NativeModules || {});
    console.log('NativeModules keys (delayed):', allModules.length);
    console.log('First 10 modules:', allModules.slice(0, 10));
    console.log('NativeModules.AppleHealthKit:', !!NativeModules?.AppleHealthKit);
    console.log('NativeModules.RNAppleHealthKit:', !!NativeModules?.RNAppleHealthKit);
    
    if (allModules.length === 0) {
      console.error('❌ CRITICAL: NativeModules is STILL empty after delay!');
      console.error('');
      console.error('This means NO native modules are loading, not just HealthKit.');
      console.error('This suggests you might be:');
      console.error('1. Running in Expo Go (which doesn\'t support custom native modules)');
      console.error('2. Using an old build that was created before adding react-native-health');
      console.error('3. The React Native bridge isn\'t initializing properly');
      console.error('');
      console.error('SOLUTION:');
      console.error('1. Make sure you see "Development build" when running: npx expo start --dev-client');
      console.error('2. If you see "Expo Go", you need to rebuild: npx expo run:ios');
      console.error('3. Clean everything: cd ios && rm -rf build Pods Podfile.lock && cd ..');
      console.error('4. Rebuild: npx expo prebuild --clean && cd ios && pod install && cd .. && npx expo run:ios');
      console.error('');
      console.error('See VERIFY_HEALTHKIT.md for detailed troubleshooting steps.');
    } else {
      console.log('✅ NativeModules populated with', allModules.length, 'modules');
      if (!NativeModules?.AppleHealthKit && !NativeModules?.RNAppleHealthKit) {
        console.warn('⚠️ HealthKit module not found in NativeModules');
        console.warn('Available modules:', allModules);
        console.warn('The module might not be linked. Check Xcode Build Phases.');
      }
    }
  }, 1000);
  
  // Check if we're in Expo Go
  if (Constants.executionEnvironment === 'storeClient' || Constants.appOwnership === 'expo') {
    console.error('⚠️ WARNING: You appear to be running in Expo Go!');
    console.error('Expo Go does NOT support custom native modules like react-native-health.');
    console.error('You MUST use a development build created with: npx expo run:ios');
  }
  
  // Try to require the module directly
  try {
    const healthModule = require('react-native-health');
    console.log('react-native-health module:', healthModule);
    console.log('react-native-health.default:', healthModule.default);
    console.log('react-native-health keys:', Object.keys(healthModule || {}));
  } catch (e) {
    console.log('Could not require react-native-health:', e.message);
  }
}

class HealthService {
  constructor() {
    this.isAvailable = Platform.OS === 'ios';
    this.healthKit = null;
    this.isInitialized = false;
  }

  /**
   * Initialize HealthKit
   * @returns {Promise<boolean>} True if initialized successfully
   */
  async initialize() {
    if (!this.isAvailable) {
      console.log('HealthKit is only available on iOS');
      return false;
    }

    // Wait a bit for React Native bridge to initialize (especially with New Architecture)
    // Try multiple times with delays
    let attempts = 0;
    const maxAttempts = 5;
    let nativeModulesKeys = NativeModules ? Object.keys(NativeModules) : [];
    
    while (nativeModulesKeys.length === 0 && attempts < maxAttempts) {
      attempts++;
      console.log(`⏳ Waiting for NativeModules to populate... (attempt ${attempts}/${maxAttempts})`);
      await new Promise(resolve => setTimeout(resolve, 500));
      nativeModulesKeys = NativeModules ? Object.keys(NativeModules) : [];
    }

    // Check if NativeModules is available at all
    if (!NativeModules || nativeModulesKeys.length === 0) {
      console.error('❌ CRITICAL: NativeModules is STILL empty after waiting!');
      console.error('NativeModules object:', NativeModules);
      console.error('NativeModules type:', typeof NativeModules);
      console.error('Constants.executionEnvironment:', Constants?.executionEnvironment);
      console.error('Constants.appOwnership:', Constants?.appOwnership);
      console.error('');
      console.error('This means:');
      console.error('1. React Native bridge is not initializing properly');
      console.error('2. The build might be corrupted or incomplete');
      console.error('3. You might be running an old build that was built before adding react-native-health');
      console.error('');
      console.error('SOLUTION:');
      console.error('1. Stop the app completely (kill it)');
      console.error('2. Clean Xcode build: Product > Clean Build Folder (Cmd+Shift+K)');
      console.error('3. Delete derived data: rm -rf ~/Library/Developer/Xcode/DerivedData');
      console.error('4. Clean iOS folder: cd ios && rm -rf build Pods Podfile.lock && cd ..');
      console.error('5. Rebuild: npx expo prebuild --clean && cd ios && pod install && cd .. && npx expo run:ios');
      console.error('6. Make sure you see "Development build" when running: npx expo start --dev-client');
      return false;
    }
    
    console.log('✅ NativeModules found with', nativeModulesKeys.length, 'modules');
    console.log('Available modules:', nativeModulesKeys.slice(0, 10)); // Show first 10

    try {
      // Try multiple ways to import react-native-health
      let AppleHealthKit;
      
      // First check NativeModules directly
      const availableModules = Object.keys(NativeModules);
      console.log('Available NativeModules:', availableModules);
      
      // Try TurboModuleRegistry if New Architecture is enabled
      let turboModule = null;
      if (TurboModuleRegistry) {
        try {
          turboModule = TurboModuleRegistry.get('AppleHealthKit') || 
                       TurboModuleRegistry.get('RNAppleHealthKit') ||
                       TurboModuleRegistry.get('RNHealth');
          if (turboModule) {
            console.log('Found HealthKit in TurboModuleRegistry');
            AppleHealthKit = turboModule;
          }
        } catch (e) {
          console.log('TurboModuleRegistry check failed:', e.message);
        }
      }
      
      // Try different possible module names in NativeModules
      if (!AppleHealthKit && NativeModules.AppleHealthKit) {
        console.log('Found AppleHealthKit in NativeModules');
        AppleHealthKit = NativeModules.AppleHealthKit;
      } else if (!AppleHealthKit && NativeModules.RNAppleHealthKit) {
        console.log('Found RNAppleHealthKit in NativeModules');
        AppleHealthKit = NativeModules.RNAppleHealthKit;
      } else if (!AppleHealthKit && NativeModules.RNHealth) {
        console.log('Found RNHealth in NativeModules');
        AppleHealthKit = NativeModules.RNHealth;
      } else if (!AppleHealthKit) {
        // Try require - the module expects NativeModules.AppleHealthKit
        try {
          // Try the module's own export first
          const healthModule = require('react-native-health');
          console.log('react-native-health module loaded:', healthModule);
          console.log('Module keys:', Object.keys(healthModule || {}));
          
          // The module's index.js does: const { AppleHealthKit } = require('react-native').NativeModules
          // Since NativeModules is empty, the module's internal require will fail
          // But we can try to use the HealthKit export directly if it exists
          if (healthModule && healthModule.HealthKit) {
            console.log('Found HealthKit export in module');
            // The HealthKit export wraps AppleHealthKit, but since NativeModules is empty,
            // the underlying methods won't work. However, we can try to access it.
            AppleHealthKit = healthModule.HealthKit;
            console.log('Using HealthKit export (may not work if NativeModules is empty)');
          } else {
            console.error('❌ react-native-health module loaded but cannot access AppleHealthKit');
            console.error('NativeModules is empty, so the module cannot access AppleHealthKit');
            console.error('');
            console.error('TROUBLESHOOTING:');
            console.error('1. Open Xcode: open ios/Plates.xcworkspace');
            console.error('2. Select Plates target > Build Phases > Link Binary With Libraries');
            console.error('3. Verify libRNAppleHealthKit.a or RNAppleHealthKit.framework is listed');
            console.error('4. If missing, add it manually');
            console.error('5. Clean build: Product > Clean Build Folder, then rebuild');
            return false;
          }
        } catch (e2) {
          console.error('❌ Could not require react-native-health:', e2.message);
          console.error('Available modules:', availableModules);
          return false;
        }
      }
      
      if (!AppleHealthKit) {
        console.error('❌ HealthKit module is null');
        console.error('Available NativeModules:', availableModules);
        return false;
      }
      
      const permissions = {
        read: ['StepCount', 'DistanceWalkingRunning'],
        write: [],
      };

      return new Promise((resolve) => {
        if (!AppleHealthKit.initHealthKit) {
          console.log('initHealthKit method not found. Available methods:', Object.keys(AppleHealthKit));
          console.log('NativeModules.AppleHealthKit:', NativeModules.AppleHealthKit);
          resolve(false);
          return;
        }

        AppleHealthKit.initHealthKit(permissions, (error) => {
          if (error) {
            console.log('Error initializing HealthKit:', error);
            this.isInitialized = false;
            resolve(false);
            return;
          }
          
          this.healthKit = AppleHealthKit;
          this.isInitialized = true;
          console.log('HealthKit initialized successfully');
          resolve(true);
        });
      });
    } catch (error) {
      console.error('Error loading HealthKit module:', error);
      console.log('Error details:', error.message, error.stack);
      return false;
    }
  }

  /**
   * Request HealthKit permissions
   * @returns {Promise<boolean>} True if permissions granted
   */
  async requestPermissions() {
    if (!this.isAvailable) {
      return false;
    }

    if (!this.isInitialized) {
      const initialized = await this.initialize();
      if (!initialized) {
        return false;
      }
    }

    // Permissions are requested during initialization
    return this.isInitialized;
  }

  /**
   * Get today's step count
   * @returns {Promise<number>} Step count for today
   */
  async getTodaySteps() {
    if (!this.isAvailable || !this.isInitialized || !this.healthKit) {
      return 0;
    }

    return new Promise((resolve) => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const options = {
        startDate: today.toISOString(),
        endDate: new Date().toISOString(),
      };

      this.healthKit.getStepCount(options, (error, results) => {
        if (error) {
          console.error('Error getting step count:', error);
          resolve(0);
          return;
        }

        const steps = results?.value || 0;
        resolve(Math.round(steps));
      });
    });
  }

  /**
   * Get step count for a specific date range
   * @param {Date} startDate - Start date
   * @param {Date} endDate - End date
   * @returns {Promise<number>} Step count for the date range
   */
  async getStepsForDateRange(startDate, endDate) {
    if (!this.isAvailable || !this.isInitialized || !this.healthKit) {
      return 0;
    }

    return new Promise((resolve) => {
      const options = {
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      };

      this.healthKit.getStepCount(options, (error, results) => {
        if (error) {
          console.error('Error getting step count for date range:', error);
          resolve(0);
          return;
        }

        const steps = results?.value || 0;
        resolve(Math.round(steps));
      });
    });
  }

  /**
   * Get distance walked/running for today
   * @returns {Promise<number>} Distance in meters
   */
  async getTodayDistance() {
    if (!this.isAvailable || !this.isInitialized || !this.healthKit) {
      return 0;
    }

    return new Promise((resolve) => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const options = {
        startDate: today.toISOString(),
        endDate: new Date().toISOString(),
        unit: 'meter',
      };

      this.healthKit.getDistanceWalkingRunning(options, (error, results) => {
        if (error) {
          console.error('Error getting distance:', error);
          resolve(0);
          return;
        }

        const distance = results?.value || 0;
        resolve(Math.round(distance));
      });
    });
  }

  /**
   * Check if HealthKit is available and authorized
   * @returns {Promise<boolean>} True if available and authorized
   */
  async isAuthorized() {
    if (!this.isAvailable) {
      return false;
    }

    // If already initialized, return true
    if (this.isInitialized && this.healthKit) {
      return true;
    }

    // Try to initialize (this will request permissions if needed)
    // But don't force it - just check if it's ready
    return false;
  }

  /**
   * Get current initialization status (synchronous)
   * @returns {boolean} True if initialized
   */
  getInitializationStatus() {
    return this.isInitialized && this.healthKit !== null;
  }
}

export default new HealthService();

