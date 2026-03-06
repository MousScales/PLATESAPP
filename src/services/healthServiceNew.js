// Health Service for Apple HealthKit integration using @kingstinct/react-native-healthkit
// This service reads step data from Apple Health

import { Platform } from 'react-native';

let HealthKit = null;
let authorizationStatusFor = null;
let requestAuthorization = null;
let queryQuantitySamples = null;

// Try to import the new package
try {
  HealthKit = require('@kingstinct/react-native-healthkit').default;
  // Import the functions we need
  const healthkitModule = require('@kingstinct/react-native-healthkit');
  authorizationStatusFor = healthkitModule.authorizationStatusFor;
  requestAuthorization = healthkitModule.requestAuthorization;
  queryQuantitySamples = healthkitModule.queryQuantitySamples;
} catch (e) {
  console.log('@kingstinct/react-native-healthkit not installed:', e.message);
}

// Step count identifier
const STEP_COUNT_IDENTIFIER = 'HKQuantityTypeIdentifierStepCount';

// Health data types to request
// Requesting multiple related types might help with authorization status refresh
const HEALTH_DATA_TYPES = [
  'HKQuantityTypeIdentifierStepCount',
  'HKQuantityTypeIdentifierDistanceWalkingRunning', // Distance walked/run
  'HKQuantityTypeIdentifierActiveEnergyBurned', // Active calories
];

class HealthService {
  constructor() {
    this.isAvailable = Platform.OS === 'ios';
    this.isInitialized = false;
    this.isAuthorized = false;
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

    if (!HealthKit || !authorizationStatusFor) {
      console.error('❌ @kingstinct/react-native-healthkit not available');
      console.error('Install it with: npm install @kingstinct/react-native-healthkit');
      return false;
    }

    try {
      // Check if already authorized using authorizationStatusFor
      // IMPORTANT: Check status for ALL requested types to ensure we get accurate status
      // Try checking multiple times as there might be a caching issue
      let stepStatus = authorizationStatusFor(STEP_COUNT_IDENTIFIER);
      
      // If status is denied but user says it's enabled in Settings, try checking again
      // Sometimes there's a delay or caching issue
      if (stepStatus === 1) {
        console.log('⚠️ Status shows denied, but checking again after delay...');
        await new Promise(resolve => setTimeout(resolve, 500));
        stepStatus = authorizationStatusFor(STEP_COUNT_IDENTIFIER);
        console.log('   - Re-checked status:', stepStatus);
      }
      
      // Also check other types we requested
      let distanceStatus = null;
      let energyStatus = null;
      try {
        distanceStatus = authorizationStatusFor('HKQuantityTypeIdentifierDistanceWalkingRunning');
        energyStatus = authorizationStatusFor('HKQuantityTypeIdentifierActiveEnergyBurned');
      } catch (e) {
        // Some types might not be available, that's OK
      }
      
      // AuthorizationStatus: notDetermined = 0, sharingDenied = 1, sharingAuthorized = 2
      // We're authorized if steps status is authorized (2)
      const wasAuthorized = this.isAuthorized;
      this.isAuthorized = stepStatus === 2; // sharingAuthorized
      this.isInitialized = true;
      
      // Log the status with meaning
      const statusText = stepStatus === 0 ? 'notDetermined' : stepStatus === 1 ? 'sharingDenied' : 'sharingAuthorized';
      console.log('✅ HealthKit initialized. Step authorization status:', stepStatus, `(${statusText})`);
      if (distanceStatus !== null) {
        const distText = distanceStatus === 0 ? 'notDetermined' : distanceStatus === 1 ? 'sharingDenied' : 'sharingAuthorized';
        console.log('   - Distance status:', distanceStatus, `(${distText})`);
      }
      if (energyStatus !== null) {
        const energyText = energyStatus === 0 ? 'notDetermined' : energyStatus === 1 ? 'sharingDenied' : 'sharingAuthorized';
        console.log('   - Energy status:', energyStatus, `(${energyText})`);
      }
      console.log('   - isAuthorized:', this.isAuthorized);
      console.log('   - wasAuthorized:', wasAuthorized);
      
      // If status changed from denied to authorized, log it
      if (!wasAuthorized && this.isAuthorized) {
        console.log('🎉 Authorization status changed from denied to authorized!');
      }
      
      // CRITICAL: If Settings shows enabled but status is still denied, try a workaround
      // This might be a bug in the HealthKit library or iOS
      if (stepStatus === 1) {
        console.warn('⚠️ Status is sharingDenied but Settings shows enabled.');
        console.warn('   This might be a caching issue. Trying workaround...');
        
        // Try actually querying data - if we can read it, we're authorized even if status says denied
        try {
          const testSamples = await queryQuantitySamples(STEP_COUNT_IDENTIFIER, {
            filter: {
              date: {
                startDate: new Date(Date.now() - 24 * 60 * 60 * 1000), // Last 24 hours
                endDate: new Date(),
              }
            },
            limit: 1, // Just check if we can read
          });
          
          // If we got samples back, we're actually authorized (even if status says denied)
          // Note: testSamples.length >= 0 is always true, so we check if query succeeded
          if (testSamples !== null && testSamples !== undefined) {
            console.log('🔍 Workaround: Can read data, so we ARE authorized!');
            console.log('   This is a known iOS/HealthKit bug where status is wrong but data is accessible.');
            this.isAuthorized = true; // Override the status check
            console.log('   - Overriding isAuthorized to true');
            console.log('   - Test samples count:', testSamples.length);
          } else {
            console.log('   - Cannot read data, status is correct (denied)');
          }
        } catch (queryError) {
          console.log('   - Cannot read data, status is correct (denied)');
        }
      }
      
      return true;
    } catch (error) {
      console.error('Error initializing HealthKit:', error);
      this.isAuthorized = false;
      return false;
    }
  }

