/**
 * RevenueCat Service
 * Handles all subscription functionality using RevenueCat SDK
 */

import { Platform, Alert } from 'react-native';

// Try to import react-native-purchases with error handling
let Purchases = null;
let LOG_LEVEL = null;
let CustomerInfo = null;

try {
  const purchasesModule = require('react-native-purchases');
  Purchases = purchasesModule.default || purchasesModule;
  LOG_LEVEL = purchasesModule.LOG_LEVEL;
  CustomerInfo = purchasesModule.CustomerInfo;
  console.log('✅ react-native-purchases loaded successfully');
} catch (error) {
  console.warn('⚠️ react-native-purchases not available:', error.message);
  console.warn('⚠️ RevenueCat requires a development build. Run: npx expo run:ios or npx expo run:android');
}

// RevenueCat API Keys
const IOS_API_KEY = 'appl_CWCQVdjjAjMntriWIEMfkkIEYzX';
const ANDROID_API_KEY = 'test_xImyNqjRIttyUcefhBnqwdXeSgu'; // Update when you have Android key

// Entitlement ID (configure this in RevenueCat dashboard)
const ENTITLEMENT_ID = 'premium'; // Change this to match your RevenueCat entitlement ID

class RevenueCatService {
  constructor() {
    this.isConfigured = false;
    this.customerInfo = null;
    this.isAvailable = Purchases !== null && Purchases !== undefined;
    
    if (!this.isAvailable) {
      console.warn('⚠️ RevenueCat SDK not available. Install react-native-purchases and rebuild the app.');
    }
  }

  /**
   * Initialize RevenueCat SDK
   * Note: RevenueCat should be configured in App.js at startup
   * This method is for setting user ID and refreshing customer info
   */
  async configure(userId = null) {
    if (!this.isAvailable) {
      console.warn('⚠️ RevenueCat SDK not available. Cannot configure.');
      return false;
    }
    
    try {
      // RevenueCat is already configured in App.js, just set user ID if provided
      if (userId) {
        await Purchases.logIn(userId);
        console.log('✅ RevenueCat user ID set:', userId);
        this.isConfigured = true;
        
        // Get initial customer info
        await this.refreshCustomerInfo();
      } else {
        this.isConfigured = true;
        // Get initial customer info even without user ID
        await this.refreshCustomerInfo();
      }
      
      return true;
    } catch (error) {
      console.error('❌ Error configuring RevenueCat:', error);
      // If configure fails, it might mean RevenueCat wasn't initialized in App.js
      // Try to configure it here as fallback
      try {
        console.log('⚠️ RevenueCat not configured in App.js, configuring now...');
        if (LOG_LEVEL) {
          Purchases.setLogLevel(LOG_LEVEL.VERBOSE);
        }
        
        if (Platform.OS === 'ios') {
          await Purchases.configure({ apiKey: IOS_API_KEY });
          console.log('✅ RevenueCat configured for iOS (fallback)');
        } else if (Platform.OS === 'android') {
          await Purchases.configure({ apiKey: ANDROID_API_KEY });
          console.log('✅ RevenueCat configured for Android (fallback)');
        }
        
        if (userId) {
          await Purchases.logIn(userId);
        }
        
        this.isConfigured = true;
        await this.refreshCustomerInfo();
        return true;
      } catch (fallbackError) {
        console.error('❌ Fallback configuration also failed:', fallbackError);
        return false;
      }
    }
  }

  /**
   * Refresh customer info from RevenueCat
   */
  async refreshCustomerInfo() {
    if (!this.isAvailable) {
      console.warn('⚠️ RevenueCat SDK not available, returning null');
      return null;
    }
    
    try {
      console.log('🔄 Refreshing customer info from RevenueCat...');
      this.customerInfo = await Purchases.getCustomerInfo();
      console.log('✅ Customer info refreshed:', {
        hasEntitlements: !!this.customerInfo.entitlements,
        activeEntitlements: this.customerInfo.entitlements?.active ? Object.keys(this.customerInfo.entitlements.active) : [],
        allEntitlements: this.customerInfo.entitlements ? Object.keys(this.customerInfo.entitlements) : []
      });
      return this.customerInfo;
    } catch (error) {
      console.error('❌ Error refreshing customer info:', error);
      return null;
    }
  }

