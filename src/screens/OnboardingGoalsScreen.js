import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
  ScrollView,
  Alert,
  Animated,
  Dimensions,
  Keyboard,
  TouchableWithoutFeedback,
  Image,
  StatusBar,
} from 'react-native';
import Slider from '@react-native-community/slider';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFirebase } from '../context/FirebaseContext';
import { useSubscription } from '../context/SubscriptionContext';
import { useWeightUnit } from '../context/WeightUnitContext';
import { userDataService } from '../services/userDataService';
import firebaseService from '../services/firebaseService';
import { RESPONSIVE, getResponsiveDimensions } from '../utils/responsive';
import { responsiveStyles } from '../utils/responsiveStyles';

const { width } = Dimensions.get('window');
const dimensions = getResponsiveDimensions();

const OnboardingGoalsScreen = ({ navigation, route }) => {
  const { formData } = route.params || {};
  const { user } = useFirebase();
  const { hasActiveSubscription, isChecking } = useSubscription();
  const { weightUnit, convertToDisplayUnit, convertToStorageUnit } = useWeightUnit();
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedGoal, setSelectedGoal] = useState('');
  const [weight, setWeight] = useState('');
  const [goalWeight, setGoalWeight] = useState('');
  const [age, setAge] = useState('');
  const [heightFeet, setHeightFeet] = useState(5);
  const [heightInches, setHeightInches] = useState(10);
  const [gender, setGender] = useState('');
  const [activityLevel, setActivityLevel] = useState('');
  const [timeline, setTimeline] = useState(12); // months
  const [weeklyChange, setWeeklyChange] = useState(1.0); // pounds per week
  const [loading, setLoading] = useState(false);
  const slideAnim = useState(new Animated.Value(0))[0];
  // Profile/Username step state (only used during onboarding)
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
  const [profilePicture, setProfilePicture] = useState(null);
  const [showWelcomeAnimation, setShowWelcomeAnimation] = useState(false);
  const [profileSubStep, setProfileSubStep] = useState('name'); // 'name', 'details', 'welcome'
  const [usernameError, setUsernameError] = useState('');
  const [checkingUsername, setCheckingUsername] = useState(false);
  
  // Animation refs for step transitions
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideUpAnim = useRef(new Animated.Value(30)).current;
  const welcomeFadeAnim = useRef(new Animated.Value(0)).current;
  const welcomeScaleAnim = useRef(new Animated.Value(0.8)).current;

  // Different gradients for each step (matching OnboardingScreen style)
  const stepGradients = [
    ['#1a0f1a', '#2a1f2a', '#3a2f3a'], // Goal - Dark purple-maroon
    ['#0f1a1a', '#1f2a2a', '#2f3a3a'], // Weight - Dark teal-green
    ['#1a1a0f', '#2a2a1f', '#3a3a2f'], // Goal Weight - Dark olive-brown
    ['#0a0f1c', '#1a1f2e', '#2a2f3e'], // Metrics - Dark navy-blue
    ['#000000', '#1a1a1a', '#2d2d2d'], // Activity - Dark black-gray
    ['#1a0f1a', '#2a1f2a', '#3a2f3a'], // Timeline - Dark purple-maroon
    ['#0f1a1a', '#1f2a2a', '#2f3a3a'], // Profile - Dark teal-green
  ];

  // Auto-save when reaching the last step
  useEffect(() => {
    if (currentStep === getSteps().length - 1) {
      // Auto-save is handled in handleNext function
    }
  }, [currentStep]);

  // Calculate timeline based on weekly change and weight difference (for backwards compatibility)
  const calculateTimelineFromWeeklyChange = () => {
    // Use the timeline state directly if available, otherwise calculate from weekly change
    if (timeline && timeline > 0) {
      return timeline;
    }
    if (!weight || !goalWeight || !selectedGoal || weeklyChange <= 0) return 12;
    
    const weightDiff = Math.abs(parseFloat(goalWeight) - parseFloat(weight));
    const weeks = weightDiff / weeklyChange;
    const months = weeks / 4.33; // Convert weeks to months
    
    return Math.max(1, Math.round(months)); // Minimum 1 month
  };

  // Calculate pounds per week needed based on timeline and weight difference
  const calculatePoundsPerWeek = () => {
    if (!weight || !goalWeight || !selectedGoal || !timeline || timeline <= 0) {
      return null;
    }
    
    const currentWeight = parseFloat(weight);
    const targetWeight = parseFloat(goalWeight);
    
    if (isNaN(currentWeight) || isNaN(targetWeight)) {
      return null;
    }
    
    // For maintain goal, no weight change needed
    if (selectedGoal === 'maintain' || selectedGoal === 'reconstruct') {
      return 0;
    }
    
    const weightDiff = Math.abs(targetWeight - currentWeight);
    if (weightDiff === 0) {
      return 0;
    }
    
    // Convert timeline months to weeks (average 4.33 weeks per month)
    const totalWeeks = timeline * 4.33;
    
    // Calculate pounds per week needed
    const poundsPerWeek = weightDiff / totalWeeks;
    
    return poundsPerWeek;
  };

  // Calculate goal completion date - accurate date calculation
  const calculateGoalDate = () => {
    const monthsToAdd = timeline || 12;
    if (!monthsToAdd || monthsToAdd <= 0) return null;
    
    const today = new Date();
    
    // Accurate month addition that handles year and day overflow
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    const currentDay = today.getDate();
    
    // Calculate new year and month
    const newMonth = currentMonth + monthsToAdd;
    const newYear = currentYear + Math.floor(newMonth / 12);
    const finalMonth = newMonth % 12;
    
    // Create the goal date with the calculated year and month
    const goalDate = new Date(newYear, finalMonth, 1);
    
    // Handle day overflow (e.g., Jan 31 + 1 month = Feb 28/29)
    const daysInNewMonth = new Date(newYear, finalMonth + 1, 0).getDate();
    goalDate.setDate(Math.min(currentDay, daysInNewMonth));
    
    return goalDate;
  };

  // Calculate suggested goal weight based on current weight and goal
  const getSuggestedGoalWeight = () => {
    if (!weight || !selectedGoal) return '';
    
    const currentWeight = parseFloat(weight);
    if (isNaN(currentWeight)) return '';
    
    switch (selectedGoal) {
      case 'cut':
        return (currentWeight - 10).toString();
      case 'bulk':
        return (currentWeight + 20).toString();
      case 'reconstruct':
        return currentWeight.toString(); // Same weight for recomposition
      case 'maintain':
        return currentWeight.toString(); // Current weight as starting point for maintenance
      default:
        return '';
    }
  };

  // Format date for display
  const formatGoalDate = (date) => {
    if (!date) return '';
    
    const options = { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    };
    
    return date.toLocaleDateString('en-US', options);
  };

  const goals = [
    { id: 'cut', name: 'Cut', description: 'Lose fat while maintaining muscle' },
    { id: 'bulk', name: 'Bulk', description: 'Gain muscle and weight' },
    { id: 'reconstruct', name: 'Reconstruct', description: 'Build muscle and lose fat at same weight' },
    { id: 'maintain', name: 'Maintain', description: 'Maintain current weight' },
  ];

  const genders = [
    { id: 'male', name: 'Male' },
    { id: 'female', name: 'Female' },
  ];

  const activityLevels = [
    { id: 'sedentary', name: 'Sedentary', description: 'Little to no exercise' },
    { id: 'light', name: 'Light', description: 'Light exercise 1-3 days/week' },
    { id: 'moderate', name: 'Moderate', description: 'Moderate exercise 3-5 days/week' },
    { id: 'active', name: 'Active', description: 'Heavy exercise 6-7 days/week' },
    { id: 'very_active', name: 'Very Active', description: 'Very heavy exercise, physical job' },
  ];

  const getGoalWeightStep = () => {
    if (!selectedGoal) {
      return { title: 'What\'s your goal weight?', subtitle: 'Where do you want to be?' };
    }
    
    switch (selectedGoal) {
      case 'cut':
        return { title: 'What\'s your goal weight?', subtitle: 'How much do you want to weigh?' };
      case 'bulk':
        return { title: 'What\'s your goal weight?', subtitle: 'How much do you want to weigh?' };
      case 'reconstruct':
        return { title: 'What weight do you want to maintain?', subtitle: 'Enter your target weight for body recomposition' };
      case 'maintain':
        return { title: 'What weight do you want to maintain?', subtitle: 'Enter your target weight' };
      default:
        return { title: 'What\'s your goal weight?', subtitle: 'Where do you want to be?' };
    }
  };

  const getTimelineStep = () => {
    if (!selectedGoal) {
      return { title: 'How fast do you want to get there?', subtitle: 'Choose your timeline' };
    }
    
    switch (selectedGoal) {
      case 'cut':
        return { title: 'How fast do you want to get there?', subtitle: 'Choose your timeline' };
      case 'bulk':
        return { title: 'How fast do you want to get there?', subtitle: 'Choose your timeline' };
      case 'reconstruct':
        return { title: 'How long do you want to work on this?', subtitle: 'Choose your timeline for body recomposition' };
      case 'maintain':
        return { title: 'How long do you want to work on this?', subtitle: 'Choose your timeline for weight maintenance' };
      default:
        return { title: 'How fast do you want to get there?', subtitle: 'Choose your timeline' };
    }
  };

  const getSteps = () => {
    const baseSteps = [
      { id: 'goal', title: 'What\'s your goal?', subtitle: 'Choose what you want to achieve' },
      { id: 'weight', title: 'What\'s your current weight?', subtitle: 'Enter your weight in pounds' },
      { id: 'goalWeight', title: 'What\'s your goal weight?', subtitle: 'Where do you want to be?' },
      { id: 'metrics', title: 'Tell us about yourself', subtitle: 'Help us calculate your needs' },
      { id: 'activity', title: 'How active are you?', subtitle: 'This affects your calorie needs' },
    ];
    
    // Only add timeline step for cut and bulk goals
    if (selectedGoal === 'cut' || selectedGoal === 'bulk') {
      baseSteps.push({ id: 'timeline', title: 'How fast do you want to get there?', subtitle: 'Choose your timeline' });
    }
    
    // Only add profile/username step during onboarding (when formData exists)
    if (formData) {
      baseSteps.push({ id: 'profile', title: 'Complete your profile', subtitle: 'Add a username and profile picture (optional)' });
    }
    
    return baseSteps;
  };

  // Save and load progress functions
  const saveGoalsProgress = async (step, goalsData) => {
    try {
      await AsyncStorage.setItem('onboardingGoalsProgress', JSON.stringify({
        currentStep: step,
        goalsData: goalsData
      }));
    } catch (error) {
      console.error('Error saving goals progress:', error);
    }
  };

  const loadGoalsProgress = async () => {
    try {
      const saved = await AsyncStorage.getItem('onboardingGoalsProgress');
      return saved ? JSON.parse(saved) : null;
    } catch (error) {
      console.error('Error loading goals progress:', error);
      return null;
    }
  };

    useEffect(() => {
    const initializeGoals = async () => {
      // Reset profile sub-step when entering profile step
      const steps = getSteps();
      if (currentStep === steps.length - 1 && steps[currentStep].id === 'profile') {
        setProfileSubStep('name');
      }

      const savedProgress = await loadGoalsProgress();
      if (savedProgress) {
        setCurrentStep(savedProgress.currentStep);
        const data = savedProgress.goalsData;
        if (data) {
          setSelectedGoal(data.selectedGoal || '');
          setWeight(data.weight || '');
          setGoalWeight(data.goalWeight || '');
          setAge(data.age || '');
          setHeightFeet(data.heightFeet ? parseInt(data.heightFeet) : 5);
          setHeightInches(data.heightInches ? parseInt(data.heightInches) : 10);
          setGender(data.gender || '');
          setActivityLevel(data.activityLevel || '');
          setTimeline(data.timeline || 12);
          setWeeklyChange(data.weeklyChange || 1.0);
        }
      }

      // Animate in
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ]).start();
    };

    initializeGoals();
  }, []);

  // Separate useEffect for animations when step changes
  useEffect(() => {
    fadeAnim.setValue(0);
    slideUpAnim.setValue(30);
    
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(slideUpAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();
  }, [currentStep]);

  const handleNext = async () => {
    // Validate current step before proceeding
    if (!(await validateCurrentStep())) {
      return;
    }

    const steps = getSteps();
    const stepsLength = steps.length;
    
    if (currentStep < stepsLength - 1) {
      const nextStep = currentStep + 1;
      setCurrentStep(nextStep);
      slideAnim.setValue(0);
      
      // Initialize profile sub-step when entering profile step
      if (steps[nextStep] && steps[nextStep].id === 'profile') {
        setProfileSubStep('name');
      }
      
      // Save progress
      const goalsData = {
        selectedGoal,
        weight,
        goalWeight,
        age,
        heightFeet,
        heightInches,
        gender,
        activityLevel,
        timeline,
        weeklyChange
      };
      await saveGoalsProgress(nextStep, goalsData);
    } else {
      // We're on the last step - handle profile sub-steps
      const currentStepData = steps[currentStep];
      if (currentStepData.id === 'profile') {
        // Handle profile step sub-steps
        if (profileSubStep === 'name') {
          // Validate first name
          if (!firstName.trim()) {
            Alert.alert('Required', 'Please enter your first name.');
            return;
          }
          // Go to details (pfp and username)
          setProfileSubStep('details');
          return;
        }
        if (profileSubStep === 'details') {
          // Validate username only (profile picture is optional)
          if (!username.trim()) {
            Alert.alert('Required', 'Please enter a username.');
            return;
          }
          if (usernameError) {
            Alert.alert('Invalid Username', usernameError);
            return;
          }
          
          // Validate username format one more time before saving
          if (username.trim().length < 3) {
            Alert.alert('Invalid Username', 'Username must be at least 3 characters');
            return;
          }
          if (!/^[a-zA-Z0-9_]+$/.test(username.trim())) {
            Alert.alert('Invalid Username', 'Username can only contain letters, numbers, and underscores');
            return;
          }
          
          // Skip welcome animation and go directly to saving
          await handleSaveGoals();
          return;
        }
        if (profileSubStep === 'welcome') {
          // Should not reach here (welcome auto-navigates), but just in case
          handleSaveGoals();
          return;
        }
      } else {
        handleSaveGoals();
      }
    }
  };

  const validateCurrentStep = async () => {
    const steps = getSteps();
    const currentStepData = steps[currentStep];
    
    switch (currentStepData.id) {
      case 'goal':
        if (!selectedGoal) {
          Alert.alert('Required Field', 'Please select a fitness goal.');
          return false;
        }
        return true;
      
      case 'weight':
        if (!weight || weight.trim() === '') {
          Alert.alert('Required Field', 'Please enter your current weight.');
          return false;
        }
        const weightNum = parseFloat(weight);
        if (isNaN(weightNum) || weightNum <= 0 || weightNum > 1000) {
          Alert.alert('Invalid Weight', 'Please enter a valid weight between 1 and 1000 lbs.');
          return false;
        }
        return true;
      
      case 'goalWeight':
        if (!goalWeight || goalWeight.trim() === '') {
          Alert.alert('Required Field', 'Please enter your goal weight.');
          return false;
        }
        const goalWeightNum = parseFloat(goalWeight);
        if (isNaN(goalWeightNum) || goalWeightNum <= 0 || goalWeightNum > 1000) {
          Alert.alert('Invalid Goal Weight', 'Please enter a valid goal weight between 1 and 1000 lbs.');
          return false;
        }
        return true;
      
      case 'metrics':
        if (!age || age.trim() === '') {
          Alert.alert('Required Field', 'Please enter your age.');
          return false;
        }
        const ageNum = parseInt(age);
        if (isNaN(ageNum) || ageNum < 13 || ageNum > 120) {
          Alert.alert('Invalid Age', 'Please enter a valid age between 13 and 120.');
          return false;
        }
        const feetNum = typeof heightFeet === 'number' ? heightFeet : parseInt(heightFeet);
        const inchesNum = typeof heightInches === 'number' ? heightInches : parseInt(heightInches);
        if (isNaN(feetNum) || isNaN(inchesNum) || feetNum < 3 || feetNum > 12 || inchesNum < 0 || inchesNum > 11) {
          Alert.alert('Invalid Height', 'Please enter a valid height.');
          return false;
        }
        if (!gender) {
          Alert.alert('Required Field', 'Please select your gender.');
          return false;
        }
        return true;
      
      case 'activity':
        if (!activityLevel) {
          Alert.alert('Required Field', 'Please select your activity level.');
          return false;
        }
        return true;
      
      case 'timeline':
        // Timeline is always valid (it's calculated automatically)
        return true;
      
      default:
        return true;
    }
  };

  const handleBack = async () => {
    if (currentStep > 0) {
      const prevStep = currentStep - 1;
      setCurrentStep(prevStep);
      slideAnim.setValue(0);
      // Save progress
      const goalsData = {
        selectedGoal,
        weight,
        goalWeight,
        age,
        heightFeet,
        heightInches,
        gender,
        activityLevel,
        timeline,
        weeklyChange
      };
      await saveGoalsProgress(prevStep, goalsData);
    }
  };

  const canProceed = () => {
    const steps = getSteps();
    const currentStepData = steps[currentStep];
    
    // If we're on timeline step but goal is maintain or reconstruct, we shouldn't be here
    if (currentStepData.id === 'timeline' && (selectedGoal === 'maintain' || selectedGoal === 'reconstruct')) {
      return false;
    }
    
    switch (currentStepData.id) {
      case 'goal': return selectedGoal !== '';
      case 'weight': return weight !== '' && !isNaN(parseFloat(weight));
      case 'goalWeight': 
        // For maintain/reconstruct, goalWeight can be empty (will use current weight)
        if (selectedGoal === 'maintain' || selectedGoal === 'reconstruct') {
          return true;
        }
        return goalWeight !== '' && !isNaN(parseFloat(goalWeight));
      case 'metrics': return age !== '' && heightFeet !== '' && heightInches !== '' && gender !== '';
      case 'activity': return activityLevel !== '';
      case 'timeline': return true;
      case 'profile': 
        // First name is required for name step
        if (profileSubStep === 'name') {
          return firstName.trim() !== '';
        }
        // Username is required for details step (profile picture is optional)
        // Also check that we're not currently checking username availability
        if (profileSubStep === 'details') {
          return username.trim() !== '' && usernameError === '' && !checkingUsername;
        }
        return true; // Welcome sub-step is always valid
      default: return false;
    }
  };

  const calculateCalories = (weightVal, ageVal, heightFeetVal, heightInchesVal, genderVal, activityLevelVal, goalWeightVal, selectedGoalVal, weeklyChangeVal) => {
    /*
     * CALORIE GOAL FORMULAS (Based on Scientific Research)
     * 
     * 1. Maintenance (TDEE): BMR × Activity_Factor
     * 2. Bulking: TDEE × (1.10 to 1.20) - 10-20% surplus
     * 3. Cutting: TDEE × (0.75 to 0.85) - 15-25% deficit  
     * 4. Recomposition: TDEE × (0.90 to 0.95) - 5-10% deficit
     * 
     * PROTEIN RECOMMENDATIONS (g/kg bodyweight):
     * - Cut: 2.2g/kg (muscle preservation)
     * - Bulk: 1.6g/kg (muscle building)
     * - Recomp: 2.0g/kg (muscle gain + fat loss)
     * - Maintain: 1.6g/kg (maintenance)
     * 
     * FAT RECOMMENDATIONS:
     * - 20-30% of total calories (25% for cut/bulk, 30% for recomp/maintain)
     * 
     * CARBS: Remainder after protein and fat are assigned
     */
    
    console.log('calculateCalories - Field values:', {
      weightVal, ageVal, heightFeetVal, heightInchesVal, genderVal, activityLevelVal
    });
    
    if (!weightVal || !ageVal || !heightFeetVal || (heightInchesVal === '' || heightInchesVal === null || heightInchesVal === undefined) || !genderVal || !activityLevelVal) {
      console.log('calculateCalories - Missing fields detected');
      Alert.alert('Missing Information', 'Please fill in all fields to calculate your caloric needs.');
      return null;
    }

    const weightNum = parseFloat(weightVal);
    const goalWeightNum = parseFloat(goalWeightVal) || weightNum;
    const ageNum = parseInt(ageVal);
    const feetNum = parseFloat(heightFeetVal);
    const inchesNum = parseFloat(heightInchesVal);

    if (isNaN(weightNum) || isNaN(ageNum) || isNaN(feetNum) || isNaN(inchesNum)) {
      Alert.alert('Invalid Input', 'Please enter valid numbers for weight, age, and height.');
      return null;
    }

    // Convert height from feet and inches to total inches, then to cm
    const heightInches = (feetNum * 12) + inchesNum;
    const heightCm = heightInches * 2.54;
    
    // Convert weight from pounds to kg for BMR calculation
    const weightKg = weightNum * 0.453592; // Convert lbs to kg
    
    // Calculate BMR using Mifflin-St Jeor Equation (CORRECTED)
    // Formula: BMR = (10 × weight_kg) + (6.25 × height_cm) - (5 × age) + gender_factor
    let bmr;
    if (genderVal === 'male') {
      bmr = (10 * weightKg) + (6.25 * heightCm) - (5 * ageNum) + 5;
    } else {
      bmr = (10 * weightKg) + (6.25 * heightCm) - (5 * ageNum) - 161;
    }

    // Activity multipliers
    const activityMultipliers = {
      sedentary: 1.2,
      light: 1.375,
      moderate: 1.55,
      active: 1.725,
      very_active: 1.9,
    };

    const tdee = bmr * activityMultipliers[activityLevelVal];

    // Calculate calorie goal based on selected goal
    let calorieGoal;
    switch (selectedGoalVal) {
      case 'cut':
        calorieGoal = Math.round(tdee * 0.8); // 20% deficit
        break;
      case 'bulk':
        calorieGoal = Math.round(tdee * 1.15); // 15% surplus
        break;
      case 'reconstruct':
        calorieGoal = Math.round(tdee * 0.9); // 10% deficit
        break;
      case 'maintain':
        calorieGoal = Math.round(tdee);
        break;
      default:
        calorieGoal = Math.round(tdee);
    }

    // Calculate macros based on goal
    let proteinGoal, fatGoal, carbsGoal;
    
    switch (selectedGoalVal) {
      case 'cut':
        proteinGoal = Math.round(weightKg * 2.2); // 2.2g/kg for muscle preservation
        fatGoal = Math.round((calorieGoal * 0.25) / 9); // 25% of calories from fat
        break;
      case 'bulk':
        proteinGoal = Math.round(weightKg * 1.6); // 1.6g/kg for muscle building
        fatGoal = Math.round((calorieGoal * 0.25) / 9); // 25% of calories from fat
        break;
      case 'reconstruct':
        proteinGoal = Math.round(weightKg * 2.0); // 2.0g/kg for muscle gain + fat loss
        fatGoal = Math.round((calorieGoal * 0.30) / 9); // 30% of calories from fat
        break;
      case 'maintain':
        proteinGoal = Math.round(weightKg * 1.6); // 1.6g/kg for maintenance
        fatGoal = Math.round((calorieGoal * 0.30) / 9); // 30% of calories from fat
        break;
      default:
        proteinGoal = Math.round(weightKg * 1.6);
        fatGoal = Math.round((calorieGoal * 0.25) / 9);
    }

    // Calculate carbs (remainder after protein and fat)
    const proteinCalories = proteinGoal * 4;
    const fatCalories = fatGoal * 9;
    const remainingCalories = calorieGoal - proteinCalories - fatCalories;
    carbsGoal = Math.round(remainingCalories / 4);

    const result = {
      weightKg: weightKg,
      heightCm: heightCm,
      bmr: Math.round(bmr),
      tdee: Math.round(tdee),
      calorieGoal,
      proteinGoal,
      carbsGoal,
      fatGoal,
      proteinCalories: proteinGoal * 4,
      fatCalories: fatGoal * 9,
      carbCalories: carbsGoal * 4,
      totalMacroCalories: (proteinGoal * 4) + (fatGoal * 9) + (carbsGoal * 4)
    };
    
    console.log('=== MACRO CALCULATION DEBUG ===');
    console.log('Weight in kg:', weightKg);
    console.log('Protein:', proteinGoal + 'g (' + (proteinGoal * 4) + ' cal, ' + Math.round((proteinGoal * 4) / calorieGoal * 100) + '%)');
    console.log('Fat:', fatGoal + 'g (' + (fatGoal * 9) + ' cal, ' + Math.round((fatGoal * 9) / calorieGoal * 100) + '%)');
    console.log('Carbs:', carbsGoal + 'g (' + (carbsGoal * 4) + ' cal, ' + Math.round((carbsGoal * 4) / calorieGoal * 100) + '%)');
    console.log('Total macro calories:', (proteinGoal * 4) + (fatGoal * 9) + (carbsGoal * 4));
    console.log('Calorie goal:', calorieGoal);
    console.log('=== END DEBUG ===');

    return result;
  };

  const handleSaveGoals = async () => {
    if (!selectedGoal) {
      Alert.alert('Select Goal', 'Please select a fitness goal.');
      return;
    }

    if (!user?.uid) {
      Alert.alert('Error', 'User not authenticated. Please try again.');
      return;
    }

    // Validate profile fields if we're on the profile step
    const steps = getSteps();
    const currentStepData = steps[currentStep];
    if (currentStepData.id === 'profile') {
      if (!firstName.trim()) {
        Alert.alert('Required', 'Please enter your first name.');
        return;
      }
      if (!username.trim()) {
        Alert.alert('Required', 'Please enter a username.');
        return;
      }
      if (username.trim().length < 3) {
        Alert.alert('Invalid Username', 'Username must be at least 3 characters');
        return;
      }
      if (!/^[a-zA-Z0-9_]+$/.test(username.trim())) {
        Alert.alert('Invalid Username', 'Username can only contain letters, numbers, and underscores');
        return;
      }
      if (usernameError) {
        Alert.alert('Invalid Username', usernameError);
        return;
      }
    }

    const missingFields = [];
    if (!weight || weight.trim() === '') missingFields.push('weight');
    if (!age || age.trim() === '') missingFields.push('age');
    if (heightFeet === '' || heightFeet === null || heightFeet === undefined || isNaN(Number(heightFeet))) missingFields.push('height (feet)');
    if (heightInches === '' || heightInches === null || heightInches === undefined || isNaN(Number(heightInches))) missingFields.push('height (inches)');
    if (!gender || gender.trim() === '') missingFields.push('gender');
    if (!activityLevel || activityLevel.trim() === '') missingFields.push('activity level');
    
    if (missingFields.length > 0) {
      Alert.alert('Complete Information', `Please fill in: ${missingFields.join(', ')}`);
      return;
    }

    // Additional validation for goalWeight if not maintain/reconstruct
    if ((selectedGoal === 'cut' || selectedGoal === 'bulk') && !goalWeight) {
      Alert.alert('Complete Information', 'Please enter your goal weight.');
      return;
    }

    setLoading(true);
    try {
      const calculations = calculateCalories(weight, age, heightFeet, heightInches, gender, activityLevel, goalWeight, selectedGoal, weeklyChange);
      
      if (!calculations) {
        setLoading(false);
        return;
      }
      
      // Use the timeline state directly (from slider)
      const finalTimeline = timeline || 12;
      
      // Get personal information from formData (passed from OnboardingScreen)
      const personalInfo = formData || {};
      
      // Use name, username and profilePicture from the profile step
      const finalUsername = username.trim().toLowerCase() || '';
      const finalProfilePicture = profilePicture || null;
      
      const userData = {
        // Personal Information from profile step
        firstName: firstName.trim() || '',
        lastName: '', // Not collected anymore
        fullName: firstName.trim() || '',
        dateOfBirth: personalInfo.dateOfBirth || '',
        username: finalUsername,
        profilePicture: finalProfilePicture,
        uploadedImage: finalProfilePicture, // Use same value for uploadedImage
        email: personalInfo.email || user.email || '',
        
        // Fitness Goals from OnboardingGoalsScreen
        goal: selectedGoal,
        weight: convertToStorageUnit(parseFloat(weight)), // Convert to lbs for storage
        goalWeight: convertToStorageUnit(parseFloat(goalWeight) || parseFloat(weight)), // Convert to lbs for storage
        age: parseInt(age),
        heightFeet: parseFloat(heightFeet),
        heightInches: parseFloat(heightInches),
        gender,
        activityLevel,
        timeline: finalTimeline,
        weeklyChange,
        ...calculations,
        
        // Mark onboarding as completed
        onboardingCompleted: true,
        onboardingCompletedAt: new Date().toISOString(), // Track when onboarding completed for sale notification
        lastUpdated: new Date().toISOString(),
        accountCreated: new Date().toISOString(),
      };

      // Save to Firebase
      console.log('💾 Saving user data to Firebase:', user.uid);
      const result = await userDataService.updateUserProfile(user.uid, userData);
      
      if (!result.success) {
        throw new Error(result.error || 'Failed to save user data');
      }
      
      console.log('✅ User data saved to Firebase successfully');
      
      // Clear all onboarding progress since it's completed
      await AsyncStorage.removeItem('onboardingProgress');
      await AsyncStorage.removeItem('onboardingGoalsProgress');
      await AsyncStorage.removeItem('resumeOnboarding');
      await AsyncStorage.removeItem('resumeOnboardingGoals');
      await AsyncStorage.removeItem('startOnboarding');
      await AsyncStorage.removeItem('onboardingUserData');
      
      // Set onboarding completed flag in AsyncStorage for AuthWrapper
      await AsyncStorage.setItem('onboardingCompleted', 'true');
      
      // Trigger AuthWrapper to re-check by setting a trigger
      await AsyncStorage.setItem('onboardingTrigger', Date.now().toString());
      
      // Check subscription status before navigating
      // Wait a moment for subscription check to complete if it's still checking
      if (isChecking) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
      
      // Only navigate to subscription screen if user is NOT subscribed
      if (hasActiveSubscription === false) {
        console.log('✅ Onboarding completed, navigating to subscription screen');
        navigation.replace('Subscription', { fromOnboarding: true });
      } else if (hasActiveSubscription === true) {
        console.log('✅ Onboarding completed, user already subscribed - skipping paywall');
        // User is already subscribed, just navigate to main app
        // AuthWrapper will handle showing the main app
      } else {
        // Subscription status unknown, show paywall to be safe
        console.log('✅ Onboarding completed, subscription status unknown - showing paywall');
        navigation.replace('Subscription', { fromOnboarding: true });
      }
      
    } catch (error) {
      console.error('Error saving goals:', error);
      Alert.alert('Error', 'Failed to save your goals. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderGoalCard = (goal) => (
    <TouchableOpacity
      key={goal.id}
      style={[
        styles.goalCard,
        selectedGoal === goal.id && styles.goalCardSelected
      ]}
      onPress={() => setSelectedGoal(goal.id)}
    >
      <Text style={[
        styles.goalName,
        selectedGoal === goal.id && styles.goalNameSelected
      ]}>
        {goal.name}
      </Text>
      <Text style={[
        styles.goalDescription,
        selectedGoal === goal.id && styles.goalDescriptionSelected
      ]}>
        {goal.description}
      </Text>
    </TouchableOpacity>
  );

  const renderActivityCard = (activity) => (
    <TouchableOpacity
      key={activity.id}
      style={[
        styles.activityCard,
        activityLevel === activity.id && styles.activityCardSelected
      ]}
      onPress={() => setActivityLevel(activity.id)}
    >
      <Text style={[
        styles.activityName,
        activityLevel === activity.id && styles.activityNameSelected
      ]}>
        {activity.name}
      </Text>
      <Text style={[
        styles.activityDescription,
        activityLevel === activity.id && styles.activityDescriptionSelected
      ]}>
        {activity.description}
      </Text>
    </TouchableOpacity>
  );

  const renderStep = () => {
    const steps = getSteps();
    const currentStepData = steps[currentStep];
    
    switch (currentStepData.id) {
      case 'goal':
        return (
          <View style={styles.optionsContainer}>
            {goals.map((goal, index) => (
              <TouchableOpacity
                key={goal.id}
                style={[
                  styles.optionButton,
                  selectedGoal === goal.id && styles.optionButtonSelected,
                ]}
                onPress={() => setSelectedGoal(goal.id)}
              >
                <Text style={[
                  styles.optionText,
                  selectedGoal === goal.id && styles.optionTextSelected,
                ]}>
                  {goal.name}
                </Text>
                <Text style={[
                  styles.optionSubtext,
                  selectedGoal === goal.id && styles.optionSubtextSelected,
                ]}>
                  {goal.description}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        );
      
      case 'weight':
        return (
          <View style={styles.inputContainer}>
            <View style={styles.weightInputWrapper}>
              <TextInput
                style={styles.weightInputDark}
                value={weight}
                onChangeText={setWeight}
                placeholder="150"
                placeholderTextColor="rgba(255, 255, 255, 0.5)"
                keyboardType="numeric"
                autoFocus
              />
              <Text style={styles.weightUnitDark}>{weightUnit}</Text>
            </View>
          </View>
        );
      
      case 'goalWeight':
        const suggestedWeight = getSuggestedGoalWeight();
        return (
          <View style={styles.inputContainer}>
            <View style={styles.weightInputWrapper}>
              <TextInput
                style={styles.weightInputDark}
                value={goalWeight}
                onChangeText={setGoalWeight}
                placeholder={suggestedWeight || "140"}
                placeholderTextColor="rgba(255, 255, 255, 0.5)"
                keyboardType="numeric"
                autoFocus
              />
              <Text style={styles.weightUnitDark}>{weightUnit}</Text>
            </View>
          </View>
        );
      
      case 'metrics':
        return (
          <View style={styles.metricsContainerDark}>
            <View style={styles.metricSectionDark}>
              <Text style={styles.metricLabelDark}>Age</Text>
              <TextInput
                style={styles.darkInput}
                value={age}
                onChangeText={setAge}
                placeholder="25"
                placeholderTextColor="#666"
                keyboardType="numeric"
              />
            </View>
            
            <View style={styles.metricSectionDark}>
              <Text style={styles.metricLabelDark}>Height</Text>
              <View style={styles.heightSliderContainerDark}>
                <View style={styles.heightSliderRowDark}>
                  <Text style={styles.heightSliderLabelDark}>Feet: {Math.round(heightFeet)}</Text>
                  <Slider
                    style={styles.heightSliderDark}
                    minimumValue={3}
                    maximumValue={12}
                    step={1}
                    value={heightFeet}
                    onValueChange={(value) => setHeightFeet(Math.round(value))}
                    minimumTrackTintColor="#FFFFFF"
                    maximumTrackTintColor="rgba(255, 255, 255, 0.3)"
                    thumbTintColor="#FFFFFF"
                  />
                </View>
                <View style={styles.heightSliderRowDark}>
                  <Text style={styles.heightSliderLabelDark}>Inches: {Math.round(heightInches)}</Text>
                  <Slider
                    style={styles.heightSliderDark}
                    minimumValue={0}
                    maximumValue={11}
                    step={1}
                    value={heightInches}
                    onValueChange={(value) => setHeightInches(Math.round(value))}
                    minimumTrackTintColor="#FFFFFF"
                    maximumTrackTintColor="rgba(255, 255, 255, 0.3)"
                    thumbTintColor="#FFFFFF"
                  />
                </View>
              </View>
            </View>
            
            <View style={styles.metricSectionDark}>
              <Text style={styles.metricLabelDark}>Gender</Text>
              <View style={styles.genderContainerDark}>
                {genders.map((genderOption) => (
                  <TouchableOpacity
                    key={genderOption.id}
                    style={[
                      styles.genderOptionDark,
                      gender === genderOption.id && styles.genderOptionSelectedDark
                    ]}
                    onPress={() => setGender(genderOption.id)}
                  >
                    <Text style={[
                      styles.genderOptionTextDark,
                      gender === genderOption.id && styles.genderOptionTextSelectedDark
                    ]}>
                      {genderOption.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>
        );
      
      case 'activity':
        return (
          <View style={styles.optionsContainer}>
            {activityLevels.map((activity, index) => (
              <TouchableOpacity
                key={activity.id}
                style={[
                  styles.optionButton,
                  activityLevel === activity.id && styles.optionButtonSelected,
                ]}
                onPress={() => setActivityLevel(activity.id)}
              >
                <Text style={[
                  styles.optionText,
                  activityLevel === activity.id && styles.optionTextSelected,
                ]}>
                  {activity.name}
                </Text>
                <Text style={[
                  styles.optionSubtext,
                  activityLevel === activity.id && styles.optionSubtextSelected,
                ]}>
                  {activity.description}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        );
      
      case 'timeline':
        // Don't render timeline step for maintain or reconstruct goals
        if (selectedGoal === 'maintain' || selectedGoal === 'reconstruct') {
          return null;
        }
        
        const goalDate = calculateGoalDate();
        const poundsPerWeek = calculatePoundsPerWeek();
        const goalText = selectedGoal === 'cut' ? 'lose' : selectedGoal === 'bulk' ? 'gain' : 'maintain';
        const selectedGoalData = goals.find(g => g.id === selectedGoal);
        const goalName = selectedGoalData?.name || selectedGoal;
        
        return (
          <ScrollView 
            style={styles.timelineScrollView}
            contentContainerStyle={styles.timelineScrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Transformation Summary */}
            <View style={styles.transformationSummaryContentDark}>
              <View style={styles.transformationRowDark}>
                <Text style={styles.transformationLabelDark}>Goal:</Text>
                <Text style={styles.transformationValueDark}>{goalName}</Text>
              </View>
              <View style={styles.transformationRowDark}>
                <Text style={styles.transformationLabelDark}>Starting Weight:</Text>
                <Text style={styles.transformationValueDark}>{weight ? `${weight} ${weightUnit}` : '—'}</Text>
              </View>
              <View style={styles.transformationRowDark}>
                <Text style={styles.transformationLabelDark}>Goal Weight:</Text>
                <Text style={styles.transformationValueDark}>{goalWeight ? `${goalWeight} ${weightUnit}` : '—'}</Text>
              </View>
            </View>
            
            {/* Timeline Slider */}
            <View style={styles.timelineSliderContainerDark}>
              <Text style={styles.timelineSliderLabelDark}>Timeline: {timeline} {timeline === 1 ? 'month' : 'months'}</Text>
              <Slider
                style={styles.timelineSliderDark}
                minimumValue={1}
                maximumValue={36}
                step={1}
                value={timeline}
                onValueChange={(value) => setTimeline(Math.round(value))}
                minimumTrackTintColor="#FFFFFF"
                maximumTrackTintColor="rgba(255, 255, 255, 0.3)"
                thumbTintColor="#FFFFFF"
              />
              <View style={styles.timelineLabelsDark}>
                <Text style={styles.timelineLabelDark}>1 month</Text>
                <Text style={styles.timelineLabelDark}>36 months</Text>
              </View>
            </View>
            
            {/* Pounds Per Week Display */}
            {poundsPerWeek !== null && (
              <View style={styles.poundsPerWeekContainerDark}>
                <View style={styles.poundsPerWeekCardDark}>
                  <Ionicons name="trending-up" size={20} color="#FFFFFF" />
                  <View style={styles.poundsPerWeekTextContainerDark}>
                    <Text style={styles.poundsPerWeekLabelDark}>Weight Change Per Week</Text>
                    <Text style={styles.poundsPerWeekValueDark}>
                      {poundsPerWeek.toFixed(2)} {weightUnit}/week to {goalText}
                    </Text>
                  </View>
                </View>
              </View>
            )}
            
            {/* Goal Completion Date */}
            <View style={styles.goalDateContainerDark}>
              <View style={styles.goalDateCardDark}>
                <Ionicons name="calendar" size={20} color="#FFFFFF" />
                <View style={styles.goalDateTextContainerDark}>
                  <Text style={styles.goalDateLabelDark}>Goal Completion Date</Text>
                  <Text style={styles.goalDateValueDark}>{formatGoalDate(goalDate)}</Text>
                </View>
              </View>
            </View>
          </ScrollView>
        );
      
      case 'profile':
        // Name input sub-step (first name only)
        if (profileSubStep === 'name') {
          return (
            <View style={styles.profileStepContainer}>
              <View style={styles.nameInputSection}>
                <TextInput
                  style={styles.nameInputDark}
                  value={firstName}
                  onChangeText={setFirstName}
                  placeholder="First Name"
                  placeholderTextColor="rgba(255, 255, 255, 0.5)"
                  autoFocus
                  autoCapitalize="words"
                  returnKeyType="done"
                  onSubmitEditing={Keyboard.dismiss}
                />
              </View>
            </View>
          );
        }
        
        // Username and profile picture sub-step
        if (profileSubStep === 'details') {
        const handleProfilePicture = async () => {
          try {
            // Request media library permissions
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (status !== 'granted') {
              Alert.alert(
                'Permission Required',
                'Photo library permission is required to select a photo. Please enable it in your device settings.',
                [{ text: 'OK' }]
              );
              return;
            }

            const result = await ImagePicker.launchImageLibraryAsync({
              mediaTypes: 'Images',
              allowsEditing: true,
              aspect: [1, 1],
              quality: 0.8,
            });
            if (!result.canceled && result.assets[0]) {
              setProfilePicture(result.assets[0].uri);
            }
          } catch (error) {
            console.error('Error picking image:', error);
            Alert.alert('Error', 'Failed to select image. Please try again.');
          }
        };

        const handleCamera = async () => {
          try {
            // Request camera permissions
            const { status } = await ImagePicker.requestCameraPermissionsAsync();
            if (status !== 'granted') {
              Alert.alert(
                'Permission Required',
                'Camera permission is required to take a photo. Please enable it in your device settings.',
                [{ text: 'OK' }]
              );
              return;
            }

            const result = await ImagePicker.launchCameraAsync({
              allowsEditing: true,
              aspect: [1, 1],
              quality: 0.8,
            });
            if (!result.canceled && result.assets[0]) {
              setProfilePicture(result.assets[0].uri);
            }
          } catch (error) {
            console.error('Error taking photo:', error);
            Alert.alert('Error', 'Failed to take photo. Please try again.');
          }
        };

        return (
          <ScrollView contentContainerStyle={styles.profileStepContainer}>
            <View style={styles.profilePictureContainer}>
              {profilePicture ? (
                <Image source={{ uri: profilePicture }} style={styles.profilePicture} />
              ) : (
                <View style={styles.profilePicturePlaceholderDark}>
                  <Ionicons name="person" size={60} color="#FFFFFF" />
                </View>
              )}
            </View>
            
            <View style={styles.profilePictureButtons}>
              <TouchableOpacity style={styles.profileButtonDark} onPress={handleCamera}>
                <Ionicons name="camera" size={24} color="#FFFFFF" />
                <Text style={styles.profileButtonTextDark}>Take Photo</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.profileButtonDark} onPress={handleProfilePicture}>
                <Ionicons name="images" size={24} color="#FFFFFF" />
                <Text style={styles.profileButtonTextDark}>Choose from Library</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.usernameInputContainer}>
              <Text style={styles.usernameLabelDark}>Username *</Text>
              <TextInput
                style={[styles.darkInput, usernameError ? styles.darkInputError : null]}
                value={username}
                onChangeText={async (text) => {
                  setUsername(text);
                  setUsernameError('');
                  
                  // Validate username format
                  if (text.trim() && text.trim().length < 3) {
                    setUsernameError('Username must be at least 3 characters');
                    return;
                  }
                  
                  if (text.trim() && !/^[a-zA-Z0-9_]+$/.test(text.trim())) {
                    setUsernameError('Username can only contain letters, numbers, and underscores');
                    return;
                  }
                  
                  // Check uniqueness if username is valid
                  if (text.trim() && text.trim().length >= 3 && /^[a-zA-Z0-9_]+$/.test(text.trim())) {
                    setCheckingUsername(true);
                    const result = await firebaseService.userService.checkUsernameAvailable(text.trim(), user?.uid);
                    setCheckingUsername(false);
                    
                    if (!result.success || !result.available) {
                      setUsernameError(result.error || 'Username is already taken');
                    }
                  }
                }}
                placeholder="Choose a username"
                placeholderTextColor="rgba(255, 255, 255, 0.5)"
                autoCapitalize="none"
                autoCorrect={false}
              />
              {checkingUsername && (
                <Text style={styles.usernameCheckingText}>Checking availability...</Text>
              )}
              {usernameError ? (
                <Text style={styles.usernameErrorText}>{usernameError}</Text>
              ) : (
                <Text style={styles.usernameHintDark}>
                  This is how others will find you on Plates
                </Text>
              )}
            </View>
          </ScrollView>
        );
        }
        
        // Welcome animation sub-step
        if (profileSubStep === 'welcome') {
          return (
            <View style={styles.welcomeContainerDark}>
              <Animated.View
                style={[
                  styles.welcomeContentDark,
                  {
                    opacity: welcomeFadeAnim,
                    transform: [{ scale: welcomeScaleAnim }],
                  },
                ]}
              >
                <Image 
                  source={require('../../assets/blackicon.png')} 
                  style={styles.welcomeAppIcon}
                  resizeMode="contain"
                />
                <Text style={styles.welcomeTextDark}>Welcome</Text>
                <Text style={styles.welcomeNameTextDark}>{firstName.trim()}</Text>
              </Animated.View>
            </View>
          );
        }
        
        return null;
      
      default:
        return null;
    }
  };

  const nextStep = () => {
    if (currentStep < getSteps().length - 1) {
      Animated.timing(slideAnim, {
        toValue: -(currentStep + 1) * width,
        duration: 300,
        useNativeDriver: true,
      }).start();
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    const steps = getSteps();
    const currentStepData = steps[currentStep];
    
    // Handle profile step sub-steps
    if (currentStepData.id === 'profile') {
      if (profileSubStep === 'details') {
        setProfileSubStep('name');
        return;
      }
      if (profileSubStep === 'welcome') {
        // Can't go back from welcome (it auto-navigates)
        return;
      }
      if (profileSubStep === 'name') {
        // Go back to previous step
        if (currentStep > 0) {
          setCurrentStep(currentStep - 1);
        }
        return;
      }
    }
    
    if (currentStep > 0) {
      Animated.timing(slideAnim, {
        toValue: -(currentStep - 1) * width,
        duration: 300,
        useNativeDriver: true,
      }).start();
      setCurrentStep(currentStep - 1);
    }
  };

  const steps = getSteps();
  const currentStepData = steps[currentStep];
  const currentGradient = stepGradients[Math.min(currentStep, stepGradients.length - 1)];

  return (
    <LinearGradient colors={currentGradient} style={styles.gradientContainer}>
      <StatusBar barStyle="light-content" />
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <SafeAreaView style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            {currentStep > 0 && (
              <TouchableOpacity onPress={prevStep} style={styles.backButton}>
                <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            )}
            <View style={styles.headerCenter}>
              <Text style={styles.reasonText}>
                {(() => {
                  const stepNumber = currentStep + 1;
                  const totalSteps = steps.length;
                  const stepNames = {
                    'goal': 'Goal',
                    'weight': 'Weight',
                    'goalWeight': 'Goal Weight',
                    'metrics': 'Metrics',
                    'activity': 'Activity',
                    'timeline': 'Timeline',
                    'profile': 'Profile'
                  };
                  return `${stepNames[currentStepData.id] || 'Step'} (${stepNumber}/${totalSteps})`;
                })()}
              </Text>
            </View>
          </View>

          {/* Content - Make scrollable to prevent button being cut off on iPad */}
          <ScrollView 
            style={styles.contentScrollView}
            contentContainerStyle={styles.contentScrollContainer}
            showsVerticalScrollIndicator={true}
            bounces={true}
            keyboardShouldPersistTaps="handled"
          >
          <Animated.View
            style={[
              styles.content,
              {
                opacity: currentStepData.id === 'profile' && profileSubStep === 'welcome' ? 1 : fadeAnim,
                transform: currentStepData.id === 'profile' && profileSubStep === 'welcome' ? [] : [{ translateY: slideUpAnim }],
              },
            ]}
          >
            {currentStepData.id === 'profile' && profileSubStep === 'welcome' ? (
              renderStep()
            ) : (
              <>
                {currentStepData.id !== 'profile' || profileSubStep !== 'welcome' ? (
                  <>
                    <Text style={styles.questionTitle}>
                      {currentStepData.id === 'goalWeight' ? getGoalWeightStep().title : 
                       currentStepData.id === 'timeline' ? getTimelineStep().title : 
                       currentStepData.id === 'profile' && profileSubStep === 'name' ? "What's your first name?" :
                       currentStepData.id === 'profile' && profileSubStep === 'details' ? "Complete your profile" :
                       currentStepData.title}
                    </Text>
                    <Text style={styles.questionSubtitle}>
                      {currentStepData.id === 'goalWeight' ? getGoalWeightStep().subtitle : 
                       currentStepData.id === 'timeline' ? getTimelineStep().subtitle : 
                       currentStepData.id === 'profile' && profileSubStep === 'name' ? "Let's get started!" :
                       currentStepData.id === 'profile' && profileSubStep === 'details' ? "Add a username and profile picture (optional)" :
                       currentStepData.subtitle}
                    </Text>
                  </>
                ) : null}
                
                <View style={styles.stepContent}>
                  {renderStep()}
                </View>
              </>
            )}
          </Animated.View>
          </ScrollView>

          {/* Next Button */}
          {currentStepData.id === 'profile' && profileSubStep === 'welcome' ? null : (
            (currentStep < steps.length - 1 || (currentStep === steps.length - 1 && currentStepData.id === 'profile' && profileSubStep !== 'welcome')) && canProceed() && (
              <View style={styles.footer}>
                <TouchableOpacity
                  style={[styles.nextButtonLarge, loading && styles.nextButtonDisabled]}
                  onPress={handleNext}
                  disabled={loading}
                >
                  <Text style={[styles.nextButtonLargeText, loading && styles.nextButtonTextDisabled]}>
                    {loading ? 'SAVING...' : (currentStepData.id === 'profile' && profileSubStep === 'details' ? 'DONE' : 'NEXT')}
                  </Text>
                </TouchableOpacity>
              </View>
            )
          )}
        </SafeAreaView>
      </TouchableWithoutFeedback>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  gradientContainer: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  reasonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  questionTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 12,
    lineHeight: 32,
    letterSpacing: -0.5,
  },
  questionSubtitle: {
    fontSize: 16,
    fontWeight: '400',
    color: '#FFFFFF',
    opacity: 0.8,
    marginBottom: 32,
    lineHeight: 22,
  },
  contentScrollView: {
    flex: 1,
  },
  contentScrollContainer: {
    flexGrow: 1,
    paddingBottom: 120, // Extra padding to ensure Next button doesn't cover content
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  stepContent: {
    paddingBottom: 20,
  },
  headerTextContainer: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: dimensions.fontSize.xxxl,
    fontWeight: RESPONSIVE.fontWeight('700'),
    color: '#000000',
    letterSpacing: -0.4,
    textAlign: 'center',
    lineHeight: RESPONSIVE.lineHeight(dimensions.fontSize.xxxl),
  },
  headerTitleSmall: {
    fontSize: dimensions.fontSize.xxl,
    fontWeight: RESPONSIVE.fontWeight('700'),
    color: '#000000',
    letterSpacing: -0.3,
    textAlign: 'center',
    lineHeight: RESPONSIVE.lineHeight(dimensions.fontSize.xxl),
  },
  headerSubtitle: {
    fontSize: dimensions.fontSize.lg,
    color: '#8E8E93',
    marginTop: dimensions.padding.sm,
    textAlign: 'center',
    letterSpacing: -0.1,
    lineHeight: RESPONSIVE.lineHeight(dimensions.fontSize.lg),
  },
  doneButton: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '500',
    opacity: 0.8,
  },
  doneButtonDisabled: {
    opacity: 0.4,
  },
  optionsContainer: {
    gap: 12,
  },
  optionButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 12,
    padding: 20,
    minHeight: 60,
    justifyContent: 'center',
  },
  optionButtonSelected: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  optionText: {
    fontSize: 16,
    fontWeight: '400',
    color: '#FFFFFF',
    lineHeight: 22,
  },
  optionTextSelected: {
    fontWeight: '600',
  },
  optionSubtext: {
    fontSize: 14,
    fontWeight: '400',
    color: '#FFFFFF',
    opacity: 0.7,
    marginTop: 4,
  },
  optionSubtextSelected: {
    opacity: 0.9,
  },
  inputContainer: {
    marginTop: 20,
  },
  weightInputWrapper: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
  },
  darkInput: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 18,
    color: '#FFFFFF',
    minHeight: 56,
    textAlign: 'center',
  },
  weightInputDark: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 48,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: -0.5,
    minHeight: 80,
  },
  weightUnitDark: {
    fontSize: 18,
    color: '#FFFFFF',
    fontWeight: '500',
    marginLeft: 12,
    opacity: 0.8,
  },
  metricsContainerDark: {
    width: '100%',
    gap: 24,
  },
  metricSectionDark: {
    marginBottom: 24,
  },
  metricLabelDark: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
    marginBottom: 12,
    opacity: 0.9,
  },
  heightSliderContainerDark: {
    width: '100%',
    gap: 24,
  },
  heightSliderRowDark: {
    width: '100%',
  },
  heightSliderLabelDark: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '500',
    marginBottom: 12,
    opacity: 0.9,
  },
  heightSliderDark: {
    width: '100%',
    height: 40,
  },
  genderContainerDark: {
    flexDirection: 'row',
    gap: 12,
  },
  genderOptionDark: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  genderOptionSelectedDark: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  genderOptionTextDark: {
    fontSize: 16,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  genderOptionTextSelectedDark: {
    fontWeight: '600',
  },
  timelineContainer: {
    alignItems: 'center',
    marginTop: 20,
  },
  timelineScrollView: {
    flex: 1,
    width: '100%',
  },
  timelineScrollContent: {
    alignItems: 'center',
    paddingBottom: 120, // Extra padding to ensure Next button doesn't cover content
  },
  timelineValueContainer: {
    marginBottom: 32,
  },
  timelineValueText: {
    fontSize: 32,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.4,
  },
  transformationSummaryCardDark: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 32,
    width: '100%',
  },
  transformationSummaryHeaderDark: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  transformationSummaryTitleDark: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    marginLeft: 12,
  },
  transformationSummaryContentDark: {
    gap: 20,
    width: '100%',
    marginBottom: 32,
  },
  transformationRowDark: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  transformationLabelDark: {
    fontSize: 16,
    color: '#FFFFFF',
    opacity: 0.7,
    fontWeight: '500',
    marginRight: 40,
  },
  transformationValueDark: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  timelineSliderContainerDark: {
    width: '100%',
    marginBottom: 32,
  },
  timelineSliderLabelDark: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '500',
    marginBottom: 12,
    opacity: 0.9,
    textAlign: 'center',
  },
  timelineSliderDark: {
    width: '100%',
    height: 40,
    marginBottom: 12,
  },
  timelineLabelsDark: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 32,
  },
  timelineLabelDark: {
    fontSize: 14,
    color: '#FFFFFF',
    opacity: 0.6,
  },
  poundsPerWeekContainerDark: {
    width: '100%',
    marginBottom: 24,
  },
  poundsPerWeekCardDark: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 20,
    width: '100%',
  },
  poundsPerWeekTextContainerDark: {
    marginLeft: 12,
    flex: 1,
  },
  poundsPerWeekLabelDark: {
    fontSize: 14,
    color: '#FFFFFF',
    opacity: 0.7,
    marginBottom: 4,
  },
  poundsPerWeekValueDark: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  goalDateContainerDark: {
    width: '100%',
    marginTop: 20,
  },
  goalDateCardDark: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 20,
    width: '100%',
  },
  goalDateTextContainerDark: {
    marginLeft: 12,
    flex: 1,
  },
  goalDateLabelDark: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '500',
    opacity: 0.7,
  },
  goalDateValueDark: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
    marginTop: 2,
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    paddingBottom: 40,
    backgroundColor: 'transparent',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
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
  // Profile Step Styles
  profileStepContainer: {
    alignItems: 'center',
    paddingVertical: 20,
    paddingBottom: 120, // Extra padding to ensure Next button doesn't cover content
    flex: 1,
  },
  nameInputSection: {
    width: '100%',
    gap: 16,
    marginTop: 20,
  },
  nameInputDark: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 18,
    color: '#FFFFFF',
    minHeight: 56,
  },
  welcomeContainerDark: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  welcomeContentDark: {
    alignItems: 'center',
  },
  welcomeTextDark: {
    fontSize: 32,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 20,
    letterSpacing: -0.5,
  },
  welcomeNameTextDark: {
    fontSize: 28,
    fontWeight: '600',
    color: '#FFFFFF',
    opacity: 0.9,
    letterSpacing: -0.3,
  },
  welcomeAppIcon: {
    width: 150,
    height: 150,
    marginBottom: 32,
  },
  welcomeProfilePicture: {
    width: 120,
    height: 120,
    borderRadius: 60,
    marginBottom: 24,
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  darkInputError: {
    borderColor: '#FF6B6B',
    borderWidth: 2,
  },
  usernameErrorText: {
    fontSize: 13,
    color: '#FF6B6B',
    marginTop: 8,
    paddingHorizontal: 4,
  },
  usernameCheckingText: {
    fontSize: 13,
    color: '#FFFFFF',
    marginTop: 8,
    paddingHorizontal: 4,
    opacity: 0.7,
  },
  profilePictureContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  profilePicture: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  profilePicturePlaceholderDark: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    borderStyle: 'dashed',
  },
  profilePictureButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: 40,
    gap: 12,
  },
  profileButtonDark: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    flex: 1,
    justifyContent: 'center',
  },
  profileButtonTextDark: {
    fontSize: 16,
    fontWeight: '500',
    color: '#FFFFFF',
    marginLeft: 8,
  },
  usernameInputContainer: {
    width: '100%',
  },
  usernameLabelDark: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 12,
    opacity: 0.9,
  },
  usernameHintDark: {
    fontSize: 14,
    color: '#FFFFFF',
    opacity: 0.7,
    lineHeight: 20,
    marginTop: 8,
  },
});

export default OnboardingGoalsScreen;