import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Dimensions, Animated, Image, ScrollView, Platform, Alert, Linking, AppState } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSubscription } from '../context/SubscriptionContext';
import revenueCatService from '../services/revenueCatService';
import { useFirebase } from '../context/FirebaseContext';

const { width, height } = Dimensions.get('window');

// iPhone 15 Plus reference dimensions (430 x 932)
const REF_WIDTH = 430;
const REF_HEIGHT = 932;

// Scale factor for responsive sizing
const scaleWidth = width / REF_WIDTH;
const scaleHeight = height / REF_HEIGHT;
const scale = Math.min(scaleWidth, scaleHeight); // Use smaller scale to maintain aspect ratio

// Responsive helper functions - scale based on iPhone 15 Plus
const rw = (size) => size * scaleWidth; // Responsive width
const rh = (size) => size * scaleHeight; // Responsive height
const rf = (size) => size * scaleWidth; // Responsive font (use width scale for consistency)
const rp = (size) => size * scaleWidth; // Responsive padding

const reviews = [
  { id: 1, name: 'Sarah', rating: 5, text: 'Plates completely transformed how I track my nutrition. I\'ve lost 20 pounds in 3 months!' },
  { id: 2, name: 'Mike', rating: 5, text: 'The workout tracking is incredible. I can finally see my progress and stay motivated.' },
  { id: 3, name: 'Jessica', rating: 5, text: 'Best fitness app I\'ve ever used. The food scanning feature is a game changer.' },
  { id: 4, name: 'David', rating: 5, text: 'Changed my entire relationship with food and fitness. Highly recommend!' },
  { id: 5, name: 'Emily', rating: 5, text: 'I\'ve never been more consistent with my goals. Plates makes it so easy!' },
  { id: 6, name: 'Alex', rating: 5, text: 'The macro tracking is so accurate. I can finally hit my protein goals consistently.' },
  { id: 7, name: 'Maria', rating: 5, text: 'Love how easy it is to log workouts. The progress tracking keeps me motivated!' },
  { id: 8, name: 'James', rating: 5, text: 'Best investment I\'ve made for my health. The results speak for themselves.' },
  { id: 9, name: 'Lisa', rating: 5, text: 'The food scanner is mind-blowing. It knows exactly what I\'m eating!' },
  { id: 10, name: 'Chris', rating: 5, text: 'Finally an app that makes tracking enjoyable. I look forward to logging my meals!' },
  { id: 11, name: 'Anna', rating: 5, text: 'I\'ve tried every fitness app. This one is by far the best. Worth every penny!' },
  { id: 12, name: 'Ryan', rating: 5, text: 'The workout features are incredible. I can track everything and see real progress.' },
  { id: 13, name: 'Sophia', rating: 5, text: 'Changed my life completely. I\'m healthier, stronger, and more confident!' },
  { id: 14, name: 'Tom', rating: 5, text: 'The community aspect is amazing. So much support and motivation!' },
  { id: 15, name: 'Olivia', rating: 5, text: 'I love how intuitive the app is. Everything is right where I need it.' },
  { id: 16, name: 'Daniel', rating: 5, text: 'The analytics are incredible. I can see exactly how I\'m progressing over time.' },
  { id: 17, name: 'Emma', rating: 5, text: 'Best app for meal planning and tracking. It\'s become essential to my routine!' },
  { id: 18, name: 'Noah', rating: 5, text: 'The workout builder is so flexible. I can create exactly what I need!' },
  { id: 19, name: 'Ava', rating: 5, text: 'I\'ve recommended this to all my friends. It\'s that good!' },
  { id: 20, name: 'Lucas', rating: 5, text: 'The food database is massive. I can find anything I need instantly!' },
];

const features = [
  { 
    title: 'Get Plates', 
    description: 'Join thousands of users transforming their health and fitness with Plates.' 
  },
  { 
    title: 'Track Your Macros', 
    description: 'Scan any meal and instantly get accurate macro breakdowns. Never guess your nutrition again.' 
  },
  { 
    title: 'Track Your Workouts', 
    description: 'Log every exercise, set, and rep. Watch your strength and endurance grow over time.' 
  },
  { 
    title: 'Change Your Life', 
    description: 'Build sustainable habits that lead to lasting results. Your transformation starts here.' 
  },
];