  /**
   * Get current offering with all available packages
   */
  async getOfferings() {
    if (!this.isAvailable) {
      console.warn('⚠️ RevenueCat SDK not available');
      return null;
    }
    
    try {
      if (!this.isConfigured) {
        await this.configure();
      }

      const offerings = await Purchases.getOfferings();
      
      if (offerings.current !== null && offerings.current.availablePackages.length !== 0) {
        console.log('✅ Current offering found with', offerings.current.availablePackages.length, 'packages');
        return offerings;
      } else {
        console.warn('⚠️ No current offering available or no packages');
        return null;
      }
    } catch (error) {
      console.error('❌ Error getting offerings:', error);
      return null;
    }
  }

  /**
   * Get available packages from current offering
   */
  async getPackages() {
    try {
      const offerings = await this.getOfferings();
      
      if (offerings && offerings.current) {
        console.log('✅ Available packages:', offerings.current.availablePackages.length);
        return offerings.current.availablePackages;
      } else {
        console.warn('⚠️ No packages available');
        return [];
      }
    } catch (error) {
      console.error('❌ Error getting packages:', error);
      return [];
    }
  }

  /**
   * Get package by type (MONTHLY, ANNUAL, etc.)
   */
  async getPackageByType(packageType) {
    try {
      const offerings = await this.getOfferings();
      
      if (offerings && offerings.current) {
        // Try convenience properties first (monthly, annual, etc.)
        if (packageType === 'MONTHLY' && offerings.current.monthly) {
          return offerings.current.monthly;
        }
        if (packageType === 'ANNUAL' && offerings.current.annual) {
          return offerings.current.annual;
        }
        
        // Fallback: search in availablePackages
        const packageFound = offerings.current.availablePackages.find(
          pkg => pkg.packageType === packageType
        );
        
        if (packageFound) {
          return packageFound;
        }
      }
      
      return null;
    } catch (error) {
      console.error('❌ Error getting package by type:', error);
      return null;
    }
  }

  /**
   * Get package by identifier
   */
  async getPackageByIdentifier(identifier) {
    try {
      const offerings = await this.getOfferings();
      
      if (offerings && offerings.current) {
        const packageFound = offerings.current.availablePackages.find(
          pkg => pkg.identifier === identifier
        );
        
        if (packageFound) {
          return packageFound;
        }
      }
      
      return null;
    } catch (error) {
      console.error('❌ Error getting package by identifier:', error);
      return null;
    }
  }

  /**
   * Purchase a package
   */
  async purchasePackage(packageToPurchase) {
    if (!this.isAvailable) {
      return { success: false, error: 'RevenueCat SDK not available. Please rebuild the app.' };
    }
    
    try {
      if (!this.isConfigured) {
        await this.configure();
      }

      console.log('🛒 Purchasing package:', packageToPurchase.identifier);
      
      const { customerInfo } = await Purchases.purchasePackage(packageToPurchase);
      
      // Update cached customer info
      this.customerInfo = customerInfo;
      
      console.log('✅ Purchase successful');
      return { success: true, customerInfo };
    } catch (error) {
      console.error('❌ Purchase error:', error);
      
      // Handle user cancellation
      if (error.userCancelled) {
        return { success: false, cancelled: true, error: 'Purchase cancelled' };
      }
      
      return { success: false, error: error.message || 'Purchase failed' };
    }
  }

  /**
   * Restore purchases
   */
  async restorePurchases() {
    try {
      if (!this.isConfigured) {
        await this.configure();
      }

      console.log('🔄 Restoring purchases...');
      
      const customerInfo = await Purchases.restorePurchases();
      this.customerInfo = customerInfo;
      
      console.log('✅ Purchases restored');
      return { success: true, customerInfo };
    } catch (error) {
      console.error('❌ Error restoring purchases:', error);
      return { success: false, error: error.message || 'Restore failed' };
    }
  }

