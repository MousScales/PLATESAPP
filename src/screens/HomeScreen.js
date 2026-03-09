import React, { useState, useRef, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  Image,
  Dimensions,
  TextInput,
  Modal,
  Animated,
  Alert,
  PanResponder,
  ActivityIndicator,
  Platform,
  Linking,
  AppState,
  Keyboard,
  TouchableWithoutFeedback
} from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Macro icons
const proteinIcon = require('../../assets/protein.png');
const carbsIcon = require('../../assets/carbs.png');
const calIcon = require('../../assets/cal.png');
const groceryImage = require('../../assets/front/grocery.png');
const appleHealthIcon = require('../../assets/apple.png');
// Micronutrient icons
const fiberIcon = require('../../assets/fiber.png');
const sugarIcon = require('../../assets/sugar.png');
const sodiumIcon = require('../../assets/sodium.avif');
// Fats uses Ionicons water drop - see macroInputCard rendering
import FoodDetailPopup from '../components/FoodDetailPopup';
import EditFoodPopup from '../components/EditFoodPopup';
import userDataService from '../services/userDataService';
import { useFirebase } from '../context/FirebaseContext';
import { useSubscription } from '../context/SubscriptionContext';
import firebaseService, { stepsService, waterService } from '../services/firebaseService';
import { WidgetDataService } from '../services/widgetDataService';
import { RESPONSIVE, getResponsiveDimensions } from '../utils/responsive';
import { responsiveStyles } from '../utils/responsiveStyles';
import AnimatedButton from '../components/AnimatedButton';
import AnimatedFoodItem from '../components/AnimatedFoodItem';
import { useScreenAnimation } from '../utils/useScreenAnimation';
import healthService from '../services/healthServiceNew';
import notificationService from '../services/notificationService';
import OpenAIFoodAnalysisService from '../services/openaiFoodAnalysisService';

const { width } = Dimensions.get('window');

// Component for food name with gray blur placeholder and typing animation
const FoodNameWithPlaceholder = ({ food }) => {
  const fadeAnim = useRef(new Animated.Value(1)).current; // Always start at 1 (fully visible)
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const [displayedText, setDisplayedText] = useState(food.name || ''); // Initialize with food name if it exists
  const [isTyping, setIsTyping] = useState(false);
  const previousNameRef = useRef(food.name || '');
  const hasName = food.name && food.name.trim() !== '';
  const isAnalyzing = food.image && (!hasName || !food.calories || food.calories === 0);

  useEffect(() => {
    // If name exists and we don't have displayed text yet, set it immediately
    if (hasName && !displayedText) {
      setDisplayedText(food.name);
    }
    
    // Only trigger typing animation when name changes from empty to having a value
    const nameJustAppeared = hasName && !previousNameRef.current && food.name;
    
    if (nameJustAppeared) {
      // Start typing animation
      setIsTyping(true);
      setDisplayedText('');
      let currentIndex = 0;
      
      const typingInterval = setInterval(() => {
        if (currentIndex < food.name.length) {
          setDisplayedText(food.name.substring(0, currentIndex + 1));
          currentIndex++;
        } else {
          clearInterval(typingInterval);
          setIsTyping(false);
          // Name is already visible, no fade needed
        }
      }, 50); // Type each character every 50ms

      previousNameRef.current = food.name;
      return () => clearInterval(typingInterval);
    } else if (hasName && food.name !== previousNameRef.current) {
      // Name changed but wasn't empty before - just update without animation
      setDisplayedText(food.name);
      previousNameRef.current = food.name;
      // Name is already visible, no fade needed
    }
  }, [hasName, food.name, displayedText]);

  // Separate effect for pulse animation when analyzing
  useEffect(() => {
    if (isAnalyzing) {
      // Start pulse animation immediately when analyzing
      const pulseLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 0.6,
            duration: 1200,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1200,
            useNativeDriver: true,
          }),
        ])
      );
      pulseLoop.start();
      return () => {
        pulseLoop.stop();
        pulseAnim.setValue(1); // Reset to full opacity when stopping
      };
    } else {
      // Stop animation and reset when not analyzing
      pulseAnim.setValue(1);
    }
  }, [isAnalyzing]);

  if (hasName && !isAnalyzing) {
    return (
      <Animated.Text 
        style={[
          styles.foodItemNameCompact,
          { opacity: fadeAnim }
        ]}
      >
        {displayedText || food.name}
        {isTyping && <Text style={styles.typingCursor}>|</Text>}
      </Animated.Text>
    );
  }

  // Show gray blur placeholder when analyzing
  return (
    <Animated.View
      style={[
        styles.namePlaceholderGray,
        {
          opacity: pulseAnim,
        }
      ]}
    />
  );
};

// Component for analysis status text
const AnalysisStatusText = ({ food }) => {
  const [status, setStatus] = useState('Estimating food...');
  const isAnalyzing = food.image && (!food.name || food.name === '' || food.calories === 0);

  useEffect(() => {
    if (!isAnalyzing) return;

    const statuses = [
      'Estimating food...',
      'Calculating calories...',
      'Calculating protein...',
      'Calculating carbs...',
      'Calculating fat...',
      'Finalizing...',
    ];

    let currentIndex = 0;
    const statusInterval = setInterval(() => {
      if (currentIndex < statuses.length - 1) {
        currentIndex++;
        setStatus(statuses[currentIndex]);
      } else {
        clearInterval(statusInterval);
      }
    }, 2000); // Change status every 2 seconds

    return () => clearInterval(statusInterval);
  }, [isAnalyzing]);

  if (!isAnalyzing) return null;

  return (
    <Text style={styles.analysisStatusText}>{status}</Text>
  );
};

// Component for macro placeholder (gray line)
const MacroPlaceholder = ({ width = 40, style }) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.6,
          duration: 1200,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1200,
          useNativeDriver: true,
        }),
      ])
    );
    pulseLoop.start();
    return () => pulseLoop.stop();
  }, []);

  return (
    <Animated.View
      style={[
        styles.macroPlaceholder,
        { width, opacity: pulseAnim },
        style
      ]}
    />
  );
};

// Simple Progress Bar Component for Widgets
const WidgetProgressBar = ({ progress, width = '100%', height = 6, color = '#007AFF', overflowColor = '#10B981' }) => {
  const progressAnim = useRef(new Animated.Value(0)).current;
  const overflowAnim = useRef(new Animated.Value(0)).current;
  const normalizedProgress = Math.min(Math.max(progress, 0), 100);
  const hasOverflow = progress > 100;
  // Overflow amount as percentage of total width (capped at 50% for visual)
  const overflowAmount = hasOverflow ? Math.min((progress - 100) / 2, 50) : 0;
  
  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: normalizedProgress,
      duration: 300,
      useNativeDriver: false,
    }).start();
    
    if (hasOverflow) {
      Animated.timing(overflowAnim, {
        toValue: overflowAmount,
        duration: 300,
        useNativeDriver: false,
      }).start();
    } else {
      overflowAnim.setValue(0);
    }
  }, [normalizedProgress, overflowAmount, hasOverflow]);
  
  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });
  
  const overflowWidth = overflowAnim.interpolate({
    inputRange: [0, 50],
    outputRange: ['0%', '50%'],
  });
  
  return (
    <View style={{
      width: width,
      height: height,
      backgroundColor: '#E5E7EB',
      borderRadius: height / 2,
      overflow: 'visible',
      position: 'relative',
    }}>
      {/* Base progress bar - always fills to 100% when there's overflow */}
      <Animated.View style={{
        height: '100%',
        width: progressWidth,
        backgroundColor: color,
        borderRadius: height / 2,
      }} />
      {/* Overflow indicator - overlaps from left, extending rightward */}
      {hasOverflow && (
        <Animated.View style={{
          position: 'absolute',
          left: 0,
          height: '100%',
          width: overflowWidth,
          backgroundColor: overflowColor,
          borderRadius: height / 2,
          opacity: 0.8,
          zIndex: 1,
        }} />
      )}
    </View>
  );
};

// Simple Percentage Display for image analysis
const ImageAnalysisProgress = ({ progress, size = 50 }) => {
  const normalizedProgress = Math.min(Math.max(progress, 0), 100);
  
  return (
    <View style={{
      width: size,
      height: size,
      justifyContent: 'center',
      alignItems: 'center',
    }}>
      <Text style={styles.circularProgressText}>{Math.round(normalizedProgress)}%</Text>
    </View>
  );
};

// Simplified component for food image display
const FoodImageWithScanning = ({ food }) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const [progress, setProgress] = useState(0);
  const [imageError, setImageError] = useState(false);
  
  // Check if food is being analyzed (has image but no name/calories)
  const isAnalyzing = food.image && (!food.name || food.name === '' || food.calories === 0);
  
  // Simple check: if food.image exists and is truthy, use it
  const hasImage = food.image && food.image !== null && food.image !== '';
  
  useEffect(() => {
    if (isAnalyzing) {
      // Simulate progress from 0 to 100 over time
      let currentProgress = 0;
      const progressInterval = setInterval(() => {
        currentProgress += 2;
        if (currentProgress > 100) {
          currentProgress = 100;
          clearInterval(progressInterval);
        }
        setProgress(currentProgress);
      }, 100);

      // Subtle pulse animation while analyzing
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 0.95,
            duration: 1500,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1500,
            useNativeDriver: true,
          }),
        ])
      ).start();

      return () => {
        clearInterval(progressInterval);
      };
    } else {
      pulseAnim.setValue(1);
      setProgress(100);
    }
  }, [isAnalyzing]);
  
  // Reset error state when image changes
  useEffect(() => {
    setImageError(false);
  }, [food.image]);
  
  const handleImageError = (error) => {
    console.error('❌ Image failed to load for food:', food.name || food.id, 'URL:', food.image);
    setImageError(true);
  };
  
  return (
    <View style={styles.foodImageWrapper}>
      <Animated.View
        style={[
          styles.foodImageContainer,
          {
            opacity: pulseAnim,
            transform: [{ scale: pulseAnim }]
          }
        ]}
      >
        {hasImage && !imageError ? (
        <Image 
          source={{ uri: food.image }} 
          style={[
            styles.foodItemImageCompact,
            isAnalyzing && {
              opacity: 0.8,
            }
          ]} 
            onError={handleImageError}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.foodItemImagePlaceholderCompact}>
            <Ionicons name="restaurant" size={24} color="#8E8E93" />
          </View>
        )}
        {isAnalyzing && hasImage && !imageError && (
          <View style={styles.analyzingOverlay}>
            <ImageAnalysisProgress progress={progress} size={50} />
          </View>
        )}
      </Animated.View>
    </View>
  );
};
const dimensions = getResponsiveDimensions();
const WIDGET_WIDTH = width - (dimensions.padding.md * 2); // Account for horizontal padding

// Animated Number Component with blur effect when 0
const AnimatedNumber = ({ value, style, suffix = '' }) => {
  const animatedValue = useRef(new Animated.Value(0)).current;
  const blurAnim = useRef(new Animated.Value(0)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    // Animate from current value to new value
    Animated.timing(animatedValue, {
      toValue: value,
      duration: 800,
      useNativeDriver: false,
    }).start();

    // Update display value during animation
    const listener = animatedValue.addListener(({ value: animatedVal }) => {
      setDisplayValue(Math.round(animatedVal));
    });

    // Blur and float animation when value is 0
    if (value === 0) {
      Animated.loop(
        Animated.parallel([
          Animated.sequence([
            Animated.timing(blurAnim, {
              toValue: 1,
              duration: 2000,
              useNativeDriver: false,
            }),
            Animated.timing(blurAnim, {
              toValue: 0,
              duration: 2000,
              useNativeDriver: false,
            }),
          ]),
          Animated.sequence([
            Animated.timing(floatAnim, {
              toValue: 1,
              duration: 3000,
              useNativeDriver: true,
            }),
            Animated.timing(floatAnim, {
              toValue: 0,
              duration: 3000,
              useNativeDriver: true,
            }),
          ]),
        ])
      ).start();
    } else {
      blurAnim.setValue(0);
      floatAnim.setValue(0);
    }

    return () => {
      animatedValue.removeListener(listener);
    };
  }, [value]);

  const blurRadius = blurAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 3],
  });

  const translateY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -3],
  });

  return (
    <Animated.View
      style={{
        transform: [{ translateY }],
      }}
    >
      <Animated.Text 
        style={[
          style,
          value === 0 && {
            opacity: blurAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0.6, 0.8],
            }),
          }
        ]}
      >
        {displayValue}{suffix}
      </Animated.Text>
    </Animated.View>
  );
};

// Component to display macro with "extra" indicator
const MacroDisplay = ({ value, label, suffix = '', style }) => {
  const isOverConsumed = value < 0;
  const displayValue = isOverConsumed ? Math.abs(value) : value;
  
  return (
    <View>
      <AnimatedNumber 
        value={displayValue} 
        style={style}
        suffix={suffix}
      />
      <Text style={styles.macroLabel}>
        {isOverConsumed ? label.replace(' left', ' extra') : label}
      </Text>
    </View>
  );
};

// Widget Components
const CaloriesWidget = ({ userGoals, loggedFoods }) => {
  const caloriesConsumed = loggedFoods.reduce((total, food) => total + (food.calories || 0), 0);
  const proteinConsumed = loggedFoods.reduce((total, food) => total + (food.protein || 0), 0);
  const carbsConsumed = loggedFoods.reduce((total, food) => total + (food.carbs || 0), 0);
  const fatConsumed = loggedFoods.reduce((total, food) => total + (food.fat || 0), 0);
  
  const caloriesGoal = userGoals?.calorieGoal || 0;
  const proteinGoal = userGoals?.proteinGoal || 0;
  const carbsGoal = userGoals?.carbsGoal || 0;
  const fatGoal = userGoals?.fatGoal || 0;
  
  const remainingCalories = caloriesGoal - caloriesConsumed;
  const remainingProtein = proteinGoal - proteinConsumed;
  const remainingCarbs = carbsGoal - carbsConsumed;
  const remainingFat = fatGoal - fatConsumed;
  
  const isCaloriesOver = remainingCalories < 0;
  const displayCalories = isCaloriesOver ? Math.abs(remainingCalories) : remainingCalories;
  
  // Calculate progress percentages (uncapped to show overflow)
  const caloriesProgress = caloriesGoal > 0 ? (caloriesConsumed / caloriesGoal) * 100 : 0;
  const proteinProgress = proteinGoal > 0 ? (proteinConsumed / proteinGoal) * 100 : 0;
  const carbsProgress = carbsGoal > 0 ? (carbsConsumed / carbsGoal) * 100 : 0;
  const fatProgress = fatGoal > 0 ? (fatConsumed / fatGoal) * 100 : 0;
  
  const isProteinOver = remainingProtein < 0;
  const isCarbsOver = remainingCarbs < 0;
  const isFatOver = remainingFat < 0;
  
  return (
    <View style={styles.caloriesWidgetContainer}>
      {/* Main Calories Card */}
      <View style={styles.caloriesMainCard}>
        <View style={styles.caloriesContent}>
          <AnimatedNumber 
            value={displayCalories} 
            style={styles.caloriesRemainingNumber}
          />
          <Text style={styles.caloriesRemainingLabel}>
            {isCaloriesOver ? 'Calories extra' : 'Calories left'}
          </Text>
          <View style={styles.caloriesProgressBarContainer}>
            <WidgetProgressBar 
              progress={caloriesProgress} 
              width="100%" 
              height={4} 
              color="#FF6B6B" 
              overflowColor="#10B981"
            />
          </View>
        </View>
      </View>
      
      {/* Macronutrient Cards */}
      <View style={styles.macrosRow}>
        <View style={styles.macroCard}>
          <MacroDisplay 
            value={remainingProtein} 
            label="Protein left"
            suffix="g"
            style={styles.macroAmount}
          />
          <View style={styles.macroProgressBarContainer}>
            <WidgetProgressBar 
              progress={proteinProgress} 
              width="100%" 
              height={3} 
              color="#FF6B6B" 
              overflowColor="#10B981"
            />
          </View>
        </View>
        
        <View style={styles.macroCard}>
          <MacroDisplay 
            value={remainingCarbs} 
            label="Carbs left"
            suffix="g"
            style={styles.macroAmount}
          />
          <View style={styles.macroProgressBarContainer}>
            <WidgetProgressBar 
              progress={carbsProgress} 
              width="100%" 
              height={3} 
              color="#FFB347" 
              overflowColor="#10B981"
            />
          </View>
        </View>
        
        <View style={styles.macroCard}>
          <MacroDisplay 
            value={remainingFat} 
            label="Fat left"
            suffix="g"
            style={styles.macroAmount}
          />
          <View style={styles.macroProgressBarContainer}>
            <WidgetProgressBar 
              progress={fatProgress} 
              width="100%" 
              height={3} 
              color="#87CEEB" 
              overflowColor="#10B981"
            />
          </View>
        </View>
      </View>
    </View>
  );
};