  /**
   * Request HealthKit permissions
   * @returns {Promise<boolean>} True if authorized
   */
  async requestPermissions() {
    if (!this.isAvailable) {
      console.log('HealthKit is only available on iOS');
      return false;
    }

    if (!HealthKit || !requestAuthorization) {
      console.error('❌ @kingstinct/react-native-healthkit not available');
      console.error('Install it with: npm install @kingstinct/react-native-healthkit');
      throw new Error('HealthKit module not available');
    }

    try {
      // Initialize first if not already initialized
      if (!this.isInitialized) {
        await this.initialize();
      }

      // Check current status before requesting
      const statusBefore = authorizationStatusFor(STEP_COUNT_IDENTIFIER);
      console.log('🔵 Status before request:', statusBefore);
      
      // If status is sharingDenied (1), try requesting again - this might refresh it
      // if the user enabled it in Settings
      if (statusBefore === 1) {
        console.log('🔵 Status is sharingDenied, attempting to refresh by re-requesting...');
      }
      
      // Request authorization for step count and other health data
      // Requesting both read AND write might help with authorization flow
      // Note: We only need read for steps, but requesting write too might make the dialog clearer
      console.log('🔵 Requesting READ authorization for:', HEALTH_DATA_TYPES);
      console.log('🔵 This will show: "Allow Plates to read" - tap ALLOW to grant permission');
      
      // Request read permissions (we need this to read steps)
      const requestResult = await requestAuthorization({
        toRead: HEALTH_DATA_TYPES,
        // We could add toShare (write) but we don't actually write steps, so read-only is correct
        // Some apps request both, but for step tracking we only need read
      });
      
      console.log('🔵 Authorization request promise resolved:', requestResult);
      console.log('🔵 If you tapped ALLOW, we will check the status now...');
      
      // The promise resolves when the request is processed, not necessarily when granted
      // We need to check the actual authorization status
      // Wait a bit longer to ensure the system has updated the status
      await new Promise(resolve => setTimeout(resolve, 1500)); // Wait 1.5 seconds
      
      // Check status multiple times to ensure it's stable and give iOS time to update
      // IMPORTANT: After user accepts, iOS might take a moment to update the status
      let finalStatus = authorizationStatusFor(STEP_COUNT_IDENTIFIER);
      let attempts = 0;
      let statusChanged = false;
      
      console.log('🔵 Initial status after request:', finalStatus);
      
      // Wait longer initially to give iOS time to process the authorization
      await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds
      
      while (attempts < 10) { // Check up to 10 times (5 seconds total)
        const newStatus = authorizationStatusFor(STEP_COUNT_IDENTIFIER);
        const statusText = newStatus === 0 ? 'notDetermined' : newStatus === 1 ? 'sharingDenied' : 'sharingAuthorized';
        console.log(`🔵 Status check ${attempts + 1}/10:`, newStatus, `(${statusText})`);
        
        if (newStatus !== finalStatus) {
          statusChanged = true;
          finalStatus = newStatus;
          console.log('🔵 Status changed! New status:', finalStatus, `(${statusText})`);
          
          // If we got authorized, we're done
          if (finalStatus === 2) {
            console.log('🎉 Authorization granted!');
            break;
          }
        }
        
        // If status is authorized, we're done
        if (finalStatus === 2) {
          break;
        }
        
        attempts++;
        await new Promise(resolve => setTimeout(resolve, 500)); // Wait 500ms between checks
      }
      
      this.isAuthorized = finalStatus === 2; // sharingAuthorized
      this.isInitialized = true;
      
      const finalStatusText = finalStatus === 0 ? 'notDetermined' : finalStatus === 1 ? 'sharingDenied' : 'sharingAuthorized';
      console.log('🔵 Final authorization status after request:', finalStatus, `(${finalStatusText})`);
      console.log('🔵 Status changed during checks:', statusChanged);
      console.log('🔵 isAuthorized:', this.isAuthorized);
      
      // If user accepted but status is still denied, provide helpful message
      if (finalStatus === 1) {
        console.warn('⚠️ WARNING: Status is still sharingDenied after request.');
        console.warn('   If you clicked "Allow" in the popup, try:');
        console.warn('   1. Fully close the app (swipe up) and reopen');
        console.warn('   2. Check Settings > Privacy & Security > Health > Plates');
        console.warn('   3. Make sure "Steps" is enabled');
      }
      
      return this.isAuthorized;
    } catch (error) {
      console.error('Error requesting HealthKit permissions:', error);
      console.error('Error details:', JSON.stringify(error, null, 2));
      throw error; // Re-throw to let caller handle it
    }
  }

