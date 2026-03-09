import React, { useState, useEffect, useRef, useCallback } from 'react';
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
  Easing,
  Dimensions,
  Keyboard,
  TouchableWithoutFeedback,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFirebase } from '../context/FirebaseContext';
import { userDataService } from '../services/userDataService';
import { RESPONSIVE, getResponsiveDimensions } from '../utils/responsive';
import Slider from '@react-native-community/slider';

const { width } = Dimensions.get('window');
const dimensions = getResponsiveDimensions();

const GoalsSettingScreen = ({ navigation }) => {
  const { user } = useFirebase();
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedGoal, setSelectedGoal] = useState('');
  const [weight, setWeight] = useState('');
  const [goalWeight, setGoalWeight] = useState('');
  const [age, setAge] = useState('');
  const [heightFeet, setHeightFeet] = useState('');
  const [heightInches, setHeightInches] = useState('');
  const [gender, setGender] = useState('');
  const [activityLevel, setActivityLevel] = useState('');
  const [timeline, setTimeline] = useState(12); // months
  const [weeklyChange, setWeeklyChange] = useState(1.0); // pounds per week
  const [loading, setLoading] = useState(false);
  const slideAnim = useState(new Animated.Value(0))[0];
  
  // Animation refs for button appearance
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideUpAnim = useRef(new Animated.Value(30)).current;
  
  // Animation refs for content
  const contentFadeAnim = useRef(new Animated.Value(1)).current;
  const contentSlideAnim = useRef(new Animated.Value(0)).current;
  
  // Different gradients for each step (matching OnboardingGoalsScreen style)
  const stepGradients = [
    ['#1a0f1a', '#2a1f2a', '#3a2f3a'], // Goal - Dark purple-maroon
    ['#0f1a1a', '#1f2a2a', '#2f3a3a'], // Weight - Dark teal-green
    ['#1a1a0f', '#2a2a1f', '#3a3a2f'], // Goal Weight - Dark olive-brown
    ['#0a0f1c', '#1a1f2e', '#2a2f3e'], // Metrics - Dark navy-blue
    ['#000000', '#1a1a1a', '#2d2d2d'], // Activity - Dark black-gray
    ['#1a0f1a', '#2a1f2a', '#3a2f3a'], // Timeline - Dark purple-maroon
  ];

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
    
    return baseSteps;
  };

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

  useEffect(() => {
    const initData = async () => {
      await loadSavedData();
      // Initialize content animation on mount
      contentFadeAnim.setValue(1);
      contentSlideAnim.setValue(0);
      // Initialize button animation
      fadeAnim.setValue(0);
      slideUpAnim.setValue(30);
    };
    initData();
  }, []);
  
  // Reset content animation when step changes (but keep it visible)
  useEffect(() => {
    // Don't reset animations if we're just initializing
    if (currentStep >= 0) {
      contentFadeAnim.setValue(1);
      contentSlideAnim.setValue(0);
    }
  }, [currentStep]);

  // Animate button appearance when canProceed changes
  useEffect(() => {
    if (canProceed()) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(slideUpAnim, {
          toValue: 0,
          duration: 300,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(slideUpAnim, {
          toValue: 30,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [currentStep, selectedGoal, weight, goalWeight, age, heightFeet, heightInches, gender, activityLevel, timeline]);

  const loadSavedData = async () => {
    try {
      if (!user?.uid) {
        console.log('No user UID available for goals data');
        return;
      }
      
      const goalsData = await userDataService.getUserGoals(user.uid);
      if (goalsData && Object.keys(goalsData).length > 0) {
        setSelectedGoal(goalsData.goal || '');
        setWeight(goalsData.weight?.toString() || '');
        setGoalWeight(goalsData.goalWeight?.toString() || '');
        setAge(goalsData.age?.toString() || '');
        setHeightFeet(goalsData.heightFeet?.toString() || '');
        setHeightInches(goalsData.heightInches?.toString() || '');
        setGender(goalsData.gender || '');
        setActivityLevel(goalsData.activityLevel || '');
        setTimeline(goalsData.timeline || 12);
        setWeeklyChange(goalsData.weeklyChange || 1.0);
        console.log('📱 Loaded goals data from Firebase:', goalsData);
      } else {
        console.log('📱 No goals data found in Firebase');
      }
    } catch (error) {
      console.error('Error loading saved data:', error);
    }
  };

  const nextStep = () => {
    const steps = getSteps();
    if (currentStep < steps.length - 1) {
      const nextStepIndex = currentStep + 1;
      
      // For goalWeight step with maintain/reconstruct, auto-set to current weight if empty
      if (steps[nextStepIndex]?.id === 'goalWeight' && (selectedGoal === 'maintain' || selectedGoal === 'reconstruct') && !goalWeight && weight) {
        setGoalWeight(weight);
      }
      
      // Animate content out
      Animated.parallel([
        Animated.timing(contentFadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(contentSlideAnim, {
          toValue: -20,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start(() => {
        // Update step
        setCurrentStep(nextStepIndex);
        // Reset and animate content in
        contentFadeAnim.setValue(0);
        contentSlideAnim.setValue(20);
        Animated.parallel([
          Animated.timing(contentFadeAnim, {
            toValue: 1,
            duration: 300,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(contentSlideAnim, {
            toValue: 0,
            duration: 300,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
        ]).start();
      });
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      // Animate content out
      Animated.parallel([
        Animated.timing(contentFadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(contentSlideAnim, {
          toValue: 20,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start(() => {
        // Update step
        setCurrentStep(currentStep - 1);
        // Reset and animate content in
        contentFadeAnim.setValue(0);
        contentSlideAnim.setValue(-20);
        Animated.parallel([
          Animated.timing(contentFadeAnim, {
            toValue: 1,
            duration: 300,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(contentSlideAnim, {
            toValue: 0,
            duration: 300,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
        ]).start();
      });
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
        // For maintain/reconstruct, always allow proceeding (will use current weight if empty)
        // For cut/bulk, require a goal weight
        if (selectedGoal === 'maintain' || selectedGoal === 'reconstruct') {
          return true;
        }
        return goalWeight !== '' && !isNaN(parseFloat(goalWeight)) && parseFloat(goalWeight) > 0;
      case 'metrics': return age !== '' && heightFeet !== '' && heightInches !== '' && gender !== '';
      case 'activity': return activityLevel !== '';
      case 'timeline': return true;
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

    // Goal-specific calorie adjustments based on scientific recommendations
    let calorieGoal;
    switch (selectedGoalVal) {
      case 'cut':
        // 15-25% deficit based on timeline
        const cutDeficit = weeklyChangeVal >= 1.5 ? 0.75 : 0.80; // 25% for aggressive, 20% for moderate
        calorieGoal = Math.round(tdee * cutDeficit);
        break;
      case 'bulk':
        // 10-20% surplus based on timeline
        const bulkSurplus = weeklyChangeVal >= 1.0 ? 1.20 : 1.10; // 20% for aggressive, 10% for moderate
        calorieGoal = Math.round(tdee * bulkSurplus);
        break;
      case 'reconstruct':
        // Body recomposition: 5-10% deficit
        const recompDeficit = weeklyChangeVal >= 0.5 ? 0.90 : 0.95; // 10% for faster, 5% for slower
        calorieGoal = Math.round(tdee * recompDeficit);
        break;
      case 'maintain':
        // True maintenance
        calorieGoal = Math.round(tdee);
        break;
      default:
        calorieGoal = Math.round(tdee);
    }

    // Calculate goal-specific macros based on scientific recommendations (CORRECTED)
    let proteinGoal, carbsGoal, fatGoal;
    
    // Calculate protein first (based on bodyweight)
    switch (selectedGoalVal) {
      case 'cut':
        proteinGoal = Math.round(weightKg * 2.2); // 2.2g/kg for muscle preservation
        break;
      case 'bulk':
        proteinGoal = Math.round(weightKg * 1.6); // 1.6g/kg for muscle building
        break;
      case 'reconstruct':
        proteinGoal = Math.round(weightKg * 2.0); // 2.0g/kg for recomposition
        break;
      case 'maintain':
        proteinGoal = Math.round(weightKg * 1.6); // 1.6g/kg for maintenance
        break;
      default:
        proteinGoal = Math.round(weightKg * 1.6);
    }
    
    // Calculate fat (20-30% of total calories: 25% for cut/bulk, 30% for recomp/maintain)
    const fatPercentage = selectedGoalVal === 'reconstruct' || selectedGoalVal === 'maintain' ? 0.30 : 0.25;
    const fatCalories = Math.round(calorieGoal * fatPercentage);
    fatGoal = Math.round(fatCalories / 9); // 9 calories per gram of fat
    
    // Calculate carbs (remaining calories after protein and fat)
    const proteinCalories = proteinGoal * 4; // 4 calories per gram of protein
    const remainingCalories = calorieGoal - proteinCalories - fatCalories;
    carbsGoal = Math.round(remainingCalories / 4); // 4 calories per gram of carbs
    
    // Verification: Ensure macros add up to calorie goal
    const totalMacroCalories = (proteinGoal * 4) + (fatGoal * 9) + (carbsGoal * 4);
    const calorieDifference = Math.abs(totalMacroCalories - calorieGoal);
    
    if (calorieDifference > 10) {
      console.warn('Macro calculation warning: Total macro calories', totalMacroCalories, 'does not equal calorie goal', calorieGoal);
    }

    const result = {
      bmr: Math.round(bmr),
      tdee: Math.round(tdee),
      calorieGoal,
      proteinGoal,
      carbsGoal,
      fatGoal,
    };

    // Debug logging to verify calculations
    console.log('=== CALCULATION DEBUG ===');
    console.log('Input values:', {
      weight: weightVal,
      age: ageVal,
      heightFeet: heightFeetVal,
      heightInches: heightInchesVal,
      gender: genderVal,
      activityLevel: activityLevelVal,
      goalWeight: goalWeightVal,
      selectedGoal: selectedGoalVal,
      weeklyChange: weeklyChangeVal
    });
    console.log('Calculated values:', {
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
    });
    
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

  const handleSave = async () => {
    if (!selectedGoal) {
      Alert.alert('Select Goal', 'Please select a fitness goal.');
      return;
    }

    // Check each field individually for better error messages
    const missingFields = [];
    if (!weight || weight.trim() === '') missingFields.push('weight');
    if (!age || age.trim() === '') missingFields.push('age');
    if (!heightFeet || heightFeet.trim() === '') missingFields.push('height (feet)');
    if (heightInches === '' || heightInches === null || heightInches === undefined) missingFields.push('height (inches)');
    if (!gender || gender.trim() === '') missingFields.push('gender');
    if (!activityLevel || activityLevel.trim() === '') missingFields.push('activity level');
    
    console.log('Field values:', {
      weight, age, heightFeet, heightInches, gender, activityLevel,
      goalWeight, selectedGoal
    });
    
    if (missingFields.length > 0) {
      console.log('Validation failed - missing fields:', missingFields);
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
      
      const userGoals = {
        goal: selectedGoal,
        weight: parseFloat(weight),
        goalWeight: parseFloat(goalWeight) || parseFloat(weight),
        age: parseInt(age),
        heightFeet: parseFloat(heightFeet),
        heightInches: parseFloat(heightInches),
        gender,
        activityLevel,
        timeline: finalTimeline,
        weeklyChange,
        ...calculations,
        lastUpdated: new Date().toISOString(),
        accountCreated: userGoals?.accountCreated || new Date().toISOString(),
      };

      // Save to Firebase
      if (!user?.uid) {
        Alert.alert('Error', 'User not authenticated');
        setLoading(false);
        return;
      }
      
      const result = await userDataService.updateUserGoals(user.uid, userGoals);
      
      if (!result.success) {
        throw new Error(result.error || 'Failed to save goals');
      }
      
      console.log('✅ Goals saved to Firebase:', userGoals);
      
      const goalText = selectedGoal === 'cut' ? 'lose' : 
                     selectedGoal === 'bulk' ? 'gain' : 
                     selectedGoal === 'reconstruct' ? 'recompose' : 'maintain';
      const weightChange = Math.abs(parseFloat(goalWeight) - parseFloat(weight));
      
      // Activity multipliers for display
      const activityMultipliers = {
        sedentary: 1.2,
        light: 1.375,
        moderate: 1.55,
        active: 1.725,
        very_active: 1.9,
      };
      
      Alert.alert(
        'Goals Saved!',
        `Your personalized nutrition plan:\n\n` +
        `📊 Daily Targets:\n` +
        `• Calories: ${calculations.calorieGoal}\n` +
        `• Protein: ${calculations.proteinGoal}g\n` +
        `• Carbs: ${calculations.carbsGoal}g\n` +
        `• Fat: ${calculations.fatGoal}g\n\n` +
        `🎯 Goal: ${goalText} ${weightChange.toFixed(1)} lbs\n` +
        `📅 Timeline: ${userGoals.timeline} months\n` +
        `📈 BMR: ${calculations.bmr} cal (base metabolism)\n` +
        `🔥 TDEE: ${calculations.tdee} cal (with activity)\n\n` +
        `These targets are optimized for your ${goals.find(g => g.id === selectedGoal)?.name} goal!`,
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error) {
      console.error('Error saving goals:', error);
      Alert.alert('Error', 'Failed to save goals. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderGoalCard = (goal) => (
    <TouchableOpacity
      key={goal.id}
      style={[
        styles.optionButton,
        selectedGoal === goal.id && styles.optionButtonSelected,
      ]}
      onPress={() => {
        setSelectedGoal(goal.id);
        // If switching to maintain or reconstruct, auto-set goal weight to current weight
        if ((goal.id === 'maintain' || goal.id === 'reconstruct') && weight) {
          setGoalWeight(weight);
        }
        // If switching to maintain or reconstruct and currently on timeline step, go back to activity
        if ((goal.id === 'maintain' || goal.id === 'reconstruct') && currentStep >= 4) {
          setCurrentStep(4); // Go back to activity step (index 4)
        }
      }}
    >
      <Text style={[
        styles.optionText,
        selectedGoal === goal.id && styles.optionTextSelected
      ]}>
        {goal.name}
      </Text>
      <Text style={[
        styles.optionSubtext,
        selectedGoal === goal.id && styles.optionSubtextSelected
      ]}>
        {goal.description}
      </Text>
    </TouchableOpacity>
  );

  const renderGenderCard = (genderOption) => (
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
  );

  const renderActivityCard = (activity) => (
    <TouchableOpacity
      key={activity.id}
      style={[
        styles.optionButton,
        activityLevel === activity.id && styles.optionButtonSelected
      ]}
      onPress={() => setActivityLevel(activity.id)}
    >
      <Text style={[
        styles.optionText,
        activityLevel === activity.id && styles.optionTextSelected
      ]}>
        {activity.name}
      </Text>
      <Text style={[
        styles.optionSubtext,
        activityLevel === activity.id && styles.optionSubtextSelected
      ]}>
        {activity.description}
      </Text>
    </TouchableOpacity>
  );

  const renderStep = () => {
    const steps = getSteps();
    const step = steps[currentStep];
    
    switch (step.id) {
      case 'goal':
        return (
          <View style={styles.optionsContainer}>
            {goals.map((goal) => renderGoalCard(goal))}
          </View>
        );
      
      case 'weight':
        return (
          <View>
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
              <Text style={styles.weightUnitDark}>lbs</Text>
            </View>
          </View>
        );
      
      case 'goalWeight':
        const suggestedWeight = getSuggestedGoalWeight();
        // For maintain/reconstruct, if goalWeight is empty, use current weight
        const displayGoalWeight = (selectedGoal === 'maintain' || selectedGoal === 'reconstruct') && !goalWeight ? weight : goalWeight;
        
        return (
          <View>
            <View style={styles.weightInputWrapper}>
              <TextInput
                style={styles.weightInputDark}
                value={displayGoalWeight}
                onChangeText={setGoalWeight}
                placeholder={suggestedWeight || "140"}
                placeholderTextColor="rgba(255, 255, 255, 0.5)"
                keyboardType="numeric"
                autoFocus={false}
              />
              <Text style={styles.weightUnitDark}>lbs</Text>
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
                  <Text style={styles.heightSliderLabelDark}>Feet: {Math.round(heightFeet || 5)}</Text>
                  <Slider
                    style={styles.heightSliderDark}
                    minimumValue={3}
                    maximumValue={12}
                    step={1}
                    value={parseFloat(heightFeet) || 5}
                    onValueChange={(value) => setHeightFeet(Math.round(value).toString())}
                    minimumTrackTintColor="#FFFFFF"
                    maximumTrackTintColor="rgba(255, 255, 255, 0.3)"
                    thumbTintColor="#FFFFFF"
                  />
                </View>
                <View style={styles.heightSliderRowDark}>
                  <Text style={styles.heightSliderLabelDark}>Inches: {Math.round(heightInches || 10)}</Text>
                  <Slider
                    style={styles.heightSliderDark}
                    minimumValue={0}
                    maximumValue={11}
                    step={1}
                    value={parseFloat(heightInches) || 10}
                    onValueChange={(value) => setHeightInches(Math.round(value).toString())}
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
                {genders.map(renderGenderCard)}
              </View>
            </View>
          </View>
        );
      
      case 'activity':
        return (
          <View style={styles.optionsContainer}>
            {activityLevels.map((activity) => renderActivityCard(activity))}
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
            showsVerticalScrollIndicator={true}
            nestedScrollEnabled={true}
          >
            {/* Transformation Summary */}
            <View style={styles.transformationSummaryContentDark}>
              <View style={styles.transformationRowDark}>
                <Text style={styles.transformationLabelDark}>Goal:</Text>
                <Text style={styles.transformationValueDark}>{goalName}</Text>
              </View>
              <View style={styles.transformationRowDark}>
                <Text style={styles.transformationLabelDark}>Starting Weight:</Text>
                <Text style={styles.transformationValueDark}>{weight ? `${weight} lbs` : '—'}</Text>
              </View>
              <View style={styles.transformationRowDark}>
                <Text style={styles.transformationLabelDark}>Goal Weight:</Text>
                <Text style={styles.transformationValueDark}>{goalWeight ? `${goalWeight} lbs` : '—'}</Text>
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
                      {poundsPerWeek.toFixed(2)} lbs/week to {goalText}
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
      
      default:
        return null;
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
          <Text style={styles.headerStepText}>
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
              };
              return `${stepNames[currentStepData.id] || 'Step'} (${stepNumber}/${totalSteps})`;
            })()}
          </Text>
        </View>
        </View>

        {/* Content */}
        <Animated.View 
          style={[
            styles.content,
            {
              opacity: contentFadeAnim,
              transform: [{ translateY: contentSlideAnim }],
            }
          ]}
        >
          <Text style={styles.questionTitle}>
            {currentStepData.id === 'goalWeight' ? getGoalWeightStep().title : 
             currentStepData.id === 'timeline' ? getTimelineStep().title : 
             currentStepData.title}
          </Text>
          <Text style={styles.questionSubtitle}>
            {currentStepData.id === 'goalWeight' ? getGoalWeightStep().subtitle : 
             currentStepData.id === 'timeline' ? getTimelineStep().subtitle : 
             currentStepData.subtitle}
          </Text>
          <View style={styles.stepContent}>
            {renderStep()}
          </View>
        </Animated.View>

        {/* Next Button - Only appears when canProceed is true */}
        {currentStep < steps.length - 1 && canProceed() && (
          <Animated.View
            style={[
              styles.footer,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideUpAnim }],
              },
            ]}
          >
            <TouchableOpacity
              style={styles.nextButtonLarge}
              onPress={nextStep}
            >
              <Text style={styles.nextButtonLargeText}>NEXT</Text>
            </TouchableOpacity>
          </Animated.View>
        )}

        {/* Done Button - Only appears on last step when canProceed is true */}
        {currentStep === steps.length - 1 && canProceed() && (
          <Animated.View
            style={[
              styles.footer,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideUpAnim }],
              },
            ]}
          >
            <TouchableOpacity
              style={styles.nextButtonLarge}
              onPress={handleSave}
              disabled={loading}
            >
              <Text style={styles.nextButtonLargeText}>
                {loading ? 'SAVING...' : 'DONE'}
              </Text>
            </TouchableOpacity>
          </Animated.View>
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
  headerStepText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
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
  stepContent: {
    flex: 1,
  },
  stepContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: RESPONSIVE.padding(40),
  },
  // Weight Input Styles
  weightInputContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
  },
  weightInput: {
    fontSize: dimensions.fontSize.huge * 1.5,
    fontWeight: '700',
    color: '#000000',
    textAlign: 'right',
    letterSpacing: -0.5,
    padding: 0,
    margin: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
  },
  weightUnit: {
    fontSize: dimensions.fontSize.xxxl,
    color: '#8E8E93',
    fontWeight: '500',
    marginLeft: dimensions.padding.xs,
  },
  // iOS Metrics Container
  metricsContainer: {
    width: '100%',
  },
  metricSection: {
    marginBottom: RESPONSIVE.padding(32),
  },
  metricSectionTitle: {
    fontSize: dimensions.fontSize.lg,
    color: '#000000',
    fontWeight: '600',
    marginBottom: RESPONSIVE.padding(12),
    letterSpacing: -0.2,
  },
  metricInputField: {
    fontSize: dimensions.fontSize.xxl,
    fontWeight: '400',
    color: '#000000',
    backgroundColor: '#F2F2F7',
    borderRadius: RESPONSIVE.borderRadius(12),
    paddingHorizontal: dimensions.padding.md,
    paddingVertical: RESPONSIVE.padding(12),
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  // Height Input Styles
  heightInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F2F2F7',
    borderRadius: RESPONSIVE.borderRadius(12),
    paddingHorizontal: dimensions.padding.md,
    paddingVertical: RESPONSIVE.padding(12),
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  heightInputField: {
    fontSize: dimensions.fontSize.xxl,
    fontWeight: '400',
    color: '#000000',
    textAlign: 'center',
    minWidth: RESPONSIVE.width(40),
    flex: 1,
  },
  heightSeparator: {
    fontSize: dimensions.fontSize.lg,
    color: '#8E8E93',
    marginHorizontal: dimensions.padding.sm,
    fontWeight: '500',
  },
  // Gender Options
  genderContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  genderContainerDark: {
    flexDirection: 'row',
    gap: 12,
  },
  genderOption: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: 'center',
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
  genderOptionSelected: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  genderOptionSelectedDark: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  genderOptionText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  genderOptionTextDark: {
    fontSize: 16,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  genderOptionTextSelected: {
    fontWeight: '600',
  },
  genderOptionTextSelectedDark: {
    fontWeight: '600',
  },
  // Timeline Styles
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
    paddingBottom: 100,
    flexGrow: 1,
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
  timelineSelectorDark: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    gap: 24,
  },
  timelineButtonDark: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineDisplayDark: {
    alignItems: 'center',
    minWidth: 100,
  },
  timelineNumberDark: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  timelineUnitDark: {
    fontSize: 14,
    color: '#FFFFFF',
    opacity: 0.7,
    marginTop: 4,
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
  // Footer Styles
  footer: {
    paddingHorizontal: 20,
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
  section: {
    marginTop: RESPONSIVE.padding(32),
  },
  sectionTitle: {
    fontSize: dimensions.fontSize.xxl,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: dimensions.padding.sm,
    letterSpacing: -0.3,
  },
  sectionSubtitle: {
    fontSize: dimensions.fontSize.md,
    color: '#8E8E93',
    marginBottom: RESPONSIVE.padding(20),
    letterSpacing: -0.1,
  },
  inputRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: dimensions.padding.md,
  },
  inputContainer: {
    flex: 1,
    marginRight: RESPONSIVE.padding(12),
  },
  inputLabel: {
    fontSize: dimensions.fontSize.sm,
    color: '#8E8E93',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: dimensions.padding.sm,
  },
  textInput: {
    backgroundColor: '#1C1C1E',
    borderRadius: RESPONSIVE.borderRadius(12),
    paddingHorizontal: dimensions.padding.md,
    paddingVertical: RESPONSIVE.padding(12),
    fontSize: dimensions.fontSize.lg,
    color: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#2C2C2E',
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
  weightInputWrapper: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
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
  heightInputWrapperDark: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  heightInputFieldDark: {
    fontSize: 18,
    fontWeight: '400',
    color: '#FFFFFF',
    textAlign: 'center',
    minWidth: 40,
    flex: 1,
  },
  heightSeparatorDark: {
    fontSize: 16,
    color: '#FFFFFF',
    marginHorizontal: 8,
    fontWeight: '500',
    opacity: 0.8,
  },
});

export default GoalsSettingScreen;
