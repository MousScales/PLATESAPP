import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Image,
  Dimensions,
  StatusBar,
  Animated,
  Easing,
  Modal,
  Platform,
  FlatList
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as AppleAuthentication from 'expo-apple-authentication';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFirebase } from '../context/FirebaseContext';
import { userDataService } from '../services/userDataService';
import { RESPONSIVE, getResponsiveDimensions } from '../utils/responsive';
import { responsiveStyles } from '../utils/responsiveStyles';

// Import images from Discover from Canva folder
const trackFoodImage = require('../../assets/Zip archive/track2.2.png');
const trackWorkoutImage = require('../../assets/Zip archive/track1.2.png');
const share1Image = require('../../assets/front/Discover from Canva/share1.png');
const share2Image = require('../../assets/front/Discover from Canva/share2.png');
const aiImage = require('../../assets/front/Discover from Canva/ai.png');

const { width, height } = Dimensions.get('window');
const dimensions = getResponsiveDimensions();

const LoginScreen = () => {
  const { signInAnonymouslyUser, signInWithApple: firebaseSignInWithApple, loading, isAuthenticated, user } = useFirebase();
  const [isLoading, setIsLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('signup'); // 'signup' or 'signin'
  const [isAppleSignInAvailable, setIsAppleSignInAvailable] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isScrolling, setIsScrolling] = useState(false);
  const [currentGradient, setCurrentGradient] = useState(['#000000', '#1a1a1a', '#2d2d2d']); // Initial gradient
  const [nextGradient, setNextGradient] = useState(['#000000', '#1a1a1a', '#2d2d2d']); // Next gradient for cross-fade
  const fadeAnim = useState(new Animated.Value(0))[0];
  const slideUpAnim = useState(new Animated.Value(50))[0];
  const textFadeAnim = useState(new Animated.Value(1))[0];
  const gradientFadeAnim = useState(new Animated.Value(1))[0];
  const modalSlideAnim = useState(new Animated.Value(0))[0];
  const flatListRef = useRef(null);
  const isMountedRef = useRef(true);
  const autoScrollInterval = useRef(null);
  const isTransitioningRef = useRef(false);
  const hasInitialized = useRef(false);

  const slides = [
    {
      title: (
        <>
          {'Track every '}
          <Text style={styles.highlightText}>set</Text>
          {', every '}
          <Text style={styles.accentText}>weight</Text>
          {' and every gain'}
        </>
      ),
      subtitle: 'Monitor your progress and watch your strength grow over time',
      gradient: ['#000000', '#1a1a1a', '#2d2d2d'], // Dark black-gray
      image: trackWorkoutImage
    },
    {
      title: (
        <>
          {'Track each '}
          <Text style={styles.highlightText}>meal</Text>
          {' and hit your '}
          <Text style={styles.accentText}>nutrition goals</Text>
        </>
      ),
      subtitle: 'Stay on top of your macros and reach your body composition targets',
      gradient: ['#0a0f1c', '#1a1f2e', '#2a2f3e'], // Dark navy-blue
      image: trackFoodImage
    },
    {
      title: (
        <>
          {'Share your '}
          <Text style={styles.accentText}>fitness journey</Text>
          {' with others and join our '}
          <Text style={styles.highlightText}>community</Text>
        </>
      ),
      subtitle: 'Get motivated, find workout partners, and celebrate wins together',
      gradient: ['#1a0f1a', '#2a1f2a', '#3a2f3a'], // Dark purple-maroon
      image: share1Image,
      image2: share2Image,
      hasTwoImages: true
    },
    {
      title: (
        <>
          <Text style={styles.highlightText}>AI powered</Text>
          {' calorie tracking '}
          <Text style={styles.accentText}>system</Text>
        </>
      ),
      subtitle: 'Smart food recognition and automatic macro calculations',
      gradient: ['#0f1a1a', '#1f2a2a', '#2f3a3a'], // Dark teal-green
      image: aiImage
    }
  ];

  // Create extended slides array for infinite scroll
  const extendedSlides = [...slides, ...slides, ...slides]; // Triple the slides for seamless loop

  useEffect(() => {
    // Initialize gradients
    if (!hasInitialized.current) {
      const initialGradient = slides[0].gradient;
      setCurrentGradient(initialGradient);
      setNextGradient(initialGradient);
      hasInitialized.current = true;
    }
    
    // Fade in animation
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.timing(slideUpAnim, {
        toValue: 0,
        duration: 1000,
        delay: 300,
        useNativeDriver: true,
      }),
    ]).start();

    // Auto-rotate slides every 5 seconds (allows time for full sequence + 1-2 sec display)
    autoScrollInterval.current = setInterval(() => {
      if (!isScrolling && !isTransitioningRef.current) {
        const nextSlide = (currentSlide + 1) % slides.length;
        triggerTransition(nextSlide);
      }
    }, 5000);

    // Check if Apple Sign-In is available
    const checkAppleSignInAvailability = async () => {
      try {
        const isAvailable = await AppleAuthentication.isAvailableAsync();
        setIsAppleSignInAvailable(isAvailable);
      } catch (error) {
        console.log('Apple Sign-In not available:', error);
        setIsAppleSignInAvailable(false);
      }
    };

    checkAppleSignInAvailability();
    
    return () => {
      isMountedRef.current = false;
      if (autoScrollInterval.current) {
        clearInterval(autoScrollInterval.current);
      }
    };
  }, [currentSlide, isScrolling]);

  // Manual transition function: Text fades out → Image swipes → Text fades in
  const triggerTransition = useRef((targetSlide) => {
    if (isTransitioningRef.current) return;
    isTransitioningRef.current = true;
    
    const newGradient = slides[targetSlide].gradient;
    
    // Step 1: Fade out text (400ms)
    Animated.timing(textFadeAnim, {
      toValue: 0,
      duration: 400,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: true,
    }).start(() => {
      // Step 2: Set next gradient and fade out overlay (200ms)
      setNextGradient(newGradient);
      Animated.timing(gradientFadeAnim, {
        toValue: 0,
        duration: 200,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }).start(() => {
        // Step 3: Update base gradient to new one (now both layers have new gradient)
        setCurrentGradient(newGradient);
        setCurrentSlide(targetSlide);
        
        // Step 4: Trigger image scroll
        const nextIndex = targetSlide + slides.length;
        if (flatListRef.current) {
          flatListRef.current.scrollToIndex({ 
            index: nextIndex, 
            animated: true 
          });
        }
        
        // Step 5: Wait for scroll animation to complete (700ms), then fade in gradient and text
        setTimeout(() => {
          Animated.parallel([
            Animated.timing(gradientFadeAnim, {
              toValue: 1,
              duration: 500,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.timing(textFadeAnim, {
              toValue: 1,
              duration: 600,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
          ]).start(() => {
            // Step 6: Transition complete, ready for next cycle
            isTransitioningRef.current = false;
          });
        }, 700);
      });
    });
  }).current;

  const onViewableItemsChanged = useRef(({ viewableItems }) => {
    if (viewableItems.length > 0 && !isTransitioningRef.current) {
      const index = viewableItems[0].index;
      const actualSlide = index % slides.length;
      setCurrentSlide(actualSlide);
      
      // If we're at the end of the extended array, jump back to middle set without animation
      if (index >= slides.length * 2 && flatListRef.current) {
        setTimeout(() => {
          flatListRef.current.scrollToIndex({ 
            index: slides.length, 
            animated: false 
          });
        }, 100);
      }
    }
  }).current;

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 50
  }).current;

  const handleStartJourney = () => {
    setModalType('signup');
    setShowModal(true);
    Animated.spring(modalSlideAnim, {
      toValue: 1,
      tension: 50,
      friction: 10,
      useNativeDriver: true,
    }).start();
  };

  const handleSignInClick = () => {
    setModalType('signin');
    setShowModal(true);
    Animated.spring(modalSlideAnim, {
      toValue: 1,
      tension: 50,
      friction: 10,
      useNativeDriver: true,
    }).start();
  };

  const handleCloseModal = () => {
    Animated.spring(modalSlideAnim, {
      toValue: 0,
      tension: 50,
      friction: 10,
      useNativeDriver: true,
    }).start(() => {
      setShowModal(false);
    });
  };


  const handleSignInWithApple = async () => {
    if (isLoading) return;
    
    setIsLoading(true);
    setShowModal(false);
    
    try {
      if (!isAppleSignInAvailable) {
        // Anonymous sign-in fallback
        console.log('🍎 Apple Sign-In not available, using anonymous fallback');
        const result = await signInAnonymouslyUser();
        if (result.success) {
          // Clear old data for new user
          await userDataService.clearUserData();
          
          const hasCompletedOnboarding = await AsyncStorage.getItem('onboardingCompleted');
          if (hasCompletedOnboarding !== 'true') {
            await AsyncStorage.setItem('startOnboarding', 'true');
            await AsyncStorage.setItem('onboardingUserData', JSON.stringify({}));
            await AsyncStorage.setItem('onboardingTrigger', Date.now().toString());
          }
        }
        return;
      }

      // Apple Sign-In
      console.log('🍎 Starting Apple Sign-In...');
      const appleCredential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });

      console.log('🍎 Apple credential received:', {
        user: appleCredential.user,
        email: appleCredential.email,
        fullName: appleCredential.fullName
      });

      // Sign in to Firebase with Apple credential
      console.log('🔥 Signing in to Firebase with Apple credential...');
      const firebaseResult = await firebaseSignInWithApple(appleCredential);
      
      if (!firebaseResult.success) {
        console.error('❌ Firebase Apple Sign-In failed:', firebaseResult.error);
        Alert.alert('Sign In Error', firebaseResult.error);
        return;
      }

      console.log('✅ Firebase Apple Sign-In successful:', firebaseResult.user.uid);
      
      // Clear old data for new user
      await userDataService.clearUserData();
      
      // Show warning if using anonymous fallback
      if (firebaseResult.warning) {
        console.log('⚠️ Warning:', firebaseResult.warning);
        // You could show a toast or alert here if you want to inform the user
      }

      // Check onboarding status from Firebase
      const hasCompletedOnboarding = await userDataService.hasCompletedOnboarding(firebaseResult.user.uid);
      
      if (!hasCompletedOnboarding) {
        // User needs onboarding
        console.log('📝 User needs onboarding, setting flags...');
        const onboardingProgress = await AsyncStorage.getItem('onboardingProgress');
        const goalsProgress = await AsyncStorage.getItem('onboardingGoalsProgress');
        
        const userData = {
          fullName: appleCredential.fullName,
          email: appleCredential.email,
          user: appleCredential.user,
        };
        
        // Set user data first
        await AsyncStorage.setItem('onboardingUserData', JSON.stringify(userData));
        
        // Small delay to ensure AuthWrapper is ready
        await new Promise(resolve => setTimeout(resolve, 100));
        
        if (goalsProgress) {
          await AsyncStorage.setItem('resumeOnboardingGoals', 'true');
        } else if (onboardingProgress) {
          await AsyncStorage.setItem('resumeOnboarding', 'true');
        } else {
          await AsyncStorage.setItem('startOnboarding', 'true');
        }
        
        // Set trigger to ensure AuthWrapper detects the change
        await AsyncStorage.setItem('onboardingTrigger', Date.now().toString());
        
        console.log('✅ Onboarding flags set, AuthWrapper should detect them');
      } else {
        console.log('✅ User already completed onboarding');
      }
      
    } catch (error) {
      console.error('❌ Sign-in error (detailed):', {
        message: error?.message,
        code: error?.code,
        domain: error?.domain,
        userInfo: error?.userInfo,
        raw: JSON.stringify(error, null, 2),
      });

      if (error?.code === 'ERR_REQUEST_CANCELED') {
        // User canceled the Apple sign-in sheet; no alert needed
        return;
      }

      const friendlyMessage =
        error?.message ||
        'Failed to sign in. Please check your internet connection and try again.';

      Alert.alert('Sign In Error', friendlyMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Base Gradient Background - Always visible to prevent white flash */}
      <LinearGradient
        colors={currentGradient}
        style={[StyleSheet.absoluteFill, styles.gradient]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />
      
      {/* Animated Gradient Overlay - Cross-fades to new colors */}
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: gradientFadeAnim }]}>
        <LinearGradient
          colors={nextGradient}
          style={styles.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        />
      </Animated.View>

      <StatusBar 
        barStyle="light-content"
        backgroundColor="transparent"
        translucent
      />

      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        {/* Top Bar - Plates left, Sign in right */}
        <View style={styles.topBar}>
          <Text style={styles.appTitle}>
            PLATES
          </Text>
          <TouchableOpacity
            style={styles.signInButton}
            onPress={handleSignInClick}
          >
            <Text style={styles.signInText}>
              Sign in
            </Text>
          </TouchableOpacity>
        </View>

          {/* Middle - Text and Image Carousel */}
          <View style={styles.carouselWrapper}>
            {/* Text section with fade animation */}
            <Animated.View style={[styles.textSection, { opacity: textFadeAnim }]}>
              <Text style={styles.heroText}>
                {slides[currentSlide].title}
              </Text>
              <Text style={styles.subtitleText}>
                {slides[currentSlide].subtitle}
              </Text>
            </Animated.View>

            {/* Image carousel that slides */}
            <View style={styles.imageCarouselWrapper}>
              <FlatList
                ref={flatListRef}
                data={extendedSlides}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onViewableItemsChanged={onViewableItemsChanged}
                viewabilityConfig={viewabilityConfig}
                keyExtractor={(item, index) => `slide-${index}`}
                decelerationRate={0.95}
                snapToInterval={width}
                snapToAlignment="start"
                initialScrollIndex={slides.length}
                getItemLayout={(data, index) => ({
                  length: width,
                  offset: width * index,
                  index,
                })}
                removeClippedSubviews={false}
                onScrollBeginDrag={() => setIsScrolling(true)}
                onScrollEndDrag={() => setIsScrolling(false)}
                renderItem={({ item, index }) => {
                  const actualSlide = index % slides.length;
                  const slide = slides[actualSlide];
                  const slideImage = slide.image;
                  
                  return (
                    <View style={[styles.imageSlideItem, { width }]}>
                      {slide.hasTwoImages ? (
                        <View style={styles.twoImageContainer}>
                          <View style={[styles.imageWrapper, styles.imageWrapperLarge]}>
                            <Image
                              source={slideImage}
                              style={[styles.slideImageLarge, { borderRadius: 15 }]}
                              resizeMode="cover"
                            />
                          </View>
                          <View style={[styles.imageWrapper, styles.imageWrapperSmall]}>
                            <Image
                              source={slide.image2}
                              style={[styles.slideImageSmall, { borderRadius: 15 }]}
                              resizeMode="cover"
                            />
                          </View>
                        </View>
                      ) : (
                        <View style={[styles.imageWrapper, styles.imageWrapperSingle]}>
                          <Image
                            source={slideImage}
                            style={[styles.slideImage, { borderRadius: 15 }]}
                            resizeMode="cover"
                          />
                        </View>
                      )}
                    </View>
                  );
                }}
              />
            </View>
          </View>

        </Animated.View>

        {/* Bottom - Get started button - Positioned absolutely at bottom */}
        <View style={styles.bottomContainer}>
          <TouchableOpacity
            style={styles.getStartedButton}
            onPress={handleStartJourney}
          >
            <Text style={styles.getStartedText}>
              Get started
            </Text>
          </TouchableOpacity>
          <Text style={styles.footerText}>
            Join Plates to transform your body today.
          </Text>
        </View>

      {/* Half-Screen Sign In/Sign Up Modal */}
      <Modal
        visible={showModal}
        transparent={true}
        animationType="none"
        onRequestClose={handleCloseModal}
      >
        <TouchableOpacity 
          style={styles.halfModalOverlay} 
          activeOpacity={1} 
          onPress={handleCloseModal}
        >
          <Animated.View 
            style={[
              styles.halfModalContent,
              {
                transform: [{
                  translateY: modalSlideAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [600, 0]
                  })
                }]
              }
            ]}
            onStartShouldSetResponder={() => true}
          >
            <LinearGradient
              colors={currentGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.modalGradient}
            >
              {/* Drag indicator */}
              <View style={styles.dragIndicator} />
              
              <Text style={styles.halfModalTitle}>
                {modalType === 'signup' ? 'Join Plates Today' : 'Welcome Back'}
              </Text>
              
              <Text style={styles.halfModalSubtitle}>
                {modalType === 'signup' 
                  ? 'Create your account to start tracking your fitness journey'
                  : 'Sign in to continue your fitness journey'
                }
              </Text>

              {/* Sign in with Apple */}
              <TouchableOpacity
                style={styles.appleButton}
                onPress={handleSignInWithApple}
                disabled={isLoading}
              >
                <Ionicons name="logo-apple" size={24} color="#000000" />
                <Text style={styles.appleButtonText}>
                  {modalType === 'signup' ? 'Sign up with Apple' : 'Sign in with Apple'}
                </Text>
              </TouchableOpacity>

              {/* Footer text */}
              {modalType === 'signup' && (
                <Text style={styles.modalFooterText}>
                  By signing up, you agree to our Terms of Service and Privacy Policy
                </Text>
              )}
            </LinearGradient>
          </Animated.View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  containerGym: {
    backgroundColor: '#000000',
  },
  containerFood: {
    backgroundColor: '#FFFFFF',
  },
  content: {
    flex: 1,
    paddingHorizontal: dimensions.padding.md,
    paddingTop: RESPONSIVE.height(80),
    paddingBottom: RESPONSIVE.padding(40),
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: RESPONSIVE.padding(20),
    marginTop: RESPONSIVE.padding(20),
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: RESPONSIVE.padding(12),
  },
  logoImage: {
    width: RESPONSIVE.width(40),
    height: RESPONSIVE.width(40),
  },
  appTitle: {
    fontSize: dimensions.fontSize.huge,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  signInButton: {
    paddingVertical: dimensions.padding.sm,
    paddingHorizontal: dimensions.padding.md,
  },
  signInText: {
    fontSize: dimensions.fontSize.md,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  middleSpace: {
    flex: 1,
    justifyContent: 'flex-start',
    alignItems: 'stretch',
    paddingHorizontal: dimensions.padding.sm,
    paddingTop: RESPONSIVE.height(80),
  },
  carouselWrapper: {
    flex: 1,
    paddingTop: RESPONSIVE.height(-10),
  },
  textSection: {
    paddingHorizontal: dimensions.padding.md,
    marginBottom: RESPONSIVE.padding(4),
  },
  imageCarouselWrapper: {
    height: RESPONSIVE.height(450),
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: -RESPONSIVE.padding(20),
    marginHorizontal: -dimensions.padding.md,
  },
  imageSlideItem: {
    justifyContent: 'center',
    alignItems: 'center',
    height: '100%',
    width: width,
  },
  carouselContainer: {
    flex: 1,
    justifyContent: 'flex-start',
    paddingTop: RESPONSIVE.height(80),
    overflow: 'visible',
  },
  slideItem: {
    paddingHorizontal: dimensions.padding.md,
    justifyContent: 'flex-start',
  },
  slideContent: {
    flex: 1,
  },
  heroText: {
    fontSize: dimensions.fontSize.xxxl,
    fontWeight: '400',
    textAlign: 'left',
    lineHeight: RESPONSIVE.lineHeight(dimensions.fontSize.xxxl),
    width: '100%',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif',
    letterSpacing: -0.3,
    color: '#FFFFFF',
  },
  highlightText: {
    color: '#B4FF39',
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif-medium',
  },
  accentText: {
    color: '#FF6B35',
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif-medium',
  },
  subtitleText: {
    fontSize: dimensions.fontSize.lg,
    fontWeight: '300',
    textAlign: 'left',
    marginTop: RESPONSIVE.padding(12),
    lineHeight: RESPONSIVE.lineHeight(dimensions.fontSize.lg),
    width: '100%',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif-light',
    letterSpacing: 0.2,
    color: '#FFFFFF',
  },
  imageCarouselContainer: {
    marginTop: 0,
    paddingHorizontal: 0,
  },
  imageWrapper: {
    borderRadius: 15,
    overflow: 'hidden',
  },
  imageWrapperSingle: {
    width: width * 0.50,
    height: '90%',
    maxHeight: RESPONSIVE.height(380),
    alignSelf: 'center',
  },
  slideImage: {
    width: '100%',
    height: '100%',
  },
  twoImageContainer: {
    width: '100%',
    height: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: RESPONSIVE.padding(10),
    gap: RESPONSIVE.padding(12),
  },
  imageWrapperLarge: {
    width: width * 0.50,
    height: '90%',
    maxHeight: RESPONSIVE.height(380),
  },
  imageWrapperSmall: {
    width: width * 0.35,
    height: '75%',
    maxHeight: RESPONSIVE.height(300),
    alignSelf: 'center',
  },
  slideImageLarge: {
    width: '100%',
    height: '100%',
  },
  slideImageSmall: {
    width: '100%',
    height: '100%',
  },
  bottomContainer: {
    paddingBottom: RESPONSIVE.padding(20),
    alignItems: 'center',
  },
  getStartedButton: {
    paddingVertical: RESPONSIVE.padding(18),
    paddingHorizontal: RESPONSIVE.padding(32),
    borderRadius: RESPONSIVE.borderRadius(12),
    alignItems: 'center',
    justifyContent: 'center',
    width: '90%',
    backgroundColor: '#FFFFFF',
  },
  getStartedText: {
    fontSize: dimensions.fontSize.xl,
    fontWeight: '600',
    color: '#000000',
  },
  footerText: {
    fontSize: dimensions.fontSize.sm,
    fontWeight: '400',
    textAlign: 'center',
    marginTop: RESPONSIVE.padding(12),
    letterSpacing: 0.1,
    color: '#8E8E93',
  },
  halfModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  halfModalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
    minHeight: 380,
  },
  modalGradient: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 40,
    minHeight: 380,
  },
  dragIndicator: {
    width: RESPONSIVE.width(40),
    height: RESPONSIVE.height(4),
    backgroundColor: '#4B5563',
    borderRadius: RESPONSIVE.padding(2),
    alignSelf: 'center',
    marginBottom: RESPONSIVE.padding(20),
  },
  halfModalTitle: {
    fontSize: dimensions.fontSize.xxxl,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: RESPONSIVE.padding(12),
  },
  halfModalSubtitle: {
    fontSize: dimensions.fontSize.md,
    fontWeight: '400',
    color: '#9CA3AF',
    textAlign: 'center',
    marginBottom: RESPONSIVE.padding(32),
    lineHeight: RESPONSIVE.lineHeight(dimensions.fontSize.md),
  },
  appleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: dimensions.padding.md,
    paddingHorizontal: RESPONSIVE.padding(24),
    borderRadius: RESPONSIVE.borderRadius(12),
    width: '100%',
    marginBottom: RESPONSIVE.padding(24),
    gap: RESPONSIVE.padding(12),
  },
  appleButtonText: {
    fontSize: dimensions.fontSize.lg,
    fontWeight: '600',
    color: '#000000',
  },
  modalFooterText: {
    fontSize: dimensions.fontSize.sm,
    fontWeight: '400',
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 0,
    lineHeight: RESPONSIVE.lineHeight(dimensions.fontSize.sm),
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
  },
  modalContentGym: {
    backgroundColor: '#1C1C1E',
  },
  modalContentFood: {
    backgroundColor: '#FFFFFF',
  },
  closeButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    padding: 8,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 12,
    textAlign: 'center',
  },
  modalTitleGym: {
    color: '#FFFFFF',
  },
  modalTitleFood: {
    color: '#000000',
  },
  modalSubtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
  },
  modalSubtitleGym: {
    color: '#8E8E93',
  },
  modalSubtitleFood: {
    color: '#6B7280',
  },
  modalSignInButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    width: '100%',
  },
  modalSignInButtonGym: {
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  modalSignInButtonFood: {
    backgroundColor: '#007AFF',
  },
  modalSignInButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 12,
  },
});

export default LoginScreen;