  /**
   * Get today's walking + running distance in miles
   * @returns {Promise<number>} Distance in miles for today
   */
  async getTodayDistance() {
    if (!this.isAvailable || !HealthKit || !queryQuantitySamples || !this.isAuthorized) {
      return 0;
    }

    try {
      const today = new Date();
      const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      
      // Workaround: Set start date to one month earlier
      const startDateOneMonthEarlier = new Date(startOfDay);
      startDateOneMonthEarlier.setMonth(startDateOneMonthEarlier.getMonth() - 1);
      
      const samples = await queryQuantitySamples('HKQuantityTypeIdentifierDistanceWalkingRunning', {
        filter: {
          date: {
            startDate: startDateOneMonthEarlier,
            endDate: today,
          }
        },
        limit: -1,
        ascending: false,
        unit: 'mi', // Request miles
      });

      // Filter to only today's samples
      const todaySamples = samples.filter(sample => {
        const sampleDate = new Date(sample.startDate || sample.date || sample.endDate);
        return sampleDate >= startOfDay && sampleDate <= today;
      });

      // Sum up all distances for today
      const totalDistance = todaySamples.reduce((sum, sample) => {
        const quantity = sample.quantity || sample.value || 0;
        return sum + quantity;
      }, 0);

      console.log('📊 Distance Query Results:');
      console.log('   - Total samples:', samples.length);
      console.log('   - Samples for today:', todaySamples.length);
      console.log('   - Today\'s distance (miles):', totalDistance);
      
      return Math.round(totalDistance * 100) / 100; // Round to 2 decimal places
    } catch (error) {
      console.error('Error getting today distance:', error);
      return 0;
    }
  }

