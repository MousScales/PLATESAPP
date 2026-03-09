import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Animated,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  ScrollView,
  SafeAreaView
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFirebase } from '../context/FirebaseContext';
import { RESPONSIVE, getResponsiveDimensions } from '../utils/responsive';

const { width, height } = Dimensions.get('window');
const dimensions = getResponsiveDimensions();

const OnboardingScreen = ({ navigation, route }) => {
  const { userData } = route.params || {};
  const { user } = useFirebase();
  const [currentStep, setCurrentStep] = useState(3); // Start at experience (skip name and reason screens)
  const [liftingExperience, setLiftingExperience] = useState(null);
  
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  // Different gradients for each step
  const stepGradients = [
    ['#000000', '#1a1a1a', '#2d2d2d'], // Step 0: Name - Dark black-gray
    ['#0a0f1c', '#1a1f2e', '#2a2f3e'], // Step 1: Welcome - Dark navy-blue (not used, welcome screen uses name step gradient)
    ['#1a0f1a', '#2a1f2a', '#3a2f3a'], // Step 2: Why fitness - Dark purple-maroon
    ['#0f1a1a', '#1f2a2a', '#2f3a3a'], // Step 3: Experience - Dark teal-green
    ['#1a1a0f', '#2a2a1f', '#3a3a2f'], // Step 4: Profile - Dark olive-brown
  ];

  // Lifting experience options
  const experienceLevels = [
    { label: "Complete Beginner", value: "beginner", description: "New to lifting" },
    { label: "Some Experience", value: "intermediate", description: "1-2 years of training" },
    { label: "Experienced", value: "advanced", description: "3+ years of training" },
  ];

  useEffect(() => {
    // Animate in on step change
    fadeAnim.setValue(0);
    slideAnim.setValue(30);
    
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();
  }, [currentStep]);


  const handleExperienceSelect = (experience) => {
    setLiftingExperience(experience);
  };
  
  const canProceed = () => {
    return liftingExperience !== null;
  };
  
  const handleNext = () => {
    // From experience, navigate to goals screen
    if (liftingExperience) {
      const formData = {
        fitnessReason: null,
        liftingExperience,
      };
      navigation.navigate('OnboardingGoals', { formData });
    }
  };

  const handleSkip = () => {
    // Navigate to goals if skipping from experience
    const formData = {
      fitnessReason: null,
      liftingExperience: null,
    };
    navigation.navigate('OnboardingGoals', { formData });
  };

  const renderExperienceScreen = () => (
    <LinearGradient colors={stepGradients[3]} style={styles.gradientContainer}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.questionScreenContainer}>
        <View style={styles.questionHeader}>
          <View style={styles.backButton} />
          <Text style={styles.reasonText}>Experience</Text>
          <TouchableOpacity onPress={handleSkip}>
            <Text style={styles.skipText}>Skip</Text>
          </TouchableOpacity>
        </View>

        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={true}
          bounces={true}
          keyboardShouldPersistTaps="handled"
        >
        <Animated.View
          style={[
            styles.questionContent,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <Text style={styles.questionTitle}>What's your experience with lifting?</Text>
          
          <View style={styles.optionsContainer}>
            {experienceLevels.map((level, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.experienceButton,
                  liftingExperience === level.value && styles.experienceButtonSelected,
                ]}
                onPress={() => handleExperienceSelect(level.value)}
              >
                <Text style={[
                  styles.experienceLabel,
                  liftingExperience === level.value && styles.experienceLabelSelected,
                ]}>
                  {level.label}
                </Text>
                <Text style={[
                  styles.experienceDescription,
                  liftingExperience === level.value && styles.experienceDescriptionSelected,
                ]}>
                  {level.description}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </Animated.View>
        </ScrollView>
        
        {/* Next Button - Only show when an option is selected */}
        {canProceed() && (
          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.nextButtonLarge}
              onPress={handleNext}
            >
              <Text style={styles.nextButtonLargeText}>
                NEXT
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </SafeAreaView>
    </LinearGradient>
  );

  return renderExperienceScreen();
};

const styles = StyleSheet.create({
  gradientContainer: {
    flex: 1,
  },
  questionScreenContainer: {
    flex: 1,
    paddingTop: RESPONSIVE.height(60),
    paddingHorizontal: 0,
    paddingBottom: RESPONSIVE.padding(40),
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 120, // Extra padding to ensure Next button doesn't cover content
  },
  questionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: RESPONSIVE.padding(40),
    paddingHorizontal: 8,
  },
  backButton: {
    width: RESPONSIVE.width(40),
    height: RESPONSIVE.width(40),
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  reasonText: {
    fontSize: dimensions.fontSize.md,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  skipText: {
    fontSize: dimensions.fontSize.md,
    fontWeight: '500',
    color: '#FFFFFF',
    opacity: 0.8,
  },
  questionContent: {
    flex: 1,
    paddingHorizontal: 8,
  },
  questionTitle: {
    fontSize: dimensions.fontSize.xxxl,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: RESPONSIVE.padding(32),
    lineHeight: RESPONSIVE.lineHeight(dimensions.fontSize.xxxl),
    letterSpacing: -0.5,
  },
  optionsContainer: {
    gap: RESPONSIVE.padding(12),
    paddingHorizontal: 0,
  },
  optionButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: RESPONSIVE.borderRadius(12),
    padding: RESPONSIVE.padding(20),
    minHeight: RESPONSIVE.height(60),
    justifyContent: 'center',
  },
  optionButtonSelected: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  optionText: {
    fontSize: dimensions.fontSize.md,
    fontWeight: '400',
    color: '#FFFFFF',
    lineHeight: RESPONSIVE.lineHeight(dimensions.fontSize.md),
  },
  optionTextSelected: {
    fontWeight: '600',
  },
  experienceButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: RESPONSIVE.borderRadius(12),
    padding: RESPONSIVE.padding(20),
    minHeight: RESPONSIVE.height(80),
    justifyContent: 'center',
  },
  experienceButtonSelected: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  experienceLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  experienceLabelSelected: {
    fontWeight: '700',
  },
  experienceDescription: {
    fontSize: 14,
    fontWeight: '400',
    color: '#FFFFFF',
    opacity: 0.7,
  },
  experienceDescriptionSelected: {
    opacity: 0.9,
  },
  footer: {
    paddingHorizontal: 8,
    paddingVertical: 20,
    paddingBottom: 40,
  },
  nextButtonLarge: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextButtonLargeText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000000',
    letterSpacing: 0.5,
  },
  nextButtonDisabled: {
    opacity: 0.5,
  },
  nextButtonTextDisabled: {
    opacity: 0.5,
  },
});

export default OnboardingScreen;