const WaterWidget = ({ waterGlasses, setWaterGlasses, servingSize, setServingSize, onGlassesChange, onServingSizeChange }) => {
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  
  const servingSizeOptions = [4, 6, 8, 10, 12, 16, 20, 24]; // fl oz options

  const handleDecrease = () => {
    if (waterGlasses > 0) {
      const newGlasses = waterGlasses - 1;
      setWaterGlasses(newGlasses);
      if (onGlassesChange) {
        onGlassesChange(newGlasses);
      }
    }
  };

  const handleIncrease = () => {
    const newGlasses = waterGlasses + 1;
    setWaterGlasses(newGlasses);
    if (onGlassesChange) {
      onGlassesChange(newGlasses);
    }
  };

  const handleSelectServingSize = (size) => {
    setServingSize(size);
    setShowSettingsModal(false);
    if (onServingSizeChange) {
      onServingSizeChange(size);
    }
  };

  const totalOunces = waterGlasses * servingSize;
  const totalCups = (totalOunces / 8).toFixed(1);

  return (
    <>
      <View style={styles.waterWidgetCard}>
        <View style={styles.waterContent}>
          {/* Water Icon on Left */}
          <View style={styles.waterIconContainer}>
            <Ionicons name="water" size={28} color="#2196F3" />
          </View>
          
          {/* Water Info */}
          <View style={styles.waterInfo}>
            <Text style={styles.waterLabel}>Water</Text>
            <Text style={styles.waterAmount}>{totalOunces} fl oz ({totalCups} {parseFloat(totalCups) === 1 ? 'cup' : 'cups'})</Text>
          </View>
          
          {/* Gear Icon */}
          <TouchableOpacity 
            style={styles.waterGear}
            onPress={() => setShowSettingsModal(true)}
          >
            <Ionicons name="settings-outline" size={20} color="#6B7280" />
          </TouchableOpacity>
          
          {/* Plus/Minus Buttons on Right */}
          <View style={styles.waterButtons}>
            <TouchableOpacity 
              style={[styles.waterButtonMinus, waterGlasses === 0 && styles.waterButtonDisabled]} 
              onPress={handleDecrease}
              disabled={waterGlasses === 0}
            >
              <Ionicons name="remove" size={18} color={waterGlasses === 0 ? "#9CA3AF" : "#000000"} />
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.waterButtonPlus}
              onPress={handleIncrease}
            >
              <Ionicons name="add" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Settings Modal */}
      <Modal
        visible={showSettingsModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowSettingsModal(false)}
      >
        <TouchableOpacity
          style={styles.waterSettingsModalOverlay}
          activeOpacity={1}
          onPress={() => setShowSettingsModal(false)}
        >
          <View style={styles.waterSettingsModalContent}>
            <Text style={styles.waterSettingsModalTitle}>Select Serving Size</Text>
            <Text style={styles.waterSettingsModalSubtitle}>Choose the amount per serving</Text>
            
            <View style={styles.waterSettingsOptions}>
              {servingSizeOptions.map((size) => (
                <TouchableOpacity
                  key={size}
                  style={[
                    styles.waterSettingsOption,
                    servingSize === size && styles.waterSettingsOptionSelected
                  ]}
                  onPress={() => handleSelectServingSize(size)}
                >
                  <Text style={[
                    styles.waterSettingsOptionText,
                    servingSize === size && styles.waterSettingsOptionTextSelected
                  ]}>
                    {size} fl oz
                  </Text>
                  {servingSize === size && (
                    <Ionicons name="checkmark" size={20} color="#2196F3" />
                  )}
                </TouchableOpacity>
              ))}
            </View>
            
            <TouchableOpacity
              style={styles.waterSettingsModalClose}
              onPress={() => setShowSettingsModal(false)}
            >
              <Text style={styles.waterSettingsModalCloseText}>Close</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
};

const MicronutrientsWidget = ({ loggedFoods, userGoals }) => {
  // Calculate micronutrients from logged foods
  const totals = loggedFoods.reduce((acc, food) => ({
    fiber: acc.fiber + (food.fiber || 0),
    sugar: acc.sugar + (food.sugar || 0),
    sodium: acc.sodium + (food.sodium || 0)
  }), { fiber: 0, sugar: 0, sodium: 0 });

  // Use custom values if set, otherwise use default suggested daily values
  const fiberGoal = userGoals?.customFiber || userGoals?.fiberGoal || 30; // grams
  const sugarGoal = userGoals?.customSugar || userGoals?.sugarGoal || 50; // grams
  const sodiumGoal = userGoals?.customSodium || userGoals?.sodiumGoal || 2300; // mg

  const fiberProgress = Math.min((totals.fiber / fiberGoal) * 100, 100);
  const sugarProgress = Math.min((totals.sugar / sugarGoal) * 100, 100);
  const sodiumProgress = Math.min((totals.sodium / sodiumGoal) * 100, 100);

  const fiberLeft = Math.max(fiberGoal - totals.fiber, 0);
  const sugarLeft = Math.max(sugarGoal - totals.sugar, 0);
  const sodiumLeft = Math.max(sodiumGoal - totals.sodium, 0);

  return (
    <View style={styles.micronutrientsContainer}>
      {/* Fiber */}
      <View style={styles.micronutrientBar}>
        <View style={styles.micronutrientBarHeader}>
          <Text style={styles.micronutrientBarValue}>{fiberLeft.toFixed(1)}g</Text>
          <Text style={styles.micronutrientBarLabel}>Fiber left</Text>
        </View>
        <View style={styles.micronutrientProgressBar}>
          <View style={[styles.micronutrientProgressFill, { width: `${fiberProgress}%`, backgroundColor: '#10B981' }]} />
        </View>
      </View>

      {/* Sugar */}
      <View style={styles.micronutrientBar}>
        <View style={styles.micronutrientBarHeader}>
          <Text style={styles.micronutrientBarValue}>{sugarLeft.toFixed(1)}g</Text>
          <Text style={styles.micronutrientBarLabel}>Sugar left</Text>
        </View>
        <View style={styles.micronutrientProgressBar}>
          <View style={[styles.micronutrientProgressFill, { width: `${sugarProgress}%`, backgroundColor: '#F59E0B' }]} />
        </View>
      </View>

      {/* Sodium */}
      <View style={styles.micronutrientBar}>
        <View style={styles.micronutrientBarHeader}>
          <Text style={styles.micronutrientBarValue}>{sodiumLeft.toFixed(0)}mg</Text>
          <Text style={styles.micronutrientBarLabel}>Sodium left</Text>
        </View>
        <View style={styles.micronutrientProgressBar}>
          <View style={[styles.micronutrientProgressFill, { width: `${sodiumProgress}%`, backgroundColor: '#EF4444' }]} />
        </View>
      </View>
    </View>
  );
};

