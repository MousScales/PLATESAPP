import React, { useState, useEffect, useRef } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { Linking } from 'react-native';
import { useFirebase } from '../context/FirebaseContext';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { View, TouchableOpacity, Text, StyleSheet, Modal, Dimensions, Animated, Image, Platform, Easing, Alert } from 'react-native';
// import { BlurView } from 'expo-blur'; // Commented out due to implementation issues
import { Ionicons } from '@expo/vector-icons';
import { useWorkout } from '../context/WorkoutContext';
import MinimizedWorkout from '../components/MinimizedWorkout';
import AnimatedButton from '../components/AnimatedButton';

// Import screens
import HomeScreen from '../screens/HomeScreen';
import AnalyticsScreen from '../screens/AnalyticsScreen';
import CoachScreen from '../screens/CoachScreen';
import ChatScreen from '../screens/ChatScreen';
import BodyAnalysisScreen from '../screens/BodyAnalysisScreen';
import WorkoutsScreen from '../screens/WorkoutsScreen';
import FoodCameraScreen from '../screens/FoodCameraScreen';
import BarcodeScannerScreen from '../screens/BarcodeScannerScreen';
import SavedFoodsScreen from '../screens/SavedFoodsScreen';
import FoodDatabaseScreen from '../screens/FoodDatabaseScreen';
import ManualLogScreen from '../screens/ManualLogScreen';
import EditFoodScreen from '../screens/EditFoodScreen';
import KeysToRecoveryScreen from '../screens/KeysToRecoveryScreen';
import WorkoutFeedScreen from '../screens/WorkoutFeedScreen';
import RoutinesScreen from '../screens/RoutinesScreen';
import ProfileScreen from '../screens/ProfileScreen';
import RoutineBuilderScreen from '../screens/RoutineBuilderScreen';
import ExerciseSelectorScreen from '../screens/ExerciseSelectorScreen';
import ActiveWorkoutScreen from '../screens/ActiveWorkoutScreen';
import ExerciseDetailScreen from '../screens/ExerciseDetailScreen';
import WorkoutHistoryScreen from '../screens/WorkoutHistoryScreen';
import CalendarScreen from '../screens/CalendarScreen';
import EditProfileScreen from '../screens/EditProfileScreen';
import UsernameEditScreen from '../screens/UsernameEditScreen';
import BioEditScreen from '../screens/BioEditScreen';
import SocialLinkEditScreen from '../screens/SocialLinkEditScreen';
import GoalsSettingScreen from '../screens/GoalsSettingScreen';
import MyExercisesScreen from '../screens/MyExercisesScreen';
import WorkoutShareScreen from '../screens/WorkoutShareScreen';
import FoodShareScreen from '../screens/FoodShareScreen';
import RoutinePreviewScreen from '../screens/RoutinePreviewScreen';
import UserProfileScreen from '../screens/UserProfileScreen';
import RoutineDetailScreen from '../screens/RoutineDetailScreen';
import FollowersListScreen from '../screens/FollowersListScreen';
import FollowingListScreen from '../screens/FollowingListScreen';
import FoodProfileScreen from '../screens/FoodProfileScreen';
import SettingsScreen from '../screens/SettingsScreen';
import SubscriptionScreen from '../screens/SubscriptionScreen';
import NewSubscriptionScreen from '../screens/NewSubscriptionScreen';
import LoginScreen from '../screens/LoginScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import OnboardingGoalsScreen from '../screens/OnboardingGoalsScreen';
import GymFinderScreen from '../screens/GymFinderScreen';
import GroceryFinderScreen from '../screens/GroceryFinderScreen';
import RecipeFromPhotoScreen from '../screens/RecipeFromPhotoScreen';
import RecipeCaptureScreen from '../screens/RecipeCaptureScreen';

// Import images
const dinImage = require('../../assets/din-removebg-preview.png');
const gymImage = require('../../assets/gymplate.png');

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

// Coach Stack Navigator
function CoachStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="CoachMain" component={CoachScreen} />
      <Stack.Screen name="Chat" component={ChatScreen} />
    </Stack.Navigator>
  );
}


