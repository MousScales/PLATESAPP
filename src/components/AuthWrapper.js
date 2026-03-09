import React, { useState, useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet, AppState, Modal, Image } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFirebase } from '../context/FirebaseContext';
import { useSubscription } from '../context/SubscriptionContext';
import { userDataService } from '../services/userDataService';
import LoginScreen from '../screens/LoginScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import OnboardingGoalsScreen from '../screens/OnboardingGoalsScreen';
import SubscriptionScreen from '../screens/SubscriptionScreen';
import NewSubscriptionScreen from '../screens/NewSubscriptionScreen';
import AppNavigator, { AppStackNavigator } from '../navigation/AppNavigator';
import LoadingScreen from './LoadingScreen';

const Stack = createStackNavigator();

const AuthWrapper = () => {
  const { user, loading, isAuthenticated } = useFirebase();
  
  // Safely get subscription status with fallback
  let hasActiveSubscription = null;
  let isCheckingSubscription = true;
  let checkSubscription = null;
  try {
    const subscription = useSubscription();
    hasActiveSubscription = subscription?.hasActiveSubscription ?? null;
    isCheckingSubscription = subscription?.isChecking ?? true;
    checkSubscription = subscription?.checkSubscription;
  } catch (error) {
    console.warn('Subscription context not available:', error);
    // If subscription context fails, allow app access (for development)
    hasActiveSubscription = true;
    isCheckingSubscription = false;
  }
  const [onboardingCompleted, setOnboardingCompleted] = useState(null);
  const [checkingOnboarding, setCheckingOnboarding] = useState(true);
  const [onboardingFlow, setOnboardingFlow] = useState(null); // 'login', 'onboarding', 'goals'
  const [onboardingUserData, setOnboardingUserData] = useState(null);
  const [forceCheck, setForceCheck] = useState(0); // Force re-check counter
  const [showSaleScreen, setShowSaleScreen] = useState(false); // Track if user came from sale notification

  useEffect(() => {
    const checkOnboardingStatus = async () => {
      try {
        if (!user?.uid) {
          console.log('No user UID available');
          setCheckingOnboarding(false);
          setOnboardingFlow('login');
          setOnboardingCompleted(false); // Explicitly set to prevent loading screen hang
          return;
        }

        console.log('=== AuthWrapper checking onboarding status for user:', user.uid);
        
        // Check Firebase for onboarding status FIRST
        const hasCompleted = await userDataService.hasCompletedOnboarding(user.uid);
        console.log('Firebase onboarding status:', hasCompleted);
        
        // Only clear old AsyncStorage data if user hasn't completed onboarding (new user)
        // This prevents clearing data when restoring purchases or buying subscriptions
        if (!hasCompleted) {
          await userDataService.clearUserData();
        }
        
        // Also check AsyncStorage for immediate completion flag
        const asyncStorageCompleted = await AsyncStorage.getItem('onboardingCompleted');
        const isCompleted = hasCompleted || asyncStorageCompleted === 'true';
        
        console.log('Combined onboarding status:', isCompleted);
        setOnboardingCompleted(isCompleted);
        
        // Check for force show main app flag
        const forceShowMainApp = await AsyncStorage.getItem('forceShowMainApp');
        if (forceShowMainApp === 'true') {
          console.log('Force show main app flag detected, showing main app immediately');
          setOnboardingCompleted(true);
          setOnboardingFlow('login');
          await AsyncStorage.removeItem('forceShowMainApp');
          return;
        }
        
        // Check AsyncStorage for onboarding flow flags (these are temporary)
        const resumeOnboarding = await AsyncStorage.getItem('resumeOnboarding');
        const resumeOnboardingGoals = await AsyncStorage.getItem('resumeOnboardingGoals');
        const startOnboarding = await AsyncStorage.getItem('startOnboarding');
        const userData = await AsyncStorage.getItem('onboardingUserData');
        
        console.log('AsyncStorage flags:', {
          resumeOnboarding,
          resumeOnboardingGoals,
          startOnboarding,
          userData: userData ? 'present' : 'none'
        });
        
        if (userData) {
          setOnboardingUserData(JSON.parse(userData));
        }
        
        if (hasCompleted) {
          console.log('User has completed onboarding, showing main app');
          setOnboardingFlow('login'); // This will show the main app
        } else if (resumeOnboardingGoals === 'true') {
          console.log('Setting onboarding flow to: goals');
          setOnboardingFlow('goals');
        } else if (resumeOnboarding === 'true') {
          console.log('Setting onboarding flow to: onboarding');
          setOnboardingFlow('onboarding');
        } else if (startOnboarding === 'true') {
          console.log('Setting onboarding flow to: onboarding');
          setOnboardingFlow('onboarding');
        } else {
          console.log('New user, starting onboarding');
          setOnboardingFlow('onboarding');
        }
      } catch (error) {
        console.error('Error checking onboarding status:', error);
        setOnboardingCompleted(false);
        setOnboardingFlow('onboarding'); // Default to onboarding for new users
      } finally {
        setCheckingOnboarding(false);
      }
    };

    // If user is authenticated, check onboarding status
    if (isAuthenticated && user) {
      checkOnboardingStatus();
    } 
    // If auth loading is complete and user is NOT authenticated, immediately set states
    else if (!loading) {
      console.log('=== AuthWrapper: Auth loading complete, user not authenticated ===');
      setCheckingOnboarding(false);
      setOnboardingFlow('login');
      setOnboardingCompleted(false); // Explicitly set to false for unauthenticated users
    }
    // If still loading auth, wait - but set a timeout to prevent infinite loading
    else if (loading) {
      // Set a timeout to prevent infinite loading if Firebase auth check takes too long
      const timeout = setTimeout(() => {
        console.log('=== AuthWrapper: Auth loading timeout, assuming not authenticated ===');
        if (!isAuthenticated && !user) {
          setCheckingOnboarding(false);
          setOnboardingFlow('login');
          setOnboardingCompleted(false);
        }
      }, 5000); // 5 second timeout
      
      return () => clearTimeout(timeout);
    }
  }, [isAuthenticated, user, loading, forceCheck]);

  // Ensure subscription is checked when onboarding is completed
  useEffect(() => {
    if (onboardingCompleted === true && isAuthenticated && user && checkSubscription) {
      // If subscription hasn't been checked yet (null), trigger a check
      if (hasActiveSubscription === null && !isCheckingSubscription) {
        console.log('=== AuthWrapper: Triggering subscription check when onboarding completed ===');
        checkSubscription();
      }
    }
  }, [onboardingCompleted, isAuthenticated, user, hasActiveSubscription, isCheckingSubscription, checkSubscription]);

  // Watch for subscription status changes and immediately show main app when active
  useEffect(() => {
    if (onboardingCompleted === true && hasActiveSubscription === true && !isCheckingSubscription) {
      console.log('=== AuthWrapper: Subscription is now active, showing main app ===');
      // Reset sale screen flag when user becomes subscribed
      setShowSaleScreen(false);
      AsyncStorage.removeItem('showSaleScreen');
      // The component will automatically re-render and show AppNavigator
    }
  }, [hasActiveSubscription, isCheckingSubscription, onboardingCompleted]);

  // Monitor subscription status changes
  useEffect(() => {
    if (onboardingCompleted === true && hasActiveSubscription === false && !isCheckingSubscription) {
      // Subscription expired or cancelled, force re-render to show subscription screen
      console.log('Subscription status changed - no active subscription');
    }
  }, [hasActiveSubscription, isCheckingSubscription, onboardingCompleted]);

  // Removed polling - onboarding status is checked once on mount and when app comes to foreground

  // Add AppState listener to detect when app comes to foreground
  useEffect(() => {
    const handleAppStateChange = async (nextAppState) => {
      if (nextAppState === 'active' && isAuthenticated && user) {
        console.log('App came to foreground, checking onboarding flags...');
        
        // Check if user came from sale notification
        const saleFlag = await AsyncStorage.getItem('showSaleScreen');
        if (saleFlag === 'true') {
          console.log('🔥 User came from sale notification, showing sale screen');
          setShowSaleScreen(true);
          await AsyncStorage.removeItem('showSaleScreen'); // Clear flag
        }
        
        // Force a re-check of onboarding status
        setForceCheck(prev => prev + 1);
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  }, [isAuthenticated, user]);

  // Show loading while checking auth, onboarding, or if we haven't determined the state yet
  // Keep loading screen visible until we're absolutely sure about the auth state
  const isLoading = loading || checkingOnboarding || onboardingCompleted === null;
  
  if (isLoading) {
    return <LoadingScreen />;
  }

  // If user is not authenticated (and we've finished loading), show login screen
  // Make sure we've actually finished loading before showing login
  if (!loading && !isAuthenticated && !user && onboardingCompleted !== null) {
    console.log('=== AuthWrapper: User not authenticated, showing LoginScreen ===');
    return (
      <NavigationContainer>
        <LoginScreen />
      </NavigationContainer>
    );
  }

  // If user is authenticated but hasn't completed onboarding, show appropriate screen
  if (onboardingCompleted === false) {
    console.log('=== AuthWrapper: User authenticated but onboarding not completed ===');
    console.log('onboardingFlow:', onboardingFlow);
    console.log('onboardingUserData:', onboardingUserData);
    
    if (onboardingFlow === 'goals') {
      console.log('Rendering OnboardingGoals screen');
      return (
        <NavigationContainer>
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen 
              name="OnboardingGoals" 
              component={OnboardingGoalsScreen}
              initialParams={{ formData: onboardingUserData }}
            />
            <Stack.Screen 
              name="Subscription" 
              component={SubscriptionScreen}
            />
            <Stack.Screen 
              name="MainTabs" 
              component={AppStackNavigator}
            />
          </Stack.Navigator>
        </NavigationContainer>
      );
    } else if (onboardingFlow === 'onboarding') {
      console.log('Rendering Onboarding screen');
      return (
        <NavigationContainer>
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen 
              name="Onboarding" 
              component={OnboardingScreen}
              initialParams={{ userData: onboardingUserData }}
            />
            <Stack.Screen 
              name="OnboardingGoals" 
              component={OnboardingGoalsScreen}
            />
            <Stack.Screen 
              name="Subscription" 
              component={SubscriptionScreen}
            />
            <Stack.Screen 
              name="MainTabs" 
              component={AppStackNavigator}
            />
          </Stack.Navigator>
        </NavigationContainer>
      );
    } else {
      console.log('Rendering LoginScreen (fallback)');
      return (
        <NavigationContainer>
          <LoginScreen />
        </NavigationContainer>
      );
    }
  }

  // Only show main app if user is authenticated AND onboarding is completed AND has active subscription
  if (onboardingCompleted === true) {
    // Subscription checks run in background - don't show loading screen
    // Show main app immediately, subscription modal will appear if needed
    // ONLY show subscription modal if user is NOT subscribed (explicitly false, not null or true)
    const showSubscriptionModal = !isCheckingSubscription && hasActiveSubscription === false;
    
    // Show app if:
    // 1. User has active subscription (true)
    // 2. We're still checking (null + checking)
    // 3. Subscription status is unknown after check completes (null + not checking) - show app by default
    const shouldShowApp = hasActiveSubscription === true || 
                          (hasActiveSubscription === null && isCheckingSubscription) ||
                          (hasActiveSubscription === null && !isCheckingSubscription);
    
    return (
      <>
        {/* Main app - show if user has active subscription OR if subscription status is unknown */}
        {shouldShowApp && <AppNavigator />}
        
        {/* Subscription modal - non-dismissible, overlays main app */}
        {/* ONLY show if user is explicitly NOT subscribed (not checking, and false) */}
        <Modal
          visible={showSubscriptionModal}
          animationType="slide"
          presentationStyle="fullScreen"
          transparent={false}
          onRequestClose={() => {
            // Prevent closing - subscription is required
            console.log('Subscription modal close attempt blocked - subscription required');
          }}
        >
          {showSaleScreen ? (
            <NewSubscriptionScreen 
              navigation={null} 
              route={{ params: { blocking: true } }} 
            />
          ) : (
          <SubscriptionScreen 
            navigation={null} 
            route={{ params: { blocking: true } }} 
          />
          )}
        </Modal>
      </>
    );
  }

  // Fallback - show login screen
  console.log('=== AuthWrapper: Fallback to LoginScreen ===');
  return <LoginScreen />;
};

const styles = StyleSheet.create({});

export default AuthWrapper;