const StepsWidget = ({ steps, distance = 0, goal = 10000, isLoading = false, isAuthorized = false, onRequestAccess, onRefresh, onGoalChange }) => {
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const progress = goal > 0 ? Math.min((steps / goal) * 100, 100) : 0;
  const formattedSteps = steps.toLocaleString('en-US');
  const formattedDistanceMi = distance.toFixed(1);
  const formattedDistanceKm = (distance * 1.60934).toFixed(1); // Convert miles to kilometers

  // Step goal options (common goals)
  const stepGoalOptions = [5000, 7500, 10000, 12000, 15000, 20000];

  const handleSelectGoal = (newGoal) => {
    if (onGoalChange) {
      onGoalChange(newGoal);
    }
    setShowSettingsModal(false);
  };

  // Show overlay if not authorized
  // Only hide overlay during loading if we're actually authorized (to show loading state)
  // If not authorized, always show overlay even during loading
  if (!isAuthorized) {
    return (
      <TouchableOpacity 
        style={styles.widgetCardOffWhite}
        onPress={onRequestAccess}
        activeOpacity={0.9}
        disabled={isLoading}
      >
        <View style={styles.stepsOverlayContent}>
          {isLoading && (
            <ActivityIndicator size="small" color="#6B7280" style={{ marginBottom: 8 }} />
          )}
          <Image 
            source={appleHealthIcon} 
            style={styles.healthLogoImage}
            resizeMode="contain"
          />
          <Text style={styles.stepsOverlaySubtitle}>
            {isLoading 
              ? 'Requesting permission...' 
              : 'Tap anywhere to connect Apple Health and track your steps'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <>
      <View style={styles.widgetCard}>
        <View style={styles.stepsHeader}>
          <Text style={styles.stepsTitle}>Steps</Text>
          <TouchableOpacity 
            style={styles.stepsGear}
            onPress={() => setShowSettingsModal(true)}
          >
            <Ionicons name="settings-outline" size={20} color="#6B7280" />
          </TouchableOpacity>
        </View>
        <View style={styles.stepsMainContent}>
          <View style={styles.stepsNumberContainer}>
            <Text style={styles.stepsCount}>{isLoading ? '0' : formattedSteps}</Text>
            <Text style={styles.stepsGoalText}>/{goal.toLocaleString('en-US')}</Text>
          </View>
          <View style={styles.stepsCircleContainer}>
            <View style={styles.stepsCircle}>
              <Ionicons name="walk" size={60} color="#000000" />
            </View>
          </View>
        </View>
        <View style={styles.distanceContainer}>
          <Ionicons name="footsteps" size={16} color="#6B7280" />
          <Text style={styles.distanceText}>{formattedDistanceMi} mi / {formattedDistanceKm} km</Text>
        </View>
      </View>

      {/* Settings Modal */}
      <Modal
        visible={showSettingsModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowSettingsModal(false)}
      >
        <TouchableOpacity
          style={styles.stepsSettingsModalOverlay}
          activeOpacity={1}
          onPress={() => setShowSettingsModal(false)}
        >
          <View style={styles.stepsSettingsModalContent}>
            <Text style={styles.stepsSettingsModalTitle}>Set Daily Step Goal</Text>
            <Text style={styles.stepsSettingsModalSubtitle}>Choose your daily step target</Text>
            
            <View style={styles.stepsSettingsOptions}>
              {stepGoalOptions.map((option) => (
                <TouchableOpacity
                  key={option}
                  style={[
                    styles.stepsSettingsOption,
                    goal === option && styles.stepsSettingsOptionSelected
                  ]}
                  onPress={() => handleSelectGoal(option)}
                >
                  <Text style={[
                    styles.stepsSettingsOptionText,
                    goal === option && styles.stepsSettingsOptionTextSelected
                  ]}>
                    {option.toLocaleString('en-US')} steps
                  </Text>
                  {goal === option && (
                    <Ionicons name="checkmark" size={20} color="#2196F3" />
                  )}
                </TouchableOpacity>
              ))}
            </View>
            
            <TouchableOpacity
              style={styles.stepsSettingsModalClose}
              onPress={() => setShowSettingsModal(false)}
            >
              <Text style={styles.stepsSettingsModalCloseText}>Close</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
};

export default function HomeScreen() {
  const navigation = useNavigation();
  const { user, isAuthenticated } = useFirebase();
  const { hasActiveSubscription, isChecking, checkSubscription } = useSubscription();
  const { fadeAnim, slideAnim } = useScreenAnimation();
  const [selectedDay, setSelectedDay] = useState(new Date().getDay()); // 0 = Sunday, 1 = Monday, etc.
  const [currentWeekOffset] = useState(0); // Always 0 - only show current week
  const [waterGlasses, setWaterGlasses] = useState(0); // Water intake state (number of servings)
  const [waterServingSize, setWaterServingSize] = useState(8); // Serving size in fl oz (default 8 fl oz)
  const [currentWidget, setCurrentWidget] = useState(0);
  const [steps, setSteps] = useState(0);
  const [distance, setDistance] = useState(0); // Walking + running distance in miles
  const [stepsLoading, setStepsLoading] = useState(false);
  const [stepsGoal, setStepsGoal] = useState(10000); // Default step goal
  const [healthAuthorized, setHealthAuthorized] = useState(false);
  const [currentAchievementIndex, setCurrentAchievementIndex] = useState(0);
  const achievementScrollRef = useRef(null);
  const achievementScrollInterval = useRef(null);
  const paginationAnims = useRef([
    new Animated.Value(0.3),
    new Animated.Value(0.3),
    new Animated.Value(0.3)
  ]).current;
  const [showModal, setShowModal] = useState(false);
  const [showCustomMacroModal, setShowCustomMacroModal] = useState(false);
  const [customMacros, setCustomMacros] = useState({
    calories: '',
    protein: '',
    carbs: '',
    fats: '',
    fiber: '',
    sugar: '',
    sodium: ''
  });
  const [selectedFood, setSelectedFood] = useState(null);
  const [showFoodDetail, setShowFoodDetail] = useState(false);
  const [showEditFood, setShowEditFood] = useState(false);
  const [editingFood, setEditingFood] = useState(null);
  const [userGoals, setUserGoals] = useState(null);
  const [currentWeight, setCurrentWeight] = useState(null);
  const [weightHistory, setWeightHistory] = useState([]);
  const [loggedFoods, setLoggedFoods] = useState([]);
  const [swipedItemId, setSwipedItemId] = useState(null);
  const [swipeTranslateX, setSwipeTranslateX] = useState({});
  const [dailySummaries, setDailySummaries] = useState({}); // Store daily summaries from user collection
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  });
  const [selectedDateFoods, setSelectedDateFoods] = useState([]);
  const [monthDisplay, setMonthDisplay] = useState({ month: '', year: '' });
  const [userData, setUserData] = useState(null);
  const scrollViewRef = useRef(null);
  const modalSlideAnim = useRef(new Animated.Value(200)).current;

  // Authentication check - redirect to login if not authenticated
  useEffect(() => {
    if (!isAuthenticated || !user) {
      console.log('HomeScreen: User not authenticated, redirecting to login');
      // The AuthWrapper should handle this, but this is a safety check
      return;
    }
  }, [isAuthenticated, user]);

  // Check subscription status when screen is focused (only once per focus, and only if needed)
  useFocusEffect(
    React.useCallback(() => {
      // Only check if we haven't checked yet (null means initial state)
      if (hasActiveSubscription === null && !isChecking) {
        console.log('HomeScreen: Triggering subscription check on focus');
        checkSubscription();
      }
    }, [hasActiveSubscription, isChecking, checkSubscription]) // Only re-run if these change
  );

  // Navigate to subscription screen if subscription is not active
  // BUT only after we've completed the initial check (not null)
  // NEVER navigate if user is already subscribed
  useEffect(() => {
    // Only navigate if:
    // 1. Subscription check is complete (not checking)
    // 2. User explicitly does NOT have active subscription (false, not null or true)
    if (!isChecking && hasActiveSubscription === false) {
      console.log('HomeScreen: No active subscription confirmed, navigating to Subscription screen');
      // Small delay to prevent navigation during initial render
      const timer = setTimeout(() => {
        navigation.navigate('Subscription');
      }, 100);
      return () => clearTimeout(timer);
    } else if (hasActiveSubscription === true) {
      console.log('HomeScreen: User has active subscription - NOT navigating to paywall');
    }
  }, [hasActiveSubscription, isChecking, navigation]);

  // Don't render anything if not authenticated
  if (!isAuthenticated || !user) {
    return null;
  }

  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  
  // Helper function to convert Date to YYYY-MM-DD string using local timezone
  const toLocalDateString = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };
  
  // Helper function to get today's date string in local timezone
  const getTodayDateString = () => {
    const today = new Date();
    return toLocalDateString(today);
  };
  
  // Convert day index to actual date (Monday = 0, Sunday = 6)
  const getDateFromDayIndex = (dayIndex, weekOffset = 0) => {
    const today = new Date();
    const currentDay = today.getDay(); // JavaScript: Sunday = 0, Monday = 1, etc.
    // Convert array index (Monday = 0) to JavaScript day (Monday = 1)
    const jsDayIndex = dayIndex === 6 ? 0 : dayIndex + 1; // Sunday is array index 6, JS day 0
    const dayDate = new Date(today);
    const daysDiff = jsDayIndex - currentDay + (weekOffset * 7);
    dayDate.setDate(today.getDate() + daysDiff);
    // Use local timezone instead of UTC to match displayed dates
    return toLocalDateString(dayDate);
  };
  
  // Check if a day's date matches the selected date
  const isDateSelected = (dayIndex, weekOffset = 0) => {
    const dayDateString = getDateFromDayIndex(dayIndex, weekOffset);
    return dayDateString === selectedDate;
  };
  
  // Get dates for a specific week offset (Sunday to Saturday)
  const getWeekDates = (weekOffset = 0) => {
    const today = new Date();
    const currentDay = today.getDay(); // 0 = Sunday, 1 = Monday, etc.
    // Calculate days from Monday: if Sunday (0), go back 6 days; otherwise go back (currentDay - 1)
    const daysFromMonday = currentDay === 0 ? 6 : currentDay - 1;
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - daysFromMonday + (weekOffset * 7)); // Start from Monday
    
    const weekDates = [];
    const weekDatesFull = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(startOfWeek);
      date.setDate(startOfWeek.getDate() + i);
      weekDates.push(date.getDate());
      weekDatesFull.push(new Date(date));
    }
    return { dates: weekDates, fullDates: weekDatesFull };
  };

  const currentWeekData = getWeekDates(0); // Always use current week (offset 0)
  const weekDates = currentWeekData.dates;
  const weekDatesFull = currentWeekData.fullDates;
  
  // Check if a day is the current day (Monday = 0, Sunday = 6)
  const isCurrentDay = (dayIndex) => {
    const today = new Date();
    const currentDay = today.getDay(); // JavaScript: Sunday = 0, Monday = 1, etc.
    // Convert array index (Monday = 0) to JavaScript day (Monday = 1)
    const jsDayIndex = dayIndex === 6 ? 0 : dayIndex + 1; // Sunday is array index 6, JS day 0
    return jsDayIndex === currentDay; // Always current week now
  };

  // Load daily summaries for the current week by checking actual logged foods
  const loadWeekSummaries = async () => {
    if (!user?.uid) return;
    
    try {
      const today = new Date();
      const currentDay = today.getDay();
      
      // Calculate Monday of current week
      const daysFromMonday = currentDay === 0 ? 6 : currentDay - 1;
      const mondayOfWeek = new Date(today);
      mondayOfWeek.setDate(today.getDate() - daysFromMonday);
      mondayOfWeek.setHours(0, 0, 0, 0);
      
      console.log(`📅 Loading food data for current week...`);
      
      const summaries = {};
      
      // Check each day of the week (Mon-Sun)
      for (let i = 0; i < 7; i++) {
        const checkDate = new Date(mondayOfWeek);
        checkDate.setDate(mondayOfWeek.getDate() + i);
        const dateString = toLocalDateString(checkDate);
        
        // Query actual logged foods for this date
        const result = await firebaseService.foodService.getUserLoggedFoods(user.uid, dateString);
        
        if (result.success && result.data && result.data.length > 0) {
          const foods = result.data;
          
          // Calculate totals
          const totals = foods.reduce((acc, food) => ({
            calories: acc.calories + (food.calories || 0),
            protein: acc.protein + (food.protein || 0),
            carbs: acc.carbs + (food.carbs || 0),
            fat: acc.fat + (food.fat || 0)
          }), { calories: 0, protein: 0, carbs: 0, fat: 0 });
          
          // Check if goals met
          const calorieGoal = userGoals?.calorieGoal || 0;
          const proteinGoal = userGoals?.proteinGoal || 0;
          const carbsGoal = userGoals?.carbsGoal || 0;
          const fatGoal = userGoals?.fatGoal || 0;
          
          const calorieMet = totals.calories >= (calorieGoal * 0.9);
          const proteinMet = totals.protein >= (proteinGoal * 0.9);
          const carbsMet = totals.carbs >= (carbsGoal * 0.9);
          const fatMet = totals.fat >= (fatGoal * 0.9);
          
          const goalsCompleted = calorieMet && proteinMet && carbsMet && fatMet;
          
          summaries[dateString] = {
            hasFood: true,
            goalsCompleted,
            foodCount: foods.length,
            totalCalories: totals.calories,
            totalProtein: totals.protein,
            totalCarbs: totals.carbs,
            totalFat: totals.fat
          };
          
          console.log(`✅ ${dateString}: ${foods.length} foods, goals=${goalsCompleted}`);
        } else {
          // No food logged
          summaries[dateString] = {
            hasFood: false,
            goalsCompleted: false,
            foodCount: 0
          };
          console.log(`⚪ ${dateString}: No food logged`);
        }
      }
      
      console.log(`✅ Loaded week summaries:`, summaries);
      setDailySummaries(summaries);
    } catch (error) {
      console.error('Error loading week summaries:', error);
    }
  };


  // Check if a day has incomplete goals (synchronous version)
  const isIncompleteDay = (dayIndex) => {
    const today = new Date();
    const currentDay = today.getDay();
    const jsDayIndex = dayIndex === 6 ? 0 : dayIndex + 1;
    
    // Calculate date for this day in current week
    const dayDate = new Date(today);
    const daysDiff = jsDayIndex - currentDay;
    dayDate.setDate(today.getDate() + daysDiff);
    
    // Only past days can be incomplete
    if (dayDate >= today) return false;
    
    const dateString = toLocalDateString(dayDate);
    const summary = dailySummaries[dateString];
    
    // Incomplete if has food but goals not completed
    return summary?.hasFood && !summary?.goalsCompleted;
  };

  // Check if current day has food logged
  const hasFoodLoggedToday = () => {
    return selectedDateFoods && selectedDateFoods.length > 0;
  };

  // Check if current day goals are completed
  const areGoalsCompletedToday = () => {
    if (!userGoals || !selectedDateFoods || selectedDateFoods.length === 0) return false;
    
    // Calculate totals for selected date
    const totals = selectedDateFoods.reduce((acc, food) => ({
      calories: acc.calories + (food.calories || 0),
      protein: acc.protein + (food.protein || 0),
      carbs: acc.carbs + (food.carbs || 0),
      fat: acc.fat + (food.fat || 0),
      fiber: acc.fiber + (food.fiber || 0),
      sugar: acc.sugar + (food.sugar || 0),
      sodium: acc.sodium + (food.sodium || 0)
    }), { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0, sodium: 0 });
    
    // Check if goals were met (within 10% tolerance)
    const calorieGoal = userGoals.calorieGoal || 0;
    const proteinGoal = userGoals.proteinGoal || 0;
    const carbsGoal = userGoals.carbsGoal || 0;
    const fatGoal = userGoals.fatGoal || 0;
    
    const calorieMet = totals.calories >= (calorieGoal * 0.9);
    const proteinMet = totals.protein >= (proteinGoal * 0.9);
    const carbsMet = totals.carbs >= (carbsGoal * 0.9);
    const fatMet = totals.fat >= (fatGoal * 0.9);
    
    return calorieMet && proteinMet && carbsMet && fatMet;
  };

  // Check if goals are completed for a specific day index (including today)
  const areGoalsCompletedForDay = (dayIndex) => {
    const today = new Date();
    const currentDay = today.getDay();
    const jsDayIndex = dayIndex === 6 ? 0 : dayIndex + 1;
    
    // Calculate date for this day in current week
    const dayDate = new Date(today);
    const daysDiff = jsDayIndex - currentDay;
    dayDate.setDate(today.getDate() + daysDiff);
    
    const todayString = toLocalDateString(today);
    const dayString = toLocalDateString(dayDate);
    const isToday = todayString === dayString;
    
    // If it's today, check live from selectedDateFoods
    if (isToday && selectedDate === todayString && selectedDateFoods && selectedDateFoods.length > 0) {
      const totals = selectedDateFoods.reduce((acc, food) => ({
        calories: acc.calories + (food.calories || 0),
        protein: acc.protein + (food.protein || 0),
        carbs: acc.carbs + (food.carbs || 0),
        fat: acc.fat + (food.fat || 0)
      }), { calories: 0, protein: 0, carbs: 0, fat: 0 });
      
      const calorieGoal = userGoals?.calorieGoal || 0;
      const proteinGoal = userGoals?.proteinGoal || 0;
      const carbsGoal = userGoals?.carbsGoal || 0;
      const fatGoal = userGoals?.fatGoal || 0;
      
      const calorieMet = totals.calories >= (calorieGoal * 0.9);
      const proteinMet = totals.protein >= (proteinGoal * 0.9);
      const carbsMet = totals.carbs >= (carbsGoal * 0.9);
      const fatMet = totals.fat >= (fatGoal * 0.9);
      
      return calorieMet && proteinMet && carbsMet && fatMet;
    }
    
    // For past days, check from dailySummaries
    const dateString = toLocalDateString(dayDate);
    const summary = dailySummaries[dateString];
    return summary?.goalsCompleted || false;
  };

  // Check if a past day has completed goals
  const hasCompletedGoals = (dayIndex) => {
    const today = new Date();
    const currentDay = today.getDay();
    const jsDayIndex = dayIndex === 6 ? 0 : dayIndex + 1;
    
    // Calculate date for this day in current week
    const dayDate = new Date(today);
    const daysDiff = jsDayIndex - currentDay;
    dayDate.setDate(today.getDate() + daysDiff);
    
    // Only check past days
    if (dayDate >= today) return false;
    
    const dateString = toLocalDateString(dayDate);
    const summary = dailySummaries[dateString];
    
    return summary?.hasFood && summary?.goalsCompleted;
  };

  // Check if a day is in the future (using user's local timezone)
  // Check if a day is in the future (using user's local timezone)
  const isFutureDay = (dayIndex) => {
    // Get current date in user's local timezone (normalized to midnight)
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    const currentDay = today.getDay(); // JavaScript: Sunday = 0, Monday = 1, etc.
    // Always current week now
    
    // Convert array index to JavaScript day index
    // Array: [Mon=0, Tue=1, Wed=2, Thu=3, Fri=4, Sat=5, Sun=6]
    // JS:    [Sun=0, Mon=1, Tue=2, Wed=3, Thu=4, Fri=5, Sat=6]
    const jsDayIndex = dayIndex === 6 ? 0 : dayIndex + 1; // Sunday is array index 6, JS day 0
    
    // Always current week - calculate the date for this day in the current week
    // Find the Monday of the current week first
    // Calculate days from Monday: if Sunday (0), go back 6 days; otherwise go back (currentDay - 1)
    const daysFromMonday = currentDay === 0 ? 6 : currentDay - 1;
    const mondayOfWeek = new Date(today);
    mondayOfWeek.setDate(today.getDate() - daysFromMonday);
    
    // Now calculate the date for the specific day in this week
    // Array index 0 = Monday, index 6 = Sunday
    const dayDate = new Date(mondayOfWeek);
    dayDate.setDate(mondayOfWeek.getDate() + dayIndex);
    
    // Normalize dayDate to midnight for accurate comparison
    dayDate.setHours(0, 0, 0, 0);
    
    // Compare dates (both at midnight in local timezone)
    // Future day means the dayDate is strictly after today
    const isFuture = dayDate > today;
    
    return isFuture;
  };

  // Check if food was logged for a specific date
  const hasFoodLoggedForDate = (dayIndex) => {
    const today = new Date();
    const currentDay = today.getDay();
    const jsDayIndex = dayIndex === 6 ? 0 : dayIndex + 1;
    
    // Calculate date for this day in current week
    const dayDate = new Date(today);
    const daysDiff = jsDayIndex - currentDay;
    dayDate.setDate(today.getDate() + daysDiff);
    
    const todayString = toLocalDateString(today);
    const dayString = toLocalDateString(dayDate);
    const isToday = todayString === dayString;
    
    // If it's today, check live from selectedDateFoods
    if (isToday && selectedDate === todayString) {
      return selectedDateFoods && selectedDateFoods.length > 0;
    }
    
    // For past days, check from dailySummaries
    const dateString = toLocalDateString(dayDate);
    const summary = dailySummaries[dateString];
    return summary?.hasFood || false;
  };

  // Check if a day is missed (past day without food logged)
  const isMissedDay = (dayIndex) => {
    const today = new Date();
    const currentDay = today.getDay();
    const jsDayIndex = dayIndex === 6 ? 0 : dayIndex + 1;
    
    // Calculate date for this day in current week
    const dayDate = new Date(today);
    const daysDiff = jsDayIndex - currentDay;
    dayDate.setDate(today.getDate() + daysDiff);
    
    // Must be a past day
    if (dayDate >= today) return false;
    
    const dateString = toLocalDateString(dayDate);
    const summary = dailySummaries[dateString];
    
    // Missed if no food logged (or no summary exists)
    return !summary?.hasFood;
  };

  // Load summaries on mount and when user changes
  useEffect(() => {
    if (user?.uid) {
      loadWeekSummaries();
    }
  }, [user?.uid]);


  // Update today's summary in state when selectedDateFoods changes (for live ring updates)
  useEffect(() => {
    if (user?.uid && selectedDateFoods && selectedDate) {
      const todayString = toLocalDateString(new Date());
      
      // Only update if viewing today
      if (selectedDate === todayString) {
        const hasFood = selectedDateFoods.length > 0;
        const goalsCompleted = hasFood && areGoalsCompletedToday();
        
        console.log(`🔄 TODAY live state update: hasFood=${hasFood}, goalsCompleted=${goalsCompleted}`);
        
        // Update dailySummaries state for immediate ring update
        setDailySummaries(prev => ({
          ...prev,
          [todayString]: {
            ...prev[todayString],
            hasFood,
            goalsCompleted,
            foodCount: selectedDateFoods.length
          }
        }));
      }
    }
  }, [selectedDateFoods, selectedDate, user?.uid]);
  
  // Get month and year based on the current week (always current week)
  const getWeekMonthAndYear = () => {
    const today = new Date();
    const currentDay = today.getDay();
    // Convert to Monday-based week (Monday = 0, Sunday = 6)
    const mondayOffset = currentDay === 0 ? -6 : 1 - currentDay;
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() + mondayOffset); // Always current week (offset 0)
    
    // Use the middle day of the week (Wednesday) to determine the month
    const middleOfWeek = new Date(startOfWeek);
    middleOfWeek.setDate(startOfWeek.getDate() + 3); // Wednesday
    
    const monthName = middleOfWeek.toLocaleDateString('en-US', { month: 'long' });
    const year = middleOfWeek.getFullYear().toString().slice(-2); // Get last 2 digits
    
    return { month: monthName, year: year };
  };

  // Calculate month and year for the current week
  const weekMonthAndYear = getWeekMonthAndYear();
  const currentMonth = monthDisplay.month || weekMonthAndYear.month;
  const currentYear = monthDisplay.year || weekMonthAndYear.year;

  // Load user data
  const loadUserData = async () => {
    try {
      if (!user?.uid) {
        console.log('No user UID available for user data');
        return;
      }
      
      const data = await userDataService.getUserData(user.uid);
      setUserData(data);
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  // Load steps for a specific date
  const loadSteps = async (dateString = null) => {
    try {
      setStepsLoading(true);
      
      const dateToLoad = dateString || selectedDate || getTodayDateString();
      const today = getTodayDateString();
      const isToday = dateToLoad === today;
      
      // Add a small delay to ensure NativeModules are loaded
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Initialize HealthKit if not already initialized
      if (!healthService.getInitializationStatus()) {
        await healthService.initialize();
      }
      
      // Check if already authorized (without requesting permissions)
      const alreadyAuthorized = healthService.getAuthorizationStatus();
      setHealthAuthorized(alreadyAuthorized);
      console.log('🔍 Authorization check - isAuthorized:', alreadyAuthorized);
      
      if (isToday && alreadyAuthorized) {
        // For today, fetch from HealthKit and save to Firebase
        try {
          // Fetch both steps and distance in parallel
          const [todaySteps, todayDistance] = await Promise.all([
            healthService.getTodaySteps(),
            healthService.getTodayDistance()
          ]);
          
          setSteps(todaySteps);
          setDistance(todayDistance);
          console.log('📱 Loaded from HealthKit - Steps:', todaySteps, 'Distance:', todayDistance, 'miles');
          
          // Save to Firebase
          if (user?.uid) {
            // Load the saved goal first to ensure we use the correct one
            const goalResult = await stepsService.getStepsGoal(user.uid);
            const savedGoal = goalResult.success ? goalResult.goal : stepsGoal;
            
            await stepsService.saveSteps(user.uid, dateToLoad, {
              steps: todaySteps,
              goal: savedGoal
            });
            // Also save the goal separately so it persists across days
            await stepsService.saveStepsGoal(user.uid, savedGoal);
            
            // Update state if goal was different
            if (savedGoal !== stepsGoal) {
              setStepsGoal(savedGoal);
              console.log('📱 Updated step goal from Firebase:', savedGoal);
            }
          }

          // Update step goal reminder notification if it's today
          if (isToday) {
            const currentGoal = user?.uid ? (await stepsService.getStepsGoal(user.uid)).goal || stepsGoal : stepsGoal;
            await notificationService.updateStepGoalReminder(todaySteps, currentGoal);
          }
        } catch (error) {
          console.error('Error fetching steps/distance from HealthKit:', error);
          // Fallback to Firebase
          if (user?.uid) {
            const result = await stepsService.getSteps(user.uid, dateToLoad);
            if (result.success) {
              setSteps(result.steps);
              // Update step goal from Firebase if available
              if (result.goal && result.goal !== stepsGoal) {
                setStepsGoal(result.goal);
                console.log('📱 Updated step goal from Firebase (fallback):', result.goal);
              }
            } else {
              setSteps(0);
            }
          } else {
            setSteps(0);
          }
          setDistance(0);
        }
      } else {
        // For past dates or if not authorized, load from Firebase
        if (user?.uid) {
          const result = await stepsService.getSteps(user.uid, dateToLoad);
          if (result.success) {
            setSteps(result.steps);
            // Update step goal from Firebase if available
            if (result.goal && result.goal !== stepsGoal) {
              setStepsGoal(result.goal);
              console.log('📱 Updated step goal from Firebase:', result.goal);
            }
            console.log('📱 Loaded steps from Firebase for date:', dateToLoad, result.steps);
          } else {
            setSteps(0);
          }
        } else {
          setSteps(0);
        }
        
        if (!alreadyAuthorized) {
          setHealthAuthorized(false);
        }
      }
    } catch (error) {
      console.error('Error loading steps:', error);
      setSteps(0);
      setHealthAuthorized(false);
    } finally {
      setStepsLoading(false);
    }
  };

  // Refresh HealthKit authorization status manually
  const refreshHealthAuth = async () => {
    try {
      setStepsLoading(true);
      console.log('🔄 Manually refreshing HealthKit authorization...');
      
      // Re-initialize to get fresh status
      await healthService.initialize();
      const authorized = healthService.getAuthorizationStatus();
      setHealthAuthorized(authorized);
      console.log('🔄 Manual refresh - authorization status:', authorized);
      
      if (authorized) {
        // If now authorized, load steps
        await loadSteps(selectedDate || getTodayDateString());
      } else {
        // Try requesting authorization again - this might refresh the status
        // even if it was previously denied
        try {
          const requestResult = await healthService.requestPermissions();
          const newStatus = healthService.getAuthorizationStatus();
          setHealthAuthorized(newStatus);
          console.log('🔄 After re-request - authorization status:', newStatus);
          
          if (newStatus) {
            await loadSteps(selectedDate || getTodayDateString());
          }
        } catch (error) {
          console.log('Re-request failed (this is OK):', error.message);
        }
      }
    } catch (error) {
      console.error('Error refreshing authorization:', error);
    } finally {
      setStepsLoading(false);
    }
  };

  // Request HealthKit access
  const requestHealthAccess = async () => {
    try {
      setStepsLoading(true);
      
      // Check if HealthKit is available on this platform
      if (Platform.OS !== 'ios') {
        Alert.alert(
          'Not Available',
          'Apple Health is only available on iOS devices.'
        );
        setHealthAuthorized(false);
        setStepsLoading(false);
        return;
      }
      
      // Check if module is available before requesting permissions
      if (!healthService.isModuleAvailable()) {
        Alert.alert(
          'HealthKit Not Available',
          'HealthKit module is not available. Please rebuild the app:\n\n1. Run: npx expo prebuild --clean\n2. Run: cd ios && pod install && cd ..\n3. Rebuild the app',
          [{ text: 'OK' }]
        );
        setHealthAuthorized(false);
        setStepsLoading(false);
        return;
      }
      
      // CRITICAL: Close any open modals first to avoid UI conflicts
      // HealthKit permission dialog can be blocked by other modals
      // Note: We can't directly check modal state here, but we'll add delays to ensure UI is ready
      
      // IMPORTANT: Add delay to avoid UI conflicts with modals or other UI elements
      // This ensures any modals or animations are complete before showing the HealthKit dialog
      await new Promise(resolve => setTimeout(resolve, 300));
      
      console.log('🔵 Requesting HealthKit permissions...');
      console.log('🔵 Make sure no other modals are open - this can cause conflicts!');
      
      const authorized = await healthService.requestPermissions();
      console.log('🔵 HealthKit authorization result:', authorized);
      
      // Wait a bit more after the request to ensure iOS has processed it
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Always set loading to false first to ensure overlay can show if denied
      setStepsLoading(false);
      
      // Re-check authorization status after a delay (in case iOS needs time to update)
      // Note: "Success" from requestAuthorization just means the dialog was shown,
      // not that permission was granted. We must check the actual status.
      const finalCheck = await new Promise(async (resolve) => {
        setTimeout(async () => {
          await healthService.initialize();
          const status = healthService.getAuthorizationStatus();
          resolve(status);
        }, 1000);
      });
      
      setHealthAuthorized(finalCheck);
      console.log('🔵 Final authorization check after delay:', finalCheck);
      
      // Load steps if authorized (either from promise or final check)
      if (authorized || finalCheck) {
        console.log('✅ Authorization confirmed, loading steps...');
        // Load steps after authorization (will save to Firebase automatically)
        await loadSteps(selectedDate || getTodayDateString());
      } else {
        // Double-check the actual authorization status
        const actualStatus = healthService.getAuthorizationStatus();
        console.log('🔍 Double-checking authorization status:', actualStatus);
        setHealthAuthorized(actualStatus);
        
        // Check if it's a module issue or permission issue
        const isInitialized = healthService.getInitializationStatus();
        if (!isInitialized) {
          Alert.alert(
            'Setup Required',
            'HealthKit module needs to be set up. Please make sure:\n\n1. @kingstinct/react-native-healthkit is installed\n2. Run: npx expo prebuild --clean\n3. Rebuild the app\n\nSee HEALTHKIT_SETUP.md for detailed instructions.',
            [{ text: 'OK' }]
          );
        } else {
          // User denied permissions - show alert and keep overlay visible
          Alert.alert(
            'HealthKit Access Required',
            'To track your steps, please enable HealthKit access in Settings > Privacy & Security > Health > Plates.\n\nAfter enabling it, return to this app and the steps will load automatically.',
            [
              { text: 'Cancel', style: 'cancel' },
              { 
                text: 'Open Settings', 
                onPress: async () => {
                  // Open iOS Settings app
                  try {
                    await Linking.openURL('app-settings:');
                    // After a delay, check if user returned and refresh status
                    setTimeout(async () => {
                      console.log('🔄 Checking authorization after Settings...');
                      await healthService.initialize();
                      const newStatus = healthService.getAuthorizationStatus();
                      setHealthAuthorized(newStatus);
                      if (newStatus) {
                        await loadSteps(selectedDate || getTodayDateString());
                      }
                    }, 2000);
                  } catch (error) {
                    console.log('Could not open settings:', error);
                  }
                }
              }
            ]
          );
        }
      }
    } catch (error) {
      console.error('❌ Error requesting HealthKit access:', error);
      console.error('Error message:', error?.message);
      console.error('Error stack:', error?.stack);
      
      // More specific error message
      let errorMessage = 'Failed to connect to Apple Health.';
      if (error?.message?.includes('not available')) {
        errorMessage = 'HealthKit module is not available. Please rebuild the app after installing @kingstinct/react-native-healthkit.';
      } else if (error?.message) {
        errorMessage = `Error: ${error.message}`;
      }
      
      Alert.alert(
        'Error', 
        errorMessage,
        [{ text: 'OK' }]
      );
      setHealthAuthorized(false);
    } finally {
      setStepsLoading(false);
    }
  };

  // Load step goal from Firebase
  const loadStepsGoal = async () => {
    try {
      if (user?.uid) {
        const result = await stepsService.getStepsGoal(user.uid);
        if (result.success) {
          setStepsGoal(result.goal);
          console.log('📱 Loaded step goal:', result.goal);
        }
      }
    } catch (error) {
      console.error('Error loading step goal:', error);
    }
  };

  // Load water data from Firebase
  const loadWaterData = async () => {
    try {
      if (user?.uid) {
        const today = getTodayDateString();
        
        // Load water intake for today
        const waterResult = await waterService.getWaterIntake(user.uid, today);
        if (waterResult.success) {
          setWaterGlasses(waterResult.data.glasses || 0);
          if (waterResult.data.servingSize) {
            setWaterServingSize(waterResult.data.servingSize);
          }
          console.log('📱 Loaded water data:', waterResult.data);
        }
        
        // Load saved serving size preference
        const servingSizeResult = await waterService.getWaterServingSize(user.uid);
        if (servingSizeResult.success && servingSizeResult.servingSize) {
          setWaterServingSize(servingSizeResult.servingSize);
          console.log('📱 Loaded water serving size:', servingSizeResult.servingSize);
        }
      }
    } catch (error) {
      console.error('Error loading water data:', error);
    }
  };

  // Save water data to Firebase
  const saveWaterData = async (glasses, servingSize) => {
    try {
      if (user?.uid) {
        const today = getTodayDateString();
        await waterService.saveWaterIntake(user.uid, today, {
          glasses: glasses,
          servingSize: servingSize
        });
        // Also save serving size as user preference
        await waterService.saveWaterServingSize(user.uid, servingSize);
        console.log('✅ Saved water data:', { glasses, servingSize });
      }
    } catch (error) {
      console.error('Error saving water data:', error);
    }
  };

  // Handle water glasses change
  const handleWaterGlassesChange = async (newGlasses) => {
    setWaterGlasses(newGlasses);
    await saveWaterData(newGlasses, waterServingSize);
  };

  // Handle water serving size change
  const handleWaterServingSizeChange = async (newSize) => {
    setWaterServingSize(newSize);
    await saveWaterData(waterGlasses, newSize);
  };

  // Handle custom macro save
  const handleOpenCustomMacroModal = () => {
    // Pre-fill with current custom values or current goals
    const toStringOrEmpty = (value) => value && value > 0 ? value.toString() : '';
    
    setCustomMacros({
      calories: toStringOrEmpty(userGoals?.customCalories || userGoals?.calorieGoal),
      protein: toStringOrEmpty(userGoals?.customProtein || userGoals?.proteinGoal),
      carbs: toStringOrEmpty(userGoals?.customCarbs || userGoals?.carbsGoal),
      fats: toStringOrEmpty(userGoals?.customFats || userGoals?.fatGoal),
      fiber: toStringOrEmpty(userGoals?.customFiber),
      sugar: toStringOrEmpty(userGoals?.customSugar),
      sodium: toStringOrEmpty(userGoals?.customSodium)
    });
    setShowCustomMacroModal(true);
  };

  const handleSaveCustomMacros = async () => {
    let calories = parseInt(customMacros.calories) || 0;
    let protein = parseInt(customMacros.protein) || 0;
    let carbs = parseInt(customMacros.carbs) || 0;
    let fats = parseInt(customMacros.fats) || 0;
    let fiber = parseInt(customMacros.fiber) || 0;
    let sugar = parseInt(customMacros.sugar) || 0;
    let sodium = parseInt(customMacros.sodium) || 0;

    // Only require at least one macronutrient (calories, protein, carbs, or fats)
    // Micronutrients (fiber, sugar, sodium) are optional
    if (calories === 0 && protein === 0 && carbs === 0 && fats === 0) {
      Alert.alert('Error', 'Please enter at least one macronutrient value (Calories, Protein, Carbs, or Fats)');
      return;
    }

    // If micronutrients are missing, generate them using AI
    const needsMicronutrients = fiber === 0 && sugar === 0 && sodium === 0;
    if (needsMicronutrients && (calories > 0 || protein > 0 || carbs > 0 || fats > 0)) {
      try {
        // Show loading alert
        Alert.alert(
          'Generating Micronutrients',
          'Using AI to generate optimal micronutrient values based on your macros...',
          [{ text: 'OK' }]
        );

        // Generate micronutrients using AI
        const generatedMicronutrients = await OpenAIFoodAnalysisService.generateMicronutrientsFromMacros(
          calories,
          protein,
          carbs,
          fats
        );

        fiber = generatedMicronutrients.fiber;
        sugar = generatedMicronutrients.sugar;
        sodium = generatedMicronutrients.sodium;

        console.log('✅ AI-generated micronutrients:', { fiber, sugar, sodium });
      } catch (error) {
        console.error('❌ Failed to generate micronutrients:', error);
        // Continue with defaults - don't block the save
        // The service already returns calculated defaults on error
        const defaults = {
          fiber: Math.round((calories / 1000) * 14),
          sugar: Math.round(carbs * 0.12),
          sodium: Math.round(2000 * Math.min((calories / 2000), 1.2))
        };
        fiber = defaults.fiber;
        sugar = defaults.sugar;
        sodium = defaults.sodium;
      }
    }

    try {
      // Save custom macros to Firebase - update both custom fields and active goal fields
      const result = await firebaseService.userService.createOrUpdateUser(user.uid, {
        customCalories: calories,
        customProtein: protein,
        customCarbs: carbs,
        customFats: fats,
        customFiber: fiber,
        customSugar: sugar,
        customSodium: sodium,
        useCustomMacros: true,
        // Also update the active goal fields so they take effect immediately
        calorieGoal: calories > 0 ? calories : userGoals?.calorieGoal,
        proteinGoal: protein > 0 ? protein : userGoals?.proteinGoal,
        carbsGoal: carbs > 0 ? carbs : userGoals?.carbsGoal,
        fatGoal: fats > 0 ? fats : userGoals?.fatGoal,
        fiberGoal: fiber > 0 ? fiber : userGoals?.fiberGoal,
        sugarGoal: sugar > 0 ? sugar : userGoals?.sugarGoal,
        sodiumGoal: sodium > 0 ? sodium : userGoals?.sodiumGoal
      });

      if (!result.success) {
        throw new Error(result.error || 'Failed to save custom macros');
      }

      // Update local state with both custom and active goal fields
      setUserGoals(prev => ({
        ...prev,
        customCalories: calories,
        customProtein: protein,
        customCarbs: carbs,
        customFats: fats,
        customFiber: fiber,
        customSugar: sugar,
        customSodium: sodium,
        useCustomMacros: true,
        // Update active goals
        calorieGoal: calories > 0 ? calories : prev?.calorieGoal,
        proteinGoal: protein > 0 ? protein : prev?.proteinGoal,
        carbsGoal: carbs > 0 ? carbs : prev?.carbsGoal,
        fatGoal: fats > 0 ? fats : prev?.fatGoal,
        fiberGoal: fiber > 0 ? fiber : prev?.fiberGoal,
        sugarGoal: sugar > 0 ? sugar : prev?.sugarGoal,
        sodiumGoal: sodium > 0 ? sodium : prev?.sodiumGoal
      }));

      // Update widget data with new goals
      const todayMacros = WidgetDataService.calculateTodayMacros(loggedFoods);
      const newGoals = {
        calories: calories > 0 ? calories : userGoals?.calorieGoal || 2500,
        protein: protein > 0 ? protein : userGoals?.proteinGoal || 150,
        carbs: carbs > 0 ? carbs : userGoals?.carbsGoal || 300,
        fat: fats > 0 ? fats : userGoals?.fatGoal || 80
      };
      await WidgetDataService.updateMacroData(todayMacros, newGoals);

      setShowCustomMacroModal(false);
      setCustomMacros({ calories: '', protein: '', carbs: '', fats: '', fiber: '', sugar: '', sodium: '' });
      Alert.alert('Success', 'Custom macro goals saved and updated successfully!');
    } catch (error) {
      console.error('Error saving custom macros:', error);
      Alert.alert('Error', 'Failed to save custom macros. Please try again.');
    }
  };

  // Handle step goal change
  const handleStepsGoalChange = async (newGoal) => {
    setStepsGoal(newGoal);
    console.log('📱 Step goal changed to:', newGoal);
    
    // Save to Firebase
    if (user?.uid) {
      await stepsService.saveStepsGoal(user.uid, newGoal);
      // Also update today's steps entry with the new goal
      const today = getTodayDateString();
      await stepsService.saveSteps(user.uid, today, {
        steps: steps,
        goal: newGoal
      });
    }

    // Update notification reminder with new goal
    await notificationService.updateStepGoalReminder(steps, newGoal);
  };

  // Load user goals and weight data
  useEffect(() => {
    loadUserData();
    loadUserGoals();
    loadWeightData();
      loadLoggedFoods();
      // Load initial data for today (using local timezone)
      const today = getTodayDateString();
      setSelectedDate(today);
      loadFoodsForDate(today);
    // Initialize month display
    const initialMonthAndYear = getWeekMonthAndYear();
    setMonthDisplay(initialMonthAndYear);
    // Initialize HealthKit and load steps from HealthKit/Firebase for today
    const initHealthKit = async () => {
      try {
        if (Platform.OS === 'ios') {
          const initialized = await healthService.initialize();
          if (initialized) {
            const authorized = healthService.getAuthorizationStatus();
            setHealthAuthorized(authorized);
            console.log('🔍 Initial HealthKit check - authorized:', authorized);
          } else {
            setHealthAuthorized(false);
          }
        } else {
          setHealthAuthorized(false);
        }
      } catch (error) {
        console.log('HealthKit initialization failed (this is OK if module is not set up):', error.message);
        setHealthAuthorized(false);
      }
    };
    
    // Load step goal and water data first, then load steps
    const initSteps = async () => {
      await loadStepsGoal();
      await loadWaterData();
      await initHealthKit();
      await loadSteps(getTodayDateString());
    };
    initSteps();
    
    // Schedule step goal reminder notification
    notificationService.scheduleStepGoalReminder();
  }, []);

  // Reload step goal and water data when user becomes available
  useEffect(() => {
    if (user?.uid) {
      loadStepsGoal();
      loadWaterData();
    }
  }, [user?.uid]);

  // Refresh HealthKit authorization status when app comes back to foreground
  useEffect(() => {
    let appState = AppState.currentState;
    
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      // Only refresh when app comes back from background (was inactive/background, now active)
      if (appState.match(/inactive|background/) && nextAppState === 'active' && Platform.OS === 'ios') {
        // App came to foreground, refresh authorization status
        console.log('🔄 App became active, refreshing HealthKit authorization...');
        const refreshAuth = async () => {
          try {
            // Always re-initialize to get fresh status
            await healthService.initialize();
            const authorized = healthService.getAuthorizationStatus();
            const previousAuthorized = healthAuthorized;
            setHealthAuthorized(authorized);
            console.log('🔄 Refreshed authorization status:', authorized, '(was:', previousAuthorized, ')');
            
            // If status changed from false to true, load steps
            if (authorized && !previousAuthorized) {
              console.log('🎉 Authorization granted! Loading steps...');
              await loadSteps(selectedDate || getTodayDateString());
            }
          } catch (error) {
            console.error('Error refreshing authorization:', error);
          }
        };
        // Small delay to ensure Settings app has fully closed
        setTimeout(refreshAuth, 300);
      }
      appState = nextAppState;
    });

    return () => {
      subscription?.remove();
    };
  }, [selectedDate, healthAuthorized]);

  // Refresh authorization status when screen is focused
  useFocusEffect(
    React.useCallback(() => {
      if (Platform.OS === 'ios') {
        const refreshAuth = async () => {
          try {
            // Always re-initialize to get fresh status
            await healthService.initialize();
            const authorized = healthService.getAuthorizationStatus();
            const previousAuthorized = healthAuthorized;
            setHealthAuthorized(authorized);
            console.log('🔄 Screen focused, refreshed authorization status:', authorized, '(was:', previousAuthorized, ')');
            
            // If status changed from false to true, load steps
            if (authorized && !previousAuthorized) {
              console.log('🎉 Authorization granted! Loading steps...');
              await loadSteps(selectedDate || getTodayDateString());
            } else if (authorized) {
              // If already authorized, refresh steps (data might have updated)
              console.log('🔄 Already authorized, refreshing steps...');
              await loadSteps(selectedDate || getTodayDateString());
            }
          } catch (error) {
            console.error('Error refreshing authorization on focus:', error);
          }
        };
        // Small delay to ensure we get fresh status
        setTimeout(refreshAuth, 200);
      }
    }, [selectedDate, healthAuthorized])
  );

  // Reload foods and steps when user becomes available
  useEffect(() => {
    if (user?.uid && selectedDate) {
      console.log('🔄 User available, reloading foods and steps for date:', selectedDate);
      loadFoodsForDate(selectedDate);
      loadLoggedFoods();
      loadSteps(selectedDate);
    }
  }, [user?.uid]);

  // Reload steps when selected date changes
  useEffect(() => {
    if (user?.uid && selectedDate) {
      console.log('📅 Selected date changed, loading steps for:', selectedDate);
      loadSteps(selectedDate);
    }
  }, [selectedDate]);

  // Load summaries on mount and when user changes
  useEffect(() => {
    if (user?.uid) {
      loadWeekSummaries();
    }
  }, [user?.uid]);


  // Update today's summary when food is logged
  useEffect(() => {
    if (user?.uid && selectedDateFoods && selectedDate) {
      const todayString = toLocalDateString(new Date());
      
      // Only update if we're viewing today's foods
      if (selectedDate === todayString) {
        const hasFood = selectedDateFoods.length > 0;
        const goalsCompleted = areGoalsCompletedToday();
        
        console.log(`🔄 TODAY live update: hasFood=${hasFood}, goalsCompleted=${goalsCompleted}`);
        
        // Update dailySummaries state for immediate UI update
        setDailySummaries(prev => ({
          ...prev,
          [todayString]: {
            ...prev[todayString],
            hasFood,
            goalsCompleted,
            foodCount: selectedDateFoods.length
          }
        }));
      }
    }
  }, [selectedDateFoods, selectedDate, user?.uid]);



  // Update month display on mount (only current week now)
  useEffect(() => {
    const newMonthAndYear = getWeekMonthAndYear();
    console.log('Current week Month/Year:', newMonthAndYear);
    setMonthDisplay(newMonthAndYear);
  }, []); // Only run once on mount since we only show current week

  // Reload goals when screen comes into focus (e.g., returning from goals screen)
  useFocusEffect(
    React.useCallback(() => {
      console.log('HomeScreen focused - reloading data');
      loadUserGoals();
      loadWeightData();
      loadLoggedFoods();
      loadWeekSummaries(); // Load daily summaries for rings
      // Reload selected date data
      loadFoodsForDate(selectedDate);
      // Reload steps from HealthKit
      loadSteps();
      // Reset swipe states when screen comes into focus
      setSwipedItemId(null);
      setSwipeTranslateX({});
    }, [selectedDate])
  );

  // Set up real-time listener for logged foods
  useEffect(() => {
    if (!user?.uid || !selectedDate) return;

    console.log('🔔 Setting up real-time listener for foods on date:', selectedDate);
    
    const unsubscribe = firebaseService.realtimeService.listenToUserLoggedFoods(
      user.uid,
      selectedDate,
      (foods) => {
        console.log('🔔 Real-time update received:', foods.length, 'foods');
        // Sort by timestamp (newest first)
        const sortedFoods = foods.sort((a, b) => {
          const aTime = new Date(a.timestamp || a.createdAt?.seconds * 1000 || 0);
          const bTime = new Date(b.timestamp || b.createdAt?.seconds * 1000 || 0);
          return bTime - aTime;
        });
        setSelectedDateFoods(sortedFoods);
        
        // Also update loggedFoods and widget data if this is today's date
        const today = getTodayDateString();
        if (selectedDate === today) {
          setLoggedFoods(sortedFoods);
          // Update widget data with today's macros
          const todayMacros = WidgetDataService.calculateTodayMacros(sortedFoods);
          const goals = {
            calories: userGoals?.calorieGoal || 2500,
            protein: userGoals?.proteinGoal || 150,
            carbs: userGoals?.carbsGoal || 300,
            fat: userGoals?.fatGoal || 80
          };
          WidgetDataService.updateMacroData(todayMacros, goals).catch(err => {
            console.error('Error updating widget data from real-time listener:', err);
          });
        }
      }
    );

    return () => {
      console.log('🔔 Cleaning up real-time listener');
      if (unsubscribe) unsubscribe();
    };
  }, [user?.uid, selectedDate]);

  const loadUserGoals = async () => {
    try {
      if (!user?.uid) {
        console.log('No user UID available for user goals');
        return;
      }
      
      const goalsData = await userDataService.getUserGoals(user.uid);
      if (goalsData && Object.keys(goalsData).length > 0) {
        setUserGoals(goalsData);
        console.log('📱 Loaded user goals from Firebase:', goalsData);
      } else {
        console.log('📱 No user goals found in Firebase');
      }
    } catch (error) {
      console.error('Error loading user goals:', error);
    }
  };

  const loadWeightData = async () => {
    try {
      if (!user?.uid) {
        console.log('No user UID available for weight data');
        return;
      }
      
      // Load current weight from user profile
      const userData = await userDataService.getUserData(user.uid);
      if (userData.currentWeight) {
        setCurrentWeight(parseFloat(userData.currentWeight));
      }
      
      // Load weight history from Firebase
      const result = await firebaseService.weightService.getUserWeightHistory(user.uid);
      if (result.success && result.data) {
        setWeightHistory(result.data);
        console.log('📱 Loaded weight history from Firebase:', result.data.length, 'entries');
      } else {
        console.log('📱 No weight history found in Firebase');
        setWeightHistory([]);
      }
    } catch (error) {
      console.error('Error loading weight data:', error);
    }
  };

  const loadLoggedFoods = async () => {
    try {
      if (!user?.uid) {
        console.log('No user UID available for logged foods');
        setLoggedFoods([]);
        return;
      }
      
      const today = getTodayDateString();
      console.log('Loading logged foods from Firebase for date:', today);
      
      const result = await firebaseService.foodService.getUserLoggedFoods(user.uid, today);
      
      if (result.success && result.data) {
        console.log('Today foods from Firebase:', result.data);
        // Simply use the data as-is - let the component handle image display
        setLoggedFoods(result.data);
        
        // Update widget with today's macro data
        const todayMacros = WidgetDataService.calculateTodayMacros(result.data);
        const goals = {
          calories: userGoals?.calorieGoal || 2500,
          protein: userGoals?.proteinGoal || 150,
          carbs: userGoals?.carbsGoal || 300,
          fat: userGoals?.fatGoal || 80
        };
        await WidgetDataService.updateMacroData(todayMacros, goals);
        
        // Reset swipe states when foods are loaded
        setSwipedItemId(null);
        setSwipeTranslateX({});
      } else {
        console.log('No saved foods found in Firebase');
        setLoggedFoods([]);
        
        // Update widget with zero macros
        await WidgetDataService.updateMacroData(
          { calories: 0, protein: 0, carbs: 0, fat: 0 },
          {
            calories: userGoals?.calorieGoal || 2500,
            protein: userGoals?.proteinGoal || 150,
            carbs: userGoals?.carbsGoal || 300,
            fat: userGoals?.fatGoal || 80
          }
        );
        
        // Reset swipe states when no foods
        setSwipedItemId(null);
        setSwipeTranslateX({});
      }
    } catch (error) {
      console.error('Error loading logged foods:', error);
      setLoggedFoods([]);
    }
  };





  const loadFoodsForDate = async (dateString) => {
    try {
      if (!user?.uid) {
        console.log('⚠️ No user UID available for foods for date:', dateString);
        setSelectedDateFoods([]);
        return;
      }
      
      console.log('🔄 Loading foods for date:', dateString, 'User:', user.uid);
      const result = await firebaseService.foodService.getUserLoggedFoods(user.uid, dateString);
      
      if (result.success) {
        if (result.data && result.data.length > 0) {
          // Sort by timestamp (newest first)
          const sortedFoods = result.data.sort((a, b) => {
            const aTime = new Date(a.timestamp || a.createdAt?.seconds * 1000 || 0);
            const bTime = new Date(b.timestamp || b.createdAt?.seconds * 1000 || 0);
            return bTime - aTime;
          });
          setSelectedDateFoods(sortedFoods);
          console.log('✅ Loaded', sortedFoods.length, 'foods for date:', dateString);
          
          // If this is today's date, also update widget data
          const today = getTodayDateString();
          if (dateString === today) {
            setLoggedFoods(sortedFoods);
            const todayMacros = WidgetDataService.calculateTodayMacros(sortedFoods);
            const goals = {
              calories: userGoals?.calorieGoal || 2500,
              protein: userGoals?.proteinGoal || 150,
              carbs: userGoals?.carbsGoal || 300,
              fat: userGoals?.fatGoal || 80
            };
            await WidgetDataService.updateMacroData(todayMacros, goals);
          }
        } else {
          setSelectedDateFoods([]);
          console.log('ℹ️ No foods found for date in Firebase:', dateString);
          
          // If this is today's date, update widget with zero macros
          const today = getTodayDateString();
          if (dateString === today) {
            setLoggedFoods([]);
            await WidgetDataService.updateMacroData(
              { calories: 0, protein: 0, carbs: 0, fat: 0 },
              {
                calories: userGoals?.calorieGoal || 2500,
                protein: userGoals?.proteinGoal || 150,
                carbs: userGoals?.carbsGoal || 300,
                fat: userGoals?.fatGoal || 80
              }
            );
          }
        }
      } else {
        setSelectedDateFoods([]);
        console.error('❌ Error loading foods:', result.error);
      }
    } catch (error) {
      console.error('❌ Error loading foods for date:', error);
      setSelectedDateFoods([]);
    }
  };

  const saveWeightData = async (newWeight) => {
    try {
      const weightNum = parseFloat(newWeight);
      setCurrentWeight(weightNum);
      
      // Add to history
      const newEntry = {
        weight: weightNum,
        date: new Date().toISOString(),
        timestamp: Date.now()
      };
      
      const updatedHistory = [...weightHistory, newEntry].slice(-30); // Keep last 30 entries
      setWeightHistory(updatedHistory);
      
      // Save weight to Firebase
      const result = await firebaseService.userService.updateUserWeight(user.uid, newWeight, updatedHistory);
      
      if (!result.success) {
        throw new Error(result.error || 'Failed to save weight to Firebase');
      }
      
      console.log('📱 Weight saved to Firebase:', newWeight);
    } catch (error) {
      console.error('Error saving weight data:', error);
    }
  };

  const handleOptionPress = (option) => {
    setShowModal(false);
    // Handle different options here
    if (option === 'scan') {
      navigation.navigate('FoodCamera');
    } else if (option === 'saved') {
      navigation.navigate('SavedFoods');
    } else if (option === 'database') {
      navigation.navigate('FoodDatabase');
    } else if (option === 'exercise') {
      // Pass the selected date to ManualLog
      navigation.navigate('ManualLog', { selectedDate });
    }
    console.log('Selected option:', option);
  };

  const handleFoodPress = (food) => {
    setSelectedFood(food);
    setShowFoodDetail(true);
  };

  const handleCloseFoodDetail = () => {
    setShowFoodDetail(false);
    setSelectedFood(null);
  };

  const handleShareFood = (food) => {
    console.log('HomeScreen - Sharing food:', food.name);
    setShowFoodDetail(false);
    navigation.navigate('FoodPost', { foodData: food });
  };

  const handleEditFood = (food) => {
    setShowFoodDetail(false);
    setEditingFood(food);
    setShowEditFood(true);
  };

  const handleDeleteFood = async (foodId) => {
    try {
      if (!user?.uid) {
        Alert.alert('Error', 'User not authenticated');
        return;
      }
      
      // Handle both food object and foodId string
      const id = typeof foodId === 'string' ? foodId : (foodId?.id || foodId);
      
      if (!id) {
        console.error('❌ No food ID provided for deletion');
        Alert.alert('Error', 'Invalid food ID');
        return;
      }
      
      console.log('🗑️ Deleting logged food:', id);
      
      // Close the popup immediately
      setShowFoodDetail(false);
      setSelectedFood(null);
      
      // Remove from selectedDateFoods immediately for instant UI feedback
      setSelectedDateFoods(prev => prev.filter(f => f.id !== id));
      setLoggedFoods(prev => prev.filter(f => f.id !== id));
      
      // Clean up swipe state
      setSwipeTranslateX(prev => {
        const newState = { ...prev };
        delete newState[id];
        return newState;
      });
      setSwipedItemId(null);
      
      // Delete from Firebase
      const result = await firebaseService.foodService.deleteLoggedFood(id);
      
      if (result.success) {
        console.log('✅ Food deleted successfully from Firebase');
        // Reload foods for the selected date from Firebase to ensure consistency
        // This will also update widget data if it's today's date
        await loadFoodsForDate(selectedDate);
      } else {
        // If deletion failed, reload to restore the food
        console.error('❌ Failed to delete food from Firebase');
        await loadFoodsForDate(selectedDate);
        Alert.alert('Error', 'Failed to delete food. Please try again.');
      }
    } catch (error) {
      console.error('❌ Error deleting food:', error);
      // Reload to restore state in case of error
      await loadFoodsForDate(selectedDate);
      Alert.alert('Error', 'Failed to delete food. Please try again.');
    }
  };

  const handleCloseEditFood = () => {
    setShowEditFood(false);
    setEditingFood(null);
  };

  const handleSaveEditFood = async (updatedFood) => {
    try {
      if (!user?.uid) {
        Alert.alert('Error', 'User not authenticated');
        return;
      }
      
      console.log('🍎 HomeScreen - Received updated food:', updatedFood);
      console.log('🍎 HomeScreen - Ingredients:', updatedFood.ingredients);
      
      // Update food in Firebase
      const result = await firebaseService.foodService.updateLoggedFood(updatedFood.id, updatedFood);
      
      if (result.success) {
        console.log('🍎 HomeScreen - Updated food in Firebase');
        
        // Update state
        setLoggedFoods(prev => prev.map(f => f.id === updatedFood.id ? updatedFood : f));
        setSelectedDateFoods(prev => prev.map(f => f.id === updatedFood.id ? updatedFood : f));
        
        // Update widget data if this is today's date
        const today = getTodayDateString();
        if (selectedDate === today) {
          const updatedFoods = loggedFoods.map(f => f.id === updatedFood.id ? updatedFood : f);
          const todayMacros = WidgetDataService.calculateTodayMacros(updatedFoods);
          const goals = {
            calories: userGoals?.calorieGoal || 2500,
            protein: userGoals?.proteinGoal || 150,
            carbs: userGoals?.carbsGoal || 300,
            fat: userGoals?.fatGoal || 80
          };
          await WidgetDataService.updateMacroData(todayMacros, goals);
        }
        
        console.log('🍎 HomeScreen - Updated state with edited food');
      } else {
        throw new Error(result.error || 'Failed to update food in Firebase');
      }
    } catch (error) {
      console.error('Error saving food:', error);
      Alert.alert('Error', 'Failed to save food changes');
    }
  };

  const createSwipePanResponder = (foodId) => {
    return PanResponder.create({
      onMoveShouldSetPanResponder: (evt, gestureState) => {
        return Math.abs(gestureState.dx) > 10 && Math.abs(gestureState.dy) < 100;
      },
      onPanResponderGrant: () => {
        setSwipedItemId(foodId);
      },
      onPanResponderMove: (evt, gestureState) => {
        if (gestureState.dx < 0) {
          // Smooth movement with slight resistance
          const resistance = 0.7;
          const maxSwipe = -120;
          const value = Math.max(gestureState.dx * resistance, maxSwipe);
          
          // Update state for rendering
          setSwipeTranslateX(prev => ({
            ...prev,
            [foodId]: value
          }));
        }
      },
      onPanResponderRelease: (evt, gestureState) => {
        const currentTranslateX = swipeTranslateX[foodId] || 0;
        
        if (currentTranslateX < -60) {
          // Swipe left threshold reached - show delete
          setSwipeTranslateX(prev => ({
            ...prev,
            [foodId]: -100
          }));
        } else {
          // Snap back to original position
          setSwipeTranslateX(prev => ({
            ...prev,
            [foodId]: 0
          }));
          setSwipedItemId(null);
        }
      },
    });
  };

  React.useEffect(() => {
    if (showModal) {
      Animated.timing(modalSlideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(modalSlideAnim, {
        toValue: 200,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [showModal]);

  // Animate pagination dots
  React.useEffect(() => {
    paginationAnims.forEach((anim, index) => {
      Animated.spring(anim, {
        toValue: currentWidget === index ? 1 : 0.3,
        tension: 100,
        friction: 7,
        useNativeDriver: true,
      }).start();
    });
  }, [currentWidget]);

  // Auto-scroll achievements
  React.useEffect(() => {
    if (userGoals && achievementScrollRef.current) {
      achievementScrollInterval.current = setInterval(() => {
        setCurrentAchievementIndex((prevIndex) => {
          const nextIndex = (prevIndex + 1) % 3;
          if (achievementScrollRef.current) {
            achievementScrollRef.current.scrollTo({
              x: nextIndex * 180,
              animated: true,
            });
          }
          return nextIndex;
        });
      }, 3000); // Change every 3 seconds

      return () => {
        if (achievementScrollInterval.current) {
          clearInterval(achievementScrollInterval.current);
        }
      };
    }
  }, [userGoals]);

  return (
    <>
      <Animated.View 
        style={[
          styles.container,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* PLATES Title */}
          <View style={styles.platesTitleContainer}>
            <Text style={styles.headerTitle}>PLATES</Text>
          </View>

          {/* Grocery Finder Section */}
          <View style={styles.groceryFinderSection}>
            <TouchableOpacity 
              style={styles.groceryFinderPill}
              onPress={() => navigation.navigate('GroceryFinder')}
              activeOpacity={0.8}
            >
              <Image 
                source={groceryImage} 
                style={styles.groceryFinderBackground}
                resizeMode="cover"
              />
              <BlurView intensity={20} style={styles.groceryFinderBlur}>
                <Text style={styles.groceryFinderText}>Grocery Finder</Text>
              </BlurView>
            </TouchableOpacity>
          </View>

          {/* Header Content */}
          <View style={styles.headerContent}>
            <View style={styles.headerButtonsRow}>
              <View style={styles.rightButtonsContainer}>
                <AnimatedButton 
                  style={styles.goalsButton}
                  onPress={() => navigation.navigate('GoalsSetting')}
                >
                  <Text style={styles.goalsButtonText}>Edit Goals</Text>
                </AnimatedButton>
                <AnimatedButton 
                  style={styles.customMacroButton}
                  onPress={handleOpenCustomMacroModal}
                >
                  <Text style={styles.customMacroButtonText}>Custom Macro</Text>
                </AnimatedButton>
              </View>
            </View>
          </View>


          {/* Current Week Only - No Scrolling */}
          <View style={styles.weekContainer}>
            <View style={styles.daysContainer}>
              {dayNames.map((day, index) => {
                const isCurrent = isCurrentDay(index);
                // Show as selected if the date for this day matches the selectedDate
                const isSelected = isDateSelected(index, 0); // Always use offset 0 for current week
                // Check if future first - future days should never have past day styling
                const isFuture = isFutureDay(index);
                
                // Get the date for this day to check summary
                const today = new Date();
                const currentDay = today.getDay();
                const jsDayIndex = index === 6 ? 0 : index + 1;
                const dayDate = new Date(today);
                const daysDiff = jsDayIndex - currentDay;
                dayDate.setDate(today.getDate() + daysDiff);
                const dateString = toLocalDateString(dayDate);
                const isToday = dateString === toLocalDateString(today);
                
                // Get summary for this date
                const summary = dailySummaries[dateString];
                
                // Determine state based on summary
                // For today: ALWAYS check live from loggedFoods (regardless of which date is selected)
                // For past: check from dailySummaries
                let hasFood, goalsCompleted;
                
                if (isToday) {
                  // For today: always show actual state from summary (updated by Firebase on food log)
                  // This ensures today's ring is correct even when viewing other dates
                  hasFood = summary?.hasFood || false;
                  goalsCompleted = summary?.goalsCompleted || false;
                  
                  // If viewing today AND summary exists, use selectedDateFoods for more accurate live state
                  if (selectedDate === dateString) {
                    const liveHasFood = selectedDateFoods && selectedDateFoods.length > 0;
                    const liveGoalsCompleted = liveHasFood && areGoalsCompletedToday();
                    
                    // Use live data if available, otherwise fallback to summary
                    hasFood = liveHasFood || hasFood;
                    goalsCompleted = liveHasFood ? liveGoalsCompleted : goalsCompleted;
                  }
                } else {
                  // Past day - use summary
                  hasFood = summary?.hasFood || false;
                  goalsCompleted = summary?.goalsCompleted || false;
                }
                
                // Ring states:
                // - Dashed (default/missed) → !hasFood
                // - Red (incomplete) → hasFood && !goalsCompleted
                // - Green (completed) → hasFood && goalsCompleted
                const hasGoals = !isFuture && hasFood && goalsCompleted;
                const hasFoodLogged = !isFuture && hasFood;
                const isIncomplete = !isFuture && hasFood && !goalsCompleted;
                const isMissed = !isFuture && !hasFood;
                
                // Debug logging for ring states
                if (index === 0 || isToday) {
                  console.log(`🔍 Day ${day} (${dateString}): hasFood=${hasFood}, goalsCompleted=${goalsCompleted}, ring=${hasGoals ? 'GREEN' : isIncomplete ? 'RED' : 'DASHED'}`);
                }
                
                return (
                  <TouchableOpacity
                    key={`day-${index}`}
                    style={[
                      styles.dayButton,
                      // FUTURE DAYS: No pill background
                      // PAST/PRESENT DAYS: Apply pill backgrounds only if not future
                      !isFuture && isSelected ? styles.dayButtonSelectedPill : null,
                      !isFuture && isCurrent && !isSelected ? styles.dayButtonCurrentPill : null,
                    ].filter(Boolean)}
                    onPress={() => {
                      setSelectedDay(index);
                      const selectedDateString = getDateFromDayIndex(index, 0); // Always use offset 0
                      setSelectedDate(selectedDateString);
                      loadFoodsForDate(selectedDateString);
                    }}
                  >
                    <Text style={[
                      styles.dayName,
                      // FUTURE DAYS: Apply future text styling (highest priority)
                      isFuture ? styles.dayNameFuture : null,
                      // PAST/PRESENT DAYS: Text color based on ring state ONLY
                      // Selection should NOT affect text color
                      !isFuture && hasGoals ? styles.dayNameGoalsCompleted : null,
                      !isFuture && isIncomplete ? styles.dayNameFoodLogged : null,
                    ].filter(Boolean)}>
                      {day}
                    </Text>
                    <View style={[
                      styles.dayDateCircle,
                      // FUTURE DAYS: Apply future styling first (must override base dashed border)
                      isFuture ? styles.dayDateCircleFuture : null,
                      // PAST/PRESENT DAYS: Ring logic ONLY based on food and goals
                      // Priority: Green (goals met) > Red (incomplete) > Dashed (no food)
                      // Selection/Current state should NOT affect ring color
                      !isFuture && hasGoals ? styles.dayDateCircleGoalsCompleted : null,
                      !isFuture && isIncomplete ? styles.dayDateCircleFoodLogged : null,
                      // Default dashed for no food (no additional style needed, base is dashed)
                    ].filter(Boolean)}>
                      <Text style={[
                        styles.dayDate,
                        // FUTURE DAYS: Apply future text styling first (highest priority)
                        isFuture ? styles.dayDateFuture : null,
                        // PAST/PRESENT DAYS: Text color based on ring state ONLY
                        // Selection should NOT affect text color
                        !isFuture && hasGoals ? styles.dayDateGoalsCompleted : null,
                        !isFuture && isIncomplete ? styles.dayDateFoodLogged : null,
                      ].filter(Boolean)}>
                        {weekDates[index]}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Goal Information Card */}
          {userGoals && (() => {
            const achievements = [
              {
                label: 'Current Weight',
                value: `${currentWeight ? currentWeight.toFixed(1) : userGoals.weight} lbs`,
                icon: 'scale'
              },
              {
                label: 'Goal Weight',
                value: `${userGoals.goalWeight} lbs`,
                icon: 'flag'
              },
              {
                label: userGoals.goal === 'cut' ? 'To Lose' :
                       userGoals.goal === 'bulk' ? 'To Gain' :
                       userGoals.goal === 'reconstruct' ? 'Recompose' : 'Maintain',
                value: userGoals.goal === 'maintain' ? '0 lbs' : 
                       `${Math.abs(userGoals.goalWeight - (currentWeight || userGoals.weight)).toFixed(1)} lbs`,
                icon: userGoals.goal === 'cut' ? 'trending-down' :
                    userGoals.goal === 'bulk' ? 'trending-up' :
                    userGoals.goal === 'reconstruct' ? 'sync' : 'target'
                  } 
            ];

            const goalIcon = userGoals.goal === 'cut' ? 'trending-down' :
                            userGoals.goal === 'bulk' ? 'trending-up' :
                            userGoals.goal === 'reconstruct' ? 'sync' : 'target';
            
            const goalIconColor = userGoals.goal === 'cut' ? '#EF4444' :
                    userGoals.goal === 'bulk' ? '#10B981' :
                                 userGoals.goal === 'reconstruct' ? '#8B5CF6' : '#6B7280';

            return (
              <View style={styles.cutInfoCard}>
                <View style={styles.achievementPillWrapper}>
                  {achievements.map((achievement, index) => (
                    <View key={index} style={styles.achievementItemContainer}>
                      <View style={styles.achievementItem}>
                        <View style={styles.achievementTextContainer}>
                          <Text style={styles.achievementLabel}>{achievement.label}</Text>
                          <Text style={styles.achievementValue}>{achievement.value}</Text>
                        </View>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            );
          })()}

          {/* Scrollable Widgets */}
          <View style={styles.widgetsContainer}>
            <ScrollView
              ref={scrollViewRef}
              horizontal
              pagingEnabled={false}
              snapToInterval={WIDGET_WIDTH + 40}
              snapToAlignment="center"
              decelerationRate="fast"
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(event) => {
                const widgetWithSpacing = WIDGET_WIDTH + 40; // Account for spacing between widgets
                const index = Math.round(event.nativeEvent.contentOffset.x / widgetWithSpacing);
                setCurrentWidget(index);
              }}
              style={styles.widgetsScrollView}
              contentContainerStyle={styles.widgetsScrollContent}
            >
              {/* Slide 1: Calories Widget */}
              <View style={styles.widgetWrapper}>
                <CaloriesWidget userGoals={userGoals} loggedFoods={selectedDateFoods} />
              </View>
              
              {/* Slide 2: Micronutrients Widget */}
              <View style={[styles.widgetWrapper, styles.micronutrientsWidgetWrapper]}>
                <MicronutrientsWidget loggedFoods={selectedDateFoods} userGoals={userGoals} />
              </View>

              {/* Slide 3: Steps Widget on Top, Water Widget Below */}
              <View style={styles.dualWidgetWrapper}>
                <View style={styles.topWidgetWrapper}>
                  <StepsWidget 
                    steps={steps}
                    distance={distance}
                    goal={stepsGoal}
                    isLoading={stepsLoading}
                    isAuthorized={healthAuthorized}
                    onRequestAccess={requestHealthAccess}
                    onRefresh={refreshHealthAuth}
                    onGoalChange={handleStepsGoalChange}
                  />
                </View>
                <View style={styles.bottomWidgetWrapper}>
                  <WaterWidget 
                    waterGlasses={waterGlasses}
                    setWaterGlasses={setWaterGlasses}
                    servingSize={waterServingSize}
                    setServingSize={setWaterServingSize}
                    onGlassesChange={handleWaterGlassesChange}
                    onServingSizeChange={handleWaterServingSizeChange}
                  />
                </View>
              </View>
            </ScrollView>
            
            {/* Pagination Dots */}
            <View style={styles.paginationDots}>
              {[0, 1, 2].map((index) => (
                <Animated.View
                  key={index}
                  style={[
                    styles.paginationDot,
                    {
                      transform: [
                        { scale: paginationAnims[index] },
                      ],
                      opacity: paginationAnims[index],
                      backgroundColor: currentWidget === index ? '#007AFF' : '#D1D5DB',
                    }
                  ]}
                />
              ))}
            </View>
          </View>

          {/* Food Logged Section */}
          <TouchableOpacity 
            style={styles.foodLoggedSection}
            activeOpacity={1}
            onPress={() => {
              // Reset any active swipes when tapping the section
              setSwipedItemId(null);
              setSwipeTranslateX({});
            }}
          >
            <View style={styles.foodLoggedHeader}>
              <Text style={styles.sectionTitle}>
                Food Logged
              </Text>
              {/* Only show add button when viewing today */}
              {selectedDate === toLocalDateString(new Date()) && (
                <AnimatedButton 
                  style={styles.addFoodButton}
                  onPress={() => setShowModal(true)}
                >
                  <Ionicons name="add" size={24} color="#FFFFFF" />
                </AnimatedButton>
              )}
            </View>
            <View style={styles.foodItemsContainer}>
                {selectedDateFoods.length > 0 ? (
                  selectedDateFoods.map((food, index) => {
                    const panResponder = createSwipePanResponder(food.id);
                    const translateX = swipeTranslateX[food.id] || 0;
                    
                    return (
                      <AnimatedFoodItem 
                        key={food.id} 
                        index={index}
                        style={styles.foodItemWrapper}
                      >
                        <Animated.View
                          {...panResponder.panHandlers}
                          style={[
                            styles.foodItemCompact,
                            { transform: [{ translateX }] }
                          ]}
                        >
                          <AnimatedButton
                            style={styles.foodItemContent}
                            onPress={() => handleFoodPress(food)}
                          >
                            <View style={styles.foodItemHeader}>
                              <FoodNameWithPlaceholder food={food} />
                              <View style={styles.timePill}>
                                <Text style={styles.timeText}>
                                  {new Date(food.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </Text>
                              </View>
                            </View>
                            <View style={styles.foodItemCaloriesRow}>
                              <Image source={calIcon} style={{ width: 16, height: 16 }} resizeMode="contain" />
                              {food.image && (!food.calories || food.calories === 0) ? (
                                <MacroPlaceholder width={80} style={{ marginLeft: 4 }} />
                              ) : (
                                <AnimatedNumber 
                                  value={food.calories || 0} 
                                  style={styles.foodItemCaloriesCompact}
                                  suffix=" calories"
                                />
                              )}
                            </View>
                            <View style={styles.foodItemMacrosCompact}>
                              <View style={styles.macroItemCompact}>
                                <Image source={proteinIcon} style={{ width: 14, height: 14 }} resizeMode="contain" />
                                {food.image && (!food.protein || food.protein === 0) ? (
                                  <MacroPlaceholder width={30} />
                                ) : (
                                  <AnimatedNumber 
                                    value={food.protein || 0} 
                                    style={styles.macroValueCompact}
                                    suffix="g"
                                  />
                                )}
                              </View>
                              <View style={styles.macroItemCompact}>
                                <Image source={carbsIcon} style={{ width: 14, height: 14 }} resizeMode="contain" />
                                {food.image && (!food.carbs || food.carbs === 0) ? (
                                  <MacroPlaceholder width={30} />
                                ) : (
                                  <AnimatedNumber 
                                    value={food.carbs || 0} 
                                    style={styles.macroValueCompact}
                                    suffix="g"
                                  />
                                )}
                              </View>
                              <View style={styles.macroItemCompact}>
                                <Ionicons name="water" size={14} color="#87CEEB" />
                                {food.image && (!food.fat || food.fat === 0) ? (
                                  <MacroPlaceholder width={30} />
                                ) : (
                                  <AnimatedNumber 
                                    value={food.fat || 0} 
                                    style={styles.macroValueCompact}
                                    suffix="g"
                                  />
                                )}
                              </View>
                            </View>
                            {/* Analysis Status Text */}
                            {food.image && (!food.name || food.name === '' || food.calories === 0) && (
                              <View style={styles.analysisStatusContainer}>
                                <AnalysisStatusText food={food} />
                              </View>
                            )}
                          </AnimatedButton>
                          <View style={styles.foodItemImageContainerCompact}>
                              <FoodImageWithScanning food={food} />
                          </View>
                        </Animated.View>
                        
                        {/* Delete Background - Show when swiped */}
                        {swipedItemId === food.id && Math.abs(swipeTranslateX[food.id] || 0) > 50 && (
                          <View style={styles.deleteBackground}>
                            <Ionicons name="trash" size={24} color="#FFFFFF" />
                          </View>
                        )}
                        
                        {/* Delete Button - Show when swiped */}
                        {swipedItemId === food.id && Math.abs(swipeTranslateX[food.id] || 0) > 50 && (
                          <View style={styles.deleteButtonContainer}>
                            <TouchableOpacity
                              style={styles.deleteButton}
                              onPress={() => {
                                Alert.alert(
                                  'Delete Food',
                                  `Are you sure you want to delete "${food.name}"?`,
                                  [
                                    { text: 'Cancel', style: 'cancel' },
                                    { 
                                      text: 'Delete', 
                                      style: 'destructive',
                                      onPress: () => handleDeleteFood(food.id)
                                    }
                                  ]
                                );
                                // Reset swipe state
                                setSwipeTranslateX(prev => ({
                                  ...prev,
                                  [food.id]: 0
                                }));
                                setSwipedItemId(null);
                              }}
                            >
                              <Ionicons name="trash" size={20} color="#FFFFFF" />
                            </TouchableOpacity>
                          </View>
                        )}
                      </AnimatedFoodItem>
                    );
                  })
                ) : (
                  <View style={styles.emptyFoodContainer}>
                    <View style={styles.emptyFoodCard}>
                      <Text style={styles.emptyFoodText}>Log a food today</Text>
                  </View>
                </View>
              )}
            </View>
          </TouchableOpacity>
        </ScrollView>
      </Animated.View>

      {/* Options Modal */}
      <Modal
        visible={showModal}
        transparent={true}
        animationType="none"
        onRequestClose={() => setShowModal(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowModal(false)}
        >
          <Animated.View style={[styles.floatingOptionsContainer, { transform: [{ translateY: modalSlideAnim }] }]}>
            <TouchableOpacity
              style={styles.floatingBox}
              onPress={() => handleOptionPress('exercise')}
            >
              <Ionicons name="create-outline" size={32} color="#8E8E93" />
              <Text style={styles.floatingBoxText}>Manual log</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.floatingBox}
              onPress={() => handleOptionPress('saved')}
            >
              <Ionicons name="bookmark" size={32} color="#8E8E93" />
              <Text style={styles.floatingBoxText}>Saved foods</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.floatingBox}
              onPress={() => handleOptionPress('database')}
            >
              <Ionicons name="search" size={32} color="#8E8E93" />
              <Text style={styles.floatingBoxText}>Food Database</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.floatingBox}
              onPress={() => handleOptionPress('scan')}
            >
              <Ionicons name="scan" size={32} color="#8E8E93" />
              <Text style={styles.floatingBoxText}>Scan Food</Text>
            </TouchableOpacity>
          </Animated.View>
        </TouchableOpacity>
      </Modal>
      
      {/* Food Detail Popup */}
      <FoodDetailPopup
        visible={showFoodDetail}
        food={selectedFood}
        onClose={handleCloseFoodDetail}
        onEdit={handleEditFood}
        onDelete={(food) => {
          // Use the Firebase document ID (should be the 'id' field from the food object)
          const foodId = food?.id;
          console.log('🗑️ onDelete called with food:', food);
          console.log('🗑️ Food ID to delete:', foodId);
          if (foodId) {
            handleDeleteFood(foodId);
          } else {
            console.error('❌ No food ID found in food object');
            Alert.alert('Error', 'Cannot delete: Food ID not found');
          }
        }}
        onShare={handleShareFood}
        isLogged={true}
      />

      {/* Edit Food Popup */}
      <EditFoodPopup
        visible={showEditFood}
        foodItem={editingFood}
        onClose={handleCloseEditFood}
        onSave={handleSaveEditFood}
      />

      {/* Custom Macro Modal */}
      <Modal
        visible={showCustomMacroModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowCustomMacroModal(false)}
      >
        <TouchableOpacity
          style={styles.customMacroModalOverlay}
          activeOpacity={1}
          onPress={() => setShowCustomMacroModal(false)}
        >
          <TouchableOpacity activeOpacity={1} onPress={(e) => e.stopPropagation()}>
            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
              <View style={styles.customMacroModalContent}>
              <Text style={styles.customMacroModalTitle}>Set Custom Goals</Text>
              <Text style={styles.customMacroModalSubtitle}>Customize your daily nutrition targets</Text>
              
              {/* Calories Section */}
              <View style={styles.caloriesSection}>
                <View style={styles.caloriesInputCard}>
                  <Image source={calIcon} style={styles.caloriesIcon} />
                  <View style={styles.caloriesInputContainer}>
                    <Text style={styles.caloriesInputLabel}>Daily Calories</Text>
                    <TextInput
                      style={styles.caloriesInput}
                      placeholder="2000"
                      placeholderTextColor="#9CA3AF"
                      keyboardType="numeric"
                      value={customMacros.calories}
                      onChangeText={(text) => setCustomMacros(prev => ({ ...prev, calories: text }))}
                    />
                  </View>
                  <Text style={styles.caloriesInputUnit}>kcal</Text>
                </View>
              </View>
              
              {/* Macronutrients Section */}
              <View style={styles.macroSection}>
                <Text style={styles.macroSectionTitle}>Macronutrients</Text>
                <View style={styles.macroGrid}>
                  <View style={styles.macroInputCard}>
                    <Image source={proteinIcon} style={styles.macroImage} />
                    <Text style={styles.macroInputLabel}>Protein</Text>
                    <TextInput
                      style={styles.macroInput}
                      placeholder="0"
                      placeholderTextColor="#9CA3AF"
                      keyboardType="numeric"
                      value={customMacros.protein}
                      onChangeText={(text) => setCustomMacros(prev => ({ ...prev, protein: text }))}
                    />
                    <Text style={styles.macroInputUnit}>grams</Text>
                  </View>

                  <View style={styles.macroInputCard}>
                    <Image source={carbsIcon} style={styles.macroImage} />
                    <Text style={styles.macroInputLabel}>Carbs</Text>
                    <TextInput
                      style={styles.macroInput}
                      placeholder="0"
                      placeholderTextColor="#9CA3AF"
                      keyboardType="numeric"
                      value={customMacros.carbs}
                      onChangeText={(text) => setCustomMacros(prev => ({ ...prev, carbs: text }))}
                    />
                    <Text style={styles.macroInputUnit}>grams</Text>
                  </View>

                  <View style={styles.macroInputCard}>
                    <Ionicons name="water" size={36} color="#2196F3" style={styles.macroIcon} />
                    <Text style={styles.macroInputLabel}>Fats</Text>
                    <TextInput
                      style={styles.macroInput}
                      placeholder="0"
                      placeholderTextColor="#9CA3AF"
                      keyboardType="numeric"
                      value={customMacros.fats}
                      onChangeText={(text) => setCustomMacros(prev => ({ ...prev, fats: text }))}
                    />
                    <Text style={styles.macroInputUnit}>grams</Text>
                  </View>
                </View>
              </View>

              {/* Micronutrients Section */}
              <View style={styles.macroSection}>
                <Text style={styles.macroSectionTitle}>Micronutrients (Optional)</Text>
                <View style={styles.macroGrid}>
                  <View style={styles.macroInputCard}>
                    <Image source={fiberIcon} style={styles.macroImage} />
                    <Text style={styles.macroInputLabel}>Fiber</Text>
                    <TextInput
                      style={styles.macroInput}
                      placeholder="0"
                      placeholderTextColor="#9CA3AF"
                      keyboardType="numeric"
                      value={customMacros.fiber}
                      onChangeText={(text) => setCustomMacros(prev => ({ ...prev, fiber: text }))}
                    />
                    <Text style={styles.macroInputUnit}>grams</Text>
                  </View>

                  <View style={styles.macroInputCard}>
                    <Image source={sugarIcon} style={styles.macroImage} />
                    <Text style={styles.macroInputLabel}>Sugar</Text>
                    <TextInput
                      style={styles.macroInput}
                      placeholder="0"
                      placeholderTextColor="#9CA3AF"
                      keyboardType="numeric"
                      value={customMacros.sugar}
                      onChangeText={(text) => setCustomMacros(prev => ({ ...prev, sugar: text }))}
                    />
                    <Text style={styles.macroInputUnit}>grams</Text>
                  </View>

                  <View style={styles.macroInputCard}>
                    <Image source={sodiumIcon} style={styles.macroImage} />
                    <Text style={styles.macroInputLabel}>Sodium</Text>
                    <TextInput
                      style={styles.macroInput}
                      placeholder="0"
                      placeholderTextColor="#9CA3AF"
                      keyboardType="numeric"
                      value={customMacros.sodium}
                      onChangeText={(text) => setCustomMacros(prev => ({ ...prev, sodium: text }))}
                    />
                    <Text style={styles.macroInputUnit}>mg</Text>
                  </View>
                </View>
              </View>
              
              <View style={styles.customMacroModalButtons}>
                <TouchableOpacity
                  style={styles.customMacroModalCancel}
                  onPress={() => {
                    setShowCustomMacroModal(false);
                    setCustomMacros({ calories: '', protein: '', carbs: '', fats: '', fiber: '', sugar: '', sodium: '' });
                  }}
                >
                  <Text style={styles.customMacroModalCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.customMacroModalSave}
                  onPress={handleSaveCustomMacros}
                >
                  <Text style={styles.customMacroModalSaveText}>Save Goals</Text>
                </TouchableOpacity>
              </View>
              </View>
            </TouchableWithoutFeedback>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: dimensions.padding.md,
    paddingTop: RESPONSIVE.safeArea().paddingTop,
    paddingHorizontal: dimensions.padding.md,
    paddingBottom: 10,
    marginTop: 20,
  },
  platesTitleContainer: {
    paddingBottom: 10,
  },
  rightButtonsContainer: {
    flexDirection: 'row',
    gap: 8,
    marginLeft: 'auto',
  },
  groceryFinderSection: {
    marginBottom: RESPONSIVE.padding(20),
    paddingHorizontal: 0,
  },
  groceryFinderPill: {
    height: RESPONSIVE.height(120),
    borderRadius: RESPONSIVE.borderRadius(16),
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: RESPONSIVE.padding(2) },
    shadowOpacity: 0.4,
    shadowRadius: RESPONSIVE.padding(6),
    elevation: 4,
  },
  groceryFinderBackground: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  groceryFinderBlur: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: RESPONSIVE.borderRadius(16),
  },
  groceryFinderText: {
    fontSize: dimensions.fontSize.xl,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 10,
    marginBottom: 0,
    paddingHorizontal: dimensions.padding.md,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    width: '100%',
  },
  goalsButton: {
    paddingHorizontal: RESPONSIVE.padding(12),
    paddingVertical: RESPONSIVE.padding(8),
    borderRadius: RESPONSIVE.borderRadius(8),
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: RESPONSIVE.padding(2) },
    shadowOpacity: 0.1,
    shadowRadius: RESPONSIVE.padding(6),
    elevation: 3,
  },
  goalsButtonText: {
    fontSize: dimensions.fontSize.sm,
    fontWeight: '600',
    color: '#007AFF',
  },
  customMacroButton: {
    paddingHorizontal: RESPONSIVE.padding(12),
    paddingVertical: RESPONSIVE.padding(8),
    borderRadius: RESPONSIVE.borderRadius(8),
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: RESPONSIVE.padding(2) },
    shadowOpacity: 0.1,
    shadowRadius: RESPONSIVE.padding(6),
    elevation: 3,
  },
  customMacroButtonText: {
    fontSize: dimensions.fontSize.sm,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  customMacroModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  customMacroModalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    width: '85%',
    maxWidth: 400,
    maxHeight: '85%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  customMacroModalTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 6,
    textAlign: 'center',
  },
  customMacroModalSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 24,
    textAlign: 'center',
  },
  caloriesSection: {
    marginBottom: 20,
  },
  caloriesInputCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  caloriesIcon: {
    width: 40,
    height: 40,
    marginRight: 12,
    resizeMode: 'contain',
  },
  caloriesInputContainer: {
    flex: 1,
  },
  caloriesInputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 4,
  },
  caloriesInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 20,
    fontWeight: '600',
    color: '#1F2937',
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  caloriesInputUnit: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
    marginLeft: 12,
  },
  macroSection: {
    marginBottom: 20,
  },
  macroSectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 12,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  macroGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  macroInputCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 12,
    width: '31%',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  macroImage: {
    width: 36,
    height: 36,
    marginBottom: 8,
    resizeMode: 'contain',
  },
  macroIcon: {
    marginBottom: 8,
  },
  macroInputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 6,
    textAlign: 'center',
  },
  macroInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    textAlign: 'center',
    width: '100%',
    minWidth: 60,
  },
  macroInputUnit: {
    fontSize: 10,
    color: '#9CA3AF',
    marginTop: 4,
    textAlign: 'center',
  },
  customMacroModalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  customMacroModalCancel: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  customMacroModalCancelText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  customMacroModalSave: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#007AFF',
    alignItems: 'center',
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  customMacroModalSaveText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  logo: {
    width: RESPONSIVE.width(40),
    height: RESPONSIVE.width(40),
    marginRight: dimensions.padding.sm,
  },
  headerTitle: {
    fontSize: dimensions.fontSize.huge * 1.1,
    fontWeight: RESPONSIVE.fontWeight('700'),
    color: '#000000',
    letterSpacing: 4,
    lineHeight: RESPONSIVE.lineHeight(dimensions.fontSize.huge * 1.1),
  },
  greetingText: {
    fontSize: dimensions.fontSize.md,
    fontWeight: '500',
    color: '#8E8E93',
    marginBottom: dimensions.padding.xs,
    letterSpacing: -0.1,
  },
  monthContainer: {
    paddingLeft: RESPONSIVE.padding(10),
    paddingRight: dimensions.padding.md,
    marginBottom: dimensions.padding.sm,
  },
  monthName: {
    fontSize: dimensions.fontSize.xl,
    fontWeight: '600',
    color: '#8E8E93',
    textTransform: 'capitalize',
    letterSpacing: -0.2,
  },
  weekContainer: {
    marginBottom: dimensions.padding.sm,
  },
  daysContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: dimensions.padding.sm,
    marginBottom: 0,
  },
  dayButton: {
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 0,
    borderRadius: 22,
    minWidth: 44,
    minHeight: 60,
    marginHorizontal: 0,
    flex: 1,
    justifyContent: 'flex-start',
    borderWidth: 0,
    backgroundColor: 'transparent',
  },
  dayButtonSelected: {
    borderWidth: 2,
    borderColor: '#8E8E93',
    borderStyle: 'solid',
    backgroundColor: 'transparent',
  },
  dayButtonCurrentPill: {
    backgroundColor: 'rgba(242, 242, 247, 0.85)',
    borderRadius: 22,
    borderWidth: 0.5,
    borderColor: 'rgba(0, 0, 0, 0.1)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  dayButtonSelectedPill: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  dayButtonCurrentPill: {
    backgroundColor: '#F5F5F5', // Lighter grey for current day
    borderRadius: 22,
    borderWidth: 0,
  },
  dayButtonMissed: {
    borderWidth: 2,
    borderColor: '#8E8E93',
    borderStyle: 'dashed',
    backgroundColor: 'transparent',
  },
  dayButtonIncomplete: {
    borderWidth: 2,
    borderColor: '#FF3B30',
    borderStyle: 'solid',
    backgroundColor: 'transparent',
  },
  dayButtonFoodLogged: {
    borderWidth: 2,
    borderColor: '#FF3B30',
    borderStyle: 'solid',
    backgroundColor: 'transparent',
  },
  dayButtonGoalsCompleted: {
    borderWidth: 2,
    borderColor: '#34C759',
    borderStyle: 'solid',
    backgroundColor: 'transparent',
  },
  dayDateCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#8E8E93',
    borderStyle: 'dashed',
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  dayDateCircleCurrent: {
    borderColor: '#8E8E93',
    borderStyle: 'solid',
  },
  dayDateCircleSelected: {
    borderColor: '#8E8E93',
    borderStyle: 'solid',
  },
  dayDateCircleMissed: {
    borderColor: '#8E8E93',
    borderStyle: 'dashed',
  },
  dayDateCircleFoodLogged: {
    borderColor: '#FF3B30',
    borderStyle: 'solid',
  },
  dayDateCircleGoalsCompleted: {
    borderColor: '#34C759',
    borderStyle: 'solid',
  },
  dayDateCircleFuture: {
    backgroundColor: 'transparent',
    borderColor: '#E8E8ED', // Light grey outline - overrides base #8E8E93
    borderStyle: 'solid', // Override base style's dashed border - MUST be solid
    borderWidth: 2, // Same as base, but explicitly set
  },
  dayDate: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000000',
    letterSpacing: -0.1,
  },
  dayDateSelected: {
    color: '#000000',
  },
  dayName: {
    fontSize: 10,
    fontWeight: '500',
    color: '#8E8E93',
    letterSpacing: -0.1,
  },
  dayNameSelected: {
    color: '#000000',
  },
  dayDateGoalsCompleted: {
    color: '#000000',
  },
  dayNameGoalsCompleted: {
    color: '#34C759',
  },
  dayDateFoodLogged: {
    color: '#000000',
  },
  dayNameFoodLogged: {
    color: '#8E8E93',
  },
  dayDateFuture: {
    color: '#8E8E93',
  },
  dayNameFuture: {
    color: '#8E8E93',
  },
  widgetsContainer: {
    marginBottom: 0,
    marginTop: -60,
    overflow: 'hidden',
    borderRadius: 20,
  },
  widgetsScrollView: {
    height: 450,
    marginHorizontal: -20, // Extend beyond container to hide edges
    backgroundColor: 'transparent',
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  widgetsScrollContent: {
    paddingHorizontal: (Dimensions.get('window').width - WIDGET_WIDTH) / 2, // Center the widgets
    alignItems: 'center',
    justifyContent: 'center',
  },
  widgetWrapper: {
    width: WIDGET_WIDTH,
    paddingHorizontal: 20, // Add space between widgets
    marginRight: 20, // Additional spacing
  },
  micronutrientsWidgetWrapper: {
    marginLeft: 20, // Center the micronutrients widget
    marginTop: -29,
  },
  dualWidgetWrapper: {
    width: WIDGET_WIDTH,
    flexDirection: 'column',
    paddingHorizontal: 20,
    marginRight: 20,
    marginLeft: 20,
    marginTop: -40,
    gap: 12,
  },
  topWidgetWrapper: {
    width: '100%',
  },
  bottomWidgetWrapper: {
    width: '100%',
  },
  micronutrientsContainer: {
    gap: 15,
    paddingTop: 0,
  },
  micronutrientBar: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    gap: 6,
  },
  micronutrientBarHeader: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  micronutrientBarLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
    marginTop: 1,
  },
  micronutrientBarValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000000',
  },
  micronutrientProgressBar: {
    width: '100%',
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
    overflow: 'hidden',
  },
  micronutrientProgressFill: {
    height: '100%',
    borderRadius: 3,
  },
  waterWidgetCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 12,
    borderWidth: 0,
    minHeight: 70,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
  },
  goalText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginRight: 12,
    flexShrink: 0,
  },
  cutInfoCard: {
    backgroundColor: 'transparent',
    borderRadius: 20,
    padding: 12,
    paddingHorizontal: 16,
    marginHorizontal: 20,
    marginTop: -20,
    marginBottom: 20,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
  },
  achievementPillWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    width: '100%',
  },
  achievementItemContainer: {
    flex: 1,
    alignItems: 'center',
    maxWidth: 120,
  },
  achievementItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(242, 242, 247, 0.85)',
    borderRadius: 12,
    paddingVertical: 6,
    paddingHorizontal: 10,
    minWidth: 100,
    borderWidth: 0.5,
    borderColor: 'rgba(0, 0, 0, 0.1)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  achievementTextContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  achievementLabel: {
    fontSize: 10,
    fontWeight: '500',
    color: '#6B7280',
    marginBottom: 1,
    textAlign: 'center',
  },
  achievementValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1F2937',
    textAlign: 'center',
  },
  goalIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
    flexShrink: 0,
  },
  paginationDots: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: -70,
    marginBottom: 10,
    paddingVertical: 8,
  },
  paginationDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginHorizontal: 6,
  },
  widgetCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    borderWidth: 0,
    height: 180,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
  },
  widgetCardOffWhite: {
    backgroundColor: '#FAFAF8',
    borderRadius: 24,
    padding: 20,
    borderWidth: 0,
    height: 180,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
  },
  widgetTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 12,
  },
  // Light Theme Calories Widget Styles
  caloriesWidgetContainer: {
    marginBottom: 40,
    height: 320,
  },
  caloriesMainCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    marginTop: 20,
    marginBottom: 16,
    borderWidth: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
  },
  caloriesContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  caloriesRemainingNumber: {
    fontSize: 48,
    fontWeight: '700',
    color: '#000000',
    marginBottom: 8,
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  caloriesRemainingLabel: {
    fontSize: 15,
    color: '#8E8E93',
    fontWeight: '500',
    letterSpacing: -0.2,
    textAlign: 'center',
    marginBottom: 16,
  },
  caloriesProgressBarContainer: {
    width: '100%',
    marginTop: 8,
  },
  macrosRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  macroCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    borderWidth: 0,
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  macroAmount: {
    fontSize: 24,
    fontWeight: '700',
    color: '#000000',
    marginBottom: 6,
    letterSpacing: -0.3,
  },
  macroLabel: {
    fontSize: 13,
    color: '#8E8E93',
    marginBottom: 16,
    textAlign: 'center',
    fontWeight: '500',
    lineHeight: 20,
    letterSpacing: -0.1,
  },
  macroProgressBarContainer: {
    width: '100%',
    marginTop: 12,
  },
  foodLoggedSection: {
    backgroundColor: 'transparent',
    marginBottom: 80,
  },
  foodLoggedHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  addFoodButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#8E8E93',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  foodItemsContainer: {
    flexDirection: 'column',
    gap: 12,
    backgroundColor: 'transparent',
  },
  foodItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  foodItemLarge: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  foodItemWrapper: {
    position: 'relative',
    marginBottom: 8,
    overflow: 'hidden',
  },
  deleteBackground: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 100,
    backgroundColor: '#FF3B30',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
    shadowColor: '#FF3B30',
    shadowOffset: { width: -2, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  foodItemCompact: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  foodItemImageContainer: {
    width: 80,
    height: 80,
    borderRadius: 12,
    marginRight: 16,
    overflow: 'hidden',
  },
  foodItemImageContainerCompact: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginLeft: 12,
    overflow: 'hidden',
  },
  foodItemImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  foodItemImageCompact: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  foodImageWrapper: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  foodImageContainer: {
    width: '100%',
    height: '100%',
  },
  analyzingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  analyzingIndicatorBadge: {
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 12,
    padding: 6,
  },
  scanningOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  scanningLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: '#007AFF',
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
    elevation: 5,
  },
  circularProgressContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  circularProgressBackground: {
    // Styles applied inline
  },
  circularProgressMask: {
    // Styles applied inline
  },
  circularProgressHalfWrapper: {
    // Styles applied inline
  },
  circularProgressTextContainer: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    height: '100%',
  },
  circularProgressText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  analysisStatusContainer: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  analysisStatusText: {
    fontSize: 12,
    color: '#6B7280',
    fontStyle: 'italic',
  },
  scanningIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  scanningText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
    marginLeft: 6,
  },
  foodItemImagePlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  foodItemImagePlaceholderCompact: {
    width: '100%',
    height: '100%',
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  foodItemContent: {
    flex: 1,
  },
  foodItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  foodItemNameLarge: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    flex: 1,
    marginRight: 8,
  },
  foodItemNameCompact: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    flex: 1,
    marginRight: 8,
  },
  namePlaceholderGray: {
    height: 20,
    flex: 1,
    marginRight: 8,
    backgroundColor: '#D1D5DB',
    borderRadius: 4,
  },
  macroPlaceholder: {
    height: 16,
    backgroundColor: '#D1D5DB',
    borderRadius: 4,
  },
  typingCursor: {
    color: '#1F2937',
    fontWeight: '300',
  },
  foodItemCaloriesLarge: {
    fontSize: 20,
    fontWeight: '700',
    color: '#10B981',
  },
  foodItemCaloriesCompact: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
    marginLeft: 4,
  },
  foodItemCaloriesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  foodItemServing: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  foodItemMacros: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  foodItemMacrosCompact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  macroItem: {
    alignItems: 'center',
    flex: 1,
  },
  macroItemCompact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  macroValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
  },
  macroValueCompact: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  macroLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  extraText: {
    fontSize: 14,
    color: '#22C55E',
    fontWeight: '600',
  },
  extraTextLarge: {
    fontSize: 32,
    color: '#22C55E',
    fontWeight: '700',
  },
  foodItemBarcode: {
    fontSize: 12,
    color: '#9CA3AF',
    fontFamily: 'monospace',
  },
  foodItemArrow: {
    marginLeft: 12,
  },
  timePill: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  timeText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
  },
  foodItemLeft: {
    flex: 1,
  },
  foodItemName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  foodItemDetails: {
    fontSize: 14,
    color: '#6B7280',
  },
  foodItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  foodItemCalories: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#8E8E93',
    marginRight: 8,
  },
  editIcon: {
    marginLeft: 4,
  },
  emptyFoodContainer: {
    padding: 20,
    alignItems: 'center',
  },
  emptyFoodCard: {
    width: '100%',
    backgroundColor: '#F8F8F8',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E5EA',
    // Multiple shadow layers for depth effect
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  emptyFoodText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#8E8E93',
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  emptyFoodState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    paddingHorizontal: 40,
  },
  emptyFoodIconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 32,
  },
  emptyFoodTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#000000',
    marginBottom: 12,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  emptyFoodSubtitle: {
    fontSize: 18,
    color: '#8E8E93',
    marginBottom: 40,
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 20,
    letterSpacing: -0.1,
    fontWeight: '400',
  },
  emptyFoodAction: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  emptyFoodActionText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#007AFF',
    marginLeft: 8,
    letterSpacing: -0.1,
  },
  // Water Widget Styles
  waterContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  waterIconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  waterInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  waterLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
    marginBottom: 2,
  },
  waterAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000000',
  },
  waterGear: {
    padding: 4,
    marginRight: 8,
  },
  waterProgress: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
    borderWidth: 6,
    borderColor: '#BBDEFB',
    position: 'relative',
  },
  waterAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1976D2',
    marginTop: 8,
  },
  waterLabel: {
    fontSize: 9,
    color: '#6B7280',
    marginTop: 2,
    fontWeight: '600',
  },
  waterSubLabel: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 2,
  },
  waterGoal: {
    flex: 1,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  waterStats: {
    flexDirection: 'row',
    marginBottom: 6,
    gap: 10,
  },
  waterStatItem: {
    alignItems: 'center',
  },
  waterStatValue: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  waterStatLabel: {
    fontSize: 10,
    color: '#6B7280',
    marginTop: 2,
  },
  waterBar: {
    width: '100%',
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
    overflow: 'hidden',
  },
  waterBarFill: {
    height: '100%',
    backgroundColor: '#2196F3',
    borderRadius: 4,
  },
  waterButtons: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  waterButtonMinus: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#000000',
  },
  waterButtonPlus: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  waterButtonDisabled: {
    backgroundColor: '#F3F4F6',
    borderColor: '#E5E7EB',
  },
  // Water Settings Modal Styles
  waterSettingsModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  waterSettingsModalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    width: '85%',
    maxWidth: 400,
  },
  waterSettingsModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 8,
    textAlign: 'center',
  },
  waterSettingsModalSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 20,
    textAlign: 'center',
  },
  waterSettingsOptions: {
    gap: 8,
  },
  waterSettingsOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  waterSettingsOptionSelected: {
    backgroundColor: '#E3F2FD',
    borderColor: '#2196F3',
  },
  waterSettingsOptionText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1F2937',
  },
  waterSettingsOptionTextSelected: {
    color: '#2196F3',
    fontWeight: '600',
  },
  waterSettingsModalClose: {
    marginTop: 20,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  waterSettingsModalCloseText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  // Ounces Input Styles
  ouncesInputSection: {
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  ouncesLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
    textAlign: 'center',
  },
  ouncesInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ouncesInput: {
    flex: 1,
    height: 32,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 6,
    paddingHorizontal: 8,
    fontSize: 12,
    color: '#1F2937',
    backgroundColor: '#FFFFFF',
  },
  addOuncesButton: {
    backgroundColor: '#2196F3',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    minWidth: 45,
    alignItems: 'center',
  },
  addOuncesButtonDisabled: {
    backgroundColor: '#E5E7EB',
  },
  addOuncesButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  addOuncesButtonTextDisabled: {
    color: '#9CA3AF',
  },
  // Steps Widget Styles
  stepsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  stepsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  stepsGear: {
    padding: 4,
  },
  stepsMainContent: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  stepsNumberContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flex: 1,
  },
  stepsCount: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  stepsGoalText: {
    fontSize: 20,
    color: '#9CA3AF',
    fontWeight: '500',
    marginLeft: 4,
  },
  stepsCircleContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  stepsCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  distanceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 6,
  },
  distanceText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  // Steps Settings Modal Styles
  stepsSettingsModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepsSettingsModalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    width: '85%',
    maxWidth: 400,
  },
  stepsSettingsModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 8,
    textAlign: 'center',
  },
  stepsSettingsModalSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 20,
    textAlign: 'center',
  },
  stepsSettingsOptions: {
    gap: 8,
  },
  stepsSettingsOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  stepsSettingsOptionSelected: {
    backgroundColor: '#E3F2FD',
    borderColor: '#2196F3',
  },
  stepsSettingsOptionText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1F2937',
  },
  stepsSettingsOptionTextSelected: {
    color: '#2196F3',
    fontWeight: '600',
  },
  stepsSettingsModalClose: {
    marginTop: 20,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  stepsSettingsModalCloseText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  stepsWidgetBehind: {
    width: '100%',
    height: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  stepsOverlayContainer: {
    width: '100%',
    height: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 20,
    overflow: 'hidden',
  },
  stepsOverlayBlur: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(250, 250, 248, 0.9)',
  },
  stepsOverlayContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  healthLogoImage: {
    width: 80,
    height: 80,
    marginBottom: 12,
    alignSelf: 'center',
  },
  stepsOverlaySubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 20,
    alignSelf: 'center',
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 120,
  },
  floatingOptionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    width: Dimensions.get('window').width - 40,
    paddingHorizontal: 20,
    gap: 20,
  },
  floatingBox: {
    width: (Dimensions.get('window').width - 100) / 2,
    height: 120,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  floatingBoxText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    textAlign: 'center',
    marginTop: 12,
  },
  deleteButtonContainer: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 80,
    backgroundColor: '#FF3B30',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteButton: {
    width: 80,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
});