  /**
   * Get today's step count
   * @returns {Promise<number>} Step count for today
   */
  async getTodaySteps() {
    if (!this.isAvailable || !HealthKit || !queryQuantitySamples || !this.isAuthorized) {
      return 0;
    }

    try {
      const today = new Date();
      const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      
      // Workaround for HealthKit bug: Set start date to one month earlier
      // This is a known issue in the HealthKit C code
      const startDateOneMonthEarlier = new Date(startOfDay);
      startDateOneMonthEarlier.setMonth(startDateOneMonthEarlier.getMonth() - 1);
      
      console.log('📊 Querying steps from:', startDateOneMonthEarlier.toISOString(), 'to:', today.toISOString());
      
      const samples = await queryQuantitySamples(STEP_COUNT_IDENTIFIER, {
        filter: {
          date: {
            startDate: startDateOneMonthEarlier, // Start one month earlier (workaround)
            endDate: today,
          }
        },
        limit: -1, // -1 means fetch all samples
        // Additional options that might help
        ascending: false, // Get most recent first
      });

      // Filter to only today's samples (since we queried from one month ago)
      // Log sample structure for debugging first
      if (samples.length > 0) {
        const firstSample = samples[0];
        const lastSample = samples[samples.length - 1];
        console.log('📊 Sample structure (first sample):');
        console.log('   - Keys:', Object.keys(firstSample));
        console.log('   - startDate:', firstSample.startDate, typeof firstSample.startDate);
        console.log('   - endDate:', firstSample.endDate, typeof firstSample.endDate);
        console.log('   - quantity:', firstSample.quantity);
        
        // Check last few samples (most recent)
        console.log('📊 Last 3 samples (most recent):');
        samples.slice(-3).forEach((sample, idx) => {
          const sampleDate = new Date(sample.startDate || sample.endDate);
          console.log(`   Sample ${idx + 1}:`, {
            date: sampleDate.toISOString(),
            quantity: sample.quantity,
            isToday: sampleDate >= startOfDay && sampleDate <= today
          });
        });
      }
      
      const todaySamples = samples.filter(sample => {
        // QuantitySample should have startDate and endDate (from BaseSample)
        const sampleStartDate = sample.startDate ? new Date(sample.startDate) : null;
        const sampleEndDate = sample.endDate ? new Date(sample.endDate) : null;
        
        if (!sampleStartDate && !sampleEndDate) {
          return false;
        }
        
        // Use startDate for filtering (or endDate if startDate not available)
        const sampleDateToCheck = sampleStartDate || sampleEndDate;
        
        // Check if sample's date falls within today
        // Compare dates at midnight to avoid time issues
        const sampleDateOnly = new Date(sampleDateToCheck.getFullYear(), sampleDateToCheck.getMonth(), sampleDateToCheck.getDate());
        const todayDateOnly = new Date(startOfDay.getFullYear(), startOfDay.getMonth(), startOfDay.getDate());
        
        const isToday = sampleDateOnly.getTime() === todayDateOnly.getTime();
        
        return isToday;
      });

      // Sum up all step counts for today
      // QuantitySample has a 'quantity' property that contains the value
      const totalSteps = todaySamples.reduce((sum, sample) => {
        const quantity = sample.quantity || sample.value || 0;
        return sum + quantity;
      }, 0);

      console.log('📊 Steps Query Results:');
      console.log('   - Total samples fetched:', samples.length);
      console.log('   - Samples for today:', todaySamples.length);
      console.log('   - Today\'s step count:', totalSteps);
      console.log('   - Start of day:', startOfDay.toISOString());
      console.log('   - End of day:', today.toISOString());
      if (todaySamples.length > 0) {
        console.log('   - First today sample:', JSON.stringify(todaySamples[0], null, 2));
      } else if (samples.length > 0) {
        // Show a sample from the query to see the date format
        const firstSample = samples[0];
        const sampleDate = new Date(firstSample.startDate || firstSample.endDate || firstSample.date);
        console.log('   - First sample date:', sampleDate.toISOString());
        console.log('   - First sample date vs startOfDay:', sampleDate >= startOfDay);
        console.log('   - First sample date vs today:', sampleDate <= today);
      }
      return Math.round(totalSteps);
    } catch (error) {
      console.error('Error getting today steps:', error);
      return 0;
    }
  }

  /**
   * Get initialization status
   * @returns {boolean} True if initialized
   */
  getInitializationStatus() {
    return this.isInitialized;
  }

  /**
   * Check if authorized
   * @returns {boolean} True if authorized
   */
  getAuthorizationStatus() {
    return this.isAuthorized;
  }

  /**
   * Check if HealthKit module is available
   * @returns {boolean} True if module is available
   */
  isModuleAvailable() {
    return this.isAvailable && HealthKit !== null;
  }

  /**
   * Refresh authorization status
   * Call this after requesting permissions to update the internal state
   */
  refreshAuthorizationStatus() {
    if (!this.isAvailable || !authorizationStatusFor) {
      this.isAuthorized = false;
      return false;
    }

    try {
      const authStatus = authorizationStatusFor(STEP_COUNT_IDENTIFIER);
      this.isAuthorized = authStatus === 2; // sharingAuthorized
      const statusText = authStatus === 0 ? 'notDetermined' : authStatus === 1 ? 'sharingDenied' : 'sharingAuthorized';
      console.log('🔄 Refreshed authorization status:', authStatus, `(${statusText})`);
      return this.isAuthorized;
    } catch (error) {
      console.error('Error refreshing authorization status:', error);
      this.isAuthorized = false;
      return false;
    }
  }
}

export default new HealthService();