export default function NewSubscriptionScreen({ navigation, route }) {
  // Make subscription context optional for viewing the screen
  let refreshSubscription, checkSubscription, hasActiveSubscription, isChecking;
  try {
    const subscription = useSubscription();
    refreshSubscription = subscription?.refreshSubscription;
    checkSubscription = subscription?.checkSubscription;
    hasActiveSubscription = subscription?.hasActiveSubscription;
    isChecking = subscription?.isChecking;
  } catch (error) {
    console.warn('Subscription context not available:', error);
  }
  
  const { user, signOutUser } = useFirebase();
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [packages, setPackages] = useState([]);
  const [loadingPackages, setLoadingPackages] = useState(true);
  const [offerings, setOfferings] = useState(null);
  const reviewFlatListRef = useRef(null);
  const scrollOffsetRef = useRef(0);
  const autoScrollTimer = useRef(null);
  const [checkedFeatures, setCheckedFeatures] = useState([false, false, false, false]);
  const checkAnims = useRef(features.map(() => new Animated.Value(0))).current;
  const scrollIntervalRef = useRef(null);
  const featureIntervalRef = useRef(null);
  const featureTimeoutsRef = useRef([]);
  const isAppActiveRef = useRef(true);
  const hasShownSuccessAlertRef = useRef(false);
  const lastPurchaseTimeRef = useRef(0);
  const purchaseListenerActiveRef = useRef(false);

  // Initialize RevenueCat and load packages
  useEffect(() => {
    const initializeRevenueCat = async () => {
      try {
        setLoadingPackages(true);
        
        // Configure RevenueCat with user ID
        if (user?.uid) {
          await revenueCatService.configure(user.uid);
        } else {
          await revenueCatService.configure();
        }
        
        // Load offerings and packages - use sale identifier
        const offeringsData = await revenueCatService.getOfferings();
        
        // Try to get the sale offering first, fallback to current
        let targetOffering = null;
        if (offeringsData?.all?.sale) {
          console.log('✅ Using sale offering');
          targetOffering = offeringsData.all.sale;
        } else if (offeringsData?.current) {
          console.log('⚠️ Sale offering not found, using current offering');
          targetOffering = offeringsData.current;
        }
        
        if (targetOffering) {
          setOfferings(offeringsData);
          const availablePackages = targetOffering.availablePackages;
          setPackages(availablePackages);
          console.log('✅ RevenueCat packages loaded:', availablePackages.length);
          
          // Log package details for debugging
          availablePackages.forEach((pkg, index) => {
            console.log(`📦 Package ${index + 1}:`, {
              identifier: pkg.identifier,
              packageType: pkg.packageType,
              hasStoreProduct: !!pkg.storeProduct,
              productId: pkg.storeProduct?.identifier,
              priceString: pkg.storeProduct?.priceString,
              price: pkg.storeProduct?.price,
              currencyCode: pkg.storeProduct?.currencyCode,
              productKeys: pkg.storeProduct ? Object.keys(pkg.storeProduct) : null
            });
          });
          
          // Set default selected plan to first package or annual if available
          if (availablePackages.length > 0) {
            const annualPackage = availablePackages.find(pkg => pkg.packageType === 'ANNUAL');
            const monthlyPackage = availablePackages.find(pkg => pkg.packageType === 'MONTHLY');
            setSelectedPlan(annualPackage?.identifier || monthlyPackage?.identifier || availablePackages[0].identifier);
          }
        } else {
          console.warn('⚠️ No offerings available');
          setPackages([]);
        }
        
        // Set up purchase listener for real-time updates (only once)
        if (!purchaseListenerActiveRef.current) {
          purchaseListenerActiveRef.current = true;
          revenueCatService.setupPurchaseListener(async (customerInfo) => {
            console.log('✅ RevenueCat purchase completed (listener)');
            
            // Debounce: Only process if it's been more than 2 seconds since last purchase
            const now = Date.now();
            if (now - lastPurchaseTimeRef.current < 2000) {
              console.log('⏭️ Skipping duplicate purchase listener callback');
              return;
            }
            lastPurchaseTimeRef.current = now;
            
            // Refresh subscription status with optimistic update
            if (refreshSubscription) {
              const isActive = await refreshSubscription(true);
              
              if (isActive) {
                const { blocking } = route?.params || {};
                
                // Close the screen immediately after successful purchase
                if (!blocking && navigation) {
                  navigation.goBack();
                }
                
                // Don't show alert here - handlePurchase will show it to avoid duplicates
              }
            }
          });
        }
      } catch (error) {
        console.error('Error initializing RevenueCat:', error);
        Alert.alert('Error', 'Failed to load subscription options. Please try again.');
      } finally {
        setLoadingPackages(false);
      }
    };

    initializeRevenueCat();
  }, [navigation, route, user]);

  // Force subscription check when screen loads
  useEffect(() => {
    // Immediately check subscription status when screen loads
    console.log('🔍 SubscriptionScreen: Force checking subscription status on mount...');
    if (checkSubscription) {
      checkSubscription();
    }
  }, [checkSubscription]);

  // Close paywall immediately if user is already subscribed
  useEffect(() => {
    console.log('🔍 SubscriptionScreen: Subscription status changed:', {
      hasActiveSubscription,
      isChecking,
      blocking: route?.params?.blocking
    });
    
    // Wait for subscription check to complete
    if (isChecking) {
      console.log('⏳ SubscriptionScreen: Still checking subscription, waiting...');
      return;
    }
    
    // If user has active subscription, close the paywall immediately
    if (hasActiveSubscription === true) {
      console.log('✅ SubscriptionScreen: User already subscribed - closing paywall immediately');
      const { blocking } = route?.params || {};
      
      // If not a blocking modal, navigate back
      if (!blocking && navigation) {
        console.log('✅ SubscriptionScreen: Navigating back (non-blocking)');
        navigation.goBack();
      } else {
        console.log('✅ SubscriptionScreen: Blocking modal - will be hidden by AuthWrapper');
      }
      // If it's a blocking modal (from AuthWrapper), it will be hidden automatically
      // when hasActiveSubscription becomes true
    } else if (hasActiveSubscription === false) {
      console.log('❌ SubscriptionScreen: User not subscribed - showing paywall');
    } else {
      console.log('⚠️ SubscriptionScreen: Subscription status unknown (null)');
    }
  }, [hasActiveSubscription, isChecking, navigation, route]);

  // Handle app state changes to pause/resume animations
  useEffect(() => {
    const handleAppStateChange = (nextAppState) => {
      if (nextAppState === 'background' || nextAppState === 'inactive') {
        // App is going to background - pause animations
        isAppActiveRef.current = false;
        
        // Clear intervals
        if (scrollIntervalRef.current) {
          clearInterval(scrollIntervalRef.current);
          scrollIntervalRef.current = null;
        }
        if (featureIntervalRef.current) {
          clearInterval(featureIntervalRef.current);
          featureIntervalRef.current = null;
        }
        
        // Clear timeouts
        featureTimeoutsRef.current.forEach(timeout => clearTimeout(timeout));
        featureTimeoutsRef.current = [];
        
        // Stop all animations
        checkAnims.forEach((anim) => anim.stopAnimation());
      } else if (nextAppState === 'active') {
        // App is coming to foreground - resume animations
        isAppActiveRef.current = true;
        
        // Restart scroll animation
        const scrollSpeed = 0.8 * (width / REF_WIDTH);
        const itemWidth = width - rw(40);
        
        if (!scrollIntervalRef.current && reviewFlatListRef.current) {
          scrollIntervalRef.current = setInterval(() => {
            if (isAppActiveRef.current && reviewFlatListRef.current) {
              scrollOffsetRef.current += scrollSpeed;
              
              if (scrollOffsetRef.current >= itemWidth * reviews.length) {
                scrollOffsetRef.current = scrollOffsetRef.current - (itemWidth * reviews.length);
                reviewFlatListRef.current.scrollToOffset({
                  offset: scrollOffsetRef.current,
                  animated: false,
                });
              } else {
                reviewFlatListRef.current.scrollToOffset({
                  offset: scrollOffsetRef.current,
                  animated: false,
                });
              }
            }
          }, 16);
        }
        
        // Restart feature animation
        if (!featureIntervalRef.current) {
          const animateFeatures = () => {
            if (!isAppActiveRef.current) return;
            
            featureTimeoutsRef.current.forEach(timeout => clearTimeout(timeout));
            featureTimeoutsRef.current = [];
            
            checkAnims.forEach((anim) => anim.stopAnimation());
            
            setCheckedFeatures([false, false, false]);
            checkAnims.forEach((anim) => anim.setValue(0));
            
            features.forEach((_, index) => {
              const timeout = setTimeout(() => {
                if (isAppActiveRef.current) {
                  setCheckedFeatures((prev) => {
                    const newChecked = [...prev];
                    newChecked[index] = true;
                    return newChecked;
                  });
                  Animated.spring(checkAnims[index], {
                    toValue: 1,
                    tension: 100,
                    friction: 7,
                    useNativeDriver: true,
                  }).start();
                }
              }, index * 800);
              
              featureTimeoutsRef.current.push(timeout);
            });
          };
          
          animateFeatures();
          
          featureIntervalRef.current = setInterval(() => {
            if (isAppActiveRef.current) {
              animateFeatures();
            }
          }, 5000);
        }
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      subscription.remove();
    };
  }, []);

  // Generic purchase handler that works with any package
  const handlePurchase = async (packageToPurchase) => {
    if (isPurchasing || loadingPackages || !packageToPurchase) return;
    
    setIsPurchasing(true);
    // Reset the success alert flag and update purchase time for this new purchase
    hasShownSuccessAlertRef.current = false;
    lastPurchaseTimeRef.current = Date.now();
    
    try {
      const result = await revenueCatService.purchasePackage(packageToPurchase);
      
      if (result.success) {
        console.log('✅ Purchase successful:', packageToPurchase.identifier);
        
        // Immediately set subscription as active (optimistic update)
        let isActive = false;
        if (refreshSubscription) {
          isActive = await refreshSubscription(true);
        }
        
        // Mark that user has subscribed (prevents sale notification)
        try {
          const { doc, updateDoc } = await import('firebase/firestore');
          const { db } = await import('../config/firebase');
          const AsyncStorage = await import('@react-native-async-storage/async-storage');
          
          if (user?.uid) {
            const userRef = doc(db, 'users', user.uid);
            await updateDoc(userRef, {
              hasSubscribed: true,
              subscribedAt: new Date().toISOString()
            });
            console.log('✅ Marked user as subscribed');
          }
          
          // Clear sale screen flag
          await AsyncStorage.default.removeItem('showSaleScreen');
          console.log('✅ Cleared sale screen flag');
        } catch (error) {
          console.log('⚠️ Could not mark user as subscribed:', error);
        }
        
        const { blocking } = route?.params || {};
        
        // Close the screen immediately after successful purchase
        if (!blocking && navigation) {
          navigation.goBack();
        }
        
        // Show success message only once after navigation (non-blocking)
        // Use a timeout to ensure we only show one alert even if called multiple times
        if (!hasShownSuccessAlertRef.current) {
          hasShownSuccessAlertRef.current = true;
          setTimeout(() => {
            // Double-check flag before showing alert
            if (hasShownSuccessAlertRef.current) {
              Alert.alert(
                'Purchase Successful',
                'Thank you for subscribing to Plates!',
                [{ text: 'OK', onPress: () => {
                  // Reset flag after alert is dismissed
                  hasShownSuccessAlertRef.current = false;
                }}]
              );
            }
          }, 500);
        }
      } else if (result.cancelled) {
        console.log('Purchase cancelled by user');
      } else {
        Alert.alert('Purchase Failed', result.error || 'Your subscription could not be completed.');
      }
    } catch (error) {
      console.error('Error purchasing subscription:', error);
      Alert.alert('Purchase Error', error.message || 'An unexpected error occurred during purchase.');
    } finally {
      setIsPurchasing(false);
    }
  };

  const handleMonthlyPurchase = async () => {
    // Get monthly package - check sale offering first, then current
    let monthlyPackage = null;
    if (offerings?.all?.sale?.monthly) {
      monthlyPackage = offerings.all.sale.monthly;
    } else if (offerings?.current?.monthly) {
      monthlyPackage = offerings.current.monthly;
    } else {
      monthlyPackage = packages.find(pkg => pkg.packageType === 'MONTHLY');
    }
    
    if (!monthlyPackage) {
      Alert.alert('Error', 'Monthly subscription not available. Please try again.');
      return;
    }
    
    await handlePurchase(monthlyPackage);
  };

  const handleYearlyPurchase = async () => {
    // Get annual package - check sale offering first, then current
    let annualPackage = null;
    if (offerings?.all?.sale?.annual) {
      annualPackage = offerings.all.sale.annual;
    } else if (offerings?.current?.annual) {
      annualPackage = offerings.current.annual;
    } else {
      annualPackage = packages.find(pkg => pkg.packageType === 'ANNUAL');
    }
    
    if (!annualPackage) {
      Alert.alert('Error', 'Yearly subscription not available. Please try again.');
      return;
    }
    
    await handlePurchase(annualPackage);
  };


  const handleRestorePurchase = async () => {
    if (isPurchasing) return;
    
    setIsPurchasing(true);
    try {
      console.log('🔄 Restoring purchases through RevenueCat...');
      
      const result = await revenueCatService.restorePurchases();
      
      if (result.success) {
        console.log('✅ RevenueCat restore successful, checking subscription status...');
        
        // Refresh subscription status with optimistic update
        let isActive = false;
        if (refreshSubscription) {
          isActive = await refreshSubscription(true);
        }
        
        const { blocking } = route?.params || {};
        
        // Close the paywall immediately after successful restore
        if (!blocking && navigation) {
          navigation.goBack();
        }
        
        // Show success message after navigation (non-blocking)
        setTimeout(() => {
          Alert.alert(
            isActive ? 'Purchases Restored' : 'Restore Complete',
            isActive 
              ? 'Your subscription has been restored successfully!' 
              : 'Restore completed. Please check your subscription status.',
            [{ text: 'OK' }]
          );
        }, 300);
      } else {
        console.error('❌ RevenueCat restore failed:', result.error);
        Alert.alert('Restore Failed', result.error || 'Failed to restore purchases. Please try again.');
      }
    } catch (error) {
      console.error('❌ Error restoring purchases:', error);
      Alert.alert('Error', error.message || 'Failed to restore purchases. Please try again.');
    } finally {
      setIsPurchasing(false);
    }
  };


  // Auto-scroll reviews continuously with smooth scrolling
  useEffect(() => {
    const startScrollAnimation = () => {
      const scrollSpeed = 0.8 * (width / REF_WIDTH); // pixels per frame, scaled
      const itemWidth = width - rw(40);
      
      if (scrollIntervalRef.current) {
        clearInterval(scrollIntervalRef.current);
      }
      
      scrollIntervalRef.current = setInterval(() => {
        if (isAppActiveRef.current && reviewFlatListRef.current) {
          scrollOffsetRef.current += scrollSpeed;
          
          // If we've scrolled past the first set of reviews, reset to beginning seamlessly
          if (scrollOffsetRef.current >= itemWidth * reviews.length) {
            scrollOffsetRef.current = scrollOffsetRef.current - (itemWidth * reviews.length);
            reviewFlatListRef.current.scrollToOffset({
              offset: scrollOffsetRef.current,
              animated: false,
            });
          } else {
            reviewFlatListRef.current.scrollToOffset({
              offset: scrollOffsetRef.current,
              animated: false,
            });
          }
        }
      }, 16); // ~60fps for smooth scrolling
    };

    startScrollAnimation();

    return () => {
      if (scrollIntervalRef.current) {
        clearInterval(scrollIntervalRef.current);
        scrollIntervalRef.current = null;
      }
    };
  }, []);


  const renderReview = ({ item }) => {
    return (
      <View style={styles.reviewCard}>
        <View style={styles.reviewHeader}>
          <Text style={styles.reviewName}>{item.name}</Text>
          <View style={styles.starsContainer}>
            {[...Array(item.rating)].map((_, i) => (
              <Ionicons key={i} name="star" size={12} color="#FFD700" />
            ))}
          </View>
        </View>
        <Text style={styles.reviewText}>{item.text}</Text>
      </View>
    );
  };

  // Animate features being checked off one by one, looping continuously
  useEffect(() => {
    const animateFeatures = () => {
      if (!isAppActiveRef.current) return;
      
      // Clear any existing timeouts
      featureTimeoutsRef.current.forEach(timeout => clearTimeout(timeout));
      featureTimeoutsRef.current = [];
      
      // Stop any running animations
      checkAnims.forEach((anim) => anim.stopAnimation());
      
      // Reset all features
      setCheckedFeatures([false, false, false]);
      checkAnims.forEach((anim) => anim.setValue(0));
      
      // Animate each feature with delay
      features.forEach((_, index) => {
        const timeout = setTimeout(() => {
          if (isAppActiveRef.current) {
            setCheckedFeatures((prev) => {
              const newChecked = [...prev];
              newChecked[index] = true;
              return newChecked;
            });
            Animated.spring(checkAnims[index], {
              toValue: 1,
              tension: 100,
              friction: 7,
              useNativeDriver: true,
            }).start();
          }
        }, index * 800); // 800ms delay between each check
        
        featureTimeoutsRef.current.push(timeout);
      });
    };

    const startFeatureAnimation = () => {
      // Initial animation
      animateFeatures();

      // Loop animation every 5 seconds (3 features * 800ms + 1 second buffer)
      if (featureIntervalRef.current) {
        clearInterval(featureIntervalRef.current);
      }
      
      featureIntervalRef.current = setInterval(() => {
        if (isAppActiveRef.current) {
          animateFeatures();
        }
      }, 5000);
    };

    startFeatureAnimation();

    return () => {
      if (featureIntervalRef.current) {
        clearInterval(featureIntervalRef.current);
        featureIntervalRef.current = null;
      }
      featureTimeoutsRef.current.forEach(timeout => clearTimeout(timeout));
      featureTimeoutsRef.current = [];
    };
  }, []);

  const renderFeature = (feature, index) => {
    const isChecked = checkedFeatures[index];
    const isLast = index === features.length - 1;
    
    return (
      <View key={index} style={styles.featureItem}>
        <View style={styles.featureLeft}>
          <View style={styles.featureNumber}>
            {isChecked ? (
              <Animated.View
                style={[
                  styles.checkmarkContainer,
                  {
                    opacity: checkAnims[index],
                    transform: [
                      {
                        scale: checkAnims[index].interpolate({
                          inputRange: [0, 1],
                          outputRange: [0, 1],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <Ionicons name="checkmark" size={16} color="#FFFFFF" />
              </Animated.View>
            ) : (
              <Text style={styles.featureNumberText}>{index + 1}</Text>
            )}
          </View>
          {!isLast && (
            <View style={styles.connectorLine}>
              <Animated.View
                style={[
                  styles.connectorLineFill,
                  {
                    transform: [
                      {
                        scaleY: checkAnims[index],
                      },
                    ],
                  },
                ]}
              />
            </View>
          )}
        </View>
        <View style={styles.featureContent}>
          <Text style={styles.featureTitle}>{feature.title}</Text>
          <Text style={styles.featureDescription}>{feature.description}</Text>
        </View>
      </View>
    );
  };

  return (
    <LinearGradient
      colors={['#F8F9FA', '#E9ECEF', '#DEE2E6']}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={styles.container}
    >
      
      <View style={styles.contentContainer}>
        {/* Title with Icon */}
        <View style={styles.titleContainer}>
          <View style={styles.titleRow}>
            <Image 
              source={require('../../assets/platesss.jpg')}
              style={styles.titleIcon}
              resizeMode="cover"
            />
            <Text style={styles.title}>Plates</Text>
          </View>
          <View style={styles.titleTextContainer}>
            <Text style={styles.quote}>Be addicted to bettering yourself everyday</Text>
            <Text style={styles.author}>- Moustapha Gueye</Text>
          </View>
        </View>

        {/* Features List */}
        <View style={styles.featuresContainer}>
          {features.map((feature, index) => renderFeature(feature, index))}
        </View>

        {/* Reviews Carousel */}
        <View style={styles.reviewsContainer}>
          <FlatList
            ref={reviewFlatListRef}
            data={[...reviews, ...reviews, ...reviews]} // Duplicate for seamless loop
            renderItem={renderReview}
            keyExtractor={(item, index) => `review-${item.id}-${index}`}
            horizontal
            showsHorizontalScrollIndicator={false}
            scrollEnabled={false}
            getItemLayout={(data, index) => {
              const itemWidth = width - rw(40);
              return {
                length: itemWidth,
                offset: itemWidth * index,
                index,
              };
            }}
            removeClippedSubviews={false}
            contentContainerStyle={{ paddingHorizontal: rw(20) }}
          />
        </View>

        {/* Bottom Section - Subscriptions, Redeem Code, and Links */}
        <View style={styles.bottomSection}>
          {/* Subscription Options - Dynamically rendered from RevenueCat */}
          <View style={styles.subscriptionOptions}>
            {/* Dynamically render packages from RevenueCat */}
            {loadingPackages ? (
              <View style={styles.loadingContainer}>
                <Text style={styles.loadingText}>Loading subscription options...</Text>
              </View>
            ) : packages.length === 0 ? (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>No subscription options available</Text>
              </View>
            ) : (
              packages.map((pkg, index) => {
                const isAnnual = pkg.packageType === 'ANNUAL';
                const isMonthly = pkg.packageType === 'MONTHLY';
                const isSelected = selectedPlan === pkg.identifier;
                const product = pkg.storeProduct;
                
                // Hardcoded prices as fallback (update these to match your actual prices)
                const HARDCODED_PRICES = {
                  MONTHLY: '$5.99',
                  ANNUAL: '$24.99',
                };
                
                // Get price string from StoreKit, fallback to hardcoded prices
                let priceString = product?.priceString;
                if (!priceString) {
                  // Use hardcoded prices as fallback
                  if (isMonthly) {
                    priceString = HARDCODED_PRICES.MONTHLY;
                  } else if (isAnnual) {
                    priceString = HARDCODED_PRICES.ANNUAL;
                  } else {
                    priceString = 'N/A';
                  }
                  console.log('📋 Using hardcoded price for', pkg.identifier, ':', priceString);
                }
                
                // Calculate monthly equivalent for annual
                let monthlyPrice = null;
                if (isAnnual) {
                  if (product?.price) {
                    // Use actual price from StoreKit
                    monthlyPrice = `$${(parseFloat(product.price) / 12).toFixed(2)} /mo`;
                  } else {
                    // Use hardcoded price for calculation
                    const annualPrice = parseFloat(HARDCODED_PRICES.ANNUAL.replace('$', ''));
                    monthlyPrice = `$${(annualPrice / 12).toFixed(2)} /mo`;
                  }
                }
                
                return (
                  <TouchableOpacity
                    key={pkg.identifier}
                    style={[
                      styles.subscriptionOption,
                      isAnnual && styles.subscriptionOptionYearly,
                      isSelected && (isAnnual ? styles.subscriptionOptionSelectedYearly : styles.subscriptionOptionSelected)
                    ]}
                    onPress={() => {
                      setSelectedPlan(pkg.identifier);
                      handlePurchase(pkg);
                    }}
                    disabled={isPurchasing}
                  >
                    {/* Sale badge for both plans */}
                    <View style={[styles.saveBadge, isMonthly && styles.saveBadgeMonthly]}>
                      <Text style={styles.saveBadgeText}>
                        {isAnnual ? '⚡ LIMITED TIME - 50% OFF' : '⚡ LIMITED TIME SALE'}
                      </Text>
                    </View>
                    <View style={styles.optionContent}>
                      <View style={styles.optionTitleContainer}>
                        <Text style={isAnnual ? styles.optionTitleYearly : styles.optionTitle}>
                          {isAnnual ? 'Yearly' : isMonthly ? 'Monthly' : pkg.identifier}
                        </Text>
                      </View>
                      {monthlyPrice && (
                        <View style={styles.yearlyDetails}>
                          <Text style={styles.yearlyDetailText}>{monthlyPrice}</Text>
                        </View>
                      )}
                      {/* Show free trial if available */}
                      {product?.introPrice && product.introPrice.periodNumberOfUnits > 0 && (
                        <Text style={styles.trialText}>
                          {product.introPrice.periodNumberOfUnits} {product.introPrice.periodUnit === 'DAY' ? 'day' : 
                           product.introPrice.periodUnit === 'WEEK' ? 'week' : 
                           product.introPrice.periodUnit === 'MONTH' ? 'month' : ''} free trial
                        </Text>
                      )}
                    </View>
                    <View style={styles.priceContainer}>
                      <Text style={isAnnual ? styles.optionPriceYearly : styles.optionPrice}>
                        {priceString}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </View>

          {/* Links */}
          <View style={styles.linksContainer}>
            <TouchableOpacity onPress={() => Linking.openURL('https://www.apple.com/legal/internet-services/itunes/dev/stdeula/')}>
              <Text style={styles.linkText}>Terms of Use</Text>
            </TouchableOpacity>
            <Text style={styles.linkSeparator}>•</Text>
            <TouchableOpacity onPress={() => Linking.openURL('https://www.mouslifejournal.com/privacy.html')}>
              <Text style={styles.linkText}>Privacy Policy</Text>
            </TouchableOpacity>
            <Text style={styles.linkSeparator}>•</Text>
            <TouchableOpacity onPress={handleRestorePurchase}>
              <Text style={styles.linkText}>Restore Purchase</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    flex: 1,
    paddingTop: rh(80),
    paddingBottom: rh(20),
    paddingHorizontal: rw(20),
  },
  titleContainer: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 0,
    marginBottom: rh(24),
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: rh(12),
  },
  titleIcon: {
    width: rw(70),
    height: rw(70),
    marginRight: rw(16),
    borderRadius: rw(14),
    overflow: 'hidden',
    backgroundColor: 'transparent',
  },
  titleTextContainer: {
    flexDirection: 'column',
    alignItems: 'center',
    marginTop: rh(8),
    marginBottom: 0,
  },
  title: {
    fontSize: rf(48),
    fontWeight: '700',
    color: '#000000',
    fontFamily: Platform.OS === 'ios' ? 'Avenir Next' : 'Roboto',
    letterSpacing: rf(8),
  },
  subtitle: {
    fontSize: rf(16),
    fontWeight: '400',
    color: '#6B7280',
    marginBottom: rh(4),
  },
  quote: {
    fontSize: rf(14),
    fontWeight: '300',
    color: '#6B7280',
    fontStyle: 'italic',
    marginTop: rh(4),
  },
  author: {
    fontSize: rf(12),
    fontWeight: '400',
    color: '#9CA3AF',
    marginTop: rh(2),
  },
  iconContainer: {
    alignItems: 'center',
    marginTop: rh(20),
    marginBottom: rh(20),
  },
  featureIcon: {
    width: rw(100),
    height: rw(100),
  },
  featuresContainer: {
    marginTop: rh(-8),
    marginBottom: 0,
  },
  reviewsContainer: {
    marginTop: 0,
    marginBottom: rh(12),
    height: rh(120),
  },
  reviewCard: {
    width: width - rw(40),
    backgroundColor: '#F9FAFB',
    borderRadius: rw(12),
    padding: rp(16),
    marginRight: rw(20),
    minHeight: rh(100),
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: rh(8),
  },
  reviewName: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#000000',
  },
  starsContainer: {
    flexDirection: 'row',
    gap: rw(2),
  },
  reviewText: {
    fontSize: rf(12),
    color: '#374151',
    lineHeight: rf(16),
  },
  featureItem: {
    flexDirection: 'row',
    marginBottom: rh(18),
    alignItems: 'flex-start',
  },
  featureLeft: {
    alignItems: 'center',
    marginRight: rw(12),
  },
  featureNumber: {
    width: rw(28),
    height: rw(28),
    borderRadius: rw(14),
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkmarkContainer: {
    width: rw(28),
    height: rw(28),
    borderRadius: rw(14),
    backgroundColor: '#10B981',
    justifyContent: 'center',
    alignItems: 'center',
  },
  connectorLine: {
    width: rw(2),
    height: rh(24),
    backgroundColor: '#E5E7EB',
    marginTop: rh(4),
    overflow: 'hidden',
  },
  connectorLineFill: {
    width: '100%',
    height: '100%',
    backgroundColor: '#10B981',
    transformOrigin: 'bottom',
  },
  featureNumberText: {
    fontSize: rf(14),
    fontWeight: '700',
    color: '#FFFFFF',
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    fontSize: rf(16),
    fontWeight: '700',
    color: '#000000',
    marginBottom: rh(4),
  },
  featureDescription: {
    fontSize: rf(12),
    color: '#6B7280',
    lineHeight: rf(16),
  },
  subscriptionOptions: {
    marginBottom: rh(16),
  },
  subscriptionOption: {
    backgroundColor: '#FFFFFF',
    borderWidth: rw(2),
    borderColor: '#E5E7EB',
    borderRadius: rw(12),
    paddingVertical: rh(14),
    paddingHorizontal: rw(18),
    marginBottom: rh(12),
    position: 'relative',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: rh(60),
  },
  subscriptionOptionMonthly: {
    paddingVertical: rh(12),
    minHeight: rh(50),
  },
  subscriptionOptionSelected: {
    borderColor: '#000000',
    backgroundColor: '#000000',
  },
  subscriptionOptionYearly: {
    borderColor: '#000000',
    backgroundColor: '#000000',
  },
  saveBadge: {
    position: 'absolute',
    top: rh(-10),
    left: rw(18),
    backgroundColor: '#FF3B30',
    borderRadius: rw(10),
    paddingHorizontal: rw(10),
    paddingVertical: rh(4),
    zIndex: 10,
    shadowColor: '#FF3B30',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  saveBadgeMonthly: {
    backgroundColor: '#FF9500',
    shadowColor: '#FF9500',
  },
  saveBadgeText: {
    fontSize: rf(9),
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  optionContent: {
    flex: 1,
  },
  priceContainer: {
    alignItems: 'flex-end',
    marginRight: rw(12),
  },
  yearlyDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: rh(4),
    gap: rw(6),
  },
  yearlyDetailText: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#FFFFFF',
  },
  optionTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: rh(4),
  },
  optionTitle: {
    fontSize: rf(18),
    fontWeight: '600',
    color: '#000000',
  },
  firstWeekFreeText: {
    fontSize: rf(14),
    fontWeight: '500',
    color: '#8E8E93',
  },
  firstMonthFreeText: {
    fontSize: rf(14),
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.8)',
  },
  optionTitleYearly: {
    fontSize: rf(18),
    fontWeight: '600',
    color: '#FFFFFF',
  },
  optionPrice: {
    fontSize: rf(16),
    fontWeight: '700',
    color: '#6B7280',
  },
  optionPriceYearly: {
    fontSize: rf(16),
    fontWeight: '700',
    color: '#FFFFFF',
  },
  optionPriceSubtext: {
    fontSize: rf(12),
    color: '#6B7280',
    marginTop: rh(2),
  },
  optionPriceSubtextSelected: {
    color: '#FFFFFF',
  },
  radioButton: {
    width: rw(24),
    height: rw(24),
    borderRadius: rw(12),
    borderWidth: rw(2),
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioButtonSelected: {
    borderColor: '#FFFFFF',
    backgroundColor: '#FFFFFF',
  },
  radioButtonYearly: {
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  radioButtonSelectedYearly: {
    borderColor: '#FFFFFF',
    backgroundColor: '#FFFFFF',
  },
  bottomSection: {
    paddingTop: rh(4),
    paddingBottom: rh(20),
  },
  loadingContainer: {
    padding: rp(20),
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: rf(16),
    color: '#6B7280',
  },
  errorContainer: {
    padding: rp(20),
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    fontSize: rf(16),
    color: '#EF4444',
  },
  trialText: {
    fontSize: rf(12),
    color: '#10B981',
    fontWeight: '600',
    marginTop: rh(4),
  },
  subscriptionOptions: {
    marginBottom: 16,
  },
  linksContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: rw(12),
    marginBottom: 0,
  },
  linkText: {
    fontSize: rf(12),
    color: '#6B7280',
    textDecorationLine: 'underline',
  },
  linkSeparator: {
    fontSize: 12,
    color: '#9CA3AF',
  },
});