  /**
   * Check if user has active subscription
   */
  async hasActiveSubscription() {
    if (!this.isAvailable) {
      console.warn('⚠️ RevenueCat SDK not available, returning false');
      return false;
    }
    
    try {
      if (!this.isConfigured) {
        await this.configure();
      }

      // Refresh customer info to get latest status
      const customerInfo = await this.refreshCustomerInfo();
      
      if (!customerInfo) {
        console.warn('⚠️ No customer info available from RevenueCat');
        return false;
      }

      // Log all entitlements for debugging
      console.log('📋 RevenueCat customer info:', {
        hasEntitlements: !!customerInfo.entitlements,
        activeEntitlements: customerInfo.entitlements?.active ? Object.keys(customerInfo.entitlements.active) : [],
        allEntitlements: customerInfo.entitlements ? Object.keys(customerInfo.entitlements) : [],
        checkingFor: ENTITLEMENT_ID
      });

      // Check if user has active entitlement
      const entitlement = customerInfo.entitlements?.active?.[ENTITLEMENT_ID];
      const isActive = entitlement !== undefined;
      
      // Check if subscription is cancelled (willRenew is false but still active until expiration)
      const isCancelled = entitlement && entitlement.willRenew === false;
      const expirationDate = entitlement?.expirationDate;
      
      console.log('📋 Subscription status check:', {
        entitlementId: ENTITLEMENT_ID,
        isActive,
        isCancelled,
        willRenew: entitlement?.willRenew,
        expirationDate: expirationDate ? new Date(expirationDate).toISOString() : null,
        hasActiveEntitlement: !!entitlement,
        activeEntitlements: customerInfo.entitlements?.active ? Object.keys(customerInfo.entitlements.active) : []
      });
      
      // If subscription is cancelled but still active (hasn't expired yet), log it
      if (isActive && isCancelled) {
        console.warn('⚠️ Subscription is CANCELLED but still active until expiration:', expirationDate);
      }
      
      return isActive;
    } catch (error) {
      console.error('❌ Error checking subscription status:', error);
      return false;
    }
  }

  /**
   * Get subscription info
   */
  async getSubscriptionInfo() {
    try {
      if (!this.isConfigured) {
        await this.configure();
      }

      const customerInfo = await this.refreshCustomerInfo();
      
      if (!customerInfo) {
        return null;
      }

      const entitlement = customerInfo.entitlements.active[ENTITLEMENT_ID];
      
      if (!entitlement) {
        return null;
      }

      return {
        isActive: true,
        productIdentifier: entitlement.productIdentifier,
        expirationDate: entitlement.expirationDate,
        purchaseDate: entitlement.purchaseDate,
        willRenew: entitlement.willRenew,
        isCancelled: entitlement.willRenew === false, // Cancelled if won't renew
        periodType: entitlement.periodType,
      };
    } catch (error) {
      console.error('❌ Error getting subscription info:', error);
      return null;
    }
  }

  /**
   * Set up purchase listener for real-time updates
   */
  /**
   * Set up purchase listener for real-time updates
   * This listener fires when subscription status changes (purchase, cancellation, expiration, etc.)
   */
  setupPurchaseListener(callback) {
    if (!this.isAvailable) {
      console.warn('⚠️ RevenueCat SDK not available, cannot set up listener');
      return;
    }
    
    try {
      Purchases.addCustomerInfoUpdateListener((customerInfo) => {
        console.log('🔄 RevenueCat customer info updated (subscription status changed)');
        this.customerInfo = customerInfo;
        
        // Check if subscription was cancelled or expired
        const entitlement = customerInfo.entitlements?.active?.[ENTITLEMENT_ID];
        const wasActive = this.customerInfo?.entitlements?.active?.[ENTITLEMENT_ID] !== undefined;
        const isNowActive = entitlement !== undefined;
        
        if (wasActive && !isNowActive) {
          console.warn('⚠️ Subscription became INACTIVE (cancelled or expired)');
        } else if (isNowActive && entitlement.willRenew === false) {
          console.warn('⚠️ Subscription is CANCELLED (will not renew) but still active until:', entitlement.expirationDate);
        }
        
        if (callback) {
          callback(customerInfo);
        }
      });
      console.log('✅ Purchase/cancellation listener set up - will detect subscription changes in real-time');
    } catch (error) {
      console.error('❌ Error setting up purchase listener:', error);
    }
  }

  /**
   * Get current customer info
   */
  getCustomerInfo() {
    return this.customerInfo;
  }

  /**
   * Identify user with RevenueCat
   */
  async identifyUser(userId) {
    try {
      if (!this.isConfigured) {
        await this.configure();
      }

      await Purchases.logIn(userId);
      await this.refreshCustomerInfo();
      console.log('✅ User identified:', userId);
      return true;
    } catch (error) {
      console.error('❌ Error identifying user:', error);
      return false;
    }
  }

  /**
   * Log out user
   */
  async logOut() {
    try {
      const customerInfo = await Purchases.logOut();
      this.customerInfo = customerInfo;
      console.log('✅ User logged out');
      return true;
    } catch (error) {
      console.error('❌ Error logging out:', error);
      return false;
    }
  }
}

// Export singleton instance
const revenueCatService = new RevenueCatService();
export default revenueCatService;