function CustomTabBar({ state, descriptors, navigation, isGymMode, onGymModeToggle }) {
  const [showModal, setShowModal] = useState(false);
  const slideAnim = useRef(new Animated.Value(200)).current;
  const tabScaleAnims = useRef({}).current;
  const plateRotateAnim = useRef(new Animated.Value(0)).current;
  const plateScaleAnim = useRef(new Animated.Value(1)).current;
  const plateFadeAnim = useRef(new Animated.Value(1)).current;
  
  // Initialize scale animations for each tab
  state.routes.forEach((route, index) => {
    if (!tabScaleAnims[route.key]) {
      tabScaleAnims[route.key] = new Animated.Value(1);
    }
  });

  // Preload both images on mount for instant switching
  useEffect(() => {
    // Preload both images to ensure they're ready instantly
    Image.prefetch(Image.resolveAssetSource(gymImage).uri).catch(() => {});
    Image.prefetch(Image.resolveAssetSource(dinImage).uri).catch(() => {});
  }, []);

  const handleFabPress = () => {
    // Toggle mode immediately
    onGymModeToggle();
    
    // Quick scale animation without fade delay
    Animated.sequence([
      Animated.spring(plateScaleAnim, {
        toValue: 0.85,
        tension: 100,
        friction: 5,
        useNativeDriver: true,
      }),
      Animated.spring(plateScaleAnim, {
        toValue: 1,
        tension: 100,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleOptionPress = (option) => {
    setShowModal(false);
    // Handle different options here
    if (option === 'scan') {
      navigation.navigate('BarcodeScanner');
    } else if (option === 'saved') {
      navigation.navigate('SavedFoods');
    } else if (option === 'database') {
      navigation.navigate('FoodDatabase');
    } else if (option === 'exercise') {
      navigation.navigate('ManualLog');
    }
    console.log('Selected option:', option);
  };

  useEffect(() => {
    if (showModal) {
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: 200,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [showModal]);

  return (
    <>
      <View style={styles.tabBarContainer}>
        <View style={[
          styles.tabBarBlur,
          { 
            backgroundColor: isGymMode ? 'rgba(28, 28, 30, 0.85)' : 'rgba(242, 242, 247, 0.85)',
            borderColor: isGymMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'
          }
        ]}>
          <View style={styles.tabBarContent}>
            {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const label = options.tabBarLabel !== undefined
            ? options.tabBarLabel
            : options.title !== undefined
            ? options.title
            : route.name;

          const isFocused = state.index === index;

          const onPress = () => {
            // Animate tab press
            const scaleAnim = tabScaleAnims[route.key];
            if (scaleAnim) {
              Animated.sequence([
                Animated.timing(scaleAnim, {
                  toValue: 0.85,
                  duration: 100,
                  useNativeDriver: true,
                }),
                Animated.timing(scaleAnim, {
                  toValue: 1,
                  duration: 200,
                  useNativeDriver: true,
                }),
              ]).start();
            }

            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          let iconName;
          let displayLabel = label;
          
          if (route.name === 'Log') {
            iconName = isFocused ? (isGymMode ? 'home' : 'home') : (isGymMode ? 'home-outline' : 'home-outline');
            displayLabel = isGymMode ? 'Home' : 'Home';
          } else if (route.name === 'Feed') {
            iconName = isFocused ? (isGymMode ? 'grid' : 'grid') : (isGymMode ? 'grid-outline' : 'grid-outline');
            displayLabel = isGymMode ? 'Feed' : 'Feed';
          } else if (route.name === 'Recipes') {
            iconName = isFocused ? (isGymMode ? 'restaurant' : 'restaurant') : (isGymMode ? 'restaurant-outline' : 'restaurant-outline');
            displayLabel = 'Recipes';
          } else if (route.name === 'Profile') {
            iconName = isFocused ? (isGymMode ? 'person' : 'person') : (isGymMode ? 'person-outline' : 'person-outline');
            displayLabel = isGymMode ? 'Profile' : 'Profile';
          }

          const scaleAnim = tabScaleAnims[route.key] || new Animated.Value(1);
          
          return (
            <Animated.View
              key={route.key}
              style={[
                styles.tabItem,
                { transform: [{ scale: scaleAnim }] }
              ]}
            >
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={options.tabBarAccessibilityLabel}
                testID={options.tabBarTestID}
                onPress={onPress}
                style={styles.tabItemContent}
                activeOpacity={0.7}
              >
                <Ionicons 
                  name={iconName} 
                  size={28} 
                  color={isFocused ? (isGymMode ? '#007AFF' : '#FF6B35') : (isGymMode ? '#9CA3AF' : '#6B7280')} 
                />
                <Text style={[
                  styles.tabLabel,
                  { color: isFocused ? (isGymMode ? '#007AFF' : '#FF6B35') : (isGymMode ? '#9CA3AF' : '#6B7280') }
                ]}>
                  {displayLabel}
                </Text>
              </TouchableOpacity>
            </Animated.View>
          );
            })}
          </View>
        </View>
        
        {/* Plate Button on Right - Outside navbar */}
        <AnimatedButton
          style={styles.fab}
          onPress={handleFabPress}
          accessibilityRole="button"
          accessibilityLabel={isGymMode ? "Switch to nutrition mode" : "Switch to gym mode"}
        >
          {/* Render both images, toggle visibility for instant switching */}
          <Animated.Image 
            source={gymImage} 
            style={[
              styles.fabImage,
              {
                transform: [
                  { scale: plateScaleAnim }
                ],
                opacity: isGymMode ? 1 : 0,
                position: isGymMode ? 'relative' : 'absolute',
              }
            ]}
            resizeMode="contain"
          />
          <Animated.Image 
            source={dinImage} 
            style={[
              styles.fabImage,
              {
                transform: [
                  { scale: plateScaleAnim }
                ],
                opacity: isGymMode ? 0 : 1,
                position: isGymMode ? 'absolute' : 'relative',
              }
            ]}
            resizeMode="contain"
          />
        </AnimatedButton>
      </View>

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
          <Animated.View style={[styles.floatingOptionsContainer, { transform: [{ translateY: slideAnim }] }]}>
            <TouchableOpacity 
              style={styles.floatingBox}
              onPress={() => handleOptionPress('exercise')}
            >
              <Ionicons name="fitness" size={32} color="#FFFFFF" />
              <Text style={styles.floatingBoxText}>Manual log</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.floatingBox}
              onPress={() => handleOptionPress('saved')}
            >
              <Ionicons name="heart" size={32} color="#FFFFFF" />
              <Text style={styles.floatingBoxText}>Saved foods</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.floatingBox}
              onPress={() => handleOptionPress('database')}
            >
              <Ionicons name="search" size={32} color="#FFFFFF" />
              <Text style={styles.floatingBoxText}>Food Database</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.floatingBox}
              onPress={() => handleOptionPress('scan')}
            >
              <Ionicons name="scan" size={32} color="#FFFFFF" />
              <Text style={styles.floatingBoxText}>Scan barcode</Text>
            </TouchableOpacity>
          </Animated.View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

// Stack Navigator without NavigationContainer (for use within other NavigationContainers)
export function AppStackNavigator() {
  return (
    <Stack.Navigator 
      screenOptions={{ 
        headerShown: false,
        cardStyleInterpolator: ({ current, layouts }) => {
          return {
            cardStyle: {
              transform: [
                {
                  translateY: current.progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [layouts.screen.height, 0],
                  }),
                },
              ],
              opacity: current.progress.interpolate({
                inputRange: [0, 0.5, 1],
                outputRange: [0, 0.5, 1],
              }),
            },
          };
        },
        transitionSpec: {
          open: {
            animation: 'spring',
            config: {
              stiffness: 1000,
              damping: 500,
              mass: 3,
              overshootClamping: true,
              restDisplacementThreshold: 0.01,
              restSpeedThreshold: 0.01,
            },
          },
          close: {
            animation: 'spring',
            config: {
              stiffness: 1000,
              damping: 500,
              mass: 3,
              overshootClamping: true,
              restDisplacementThreshold: 0.01,
              restSpeedThreshold: 0.01,
            },
          },
        },
      }}
    >
      <Stack.Screen name="MainTabs" component={MainTabNavigator} />
        <Stack.Screen
          name="RecipeCapture"
          component={RecipeCaptureScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen 
          name="BarcodeScanner" 
          component={BarcodeScannerScreen}
          options={{
            presentation: 'transparentModal',
            cardStyleInterpolator: ({ current }) => ({
              cardStyle: {
                opacity: current.progress.interpolate({
                  inputRange: [0, 0.5, 0.9, 1],
                  outputRange: [0, 0.25, 0.7, 1],
                }),
                transform: [
                  {
                    scale: current.progress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.9, 1],
                    }),
                  },
                ],
              },
            }),
          }}
        />
        <Stack.Screen 
          name="FoodCamera" 
          component={FoodCameraScreen}
          options={{
            presentation: 'transparentModal',
            cardStyleInterpolator: ({ current }) => ({
              cardStyle: {
                opacity: current.progress.interpolate({
                  inputRange: [0, 0.5, 0.9, 1],
                  outputRange: [0, 0.25, 0.7, 1],
                }),
                transform: [
                  {
                    scale: current.progress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.9, 1],
                    }),
                  },
                ],
              },
            }),
          }}
        />
        <Stack.Screen 
          name="SavedFoods" 
          component={SavedFoodsScreen}
          options={{
            presentation: 'transparentModal',
            cardStyleInterpolator: ({ current }) => ({
              cardStyle: {
                opacity: current.progress.interpolate({
                  inputRange: [0, 0.5, 0.9, 1],
                  outputRange: [0, 0.25, 0.7, 1],
                }),
                transform: [
                  {
                    translateY: current.progress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [300, 0],
                    }),
                  },
                ],
              },
            }),
          }}
        />
        <Stack.Screen 
          name="FoodDatabase" 
          component={FoodDatabaseScreen}
          options={{
            presentation: 'transparentModal',
            cardStyleInterpolator: ({ current }) => ({
              cardStyle: {
                opacity: current.progress.interpolate({
                  inputRange: [0, 0.5, 0.9, 1],
                  outputRange: [0, 0.25, 0.7, 1],
                }),
                transform: [
                  {
                    translateY: current.progress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [300, 0],
                    }),
                  },
                ],
              },
            }),
          }}
        />
        <Stack.Screen 
          name="ManualLog" 
          component={ManualLogScreen}
          options={{
            presentation: 'transparentModal',
            cardStyleInterpolator: ({ current }) => ({
              cardStyle: {
                opacity: current.progress.interpolate({
                  inputRange: [0, 0.5, 0.9, 1],
                  outputRange: [0, 0.25, 0.7, 1],
                }),
                transform: [
                  {
                    translateY: current.progress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [300, 0],
                    }),
                  },
                ],
              },
            }),
          }}
        />
        <Stack.Screen 
          name="EditFood" 
          component={EditFoodScreen}
          options={{
            presentation: 'transparentModal',
            cardStyleInterpolator: ({ current }) => ({
              cardStyle: {
                opacity: current.progress.interpolate({
                  inputRange: [0, 0.5, 0.9, 1],
                  outputRange: [0, 0.25, 0.7, 1],
                }),
                transform: [
                  {
                    translateY: current.progress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [300, 0],
                    }),
                  },
                ],
              },
            }),
          }}
        />
        <Stack.Screen 
          name="BodyAnalysis" 
          component={BodyAnalysisScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen 
          name="Workouts" 
          component={WorkoutsScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen 
          name="Chat" 
          component={ChatScreen}
          options={{
            headerShown: false,
            tabBarStyle: { display: 'none' }
          }}
        />
        <Stack.Screen 
          name="KeysToRecovery" 
          component={KeysToRecoveryScreen}
          options={{
            presentation: 'transparentModal',
            cardStyleInterpolator: ({ current }) => ({
              cardStyle: {
                opacity: current.progress.interpolate({
                  inputRange: [0, 0.5, 0.9, 1],
                  outputRange: [0, 0.25, 0.7, 1],
                }),
                transform: [
                  {
                    translateY: current.progress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [300, 0],
                    }),
                  },
                ],
              },
            }),
          }}
        />
        <Stack.Screen
          name="CreateRoutine" 
          component={RoutineBuilderScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="Routines"
          component={RoutinesScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen 
          name="AddExercise" 
          component={ExerciseSelectorScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen 
          name="WorkoutExecution" 
          component={ActiveWorkoutScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="ExerciseDetail"
          component={ExerciseDetailScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="WorkoutDetail"
          component={WorkoutHistoryScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="Calendar"
          component={CalendarScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="EditProfile"
          component={EditProfileScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="UsernameEdit"
          component={UsernameEditScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="BioEdit"
          component={BioEditScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="SocialLinkEdit"
          component={SocialLinkEditScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="GoalsSetting"
          component={GoalsSettingScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="MyExercises"
          component={MyExercisesScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="WorkoutPost"
          component={WorkoutShareScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="FoodPost"
          component={FoodShareScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="WorkoutRoutineView"
          component={RoutinePreviewScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="UserProfile"
          component={UserProfileScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="RoutineDetail"
          component={RoutineDetailScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="FollowersList"
          component={FollowersListScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="FollowingList"
          component={FollowingListScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="Settings"
          component={SettingsScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="Subscription"
          component={SubscriptionScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="NewSubscription"
          component={NewSubscriptionScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="Onboarding"
          component={OnboardingScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="OnboardingGoals"
          component={OnboardingGoalsScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="GymFinder"
          component={GymFinderScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="GroceryFinder"
          component={GroceryFinderScreen}
          options={{
            headerShown: false,
          }}
        />
      </Stack.Navigator>
  );
}

function MainTabNavigator({ navigation }) {
  const [isGymMode, setIsGymMode] = useState(false);
  const { 
    isWorkoutMinimized, 
    hasActiveWorkout, 
    maximizeWorkout, 
    discardWorkout 
  } = useWorkout();

  const handleGymModeToggle = () => {
    if (isGymMode) {
      // Switch back to nutrition mode
      setIsGymMode(false);
    } else {
      // Switch to gym mode
      setIsGymMode(true);
    }
  };

  const handleResumeWorkout = () => {
    maximizeWorkout();
    navigation.navigate('WorkoutExecution');
  };

  const handleDiscardWorkout = () => {
    Alert.alert(
      'Discard Workout?',
      'Are you sure you want to discard this workout? All progress will be lost.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Discard',
          style: 'destructive',
          onPress: async () => {
            await discardWorkout();
          },
        },
      ]
    );
  };

  return (
    <View style={{ flex: 1 }}>
      <Tab.Navigator
        tabBar={(props) => <CustomTabBar {...props} isGymMode={isGymMode} onGymModeToggle={handleGymModeToggle} />}
        screenOptions={{
          headerShown: false,
        }}
      >
        <Tab.Screen name="Log" component={isGymMode ? RoutinesScreen : HomeScreen} />
        <Tab.Screen name="Feed" component={isGymMode ? WorkoutFeedScreen : AnalyticsScreen} />
        <Tab.Screen name="Recipes" component={RecipeFromPhotoScreen} />
        <Tab.Screen name="Profile" component={isGymMode ? ProfileScreen : FoodProfileScreen} />
      </Tab.Navigator>
      
      {/* Minimized Workout Overlay - Show whenever there's an active workout */}
      {hasActiveWorkout && (
        <MinimizedWorkout 
          onResume={handleResumeWorkout}
          onDiscard={handleDiscardWorkout}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tabBarContainer: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    height: 70,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  tabBarBlur: {
    width: '75%',
    height: '100%',
    borderRadius: 35,
    overflow: 'hidden',
    borderWidth: 0.5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 10,
    marginRight: 16,
  },
  tabBarContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    paddingHorizontal: 16,
    paddingVertical: 8,
    height: '100%',
    width: '100%',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: 'transparent',
    borderTopWidth: 0,
    paddingVertical: 8,
    paddingLeft: 20,
    paddingRight: 60,
    height: 90,
    alignItems: 'center',
    justifyContent: 'flex-start',
    position: 'relative',
  },
  tabBarDark: {
    flexDirection: 'row',
    backgroundColor: 'transparent',
    borderTopWidth: 0,
    paddingVertical: 8,
    paddingLeft: 20,
    paddingRight: 60,
    height: 90,
    alignItems: 'center',
    justifyContent: 'flex-start',
    position: 'relative',
  },
  tabItem: {
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    marginHorizontal: 4,
    flex: 0,
  },
  tabItemContent: {
    alignItems: 'center',
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  fab: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    position: 'absolute',
    right: 0,
    top: -1,
  },
  fabImage: {
    width: 105,
    height: 105,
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
    backgroundColor: '#808080',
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
    borderColor: '#808080',
  },
  floatingBoxText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
    marginTop: 12,
  },
});

// Deep linking configuration
const linking = {
  prefixes: ['plates://'],
  config: {
    screens: {
      MainTabs: {
        screens: {
          Log: 'home',
        },
      },
      BarcodeScanner: {
        path: 'barcode-scanner',
        parse: {
          initialMode: (value) => parseInt(value) || 1,
        },
      },
      FoodCamera: {
        path: 'scan-food',
      },
      WorkoutExecution: {
        path: 'start-workout',
        parse: {
          routineId: (value) => value || 'empty',
        },
      },
      Routines: {
        path: 'routines',
      },
    },
  },
};

// Handle deep links for widget actions
const handleDeepLink = async (navigation, url, routineService, user) => {
  try {
    // Get current navigation state to check stack
    const state = navigation.getState();
    const rootState = navigation.getRootState();
    
    // Check if MainTabs exists in the navigation stack
    const findMainTabs = (navState) => {
      if (!navState) return false;
      if (navState.routes) {
        return navState.routes.some(route => {
          if (route.name === 'MainTabs') return true;
          if (route.state) return findMainTabs(route.state);
          return false;
        });
      }
      return false;
    };
    
    const hasMainTabs = findMainTabs(rootState || state);
    
    // Helper to ensure MainTabs is in stack before navigating
    const navigateWithMainTabs = (targetScreen, params = {}) => {
      if (!hasMainTabs) {
        // MainTabs not in stack - reset to MainTabs first
        navigation.reset({
          index: 0,
          routes: [{ name: 'MainTabs' }],
        });
        // Navigate to target after MainTabs is ready
        setTimeout(() => {
          if (navigation.isReady()) {
            navigation.navigate(targetScreen, params);
          }
        }, 200);
      } else {
        // MainTabs exists, navigate normally
        navigation.navigate(targetScreen, params);
      }
    };
    
    if (url.includes('scan-food')) {
      navigateWithMainTabs('BarcodeScanner', { initialMode: 0 });
    } else if (url.includes('barcode-scanner')) {
      navigateWithMainTabs('BarcodeScanner', { initialMode: 1 });
    } else if (url.includes('routines')) {
      // Navigate to Routines screen
      navigateWithMainTabs('Routines');
    } else if (url.includes('start-workout')) {
      // Parse routineId from URL
      const urlObj = new URL(url);
      const routineId = urlObj.searchParams.get('routineId') || 'empty';
      
      if (routineId === 'empty') {
        // Start empty workout
        navigateWithMainTabs('WorkoutExecution', { 
          isEmptyWorkout: true,
          routine: {
            name: '',
            exercises: [],
            isEmptyWorkout: true
          },
          fromWidget: true 
        });
      } else if (routineService) {
        // Fetch routine from Firebase
        try {
          // Get routines for current user
          // Note: We need user ID - this should be passed or available in context
          // For now, we'll try to get routines (this assumes getUserRoutines can work without explicit userId)
          // In production, you'd want to pass userId or get it from context
          const routinesResult = await routineService.getUserRoutines(user?.uid);
          if (routinesResult.success) {
            const routine = routinesResult.data.find(r => r.id === routineId);
            if (routine) {
              navigateWithMainTabs('WorkoutExecution', { 
                routine: routine,
                fromWidget: true 
              });
            } else {
              // Routine not found, start empty
              navigateWithMainTabs('WorkoutExecution', { 
                isEmptyWorkout: true,
                routine: {
                  name: '',
                  exercises: [],
                  isEmptyWorkout: true
                },
                fromWidget: true 
              });
            }
          }
        } catch (error) {
          console.error('Error fetching routine:', error);
          // Fallback to empty workout
          navigateWithMainTabs('WorkoutExecution', { 
            isEmptyWorkout: true,
            routine: {
              name: '',
              exercises: [],
              isEmptyWorkout: true
            },
            fromWidget: true 
          });
        }
      } else {
        // No routineService available, start empty
        navigateWithMainTabs('WorkoutExecution', { 
          isEmptyWorkout: true,
          routine: {
            name: '',
            exercises: [],
            isEmptyWorkout: true
          },
          fromWidget: true 
        });
      }
    }
  } catch (error) {
    console.error('Error handling deep link:', error);
    // Fallback: just navigate to MainTabs
    if (navigation.isReady()) {
      navigation.navigate('MainTabs');
    }
  }
};

// Main AppNavigator with NavigationContainer (for direct use)
export default function AppNavigator() {
  const navigationRef = React.useRef(null);
  const { routineService, user } = useFirebase();
  
  // Import notification service and set navigation ref
  useEffect(() => {
    const notificationService = require('../services/notificationService').default;
    if (navigationRef.current) {
      notificationService.setNavigationRef(navigationRef.current);
    }
  }, []);
  
  useEffect(() => {
    // Handle URL when app is already open (don't handle initial URL here, let onReady handle it)
    const subscription = Linking.addEventListener('url', ({ url }) => {
      if (navigationRef.current && navigationRef.current.isReady()) {
        handleDeepLink(navigationRef.current, url, routineService, user);
      }
    });
    
    return () => {
      subscription?.remove();
    };
  }, [routineService]);
  
  return (
    <NavigationContainer 
      ref={navigationRef}
      linking={linking}
      onReady={() => {
        // Navigation is ready, handle any pending deep links
        // Use a small delay to ensure MainTabs is fully mounted
        setTimeout(() => {
          Linking.getInitialURL().then((url) => {
            if (url && navigationRef.current && navigationRef.current.isReady()) {
              handleDeepLink(navigationRef.current, url, routineService, user);
            }
          });
        }, 300);
      }}
    >
      <AppStackNavigator />
    </NavigationContainer>
  );
}
