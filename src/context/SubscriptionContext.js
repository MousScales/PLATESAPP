import React, { createContext, useState, useContext, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import revenueCatService from '../services/revenueCatService';

const SubscriptionContext = createContext();

export const useSubscription = () => {
  const context = useContext(SubscriptionContext);
  if (!context) {
    throw new Error('useSubscription must be used within a SubscriptionProvider');
  }
  return context;
};

// Inner provider that uses Firebase context
const SubscriptionProviderInner = ({ children, userId }) => {
  // Start with null to indicate we haven't checked yet
  // This prevents immediate navigation to subscription screen before check completes
  const [hasActiveSubscription, setHasActiveSubscription] = useState(null);
  const [isChecking, setIsChecking] = useState(true); // Show loading initially until first check completes
  const [subscriptionInfo, setSubscriptionInfo] = useState(null);
  const checkIntervalRef = useRef(null);
  const appStateRef = useRef(AppState.currentState);
  const isCheckingRef = useRef(false); // Prevent concurrent checks

  // Check subscription status using RevenueCat
  const checkSubscription = async (userId = null, showLoading = false) => {
    // Prevent concurrent checks
    if (isCheckingRef.current) {
      console.log('⏳ Subscription check already in progress, skipping...');
      return hasActiveSubscription;
    }
    
    // Set timeout to prevent indefinite loading (10 seconds max)
    const timeoutId = setTimeout(() => {
      if (isCheckingRef.current) {
        console.warn('⚠️ Subscription check taking too long, timing out...');
        setIsChecking(false);
        isCheckingRef.current = false;
        if (hasActiveSubscription === null) {
          setHasActiveSubscription(false);
        }
      }
    }, 10000);
    
    try {
      isCheckingRef.current = true;
      // Show loading if explicitly requested OR if this is the initial check (hasActiveSubscription is null)
      if (showLoading || hasActiveSubscription === null) {
        setIsChecking(true);
      }
      
      console.log('🔍 Starting RevenueCat subscription check...', { userId, showLoading, currentState: hasActiveSubscription });
      
      // Configure RevenueCat if not already configured
      if (userId) {
        await revenueCatService.configure(userId);
      } else {
        await revenueCatService.configure();
      }
      
      // Check subscription status
      const isActive = await revenueCatService.hasActiveSubscription();
      
      // Get subscription info
      let info = null;
      try {
        info = await revenueCatService.getSubscriptionInfo();
        
        // Log cancellation status if subscription info is available
        if (info && info.isCancelled) {
          console.warn('⚠️ Subscription is CANCELLED (will not renew) but still active until:', info.expirationDate);
        }
      } catch (error) {
        console.warn('Could not get subscription info:', error);
      }
      
      clearTimeout(timeoutId);
      setHasActiveSubscription(isActive);
      setSubscriptionInfo(info);
      
      console.log('📱 RevenueCat subscription check complete:', { 
        isActive, 
        isCancelled: info?.isCancelled || false,
        willRenew: info?.willRenew,
        expirationDate: info?.expirationDate,
        info 
      });
      
      // If subscription was active but is now inactive, log it
      if (hasActiveSubscription === true && isActive === false) {
        console.warn('⚠️ Subscription status changed from ACTIVE to INACTIVE - subscription may have expired or been cancelled');
      }
      
      return isActive;
    } catch (error) {
      clearTimeout(timeoutId);
      console.error('Error checking subscription:', error);
      // Always set a value to prevent indefinite null state
      if (hasActiveSubscription === null) {
        console.warn('⚠️ Subscription check failed, defaulting to false to prevent loading screen hang');
        setHasActiveSubscription(false);
      }
      setSubscriptionInfo(null);
      setIsChecking(false);
      isCheckingRef.current = false;
      return false;
    } finally {
      setIsChecking(false);
      isCheckingRef.current = false;
    }
  };

  // Initial check (runs immediately when userId is available)
  useEffect(() => {
    if (userId) {
      // Force an immediate check on mount - this is critical for first load
      console.log('🔍 SubscriptionContext: Initial subscription check for userId:', userId);
      setIsChecking(true); // Show loading for initial check
      checkSubscription(userId, true).catch(err => {
        console.error('Initial subscription check error:', err);
        setIsChecking(false);
      });
    } else {
      // No userId yet, set to false
      setHasActiveSubscription(false);
      setIsChecking(false);
    }
  }, [userId]);

  // Set up periodic checks (every 5 minutes)
  useEffect(() => {
    if (!userId) return;
    
    checkIntervalRef.current = setInterval(() => {
      checkSubscription(userId);
    }, 5 * 60 * 1000); // 5 minutes

    return () => {
      if (checkIntervalRef.current) {
        clearInterval(checkIntervalRef.current);
      }
    };
  }, [userId]);

  // Check subscription when app comes to foreground
  useEffect(() => {
    if (!userId) return;
    
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (
        appStateRef.current.match(/inactive|background/) &&
        nextAppState === 'active'
      ) {
        // App has come to the foreground - check subscription status
        // This will detect if subscription was cancelled while app was in background
        console.log('App came to foreground, checking subscription status (may detect cancellations)...');
        checkSubscription(userId);
      }
      appStateRef.current = nextAppState;
    });

    return () => {
      subscription?.remove();
    };
  }, [userId]);

  // Set up RevenueCat customer info update listener for real-time cancellation detection
  useEffect(() => {
    if (!userId) return;
    
    // Set up listener that fires when subscription status changes (including cancellations)
    revenueCatService.setupPurchaseListener(async (customerInfo) => {
      console.log('🔄 RevenueCat detected subscription status change - checking subscription...');
      // Refresh subscription status when RevenueCat detects a change
      await checkSubscription(userId);
    });
  }, [userId]);

  // Refresh subscription status (call this after a purchase)
  const refreshSubscription = async (optimistic = false) => {
    if (optimistic) {
      // Optimistically set subscription as active immediately
      // This prevents AuthWrapper from showing loading screen
      setHasActiveSubscription(true);
      setIsChecking(false);
      isCheckingRef.current = false; // Clear the ref to prevent blocking
      console.log('✅ Subscription set optimistically to active');
      
      // Verify in the background without setting isChecking to true
      // Use a separate async function to avoid triggering the checking state
      setTimeout(() => {
        checkSubscription(userId).catch(err => {
          console.error('Background subscription verification error:', err);
        });
      }, 100);
      
      return true; // Return immediately
    }
    // Force a fresh check by refreshing customer info
    await revenueCatService.refreshCustomerInfo();
    // Then verify in the background
    return await checkSubscription(userId, true); // Show loading for manual refresh
  };

  return (
    <SubscriptionContext.Provider
      value={{
        hasActiveSubscription,
        isChecking,
        subscriptionInfo,
        checkSubscription: () => checkSubscription(userId),
        refreshSubscription,
      }}
    >
      {children}
    </SubscriptionContext.Provider>
  );
};

// Outer provider that gets user from Firebase context
export const SubscriptionProvider = ({ children }) => {
  // Import useFirebase here to avoid circular dependency
  let userId = null;
  try {
    const { useFirebase } = require('./FirebaseContext');
    // We can't use hooks here, so we'll pass userId as a prop from App.js
    // For now, we'll check it in the inner provider
  } catch (error) {
    console.warn('FirebaseContext not available:', error);
  }
  
  return <SubscriptionProviderWrapper>{children}</SubscriptionProviderWrapper>;
};

// Wrapper that uses Firebase context
const SubscriptionProviderWrapper = ({ children }) => {
  let userId = null;
  try {
    const { useFirebase } = require('./FirebaseContext');
    const { user } = useFirebase();
    userId = user?.uid || null;
  } catch (error) {
    console.warn('Could not get user from Firebase context:', error);
  }
  
  return <SubscriptionProviderInner userId={userId}>{children}</SubscriptionProviderInner>;
};

