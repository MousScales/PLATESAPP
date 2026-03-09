import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  TextInput, 
  ScrollView,
  Dimensions,
  Alert,
  Modal,
  Animated,
  Image,
  Platform
} from 'react-native';
let Haptics = null;
try {
  Haptics = require('expo-haptics');
  // Check if methods are available
  if (Haptics && !Haptics.impactAsync) {
    console.warn('expo-haptics methods not available - native module not linked');
    Haptics = null;
  }
} catch (error) {
  console.log('expo-haptics not available:', error.message);
  Haptics = null;
}
let BlurView = null;
try {
  BlurView = require('expo-blur').BlurView;
} catch (error) {
  console.log('expo-blur not available');
}
let { Audio } = require('expo-av');
import { PanGestureHandler, State } from 'react-native-gesture-handler';

// Import ding sound
const dingSound = require('../../assets/ding.mp3');
import { PanResponder } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFirebase } from '../context/FirebaseContext';
import { useWorkout } from '../context/WorkoutContext';
import { useWeightUnit } from '../context/WeightUnitContext';
import WorkoutTrackingService from '../services/workoutTrackingService';
import { getWorkoutImageSource } from '../utils/workoutImageMap';
import { httpsCallable } from 'firebase/functions';
import { functions, db } from '../config/firebase';
import { collection, query, where, getDocs, deleteDoc, doc, getDoc } from 'firebase/firestore';

const { width, height } = Dimensions.get('window');

// Component for draggable exercise item in reorder modal
const ReorderableExerciseItem = ({ exercise, index, onMove, totalItems, exerciseId }) => {
  const [isDragging, setIsDragging] = useState(false);
  const translateY = useRef(new Animated.Value(0)).current;
  const itemHeight = 60;
  const dragStartIndex = useRef(index);
  const lastMoveTime = useRef(0);
  const lastTargetIndex = useRef(index);
  
  // Update drag start index when index prop changes (but not during drag)
  useEffect(() => {
    if (!isDragging) {
      dragStartIndex.current = index;
      lastTargetIndex.current = index;
    }
  }, [index, isDragging]);
  
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => false,
      onMoveShouldSetPanResponder: (evt, gestureState) => {
        return Math.abs(gestureState.dy) > 3;
      },
      onMoveShouldSetPanResponderCapture: () => false,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (evt) => {
        setIsDragging(true);
        dragStartIndex.current = index;
        lastTargetIndex.current = index;
        translateY.setOffset(translateY._value);
        translateY.setValue(0);
      },
      onPanResponderMove: (evt, gestureState) => {
        translateY.setValue(gestureState.dy);
        
        // Calculate target position based on drag distance from start
        const dragDistance = gestureState.dy;
        const positionChange = Math.round(dragDistance / itemHeight);
        const targetIndex = Math.max(0, Math.min(totalItems - 1, dragStartIndex.current + positionChange));
        
        // Throttle moves to avoid too many updates and glitches
        const now = Date.now();
        if (targetIndex !== lastTargetIndex.current && now - lastMoveTime.current > 150) {
          lastTargetIndex.current = targetIndex;
          lastMoveTime.current = now;
          if (targetIndex !== dragStartIndex.current && targetIndex >= 0 && targetIndex < totalItems) {
            onMove(dragStartIndex.current, targetIndex);
          }
        }
      },
      onPanResponderRelease: (evt, gestureState) => {
        translateY.flattenOffset();
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          tension: 100,
          friction: 8,
        }).start(() => {
          setIsDragging(false);
        });
      },
    })
  ).current;

  return (
    <Animated.View
      style={[
        styles.reorderItemContainer,
        {
          transform: [{ translateY }],
          zIndex: isDragging ? 1000 : 1,
          opacity: isDragging ? 0.8 : 1,
          elevation: isDragging ? 10 : 1,
        }
      ]}
    >
      <View style={styles.reorderItemContent}>
        <View style={styles.reorderItemImageContainer}>
          {exercise.imageFilename ? (
            (() => {
              const imageSource = getWorkoutImageSource(exercise.imageFilename);
              return imageSource ? (
                <Image source={imageSource} style={styles.reorderItemImage} resizeMode="cover" />
              ) : (
                <View style={styles.reorderItemPlaceholder}>
                  <Ionicons name="fitness" size={18} color="#8E8E93" />
                </View>
              );
            })()
          ) : exercise.photo ? (
            <Image source={{ uri: exercise.photo }} style={styles.reorderItemImage} resizeMode="cover" />
          ) : (
            <View style={styles.reorderItemPlaceholder}>
              <Ionicons name="fitness" size={24} color="#8E8E93" />
            </View>
          )}
        </View>
        <Text style={styles.reorderItemName} numberOfLines={1}>
          {exercise.name || 'Unnamed Exercise'}
        </Text>
      </View>
      
      <View 
        style={styles.reorderDragHandle}
        {...panResponder.panHandlers}
      >
        <Ionicons name="reorder-three-outline" size={20} color="#8E8E93" />
      </View>
    </Animated.View>
  );
};

export default function ActiveWorkoutScreen({ navigation, route }) {
  const { user, isAuthenticated, routineService, workoutService } = useFirebase();
  const { weightUnit, convertToDisplayUnit, convertToStorageUnit } = useWeightUnit();
  
  // Helper function to get local date string (YYYY-MM-DD)
  const getLocalDateString = (date = new Date()) => {
    return date.getFullYear() + '-' + 
      String(date.getMonth() + 1).padStart(2, '0') + '-' + 
      String(date.getDate()).padStart(2, '0');
  };
  const {
    activeWorkout,
    isWorkoutMinimized,
    workoutStartTime,
    elapsedTime,
    currentExerciseIndex,
    isWorkoutActive,
    startWorkout,
    pauseWorkout,
    resumeWorkout,
    minimizeWorkout,
    endWorkout,
    discardWorkout,
    updateWorkoutProgress,
    formatTime,
    hasActiveWorkout
  } = useWorkout();
  
  const [exercises, setExercises] = useState([]);
  const [originalExercises, setOriginalExercises] = useState([]); // Store original routine exercises
  const [showExerciseMenu, setShowExerciseMenu] = useState(false);
  const [selectedExerciseIndex, setSelectedExerciseIndex] = useState(null);
  const [showSetTypeModal, setShowSetTypeModal] = useState(false);
  const [selectedSetInfo, setSelectedSetInfo] = useState(null);
  const [showReorderModal, setShowReorderModal] = useState(false);
  const [reorderableExercises, setReorderableExercises] = useState([]);
  const [showReplaceExercise, setShowReplaceExercise] = useState(false);
  const [repsMode, setRepsMode] = useState('reps'); // 'reps' or 'range'
  const [showEndWorkoutModal, setShowEndWorkoutModal] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [workoutChanges, setWorkoutChanges] = useState([]); // List of changes made
  const [showRestTimerModal, setShowRestTimerModal] = useState(false);
  const [restTimerDuration, setRestTimerDuration] = useState(120); // Default 2 minutes
  const [activeRestTimer, setActiveRestTimer] = useState(null);
  
  // Animation refs for set interactions
  const setAnimations = useRef({});
  // Animation refs for checkbox interactions (separate from set row animations)
  const checkboxAnimations = useRef({});
  const [restTimerTime, setRestTimerTime] = useState(0);
  const [restTimerEnabled, setRestTimerEnabled] = useState(false);
  const [selectedExerciseIndexForTimer, setSelectedExerciseIndexForTimer] = useState(null);
  const restTimerModalSlideAnim = useState(new Animated.Value(0))[0];
  const [isEmptyWorkout, setIsEmptyWorkout] = useState(false);
  const [showSaveRoutineModal, setShowSaveRoutineModal] = useState(false);
  const [routineName, setRoutineName] = useState('');
  const [routineCreator, setRoutineCreator] = useState('User');
  const [previousWorkoutData, setPreviousWorkoutData] = useState({}); // Store previous workout data per exercise
  const [showTimerInHeader, setShowTimerInHeader] = useState(false);
  const [scheduledNotificationId, setScheduledNotificationId] = useState(null); // Track notification ID for cancellation

  const restTimerRef = useRef(null);
  const panRef = useRef(null);
  const translateY = useRef(new Animated.Value(0)).current;
  const hasInitializedRef = useRef(false);

  // Load previous workout data for exercises
  const loadPreviousWorkoutData = async (exercisesToLoad = null) => {
    try {
      const exercisesList = exercisesToLoad || exercises;
      if (!exercisesList || exercisesList.length === 0) return;
      
      const sessions = await WorkoutTrackingService.getWorkoutSessions();
      const previousData = {};
      
      exercisesList.forEach((exercise, exerciseIndex) => {
        if (!exercise.name) return;
        
        // Find the most recent workout session with this exercise
        for (const session of sessions) {
          if (session.exercises && Array.isArray(session.exercises)) {
            const previousExercise = session.exercises.find(ex => 
              ex.name && ex.name.toLowerCase() === exercise.name.toLowerCase()
            );
            
            if (previousExercise && previousExercise.sets && previousExercise.sets.length > 0) {
              // Store previous sets data for this exercise
              previousData[exerciseIndex] = previousExercise.sets.map(set => ({
                weight: set.weight || null,
                reps: set.reps || null,
                leftReps: set.leftReps || null,
                rightReps: set.rightReps || null,
              }));
              break; // Use the most recent one
            }
          }
        }
      });
      
      setPreviousWorkoutData(previousData);
    } catch (error) {
      console.error('Error loading previous workout data:', error);
    }
  };

  // Initialize workout from route params or existing active workout
  useEffect(() => {
    const initializeWorkout = async () => {
      // Prevent re-initialization if we've already initialized for this route
      if (hasInitializedRef.current) {
        return;
      }
      
      if (route?.params?.routine && !hasActiveWorkout) {
        hasInitializedRef.current = true;
        let routineData = route.params.routine;
        const isActuallyEmpty = route.params.isEmptyWorkout === true || routineData.isEmptyWorkout === true;
        
        // If this is an empty workout, start completely blank
        if (isActuallyEmpty) {
          console.log('🏋️ Starting completely empty workout');
          
          // Create a completely blank workout object
          const emptyWorkoutData = {
            name: '',
            exercises: [],
            isEmptyWorkout: true,
            createdAt: new Date().toISOString()
          };
          
          setExercises([]);
          setIsEmptyWorkout(true);
          setRoutineName('My Workout');
          
          // Start workout with completely empty data
          startWorkout(emptyWorkoutData);
        } else {
          // Regular routine workout - process routine data
          console.log('🏋️ Starting workout with routine:', routineData.name);
          console.log('🏋️ Routine ID:', routineData.id);
          console.log('🏋️ Number of exercises:', routineData.exercises?.length || 0);
          
          // Ensure exercises array exists
          if (!routineData.exercises) {
            routineData.exercises = [];
          }
          
          // Reset all completed states when starting a new workout
          // IMPORTANT: Reset completed states in the routine data BEFORE passing to startWorkout
          // This ensures the workout context stores the reset data
          const resetExercises = routineData.exercises.map(exercise => ({
            ...exercise,
            sets: exercise.sets?.map(set => ({
              ...set,
              completed: false
            })) || []
          }));
          
          // Create a fresh routine data object with reset exercises
          const resetRoutineData = {
            ...routineData,
            exercises: resetExercises
          };
          
          setExercises(resetExercises);
          // Store original exercises for change tracking
          setOriginalExercises(JSON.parse(JSON.stringify(resetExercises)));
          setIsEmptyWorkout(false);
          setRoutineName(routineData.name || 'My Workout');
          
          console.log('🏋️ Set exercises in state:', resetExercises.length);
          console.log('🏋️ Reset all completed states to false');
          
          // Start workout using context with reset routine data (all sets marked as not completed)
          startWorkout(resetRoutineData);
          
          // Load previous workout data after exercises are set
          setTimeout(() => {
            loadPreviousWorkoutData(resetExercises);
          }, 100);
          
          // Load rest timer settings from routine
          if (routineData.restTimerEnabled) {
            setRestTimerEnabled(true);
            setRestTimerDuration(routineData.restTimerDuration || 120);
          }
          
          // Load routine creator
          loadRoutineCreator(routineData);
        }
      } else if (hasActiveWorkout && activeWorkout && !hasInitializedRef.current) {
        hasInitializedRef.current = true;
        // Load existing workout data
        console.log('🏋️ Loading existing active workout:', activeWorkout.name);
        console.log('🏋️ Active workout exercises:', activeWorkout.exercises?.length || 0);
        setExercises(activeWorkout.exercises || []);
        
        // Check if this is an empty workout based on the active workout data
        setIsEmptyWorkout(activeWorkout.isEmptyWorkout === true);
        setRoutineName(activeWorkout.name || 'My Workout');
        
        loadRoutineCreator(activeWorkout);
        
        // Load previous workout data after exercises are set
        setTimeout(() => {
          loadPreviousWorkoutData(activeWorkout.exercises || []);
        }, 100);
      }
      
      // Load previous workout data will be called after exercises are set
    };
    
    initializeWorkout();
    
    // Reset initialization flag when route params change or when there's no active workout
    return () => {
      if (!route?.params?.routine && !hasActiveWorkout) {
        hasInitializedRef.current = false;
      }
    };
  }, [route?.params?.routine?.id, hasActiveWorkout]);

  // Update exercises when activeWorkout changes (but only if we've already initialized)
  useEffect(() => {
    if (hasInitializedRef.current && activeWorkout && activeWorkout.exercises) {
      // Only update if exercises actually changed to prevent loops
      setExercises(prev => {
        const currentExerciseIds = prev.map(e => e.name).join(',');
        const newExerciseIds = activeWorkout.exercises.map(e => e.name).join(',');
        if (currentExerciseIds !== newExerciseIds) {
          return activeWorkout.exercises;
        }
        return prev;
      });
    }
  }, [activeWorkout?.exercises]);

  const loadRoutineCreator = (routineData) => {
    // Use the createdBy field from the routine data
    // This should be populated by the calling screen
    setRoutineCreator(routineData.createdBy || 'User');
  };

  // Swipe down gesture handler
  const onGestureEvent = Animated.event(
    [{ nativeEvent: { translationY: translateY } }],
    { useNativeDriver: true }
  );

  const onHandlerStateChange = (event) => {
    if (event.nativeEvent.state === State.END) {
      const { translationY, velocityY } = event.nativeEvent;
      
      // If swiped down significantly or with high velocity, minimize workout
      if (translationY > 100 || velocityY > 1000) {
        minimizeWorkout();
        navigation.goBack();
      } else {
        // Snap back to original position
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
        }).start();
      }
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopRestTimer();
    };
  }, []);

  // Rest timer functions
  const stopRestTimer = useCallback(async (cancelNotification = true) => {
    if (restTimerRef.current) {
      clearInterval(restTimerRef.current);
      restTimerRef.current = null;
    }
    
    // Cancel scheduled push notification in Firestore if timer is stopped early
    // Only cancel if cancelNotification is true (default) - don't cancel when timer finishes naturally
    if (cancelNotification && user && user.uid) {
      try {
        // First try to cancel by notification ID if we have it
        if (scheduledNotificationId) {
          try {
            const notificationRef = doc(db, 'scheduledNotifications', scheduledNotificationId);
            const notificationDoc = await getDoc(notificationRef);
            
            if (notificationDoc.exists() && !notificationDoc.data().sent) {
              await deleteDoc(notificationRef);
              console.log('✅ Cancelled scheduled rest timer notification by ID:', scheduledNotificationId);
              setScheduledNotificationId(null);
    setActiveRestTimer(null);
    setRestTimerTime(0);
              return;
            }
          } catch (error) {
            console.log('Error canceling notification by ID, trying query method:', error);
          }
        }
        
        // Fallback: Cancel all unsent rest timer notifications for this user
        const notificationsRef = collection(db, 'scheduledNotifications');
        const q = query(
          notificationsRef,
          where('userId', '==', user.uid),
          where('type', '==', 'restTimer'),
          where('sent', '==', false)
        );
        const snapshot = await getDocs(q);
        const deletePromises = [];
        snapshot.forEach((docSnapshot) => {
          deletePromises.push(deleteDoc(docSnapshot.ref));
        });
        await Promise.all(deletePromises);
        if (deletePromises.length > 0) {
          console.log(`✅ Cancelled ${deletePromises.length} scheduled rest timer notification(s)`);
        }
        setScheduledNotificationId(null);
      } catch (error) {
        console.error('Error canceling scheduled notification:', error);
      }
    }
    
    // Clear state regardless of whether notification was cancelled
    // (notification ID is already cleared above if cancelling, or in timer finish handler if not)
    if (!cancelNotification) {
      setScheduledNotificationId(null);
    }
    setActiveRestTimer(null);
    setRestTimerTime(0);
  }, [user, scheduledNotificationId]);

  const playDingSound = async () => {
    try {
      // Set audio mode to allow playback
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
      });
      
      // Load and play the ding sound
      const { sound } = await Audio.Sound.createAsync(
        dingSound,
        { shouldPlay: true, volume: 1.0 }
      );
      
      // Play only the first 0.8 seconds (800 milliseconds)
      setTimeout(async () => {
        try {
          await sound.stopAsync();
          await sound.unloadAsync();
        } catch (error) {
          console.log('Error stopping sound:', error);
        }
      }, 800);
      
      console.log('✅ Playing ding sound (first 0.8 seconds only)');
    } catch (error) {
      console.error('Error playing ding sound:', error);
    }
  };

  const scheduleRestTimerNotification = async (durationInSeconds) => {
    try {
      if (!user || !user.uid) {
        console.log('⚠️ User not authenticated, cannot schedule push notification');
        return null;
      }

      console.log('📤 Scheduling rest timer push notification via Firebase Function...');
      console.log(`⏱️ Duration: ${durationInSeconds} seconds`);
      
      // Call Firebase Function to schedule push notification
      const scheduleRestTimer = httpsCallable(functions, 'scheduleRestTimerNotification');
      
      const result = await scheduleRestTimer({ durationInSeconds });
      
      if (result.data && result.data.success) {
        const notificationId = result.data.notificationId;
        console.log('✅ Scheduled rest timer push notification via Firebase Function');
        console.log('📅 Scheduled for:', result.data.scheduledFor);
        console.log('🆔 Notification ID:', notificationId);
        
        // Store notification ID so we can cancel it if needed
        setScheduledNotificationId(notificationId);
        
        return result.data;
      } else {
        console.error('❌ Firebase Function returned unsuccessful result:', result.data);
        return null;
      }
    } catch (error) {
      console.error('❌ Error calling Firebase Function for push notification:', error);
      console.error('Error code:', error.code);
      console.error('Error message:', error.message);
      console.error('Error details:', error.details);
      
      // Check if it's a function not found error
      if (error.code === 'functions/not-found' || error.message?.includes('not found')) {
        console.error('⚠️ Firebase Function not deployed! Deploy with: firebase deploy --only functions:scheduleRestTimerNotification,functions:sendScheduledRestTimerNotifications');
      }
      
      return null;
    }
  };

  const startRestTimer = useCallback((duration) => {
    // Stop any existing timer first
    if (restTimerRef.current) {
      clearInterval(restTimerRef.current);
      restTimerRef.current = null;
    }
    
    console.log('Starting rest timer with duration:', duration);
    setRestTimerTime(duration);
    setActiveRestTimer(duration);
    
    // Schedule notification for when timer ends (works even if app is closed)
    scheduleRestTimerNotification(duration);
    
    // Use a more precise timer implementation with Date.now() for accuracy
    const startTime = Date.now();
    const endTime = startTime + (duration * 1000);
    
    restTimerRef.current = setInterval(async () => {
      const now = Date.now();
      const remainingTime = Math.max(0, Math.ceil((endTime - now) / 1000));
      
      setRestTimerTime(remainingTime);
      
      if (remainingTime <= 0) {
        console.log('Rest timer finished');
        // Play ding sound
        playDingSound();
        // Haptic feedback
        if (Haptics && Haptics.notificationAsync) {
          try {
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          } catch (error) {
            console.error('Haptics error:', error);
          }
        }
        // Don't cancel notification - let it fire naturally
        // Clear notification ID but don't cancel the scheduled notification
        setScheduledNotificationId(null);
        stopRestTimer(false); // Pass false to prevent cancelling the notification
      }
    }, 1000);
  }, [stopRestTimer]);

  const adjustRestTimer = (seconds) => {
    if (activeRestTimer) {
      const newTime = Math.max(0, restTimerTime + seconds);
      if (newTime === 0) {
        stopRestTimer();
      } else {
        // Restart the timer with the new duration
        startRestTimer(newTime);
      }
    }
  };


  // Format rest timer display
  const formatRestTimer = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  // Function to detect and list changes made to the routine
  const detectChanges = () => {
    if (isEmptyWorkout || originalExercises.length === 0) {
      return [];
    }

    const changes = [];
    
    // Check for exercises added/removed
    const originalExerciseNames = originalExercises.map(e => e.name);
    const currentExerciseNames = exercises.map(e => e.name);
    
    // Find added exercises
    currentExerciseNames.forEach((name, index) => {
      if (!originalExerciseNames.includes(name)) {
        changes.push(`Added exercise: ${name}`);
      }
    });
    
    // Find removed exercises
    originalExerciseNames.forEach((name) => {
      if (!currentExerciseNames.includes(name)) {
        changes.push(`Removed exercise: ${name}`);
      }
    });
    
    // Check for changes in existing exercises
    exercises.forEach((exercise, exerciseIndex) => {
      const originalExercise = originalExercises.find(e => e.name === exercise.name);
      if (!originalExercise) return;
      
      // Check for sets added/removed
      const originalSetCount = originalExercise.sets?.length || 0;
      const currentSetCount = exercise.sets?.length || 0;
      if (currentSetCount > originalSetCount) {
        changes.push(`${exercise.name}: Added ${currentSetCount - originalSetCount} set(s)`);
      } else if (currentSetCount < originalSetCount) {
        changes.push(`${exercise.name}: Removed ${originalSetCount - currentSetCount} set(s)`);
      }
      
      // Check for weight/reps changes in sets
      const maxSets = Math.max(originalSetCount, currentSetCount);
      for (let i = 0; i < maxSets; i++) {
        const originalSet = originalExercise.sets?.[i];
        const currentSet = exercise.sets?.[i];
        
        if (!originalSet && currentSet) {
          // New set added
          continue; // Already covered above
        }
        
        if (originalSet && currentSet) {
          // Check weight changes
          const originalWeight = String(originalSet.weight || '').trim();
          const currentWeight = String(currentSet.weight || '').trim();
          if (originalWeight && currentWeight && originalWeight !== currentWeight) {
            changes.push(`${exercise.name} Set ${i + 1}: Weight changed from ${originalWeight} to ${currentWeight} ${weightUnit}`);
          }
          
          // Check reps changes
          const originalReps = String(originalSet.reps || '').trim();
          const currentReps = String(currentSet.reps || '').trim();
          if (originalReps && currentReps && originalReps !== currentReps) {
            changes.push(`${exercise.name} Set ${i + 1}: Reps changed from ${originalReps} to ${currentReps}`);
          }
          
          // Check set type changes
          if (originalSet.type !== currentSet.type) {
            changes.push(`${exercise.name} Set ${i + 1}: Type changed from ${originalSet.type} to ${currentSet.type}`);
          }
        }
      }
    });
    
    return changes;
  };

  const handleEndWorkout = () => {
    if (isEmptyWorkout) {
      handleEndEmptyWorkout();
    } else {
      // For routine workouts, check if there are changes
      if (hasChanges) {
        // Detect and store changes
        const changes = detectChanges();
        setWorkoutChanges(changes);
        // Show modal to ask if they want to keep original or update
        setShowEndWorkoutModal(true);
      } else {
        // No changes - go directly to post screen
        handleEndWorkoutConfirm();
      }
    }
  };

  const handleEndWorkoutConfirm = async () => {
    try {
      // Capture final elapsed time BEFORE ending workout (timer keeps running until now)
      const finalElapsedTime = elapsedTime;
      
      // Calculate workout statistics
      const totalSets = exercises.reduce((total, exercise) => 
        total + (exercise.sets ? exercise.sets.length : 0), 0
      );
      const totalReps = exercises.reduce((total, exercise) => 
        total + (exercise.sets ? exercise.sets.reduce((setTotal, set) => 
          setTotal + (set.reps || 0), 0) : 0), 0
      );
      const totalVolume = exercises.reduce((total, exercise) => 
        total + (exercise.sets ? exercise.sets.reduce((setTotal, set) => 
          setTotal + ((set.weight || 0) * (set.reps || 0)), 0) : 0), 0
      );

      // Update workout progress before ending
      updateWorkoutProgress(exercises, currentExerciseIndex);
      
      // Save workout data
      const now = new Date();
      const workoutData = {
        routineId: activeWorkout.id || null,
        routineName: activeWorkout.name,
        exercises: exercises,
        startTime: workoutStartTime.toISOString(),
        endTime: now.toISOString(),
        duration: finalElapsedTime,
        completedAt: now.toISOString(),
        date: getLocalDateString(now), // Add explicit date field for calendar
        totalVolume: totalVolume,
        totalSets: totalSets,
        totalReps: totalReps
      };

      const workoutResult = await workoutService.addWorkout(user.uid, workoutData);
      
      // Save to local tracking service
      const trackingData = {
        startTime: workoutStartTime.toISOString(),
        duration: finalElapsedTime / 60,
        routineName: activeWorkout.name,
        exercises: exercises,
        totalVolume: totalVolume,
        totalSets: totalSets,
        totalReps: totalReps
      };
      
      await WorkoutTrackingService.saveWorkoutSession(trackingData);
      
      setShowEndWorkoutModal(false);
      
      // NOW end workout and stop timer right before navigation
      await endWorkout();
      
      // Navigate to post screen
      navigation.navigate('WorkoutPost', { 
        workoutData: {
          routineName: activeWorkout.name,
          duration: finalElapsedTime / 60,
          exercises: exercises,
          totalVolume: totalVolume,
          totalSets: totalSets,
          totalReps: totalReps
        }
      });
    } catch (error) {
      console.error('Error ending workout:', error);
      Alert.alert('Error', 'Failed to end workout');
    }
  };

  const handleCancelEndWorkout = () => {
    setShowEndWorkoutModal(false);
  };

  const handleDiscardWorkout = () => {
    Alert.alert(
      'Discard Workout',
      'Are you sure you want to discard this workout? Your progress will not be saved.',
      [
        { text: 'Keep Working', style: 'cancel' },
        { 
          text: 'Discard', 
          style: 'destructive',
          onPress: async () => {
            try {
              // Use the discardWorkout function from context which clears WITHOUT saving
              await discardWorkout();
              console.log('📱 Workout discarded successfully - routine preserved');
              navigation.goBack();
            } catch (error) {
              console.error('Error discarding workout:', error);
              navigation.goBack();
            }
          }
        }
      ]
    );
  };

  const handleKeepOriginal = async () => {
    try {
      // Capture final elapsed time BEFORE ending workout (timer keeps running until now)
      const finalElapsedTime = elapsedTime;
      
      // Calculate workout statistics
      const totalSets = exercises.reduce((total, exercise) => 
        total + (exercise.sets ? exercise.sets.length : 0), 0
      );
      const totalReps = exercises.reduce((total, exercise) => 
        total + (exercise.sets ? exercise.sets.reduce((setTotal, set) => 
          setTotal + (set.reps || 0), 0) : 0), 0
      );
      const totalVolume = exercises.reduce((total, exercise) => 
        total + (exercise.sets ? exercise.sets.reduce((setTotal, set) => 
          setTotal + ((set.weight || 0) * (set.reps || 0)), 0) : 0), 0
      );

      // Update workout progress before ending
      updateWorkoutProgress(exercises, currentExerciseIndex);

      // Save workout without updating routine
      const now = new Date();
      const workoutData = {
        routineId: activeWorkout.id || null,
        routineName: activeWorkout.name,
        exercises: exercises,
        startTime: workoutStartTime.toISOString(),
        endTime: now.toISOString(),
        duration: finalElapsedTime,
        completedAt: now.toISOString(),
        date: getLocalDateString(now), // Add explicit date field for calendar
        totalVolume: totalVolume,
        totalSets: totalSets,
        totalReps: totalReps
      };

      // Save to Firebase
      const result = await workoutService.addWorkout(user.uid, workoutData);
      
      // Save to local tracking service
      const trackingData = {
        startTime: workoutStartTime.toISOString(),
        duration: finalElapsedTime / 60, // Convert to minutes with decimal precision
        routineName: activeWorkout.name,
        exercises: exercises,
        totalVolume: totalVolume,
        totalSets: totalSets,
        totalReps: totalReps
      };
      
      await WorkoutTrackingService.saveWorkoutSession(trackingData);
      
      setShowEndWorkoutModal(false);
      
      // NOW end workout and stop timer right before navigation
      await endWorkout();
      
      // Navigate to post creation screen
      navigation.navigate('WorkoutPost', { 
        workoutData: {
          routineName: activeWorkout.name,
          duration: finalElapsedTime / 60, // Convert seconds to minutes
          exercises: exercises,
          totalVolume: totalVolume,
          totalSets: totalSets,
          totalReps: totalReps
        }
      });
    } catch (error) {
      console.error('Error saving workout:', error);
      Alert.alert('Error', 'Failed to save workout');
      setShowEndWorkoutModal(false);
    }
  };

  const handleUpdateRoutine = async () => {
    try {
      // Capture final elapsed time BEFORE ending workout (timer keeps running until now)
      const finalElapsedTime = elapsedTime;
      
      // Calculate workout statistics
      const totalSets = exercises.reduce((total, exercise) => 
        total + (exercise.sets ? exercise.sets.length : 0), 0
      );
      const totalReps = exercises.reduce((total, exercise) => 
        total + (exercise.sets ? exercise.sets.reduce((setTotal, set) => 
          setTotal + (set.reps || 0), 0) : 0), 0
      );
      const totalVolume = exercises.reduce((total, exercise) => 
        total + (exercise.sets ? exercise.sets.reduce((setTotal, set) => 
          setTotal + ((set.weight || 0) * (set.reps || 0)), 0) : 0), 0
      );

      // Update workout progress before ending
      updateWorkoutProgress(exercises, currentExerciseIndex);

      // Update the routine with new data
      const updatedRoutineData = {
        ...activeWorkout,
        exercises: exercises,
        updatedAt: new Date().toISOString()
      };

      const routineResult = await routineService.updateRoutine(activeWorkout.id, updatedRoutineData);
      
      if (routineResult.success) {
        // Also save the workout
        const now = new Date();
        const workoutData = {
          routineId: activeWorkout.id || null,
          routineName: activeWorkout.name,
          exercises: exercises,
          startTime: workoutStartTime.toISOString(),
          endTime: now.toISOString(),
          duration: finalElapsedTime,
          completedAt: now.toISOString(),
          date: getLocalDateString(now) // Add explicit date field for calendar
        };

        const workoutResult = await workoutService.addWorkout(user.uid, workoutData);
        
        // Save to local tracking service
        const trackingData = {
          startTime: workoutStartTime.toISOString(),
          duration: finalElapsedTime / 60, // Convert to minutes with decimal precision
          routineName: activeWorkout.name,
          exercises: exercises,
          totalVolume: totalVolume,
          totalSets: totalSets,
          totalReps: totalReps
        };
        
        await WorkoutTrackingService.saveWorkoutSession(trackingData);
        
        setShowEndWorkoutModal(false);
        
        // NOW end workout and stop timer right before navigation
        await endWorkout();
        
        // Navigate to post creation screen
        navigation.navigate('WorkoutPost', { 
          workoutData: {
            routineName: activeWorkout.name,
            duration: finalElapsedTime / 60, // Convert seconds to minutes
            exercises: exercises,
            totalVolume: totalVolume,
            totalSets: totalSets,
            totalReps: totalReps
          }
        });
      } else {
        Alert.alert('Error', 'Failed to update routine');
        setShowEndWorkoutModal(false);
      }
    } catch (error) {
      console.error('Error updating routine:', error);
      Alert.alert('Error', 'Failed to update routine');
      setShowEndWorkoutModal(false);
    }
  };

  const handleSaveAsRoutine = async () => {
    // Now proceed with saving as routine
    if (!routineName.trim()) {
      Alert.alert('Error', 'Please enter a routine name');
      return;
    }

    try {
      // Capture final elapsed time BEFORE ending workout (timer keeps running until now)
      const finalElapsedTime = elapsedTime;
      
      // Update workout progress before ending
      updateWorkoutProgress(exercises, currentExerciseIndex);
      
      // Calculate workout statistics
      const totalSets = exercises.reduce((total, exercise) => 
        total + (exercise.sets ? exercise.sets.length : 0), 0
      );
      const totalReps = exercises.reduce((total, exercise) => 
        total + (exercise.sets ? exercise.sets.reduce((setTotal, set) => 
          setTotal + (set.reps || 0), 0) : 0), 0
      );
      const totalVolume = exercises.reduce((total, exercise) => 
        total + (exercise.sets ? exercise.sets.reduce((setTotal, set) => 
          setTotal + ((set.weight || 0) * (set.reps || 0)), 0) : 0), 0
      );

      // Create new routine from the workout
      const newRoutine = {
        name: routineName.trim(),
        exercises: exercises,
        description: `Created from workout on ${new Date().toLocaleDateString()}`,
        createdAt: new Date().toISOString(),
        lastUsed: new Date().toISOString()
      };

      // Save the new routine
      const result = await routineService.addRoutine(user.uid, newRoutine);
      
      if (result.success) {
        // Save workout data
        const now = new Date();
        const workoutData = {
          routineId: result.routineId || null,
          routineName: routineName.trim(),
          exercises: exercises,
          startTime: workoutStartTime.toISOString(),
          endTime: now.toISOString(),
          duration: finalElapsedTime,
          completedAt: now.toISOString(),
          date: getLocalDateString(now), // Add explicit date field for calendar
          totalVolume: totalVolume,
          totalSets: totalSets,
          totalReps: totalReps
        };

        const workoutResult = await workoutService.addWorkout(user.uid, workoutData);
        
        // Save to local tracking service
        const trackingData = {
          startTime: workoutStartTime.toISOString(),
          duration: finalElapsedTime / 60, // Convert to minutes with decimal precision
          routineName: routineName.trim(),
          exercises: exercises,
          totalVolume: totalVolume,
          totalSets: totalSets,
          totalReps: totalReps
        };
        
        await WorkoutTrackingService.saveWorkoutSession(trackingData);
        
        setShowSaveRoutineModal(false);
        
        // NOW end workout and stop timer right before navigation
        await endWorkout();
        
        if (workoutResult.success) {
          // Navigate to post creation screen
          navigation.navigate('WorkoutPost', { 
            workoutData: {
              routineName: routineName.trim(),
              duration: finalElapsedTime / 60, // Convert seconds to minutes
              exercises: exercises,
              totalVolume: totalVolume,
              totalSets: totalSets,
              totalReps: totalReps
            }
          });
        } else {
          Alert.alert('Success', 'Routine saved, but failed to save workout');
          navigation.goBack();
        }
      } else {
        Alert.alert('Error', result.error);
      }
    } catch (error) {
      console.error('Error saving routine:', error);
      Alert.alert('Error', 'Failed to save routine');
    }
  };

  const handleEndEmptyWorkout = async () => {
    try {
      // Capture final elapsed time BEFORE ending workout (timer keeps running until now)
      const finalElapsedTime = elapsedTime;
      
      // Update workout progress before ending
      updateWorkoutProgress(exercises, currentExerciseIndex);

      if (exercises.length === 0) {
        // No exercises - calculate stats with zero values
        const workoutData = {
          routineName: 'Empty Workout',
          duration: finalElapsedTime / 60, // Convert seconds to minutes
          exercises: [],
          totalVolume: 0,
          totalSets: 0,
          totalReps: 0
        };
        
        // NOW end workout and stop timer right before navigation
        await endWorkout();
        
        // Navigate to post screen (user can skip)
        navigation.navigate('WorkoutPost', { workoutData });
      } else {
        // Has exercises - show options: save as routine or just end workout
        Alert.alert(
          'End Workout',
          'Would you like to save this workout as a routine for future use?',
          [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: 'Just End Workout', 
              onPress: () => {
                handleEndWorkoutWithoutSavingRoutine();
              }
            },
            { 
              text: 'Save as Routine', 
              onPress: () => {
                setShowSaveRoutineModal(true);
              }
            }
          ]
        );
      }
    } catch (error) {
      console.error('Error ending empty workout:', error);
      Alert.alert('Error', 'Failed to end workout');
    }
  };

  const handleEndWorkoutWithoutSavingRoutine = async () => {
    try {
      // Capture final elapsed time BEFORE ending workout (timer keeps running until now)
      const finalElapsedTime = elapsedTime;
      
      // Calculate workout statistics
      const totalSets = exercises.reduce((total, exercise) => 
        total + (exercise.sets ? exercise.sets.length : 0), 0
      );
      const totalReps = exercises.reduce((total, exercise) => 
        total + (exercise.sets ? exercise.sets.reduce((setTotal, set) => 
          setTotal + (set.reps || 0), 0) : 0), 0
      );
      const totalVolume = exercises.reduce((total, exercise) => 
        total + (exercise.sets ? exercise.sets.reduce((setTotal, set) => 
          setTotal + ((set.weight || 0) * (set.reps || 0)), 0) : 0), 0
      );

      // Save workout data (but not as a routine)
      const now = new Date();
      const workoutData = {
        routineName: 'Custom Workout',
        exercises: exercises,
        startTime: workoutStartTime.toISOString(),
        endTime: now.toISOString(),
        duration: finalElapsedTime,
        completedAt: now.toISOString(),
        date: getLocalDateString(now), // Add explicit date field for calendar
        totalVolume: totalVolume,
        totalSets: totalSets,
        totalReps: totalReps
      };

      const workoutResult = await workoutService.addWorkout(user.uid, workoutData);
      
      // Save to local tracking service
      const trackingData = {
        startTime: workoutStartTime.toISOString(),
        duration: finalElapsedTime / 60, // Convert to minutes with decimal precision
        routineName: 'Custom Workout',
        exercises: exercises,
        totalVolume: totalVolume,
        totalSets: totalSets,
        totalReps: totalReps
      };
      
      await WorkoutTrackingService.saveWorkoutSession(trackingData);
      
      // NOW end workout and stop timer right before navigation
      await endWorkout();
      
      // Always navigate to post screen (user can skip if they want)
      navigation.navigate('WorkoutPost', { 
        workoutData: {
          routineName: 'Custom Workout',
          duration: finalElapsedTime / 60, // Convert seconds to minutes
          exercises: exercises,
          totalVolume: totalVolume,
          totalSets: totalSets,
          totalReps: totalReps
        }
      });
    } catch (error) {
      console.error('Error ending workout:', error);
      Alert.alert('Error', 'Failed to save workout data');
      // Still navigate to post screen even if save failed
      navigation.navigate('WorkoutPost', { 
        workoutData: {
          routineName: 'Custom Workout',
          duration: elapsedTime / 60,
          exercises: exercises,
          totalVolume: 0,
          totalSets: 0,
          totalReps: 0
        }
      });
    }
  };

  const handleAddExercise = async () => {
    // Haptic feedback
    if (Haptics && Haptics.impactAsync) {
      try {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } catch (error) {
        console.error('Haptics error:', error);
      }
    }
    
    // Navigate to exercise selection screen
    navigation.navigate('AddExercise', {
      routineTitle: activeWorkout.name,
      existingExercises: exercises,
      onExercisesAdded: (newExercises) => {
        const exercisesWithSets = newExercises.map(exercise => ({
          ...exercise,
          sets: [{ weight: '', reps: '', type: 'normal', completed: false }],
          notes: '',
          restTimer: false
        }));
        const updatedExercises = [...exercises, ...exercisesWithSets];
        setExercises(updatedExercises);
        // IMPORTANT: Update the workout context so exercises don't disappear
        updateWorkoutProgress(updatedExercises, currentExerciseIndex);
        setHasChanges(true);
      }
    });
  };

  const handleReplaceExercise = () => {
    // Navigate to exercise selection screen for replacement
    navigation.navigate('AddExercise', {
      routineTitle: activeWorkout.name,
      existingExercises: exercises,
      replaceMode: true,
      replaceIndex: selectedExerciseIndex,
      onExercisesAdded: (newExercises) => {
        if (newExercises.length > 0) {
          const newExercise = newExercises[0];
          const updatedExercises = [...exercises];
          // Replace the exercise at selectedExerciseIndex, preserving sets and notes
          updatedExercises[selectedExerciseIndex] = {
            ...newExercise,
            sets: updatedExercises[selectedExerciseIndex].sets || [{ weight: '', reps: '', type: 'normal', completed: false }],
            notes: updatedExercises[selectedExerciseIndex].notes || '',
            restTimer: updatedExercises[selectedExerciseIndex].restTimer || false,
            unilateral: updatedExercises[selectedExerciseIndex].unilateral || false,
            rangeMode: updatedExercises[selectedExerciseIndex].rangeMode || false
          };
          setExercises(updatedExercises);
          updateWorkoutProgress(updatedExercises, currentExerciseIndex);
          setHasChanges(true);
        }
        setShowReplaceExercise(false);
      }
    });
  };

  const handleReorderDone = () => {
    setExercises(reorderableExercises);
    updateWorkoutProgress(reorderableExercises, currentExerciseIndex);
    setHasChanges(true);
    setShowReorderModal(false);
  };

  const handleReorderCancel = () => {
    setShowReorderModal(false);
    setReorderableExercises([]);
  };

  const moveExerciseInReorder = useCallback((fromIndex, toIndex) => {
    if (fromIndex === toIndex) return;
    
    setReorderableExercises(prev => {
      const newExercises = [...prev];
      const [movedExercise] = newExercises.splice(fromIndex, 1);
      newExercises.splice(toIndex, 0, movedExercise);
      return newExercises;
    });
  }, []);

  const handleAddSet = async (exerciseIndex) => {
    // Haptic feedback
    if (Haptics && Haptics.impactAsync) {
    try {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (error) {
        console.error('Haptics error:', error);
      }
    }
    
    const updatedExercises = [...exercises];
    updatedExercises[exerciseIndex].sets.push({ weight: '', reps: '', type: 'normal', completed: false });
    setExercises(updatedExercises);
    updateWorkoutProgress(updatedExercises, currentExerciseIndex);
    // Note: Adding sets during workout is workout logging, not routine structure modification
  };

  const handleSetChange = (exerciseIndex, setIndex, field, value) => {
    const updatedExercises = [...exercises];
    
    // If changing weight, convert from display unit to storage unit (lbs)
    if (field === 'weight' && value) {
      // Preserve trailing decimal point while user is typing
      const hasTrailingDecimal = value.endsWith('.');
      const numericValue = parseFloat(value);
      
      if (!isNaN(numericValue)) {
        const convertedValue = convertToStorageUnit(numericValue);
        // If original value had trailing decimal, preserve it in display format
        if (hasTrailingDecimal) {
          // Store the numeric value, but we'll display it with the decimal in the value prop
          updatedExercises[exerciseIndex].sets[setIndex][field] = convertedValue.toString();
          // Store a flag to preserve the decimal in display
          updatedExercises[exerciseIndex].sets[setIndex]._weightHasDecimal = true;
        } else {
          updatedExercises[exerciseIndex].sets[setIndex][field] = convertedValue.toString();
          updatedExercises[exerciseIndex].sets[setIndex]._weightHasDecimal = false;
        }
      } else if (value === '' || value === '.') {
        // Allow empty or just decimal point
        updatedExercises[exerciseIndex].sets[setIndex][field] = value;
        updatedExercises[exerciseIndex].sets[setIndex]._weightHasDecimal = (value === '.');
      } else {
        updatedExercises[exerciseIndex].sets[setIndex][field] = value;
        updatedExercises[exerciseIndex].sets[setIndex]._weightHasDecimal = false;
      }
    } else {
      updatedExercises[exerciseIndex].sets[setIndex][field] = value;
    }
    
    setExercises(updatedExercises);
    updateWorkoutProgress(updatedExercises, currentExerciseIndex);
    // Note: Changing weight/reps is workout logging, not routine structure modification
  };

  const handleRepRangeChange = (exerciseIndex, setIndex, type, value) => {
    const updatedExercises = [...exercises];
    const currentReps = updatedExercises[exerciseIndex].sets[setIndex].reps || '';
    const parts = currentReps.split('-');
    const minReps = parts[0] || '';
    const maxReps = parts[1] || '';
    
    let newReps;
    if (type === 'min') {
      newReps = `${value}-${maxReps}`;
    } else {
      newReps = `${minReps}-${value}`;
    }
    
    // Clean up the format (remove empty parts)
    if (newReps === '-') {
      newReps = '';
    } else if (newReps.endsWith('-')) {
      newReps = newReps.slice(0, -1);
    } else if (newReps.startsWith('-')) {
      newReps = newReps.slice(1);
    }
    
    updatedExercises[exerciseIndex].sets[setIndex].reps = newReps;
    setExercises(updatedExercises);
    // Note: Rep range changes are workout logging, not routine structure modification
  };

  const handleUnilateralRepRangeChange = (exerciseIndex, setIndex, side, type, value) => {
    const updatedExercises = [...exercises];
    const field = side === 'left' ? 'leftReps' : 'rightReps';
    const currentReps = updatedExercises[exerciseIndex].sets[setIndex][field] || '';
    const parts = currentReps.split('-');
    const minReps = parts[0] || '';
    const maxReps = parts[1] || '';
    
    let newReps;
    if (type === 'min') {
      newReps = `${value}-${maxReps}`;
    } else {
      newReps = `${minReps}-${value}`;
    }
    
    // Clean up the format (remove empty parts)
    if (newReps === '-') {
      newReps = '';
    } else if (newReps.endsWith('-')) {
      newReps = newReps.slice(0, -1);
    } else if (newReps.startsWith('-')) {
      newReps = newReps.slice(1);
    }
    
    updatedExercises[exerciseIndex].sets[setIndex][field] = newReps;
    setExercises(updatedExercises);
    // Note: Unilateral rep range changes are workout logging, not routine structure modification
  };

  const handleToggleSetCompleted = async (exerciseIndex, setIndex) => {
    const updatedExercises = [...exercises];
    const wasCompleted = updatedExercises[exerciseIndex].sets[setIndex].completed;
    updatedExercises[exerciseIndex].sets[setIndex].completed = !wasCompleted;
    setExercises(updatedExercises);
    updateWorkoutProgress(updatedExercises, currentExerciseIndex);
    
    // Haptic feedback
    if (Haptics && Haptics.impactAsync) {
      try {
        if (!wasCompleted) {
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        } else {
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
      } catch (error) {
        console.error('Haptics error:', error);
      }
    }
    
    // Animation only on checkbox
    const checkboxKey = `checkbox-${exerciseIndex}-${setIndex}`;
    if (!checkboxAnimations.current[checkboxKey]) {
      checkboxAnimations.current[checkboxKey] = {
        scale: new Animated.Value(1),
      };
    }
    
    // Quick pop animation on checkbox when toggling
      Animated.sequence([
      Animated.timing(checkboxAnimations.current[checkboxKey].scale, {
        toValue: 1.3,
        duration: 150,
          useNativeDriver: true,
        }),
      Animated.timing(checkboxAnimations.current[checkboxKey].scale, {
          toValue: 1,
        duration: 150,
          useNativeDriver: true,
        }),
      ]).start();

    // Start rest timer when completing a set (if rest timer is enabled for this exercise)
    const currentExercise = updatedExercises[exerciseIndex];
    if (!wasCompleted && currentExercise.restTimer && currentExercise.restTimerDuration) {
      startRestTimer(currentExercise.restTimerDuration);
    }
  };

  const handleRemoveExercise = (exerciseIndex) => {
    const updatedExercises = exercises.filter((_, index) => index !== exerciseIndex);
    setExercises(updatedExercises);
    setShowExerciseMenu(false);
    setHasChanges(true);
  };

  const handleExerciseMenu = (exerciseIndex) => {
    setSelectedExerciseIndex(exerciseIndex);
    setShowExerciseMenu(true);
  };

  const handleMoveUp = () => {
    if (selectedExerciseIndex > 0) {
      const updatedExercises = [...exercises];
      const temp = updatedExercises[selectedExerciseIndex];
      updatedExercises[selectedExerciseIndex] = updatedExercises[selectedExerciseIndex - 1];
      updatedExercises[selectedExerciseIndex - 1] = temp;
      setExercises(updatedExercises);
      setHasChanges(true);
    }
    setShowExerciseMenu(false);
  };

  const handleMoveDown = () => {
    if (selectedExerciseIndex < exercises.length - 1) {
      const updatedExercises = [...exercises];
      const temp = updatedExercises[selectedExerciseIndex];
      updatedExercises[selectedExerciseIndex] = updatedExercises[selectedExerciseIndex + 1];
      updatedExercises[selectedExerciseIndex + 1] = temp;
      setExercises(updatedExercises);
      setHasChanges(true);
    }
    setShowExerciseMenu(false);
  };

  const handleDeleteExercise = () => {
    Alert.alert(
      'Delete Exercise',
      'Are you sure you want to delete this exercise?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: () => handleRemoveExercise(selectedExerciseIndex)
        }
      ]
    );
  };

  const handleExerciseNotesChange = (exerciseIndex, value) => {
    const updatedExercises = [...exercises];
    updatedExercises[exerciseIndex].notes = value;
    setExercises(updatedExercises);
    // Note: Exercise notes are workout-specific logging, not routine structure modification
  };

  const handleUnilateralToggle = (exerciseIndex) => {
    const updatedExercises = [...exercises];
    updatedExercises[exerciseIndex].unilateral = !updatedExercises[exerciseIndex].unilateral;
    
    // If toggling to unilateral, convert existing reps to leftReps and rightReps
    if (updatedExercises[exerciseIndex].unilateral) {
      updatedExercises[exerciseIndex].sets = updatedExercises[exerciseIndex].sets.map(set => ({
        ...set,
        leftReps: set.leftReps || set.reps || '',
        rightReps: set.rightReps || set.reps || '',
      }));
    } else {
      // If toggling off, use the average or max of left/right as reps
      updatedExercises[exerciseIndex].sets = updatedExercises[exerciseIndex].sets.map(set => ({
        ...set,
        reps: set.leftReps || set.rightReps || set.reps || '',
      }));
    }
    
    setExercises(updatedExercises);
    setHasChanges(true);
  };

  const handleRangeModeToggle = (exerciseIndex) => {
    const updatedExercises = [...exercises];
    updatedExercises[exerciseIndex].rangeMode = !updatedExercises[exerciseIndex].rangeMode;
    setExercises(updatedExercises);
    setHasChanges(true);
  };

  const handleRestTimerPress = (exerciseIndex) => {
    const exercise = exercises[exerciseIndex];
    if (exercise.restTimer) {
      // If timer is enabled, turn it off
      const updatedExercises = [...exercises];
      updatedExercises[exerciseIndex].restTimer = false;
      updatedExercises[exerciseIndex].restTimerDuration = null;
      setExercises(updatedExercises);
      setHasChanges(true);
    } else {
      // If timer is disabled, show modal to set duration
      setSelectedExerciseIndexForTimer(exerciseIndex);
      setShowRestTimerModal(true);
      Animated.spring(restTimerModalSlideAnim, {
        toValue: 1,
        tension: 50,
        friction: 10,
        useNativeDriver: true,
      }).start();
    }
  };

  const handleRestTimerConfirm = () => {
    if (selectedExerciseIndexForTimer !== null) {
      const updatedExercises = [...exercises];
      updatedExercises[selectedExerciseIndexForTimer].restTimer = true;
      updatedExercises[selectedExerciseIndexForTimer].restTimerDuration = restTimerDuration;
      setExercises(updatedExercises);
      setHasChanges(true);
    }
    Animated.spring(restTimerModalSlideAnim, {
      toValue: 0,
      tension: 50,
      friction: 10,
      useNativeDriver: true,
    }).start(() => {
      setShowRestTimerModal(false);
      setSelectedExerciseIndexForTimer(null);
    });
  };

  const handleRestTimerOff = () => {
    if (selectedExerciseIndexForTimer !== null) {
      const updatedExercises = [...exercises];
      updatedExercises[selectedExerciseIndexForTimer].restTimer = false;
      updatedExercises[selectedExerciseIndexForTimer].restTimerDuration = 0;
      setExercises(updatedExercises);
      setHasChanges(true);
    }
    Animated.spring(restTimerModalSlideAnim, {
      toValue: 0,
      tension: 50,
      friction: 10,
      useNativeDriver: true,
    }).start(() => {
      setShowRestTimerModal(false);
      setSelectedExerciseIndexForTimer(null);
    });
  };

  const handleCloseRestTimerModal = () => {
    Animated.spring(restTimerModalSlideAnim, {
      toValue: 0,
      tension: 50,
      friction: 10,
      useNativeDriver: true,
    }).start(() => {
      setShowRestTimerModal(false);
      setSelectedExerciseIndexForTimer(null);
    });
  };

  const handleSetNumberPress = async (exerciseIndex, setIndex) => {
    // Haptic feedback
    if (Haptics && Haptics.impactAsync) {
    try {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (error) {
        console.error('Haptics error:', error);
      }
    }
    
    setSelectedSetInfo({ exerciseIndex, setIndex });
    setShowSetTypeModal(true);
  };

  const handleSetTypeSelect = async (setType) => {
    if (selectedSetInfo) {
      const { exerciseIndex, setIndex } = selectedSetInfo;
      
      // Create a deep copy to ensure immutability - only change the type, nothing else
      const updatedExercises = exercises.map((exercise, exIdx) => {
        if (exIdx === exerciseIndex) {
          // Only update the specific set's type, keep everything else exactly the same
          const updatedSets = exercise.sets.map((set, sIdx) => {
            if (sIdx === setIndex) {
              return { ...set, type: setType };
            }
            return set; // Keep all other sets exactly as they were
          });
          return { ...exercise, sets: updatedSets };
        }
        return exercise; // Keep all other exercises exactly as they were
      });
      
      // Haptic feedback
        try {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        } catch (error) {
        console.error('Haptics error:', error);
      }
      
      // Animation for set type change
      const animationKey = `${exerciseIndex}-${setIndex}`;
      if (!setAnimations.current) {
        setAnimations.current = {};
      }
      if (!setAnimations.current[animationKey]) {
        setAnimations.current[animationKey] = {
          scale: new Animated.Value(1),
        };
      }
      
      // Quick pop animation when changing set type
      Animated.sequence([
        Animated.timing(setAnimations.current[animationKey].scale, {
          toValue: 0.95,
          duration: 80,
          useNativeDriver: true,
        }),
        Animated.timing(setAnimations.current[animationKey].scale, {
          toValue: 1,
          duration: 80,
          useNativeDriver: true,
        }),
      ]).start();
      
      // Only update the set type - do not move, reorder, or change any other sets
      setExercises(updatedExercises);
      setHasChanges(true);
    }
    setShowSetTypeModal(false);
    setSelectedSetInfo(null);
  };

  const handleRemoveSet = async (exerciseIndex, setIndex) => {
    const updatedExercises = [...exercises];
    updatedExercises[exerciseIndex].sets.splice(setIndex, 1);
    setExercises(updatedExercises);
    setHasChanges(true);
    
    // Reset swipe state
    const setId = `${exerciseIndex}-${setIndex}`;
    setSetSwipeTranslateX(prev => {
      const newState = { ...prev };
      delete newState[setId];
      return newState;
    });
    setSwipedSetId(null);
    
    // Haptic feedback
    if (Haptics && Haptics.impactAsync) {
      try {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } catch (error) {
        console.error('Haptics error:', error);
      }
    }
  };

  const handleRemoveSetFromModal = () => {
    if (selectedSetInfo) {
      const { exerciseIndex, setIndex } = selectedSetInfo;
      handleRemoveSet(exerciseIndex, setIndex);
    }
    setShowSetTypeModal(false);
    setSelectedSetInfo(null);
  };

  const calculateSetCount = () => {
    return exercises.reduce((total, exercise) => total + (exercise.sets?.length || 0), 0);
  };

  const calculateVolume = () => {
    // Calculate total volume (weight × reps) across all exercises
    return exercises.reduce((total, exercise) => {
      const exerciseVolume = exercise.sets?.reduce((setTotal, set) => {
        const weight = parseFloat(set.weight) || 0;
        const reps = parseFloat(set.reps) || 0;
        return setTotal + (weight * reps);
      }, 0) || 0;
      return total + exerciseVolume;
    }, 0);
  };

  const getNormalSetNumber = (sets, currentSetIndex) => {
    const normalSetsBefore = sets.slice(0, currentSetIndex).filter(set => set.type === 'normal').length;
    return normalSetsBefore + 1;
  };

  const handleRepsHeaderPress = () => {
    setRepsMode(repsMode === 'reps' ? 'range' : 'reps');
  };

  if (!activeWorkout) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Loading...</Text>
        </View>
      </View>
    );
  }

  return (
    <PanGestureHandler
      ref={panRef}
      onGestureEvent={onGestureEvent}
      onHandlerStateChange={onHandlerStateChange}
    >
      <View style={styles.container}>
        <Animated.View style={[styles.contentContainer, { transform: [{ translateY }] }]}>
          {/* Header */}
          <View style={styles.header}>
          <TouchableOpacity 
            onPress={() => {
              minimizeWorkout();
              navigation.goBack();
            }}
            style={styles.downArrowButton}
          >
            <Ionicons name="chevron-down" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {showTimerInHeader ? formatTime(elapsedTime) : (isEmptyWorkout ? 'Empty Workout' : 'Workout')}
          </Text>
          <View style={styles.headerRight}>
            <TouchableOpacity onPress={handleEndWorkout} style={styles.endButtonTouchable}>
              <Text style={styles.endButtonText}>End Workout</Text>
            </TouchableOpacity>
          </View>
        </View>

      {/* Exercises Section */}
      <ScrollView 
        style={styles.exercisesSection} 
        contentContainerStyle={styles.scrollViewContent}
        showsVerticalScrollIndicator={false}
        onScroll={(event) => {
          const scrollY = event.nativeEvent.contentOffset.y;
          // Show timer when scrolled past stats and title (approximately 50px)
          setShowTimerInHeader(scrollY > 50);
        }}
        scrollEventThrottle={16}
      >
        {/* Stats Bar with Timer */}
        <View style={styles.statsBar}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{formatTime(elapsedTime)}</Text>
            <Text style={styles.statLabel}>Workout Time</Text>
          </View>
          <View style={styles.statSeparator} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{exercises.length}</Text>
            <Text style={styles.statLabel}>Exercises</Text>
          </View>
          <View style={styles.statSeparator} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{calculateSetCount()}</Text>
            <Text style={styles.statLabel}>Sets</Text>
          </View>
          <View style={styles.statSeparator} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{calculateVolume().toLocaleString()}</Text>
            <Text style={styles.statLabel}>Volume</Text>
          </View>
        </View>

        {/* Routine Title */}
        <View style={styles.titleSection}>
          <Text style={styles.titleText}>{activeWorkout.name}</Text>
          <Text style={styles.fromText}>
            by {routineCreator}
          </Text>
          <View style={styles.titleSeparator} />
        </View>
        {exercises.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="barbell-outline" size={80} color="#6B7280" />
            <Text style={styles.emptyStateText}>
              {isEmptyWorkout 
                ? 'Start your workout by adding exercises!' 
                : 'No exercises in this routine.'
              }
            </Text>
            {isEmptyWorkout && (
              <TouchableOpacity 
                style={styles.addFirstExerciseButton}
                onPress={handleAddExercise}
              >
                <Ionicons name="add" size={20} color="#FFFFFF" />
                <Text style={styles.addFirstExerciseText}>Add Exercise</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <View style={styles.exercisesList}>
            {exercises.map((exercise, exerciseIndex) => (
              <View key={exerciseIndex} style={{ width: '100%' }}>
                <View style={styles.exerciseCard}>
                  {/* Exercise Header */}
                  <View style={styles.exerciseHeader}>
                    <View style={styles.exerciseImageContainer}>
                      {exercise.imageFilename ? (
                        (() => {
                          const imageSource = getWorkoutImageSource(exercise.imageFilename);
                          return imageSource ? (
                            <Image source={imageSource} style={styles.exerciseImage} resizeMode="cover" />
                          ) : (
                            <View style={styles.exerciseIcon}>
                              <View style={styles.exerciseIconPlaceholder} />
                            </View>
                          );
                        })()
                      ) : exercise.photo ? (
                        <Image source={{ uri: exercise.photo }} style={styles.exerciseImage} resizeMode="cover" />
                      ) : (
                        <View style={styles.exerciseIcon}>
                          <View style={styles.exerciseIconPlaceholder} />
                        </View>
                      )}
                    </View>
                    <View style={styles.exerciseTitleContainer}>
                      <TouchableOpacity 
                        onPress={() => {
                          console.log('Navigating to ExerciseDetail with exercise:', exercise);
                          navigation.navigate('ExerciseDetail', { exercise: exercise });
                        }}
                        style={styles.exerciseTitleTouchable}
                      >
                        <Text style={styles.exerciseTitle}>{exercise.name}</Text>
                      </TouchableOpacity>
                    </View>
                    <TouchableOpacity 
                      style={styles.exerciseMenu}
                      onPress={() => handleExerciseMenu(exerciseIndex)}
                    >
                      <Ionicons name="ellipsis-vertical" size={20} color="#9CA3AF" />
                    </TouchableOpacity>
                  </View>

                  {/* Exercise Controls */}
                  <View style={styles.exerciseControlsContainer}>
                    <TouchableOpacity onPress={() => handleRestTimerPress(exerciseIndex)}>
                      <Text style={styles.exerciseControlText}>
                        Rest Timer: {exercise.restTimer ? 'ON' : 'OFF'}
                        {exercise.restTimer && exercise.restTimerDuration && (
                          <Text style={styles.restTimerCountdown}> • {Math.floor(exercise.restTimerDuration / 60)}:{(exercise.restTimerDuration % 60).toString().padStart(2, '0')}</Text>
                        )}
                        {activeRestTimer && exerciseIndex === currentExerciseIndex && (
                          <Text style={styles.restTimerCountdown}> • {formatRestTimer(restTimerTime)}</Text>
                        )}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleUnilateralToggle(exerciseIndex)}>
                      <Text style={styles.exerciseControlText}>
                        Unilateral Mode: {exercise.unilateral ? 'ON' : 'OFF'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleRangeModeToggle(exerciseIndex)}>
                      <Text style={styles.exerciseControlText}>
                        Range Mode: {exercise.rangeMode ? 'ON' : 'OFF'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* Exercise Notes */}
                  <View style={styles.exerciseNotesSection}>
                    <TextInput
                      style={styles.exerciseNotesInput}
                      placeholder="Add exercise notes here"
                      placeholderTextColor="#9CA3AF"
                      value={exercise.notes || ''}
                      onChangeText={(value) => handleExerciseNotesChange(exerciseIndex, value)}
                      multiline
                    />
                  </View>
                </View>

                {/* Sets Table - Outside exerciseCard for full width */}
                <View style={styles.setsTable}>
                  <View style={styles.setsHeader}>
                    <Text style={styles.setsHeaderText}>SET</Text>
                    <Text style={styles.setsHeaderText}>LBS</Text>
                    {exercise.unilateral ? (
                      <>
                        <Text style={styles.setsHeaderText}>LEFT</Text>
                        <Text style={styles.setsHeaderText}>RIGHT</Text>
                      </>
                    ) : (
                      <Text style={styles.setsHeaderText}>REPS</Text>
                    )}
                    <Text style={styles.setsHeaderText}>✓</Text>
                  </View>
                    
                    {exercise.sets?.map((set, setIndex) => {
                      const animationKey = `${exerciseIndex}-${setIndex}`;
                      if (!setAnimations.current) {
                        setAnimations.current = {};
                      }
                      if (!setAnimations.current[animationKey]) {
                        setAnimations.current[animationKey] = {
                          scale: new Animated.Value(1),
                        };
                      }
                      const setTypeAnim = setAnimations.current[animationKey];
                      const checkboxKey = `checkbox-${exerciseIndex}-${setIndex}`;
                      const checkboxAnim = checkboxAnimations.current[checkboxKey] || { scale: new Animated.Value(1) };
                      if (!checkboxAnimations.current[checkboxKey]) {
                        checkboxAnimations.current[checkboxKey] = checkboxAnim;
                      }
                      
                      return (
                        <View 
                          key={setIndex}
                          style={[
                            styles.setRow, 
                            setIndex % 2 === 1 && styles.setRowAlternate,
                            set.completed && styles.setRowCompleted,
                          ]}
                        >
                        <TouchableOpacity 
                          style={styles.setNumberContainer}
                          onPress={async () => {
                            if (Haptics && Haptics.impactAsync) {
                              try {
                                await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                              } catch (error) {
                                console.error('Haptics error:', error);
                              }
                            }
                            handleSetNumberPress(exerciseIndex, setIndex);
                          }}
                        >
                          <Animated.View 
                            style={[
                              styles.setTypeIndicator, 
                              styles[`${set.type}SetIndicator`],
                              {
                                transform: [{ scale: setTypeAnim.scale }]
                              }
                            ]}
                          >
                            <Text style={[
                              styles.setTypeText,
                              styles[`${set.type}SetText`]
                            ]}>
                              {set.type === 'warmup' ? 'W' : 
                               set.type === 'normal' ? getNormalSetNumber(exercise.sets, setIndex) : 
                               set.type === 'failure' ? 'F' : 
                               set.type === 'dropset' ? 'D' : setIndex + 1}
                            </Text>
                          </Animated.View>
                        </TouchableOpacity>
                        <View style={styles.weightInputContainer}>
                          <TextInput
                            style={styles.setInput}
                            placeholder="-"
                            placeholderTextColor="#6B7280"
                            value={set.weight ? (() => {
                              // Check if we need to preserve trailing decimal
                              if (set._weightHasDecimal && set.weight && !isNaN(parseFloat(set.weight))) {
                                const displayValue = convertToDisplayUnit(parseFloat(set.weight), 'lbs');
                                return displayValue.toString() + '.';
                              }
                              const displayValue = convertToDisplayUnit(parseFloat(set.weight), 'lbs');
                              // Only show decimal if it's not a whole number
                              return displayValue % 1 === 0 ? displayValue.toString() : displayValue.toFixed(1);
                            })() : (set.weight === '.' ? '.' : '')}
                            onChangeText={(value) => handleSetChange(exerciseIndex, setIndex, 'weight', value)}
                            keyboardType="decimal-pad"
                          />
                        </View>
                        {exercise.unilateral ? (
                          exercise.rangeMode ? (
                            <>
                              <View style={styles.repInputContainer}>
                                <View style={styles.repRangeContainer}>
                                  <TextInput
                                    style={styles.repRangeInput}
                                    placeholder="8"
                                    placeholderTextColor="#6B7280"
                                    value={set.leftReps ? set.leftReps.split('-')[0] : ''}
                                    onChangeText={(value) => handleUnilateralRepRangeChange(exerciseIndex, setIndex, 'left', 'min', value)}
                                    keyboardType="numeric"
                                    autoCorrect={false}
                                    autoCapitalize="none"
                                  />
                                  <Text style={styles.repRangeDash}>-</Text>
                                  <TextInput
                                    style={styles.repRangeInput}
                                    placeholder="12"
                                    placeholderTextColor="#6B7280"
                                    value={set.leftReps ? set.leftReps.split('-')[1] : ''}
                                    onChangeText={(value) => handleUnilateralRepRangeChange(exerciseIndex, setIndex, 'left', 'max', value)}
                                    keyboardType="numeric"
                                    autoCorrect={false}
                                    autoCapitalize="none"
                                  />
                                </View>
                              </View>
                              <View style={styles.repInputContainer}>
                                <View style={styles.repRangeContainer}>
                                  <TextInput
                                    style={styles.repRangeInput}
                                    placeholder="8"
                                    placeholderTextColor="#6B7280"
                                    value={set.rightReps ? set.rightReps.split('-')[0] : ''}
                                    onChangeText={(value) => handleUnilateralRepRangeChange(exerciseIndex, setIndex, 'right', 'min', value)}
                                    keyboardType="numeric"
                                    autoCorrect={false}
                                    autoCapitalize="none"
                                  />
                                  <Text style={styles.repRangeDash}>-</Text>
                                  <TextInput
                                    style={styles.repRangeInput}
                                    placeholder="12"
                                    placeholderTextColor="#6B7280"
                                    value={set.rightReps ? set.rightReps.split('-')[1] : ''}
                                    onChangeText={(value) => handleUnilateralRepRangeChange(exerciseIndex, setIndex, 'right', 'max', value)}
                                    keyboardType="numeric"
                                    autoCorrect={false}
                                    autoCapitalize="none"
                                  />
                                </View>
                              </View>
                            </>
                          ) : (
                            <>
                              <View style={styles.repInputContainer}>
                                <TextInput
                                  style={styles.setInput}
                                  placeholder="-"
                                  placeholderTextColor="#6B7280"
                                  value={set.leftReps}
                                  onChangeText={(value) => handleSetChange(exerciseIndex, setIndex, 'leftReps', value)}
                                  keyboardType="numeric"
                                />
                              </View>
                              <View style={styles.repInputContainer}>
                                <TextInput
                                  style={styles.setInput}
                                  placeholder="-"
                                  placeholderTextColor="#6B7280"
                                  value={set.rightReps}
                                  onChangeText={(value) => handleSetChange(exerciseIndex, setIndex, 'rightReps', value)}
                                  keyboardType="numeric"
                                />
                              </View>
                            </>
                          )
                        ) : exercise.rangeMode ? (
                          <View style={styles.repInputContainer}>
                            <View style={styles.repRangeContainer}>
                              <TextInput
                                style={styles.repRangeInput}
                                placeholder="8"
                                placeholderTextColor="#6B7280"
                                value={set.reps ? set.reps.split('-')[0] : ''}
                                onChangeText={(value) => handleRepRangeChange(exerciseIndex, setIndex, 'min', value)}
                                keyboardType="numeric"
                                autoCorrect={false}
                                autoCapitalize="none"
                              />
                            <Text style={styles.repRangeDash}>-</Text>
                              <TextInput
                                style={styles.repRangeInput}
                                placeholder="12"
                                placeholderTextColor="#6B7280"
                                value={set.reps ? set.reps.split('-')[1] : ''}
                                onChangeText={(value) => handleRepRangeChange(exerciseIndex, setIndex, 'max', value)}
                                keyboardType="numeric"
                                autoCorrect={false}
                                autoCapitalize="none"
                              />
                            </View>
                          </View>
                        ) : (
                          <View style={styles.repInputContainer}>
                            <TextInput
                              style={styles.setInput}
                              placeholder="-"
                              placeholderTextColor="#6B7280"
                              value={set.reps}
                              onChangeText={(value) => handleSetChange(exerciseIndex, setIndex, 'reps', value)}
                              keyboardType="numeric"
                            />
                          </View>
                        )}
                        <TouchableOpacity 
                          style={styles.checkmarkContainer}
                          onPress={() => handleToggleSetCompleted(exerciseIndex, setIndex)}
                        >
                          <Animated.View 
                            style={[
                              styles.checkbox, 
                              set.completed && styles.checkboxChecked,
                              {
                                transform: [{ scale: checkboxAnim.scale }]
                              }
                            ]}
                          >
                            <Ionicons name="checkmark" size={16} color="#FFFFFF" style={{ opacity: set.completed ? 1 : 0.3 }} />
                        </Animated.View>
                        </TouchableOpacity>
                        </View>
                      );
                    })}

                  {/* Add Set Button */}
                  <TouchableOpacity 
                    style={styles.addSetButton}
                    onPress={() => handleAddSet(exerciseIndex)}
                  >
                    <Ionicons name="add" size={20} color="#FFFFFF" />
                    <Text style={styles.addSetText}>Add Set</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}

            {/* Bottom Buttons - Inside ScrollView */}
            <View style={styles.bottomSection}>
              {exercises.length > 0 && (
                <TouchableOpacity style={styles.discardButtonBottom} onPress={handleDiscardWorkout}>
                  <Text style={styles.discardButtonText}>Discard</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity style={styles.addExerciseButton} onPress={handleAddExercise}>
                <Text style={styles.addExerciseText}>Add exercise</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>


      {/* Rest Timer Controls */}
      {activeRestTimer && (
        BlurView ? (
          <BlurView intensity={80} tint="dark" style={styles.restTimerControls}>
            <View style={styles.restTimerDisplay}>
              <Text style={styles.restTimerText}>{formatRestTimer(restTimerTime)}</Text>
            </View>
            <View style={styles.restTimerButtons}>
              <TouchableOpacity 
                style={styles.restTimerButton}
                onPress={stopRestTimer}
              >
                <Text style={styles.restTimerButtonText}>Skip</Text>
              </TouchableOpacity>
            </View>
          </BlurView>
        ) : (
        <View style={styles.restTimerControls}>
          <View style={styles.restTimerDisplay}>
            <Text style={styles.restTimerText}>{formatRestTimer(restTimerTime)}</Text>
          </View>
          <View style={styles.restTimerButtons}>
            <TouchableOpacity 
              style={styles.restTimerButton}
              onPress={stopRestTimer}
            >
              <Text style={styles.restTimerButtonText}>Skip</Text>
            </TouchableOpacity>
          </View>
        </View>
        )
      )}

      {/* Rest Timer Time Selection Modal */}
      <Modal
        visible={showRestTimerModal}
        transparent={true}
        animationType="none"
        onRequestClose={handleCloseRestTimerModal}
      >
        {BlurView ? (
          <BlurView intensity={80} tint="dark" style={StyleSheet.absoluteFill}>
        <TouchableOpacity 
          style={styles.restTimerModalOverlay}
          activeOpacity={1}
          onPress={handleCloseRestTimerModal}
        >
          <Animated.View 
            style={[
              styles.restTimerModalContent,
              {
                transform: [{
                  translateY: restTimerModalSlideAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [600, 0]
                  })
                }]
              }
            ]}
            onStartShouldSetResponder={() => true}
          >
                <TouchableOpacity activeOpacity={1} onPress={(e) => e.stopPropagation()}>
            <View style={styles.restTimerModalContainer}>
              <View style={styles.restTimerModalHandle} />
              <Text style={styles.restTimerModalTitle}>
                Rest Timer for {selectedExerciseIndexForTimer !== null ? exercises[selectedExerciseIndexForTimer]?.name : 'Exercise'}
              </Text>
              
              <View style={styles.restTimerTimeSelector}>
                <View style={styles.timePickerContainer}>
                  <Text style={styles.timePickerLabel}>Minutes</Text>
                  <View style={styles.timePickerRow}>
                    <TouchableOpacity 
                      style={styles.timePickerButton}
                      onPress={() => setRestTimerDuration(Math.max(30, restTimerDuration - 30))}
                    >
                      <Ionicons name="remove" size={20} color="#FFFFFF" />
                    </TouchableOpacity>
                    <Text style={styles.timePickerValue}>
                      {Math.floor(restTimerDuration / 60)}:{(restTimerDuration % 60).toString().padStart(2, '0')}
                    </Text>
                    <TouchableOpacity 
                      style={styles.timePickerButton}
                      onPress={() => setRestTimerDuration(Math.min(600, restTimerDuration + 30))}
                    >
                      <Ionicons name="add" size={20} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.timePickerSubtext}>30 second increments</Text>
                </View>
              </View>

              <View style={styles.restTimerModalButtons}>
                <TouchableOpacity 
                  style={styles.restTimerModalButton}
                  onPress={handleCloseRestTimerModal}
                >
                  <Text style={styles.restTimerModalButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.restTimerModalButton, styles.restTimerModalButtonOff]}
                  onPress={handleRestTimerOff}
                >
                  <Text style={[styles.restTimerModalButtonText, styles.restTimerModalButtonTextOff]}>Turn OFF</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.restTimerModalButton, styles.restTimerModalButtonPrimary]}
                  onPress={handleRestTimerConfirm}
                >
                  <Text style={[styles.restTimerModalButtonText, styles.restTimerModalButtonTextPrimary]}>Set Timer</Text>
                </TouchableOpacity>
              </View>
            </View>
                </TouchableOpacity>
          </Animated.View>
        </TouchableOpacity>
          </BlurView>
        ) : (
          <TouchableOpacity 
            style={styles.restTimerModalOverlay}
            activeOpacity={1}
            onPress={handleCloseRestTimerModal}
          >
            <Animated.View 
              style={[
                styles.restTimerModalContent,
                {
                  transform: [{
                    translateY: restTimerModalSlideAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [600, 0]
                    })
                  }]
                }
              ]}
              onStartShouldSetResponder={() => true}
            >
            <View style={styles.restTimerModalContainer}>
              <View style={styles.restTimerModalHandle} />
              <Text style={styles.restTimerModalTitle}>
                Rest Timer for {selectedExerciseIndexForTimer !== null ? exercises[selectedExerciseIndexForTimer]?.name : 'Exercise'}
              </Text>
              
              <View style={styles.restTimerTimeSelector}>
                <View style={styles.timePickerContainer}>
                  <Text style={styles.timePickerLabel}>Minutes</Text>
                  <View style={styles.timePickerRow}>
                    <TouchableOpacity 
                      style={styles.timePickerButton}
                      onPress={() => setRestTimerDuration(Math.max(30, restTimerDuration - 30))}
                    >
                      <Ionicons name="remove" size={20} color="#FFFFFF" />
                    </TouchableOpacity>
                    <Text style={styles.timePickerValue}>
                      {Math.floor(restTimerDuration / 60)}:{(restTimerDuration % 60).toString().padStart(2, '0')}
                    </Text>
                    <TouchableOpacity 
                      style={styles.timePickerButton}
                      onPress={() => setRestTimerDuration(Math.min(600, restTimerDuration + 30))}
                    >
                      <Ionicons name="add" size={20} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.timePickerSubtext}>30 second increments</Text>
                </View>
              </View>

              <View style={styles.restTimerModalButtons}>
                <TouchableOpacity 
                  style={styles.restTimerModalButton}
                  onPress={handleCloseRestTimerModal}
                >
                  <Text style={styles.restTimerModalButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.restTimerModalButton, styles.restTimerModalButtonOff]}
                  onPress={handleRestTimerOff}
                >
                  <Text style={[styles.restTimerModalButtonText, styles.restTimerModalButtonTextOff]}>Turn OFF</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.restTimerModalButton, styles.restTimerModalButtonPrimary]}
                  onPress={handleRestTimerConfirm}
                >
                  <Text style={[styles.restTimerModalButtonText, styles.restTimerModalButtonTextPrimary]}>Set Timer</Text>
                </TouchableOpacity>
              </View>
            </View>
          </Animated.View>
        </TouchableOpacity>
        )}
      </Modal>

      {/* End Workout Modal */}
      <Modal
        visible={showEndWorkoutModal}
        transparent={true}
        animationType="fade"
        onRequestClose={handleCancelEndWorkout}
      >
        <TouchableOpacity 
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={handleCancelEndWorkout}
        >
          <View style={styles.endWorkoutModalContainer}>
            <Text style={styles.endWorkoutModalTitle}>End Workout</Text>
            <Text style={styles.endWorkoutModalDescription}>
              {hasChanges 
                ? "You've made changes to this routine. Would you like to keep the original routine or update it with your changes?"
                : "Are you sure you want to end this workout?"
              }
            </Text>
            
            {/* Display changes list */}
            {hasChanges && workoutChanges.length > 0 && (
              <View style={styles.changesListContainer}>
                <Text style={styles.changesListTitle}>Changes made:</Text>
                <View style={styles.changesList}>
                  {workoutChanges.map((change, index) => (
                    <Text key={index} style={styles.changeItem}>
                      • {change}
                    </Text>
                  ))}
                </View>
              </View>
            )}
            
            {/* Inline buttons: Keep Original and Update Routine */}
            {hasChanges && (
              <View style={styles.endWorkoutModalButtonsInline}>
                <TouchableOpacity 
                  style={styles.endWorkoutModalButtonTextOnly}
                  onPress={handleKeepOriginal}
                >
                  <Text style={styles.endWorkoutModalButtonBlueText}>
                    Keep Original
                  </Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.endWorkoutModalButtonTextOnly}
                  onPress={handleUpdateRoutine}
                >
                  <Text style={styles.endWorkoutModalButtonTextPink}>
                    Update Routine
                  </Text>
                </TouchableOpacity>
              </View>
            )}
            
            {!hasChanges && (
              <TouchableOpacity 
                style={styles.endWorkoutModalButtonTextOnly}
                onPress={handleKeepOriginal}
              >
                <Text style={styles.endWorkoutModalButtonBlueText}>
                  End Workout
                </Text>
              </TouchableOpacity>
            )}
            
            {/* Cancel button at bottom */}
            <TouchableOpacity 
              style={styles.endWorkoutModalButtonTextOnly}
              onPress={handleCancelEndWorkout}
            >
              <Text style={styles.endWorkoutModalButtonRedText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Save Routine Modal */}
      <Modal
        visible={showSaveRoutineModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowSaveRoutineModal(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowSaveRoutineModal(false)}
        >
          <View style={styles.endWorkoutModalContainer}>
            <Text style={styles.endWorkoutModalTitle}>Save as Routine</Text>
            <Text style={styles.endWorkoutModalDescription}>
              Give your workout a name to save it as a routine for future use.
            </Text>
            
            <TextInput
              style={styles.routineNameInput}
              placeholder="Enter routine name..."
              placeholderTextColor="#9CA3AF"
              value={routineName}
              onChangeText={setRoutineName}
              autoFocus={true}
              maxLength={50}
            />
            
            <View style={styles.endWorkoutModalButtons}>
              <TouchableOpacity 
                style={styles.endWorkoutModalButton}
                onPress={() => setShowSaveRoutineModal(false)}
              >
                <Text style={styles.endWorkoutModalButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.endWorkoutModalButton, styles.endWorkoutModalButtonPrimary]}
                onPress={handleSaveAsRoutine}
              >
                <Text style={[styles.endWorkoutModalButtonText, styles.endWorkoutModalButtonTextPrimary]}>
                  Save Routine
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Exercise Menu Modal */}
      <Modal
        visible={showExerciseMenu}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowExerciseMenu(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowExerciseMenu(false)}
        >
          <View style={styles.menuContainer}>
            <TouchableOpacity 
              style={styles.menuItem}
              onPress={() => {
                setShowExerciseMenu(false);
                setReorderableExercises([...exercises]);
                setShowReorderModal(true);
              }}
            >
              <Ionicons name="swap-vertical" size={20} color="#FFFFFF" />
              <Text style={styles.menuItemText}>
                Reorder Exercises
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.menuItem}
              onPress={() => {
                setShowExerciseMenu(false);
                handleReplaceExercise();
              }}
            >
              <Ionicons name="swap-horizontal" size={20} color="#FFFFFF" />
              <Text style={styles.menuItemText}>
                Replace Exercise
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.menuItem} onPress={handleDeleteExercise}>
              <Ionicons name="trash-outline" size={20} color="#EF4444" />
              <Text style={[styles.menuItemText, styles.deleteMenuItemText]}>Delete</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Set Type Modal */}
      <Modal
        visible={showSetTypeModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowSetTypeModal(false)}
      >
        <TouchableOpacity 
          style={styles.setTypeModalOverlay}
          activeOpacity={1}
          onPress={() => setShowSetTypeModal(false)}
        >
          <View style={styles.setTypeModalContainer}>
            <View style={styles.setTypeModalHandle} />
            <Text style={styles.setTypeModalTitle}>Select Set Type</Text>
            
            <TouchableOpacity 
              style={styles.setTypeOption}
              onPress={() => handleSetTypeSelect('warmup')}
            >
              <Text style={[styles.setTypeIconText, styles.warmupSetText]}>W</Text>
              <View style={styles.setTypeTextContainer}>
                <Text style={styles.setTypeOptionText}>Warm Up Set</Text>
                <Text style={styles.setTypeDescription}>Light weight to prepare muscles</Text>
              </View>
            </TouchableOpacity>
            <View style={styles.setTypeDivider} />

            <TouchableOpacity 
              style={styles.setTypeOption}
              onPress={() => handleSetTypeSelect('normal')}
            >
              <Text style={[styles.setTypeIconText, styles.normalSetText]}>1</Text>
              <View style={styles.setTypeTextContainer}>
                <Text style={styles.setTypeOptionText}>Normal Set</Text>
                <Text style={styles.setTypeDescription}>Regular working set with target reps</Text>
              </View>
            </TouchableOpacity>
            <View style={styles.setTypeDivider} />

            <TouchableOpacity 
              style={styles.setTypeOption}
              onPress={() => handleSetTypeSelect('failure')}
            >
              <Text style={[styles.setTypeIconText, styles.failureSetText]}>F</Text>
              <View style={styles.setTypeTextContainer}>
                <Text style={styles.setTypeOptionText}>Failure Set</Text>
                <Text style={styles.setTypeDescription}>Push to complete muscle failure</Text>
              </View>
            </TouchableOpacity>
            <View style={styles.setTypeDivider} />

            <TouchableOpacity 
              style={styles.setTypeOption}
              onPress={() => handleSetTypeSelect('dropset')}
            >
              <Text style={[styles.setTypeIconText, styles.dropsetSetText]}>D</Text>
              <View style={styles.setTypeTextContainer}>
                <Text style={styles.setTypeOptionText}>Drop Set</Text>
                <Text style={styles.setTypeDescription}>Reduce weight and continue without rest</Text>
              </View>
            </TouchableOpacity>
            <View style={styles.setTypeDivider} />

            <TouchableOpacity 
              style={styles.setTypeOption}
              onPress={handleRemoveSetFromModal}
            >
              <Ionicons name="close" size={20} color="#EF4444" />
              <View style={styles.setTypeTextContainer}>
                <Text style={[styles.setTypeOptionText, styles.removeSetText]}>Remove Set</Text>
                <Text style={styles.setTypeDescription}>Delete this set from the exercise</Text>
              </View>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Reorder Exercises Modal */}
      <Modal
        visible={showReorderModal}
        transparent={true}
        animationType="slide"
        onRequestClose={handleReorderCancel}
      >
        <View style={styles.reorderModalOverlay}>
          <View style={styles.reorderModalContainer}>
            <View style={styles.reorderModalHeader}>
              <Text style={styles.reorderModalTitle}>Reorder Exercises</Text>
              <TouchableOpacity onPress={handleReorderCancel}>
                <Ionicons name="close" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
            
            <View style={styles.reorderScrollView}>
              {reorderableExercises.map((exercise, index) => (
                <ReorderableExerciseItem
                  key={`${exercise.id || exercise.name}-${index}`}
                  exercise={exercise}
                  index={index}
                  onMove={moveExerciseInReorder}
                  totalItems={reorderableExercises.length}
                  exerciseId={exercise.id || exercise.name}
                />
              ))}
            </View>
            
            <View style={styles.reorderModalFooter}>
              <TouchableOpacity
                style={styles.reorderCancelButton}
                onPress={handleReorderCancel}
              >
                <Text style={styles.reorderCancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.reorderDoneButton}
                onPress={handleReorderDone}
              >
                <Text style={styles.reorderDoneButtonText}>Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
        </Animated.View>
      </View>
    </PanGestureHandler>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  contentContainer: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 0,
    paddingTop: 60,
    paddingBottom: 12,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  minimizeButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#374151',
    justifyContent: 'center',
    alignItems: 'center',
  },
  minimizeButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
  cancelButton: {
    fontSize: 16,
    color: '#EF4444',
    fontWeight: '500',
  },
  downArrowButton: {
    padding: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  endButtonTouchable: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  endButtonText: {
    fontSize: 16,
    color: '#EF4444',
    fontWeight: '500',
  },
  statsBar: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 0,
    paddingVertical: 10,
    backgroundColor: '#000000',
    marginHorizontal: 0,
    marginBottom: 12,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statSeparator: {
    width: 1,
    height: 40,
    backgroundColor: '#2C2C2E',
    marginHorizontal: 8,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 2,
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: '#8E8E93',
    letterSpacing: -0.2,
    textAlign: 'center',
  },
  titleSection: {
    paddingHorizontal: 16,
    marginBottom: 12,
    paddingTop: 4,
  },
  titleLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  titleText: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  fromText: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 4,
    fontStyle: 'italic',
  },
  titleSeparator: {
    height: 1,
    backgroundColor: '#2C2C2E',
    marginTop: 12,
    width: '100%',
  },
  exercisesSection: {
    flex: 1,
    paddingHorizontal: 0,
  },
  scrollViewContent: {
    paddingHorizontal: 0,
    marginHorizontal: 0,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 16,
    lineHeight: 24,
  },
  addFirstExerciseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 20,
  },
  addFirstExerciseText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
    textAlign: 'center',
  },
  exercisesList: {
    paddingBottom: 20,
    paddingHorizontal: 0,
    marginHorizontal: 0,
    width: '100%',
  },
  exerciseSeparator: {
    height: 1,
    backgroundColor: '#808080',
    marginVertical: 20,
  },
  exerciseCard: {
    backgroundColor: 'transparent',
    paddingHorizontal: 0,
    paddingVertical: 8,
    marginHorizontal: 0,
    width: '100%',
    alignSelf: 'stretch',
  },
  exerciseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 16,
  },
  exerciseImageContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
    overflow: 'hidden',
  },
  exerciseImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  exerciseIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
  },
  exerciseIconPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
  },
  exerciseTitleContainer: {
    flex: 1,
  },
  exerciseTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  exerciseTitleTouchable: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  exerciseMenu: {
    padding: 8,
  },
  setsTable: {
    marginBottom: 16,
    width: '100%',
    marginHorizontal: 0,
    alignSelf: 'stretch',
    position: 'relative',
    left: 0,
    right: 0,
  },
  setsHeader: {
    flexDirection: 'row',
    marginBottom: 0,
    marginHorizontal: 0,
    paddingHorizontal: 0,
    paddingVertical: 8,
    backgroundColor: '#000000',
    width: '100%',
  },
  setsHeaderText: {
    flex: 1,
    fontSize: 10,
    fontWeight: '600',
    color: '#9CA3AF',
    textAlign: 'center',
    paddingHorizontal: 0,
  },
  repsHeaderContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 0,
  },
  lbsHeaderContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 0,
  },
  barbellIcon: {
    marginRight: 4,
  },
  barbellIconInline: {
    marginRight: 4,
  },
  previousDataContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 0,
    minHeight: 32,
  },
  previousDataText: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
  },
  weightInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 0,
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 0,
    marginHorizontal: 0,
    backgroundColor: '#000000',
    width: '100%',
  },
  setRowAlternate: {
    backgroundColor: '#1C1C1E',
  },
  setRowCompleted: {
    backgroundColor: 'rgba(34, 197, 94, 0.15)',
  },
  setNumberContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 32,
    paddingHorizontal: 0,
  },
  setTypeIndicator: {
    width: 36,
    height: 36,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  setTypeText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  warmupSetText: {
    color: '#F59E0B',
  },
  normalSetText: {
    color: '#FFFFFF',
  },
  failureSetText: {
    color: '#EF4444',
  },
  dropsetSetText: {
    color: '#3B82F6',
  },
  setInput: {
    width: '100%',
    backgroundColor: 'transparent',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 2,
    fontSize: 16,
    color: '#FFFFFF',
    textAlign: 'center',
    borderWidth: 0,
    minHeight: 32,
    textAlignVertical: 'center',
    fontWeight: '600',
  },
  repInputContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 0,
  },
  repRangeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  repRangeInput: {
    flex: 1,
    backgroundColor: 'transparent',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 2,
    fontSize: 16,
    color: '#FFFFFF',
    textAlign: 'center',
    borderWidth: 0,
    minHeight: 32,
    textAlignVertical: 'center',
    fontWeight: '600',
  },
  repRangeDash: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: 'bold',
    marginHorizontal: 4,
  },
  checkmarkContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 32,
    paddingHorizontal: 0,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    backgroundColor: '#6B7280',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0,
  },
  checkboxChecked: {
    backgroundColor: '#22C55E',
  },
  addSetButton: {
    backgroundColor: '#2C2C2E',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 20,
    borderRadius: 6,
    marginTop: 4,
    alignSelf: 'stretch',
    width: '100%',
  },
  addSetText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#FFFFFF',
    marginLeft: 6,
  },
  exerciseNotesSection: {
    marginBottom: 8,
    paddingHorizontal: 16,
  },
  exerciseNotesInput: {
    backgroundColor: 'transparent',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#FFFFFF',
    minHeight: 50,
    textAlignVertical: 'top',
    borderWidth: 0,
  },
  exerciseControlsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    marginBottom: 8,
    gap: 8,
    flexWrap: 'wrap',
    paddingHorizontal: 16,
  },
  exerciseControlText: {
    fontSize: 13,
    color: '#FFFFFF',
    fontWeight: '500',
  },
  restTimerCountdown: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  bottomSection: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingBottom: 20,
    paddingTop: 12,
    gap: 12,
    backgroundColor: '#000000',
    width: '100%',
  },
  discardButtonBottom: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    backgroundColor: '#1C1C1E',
    borderRadius: 12,
  },
  discardButtonText: {
    fontSize: 16,
    color: '#FF6B35',
    fontWeight: '500',
  },
  addExerciseButton: {
    flex: 1,
    backgroundColor: '#1C1C1E',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 12,
  },
  addExerciseText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#007AFF',
    marginLeft: 8,
    textAlign: 'center',
  },
  endWorkoutModalContainer: {
    backgroundColor: '#1C1C1E',
    borderRadius: 12,
    padding: 20,
    marginHorizontal: 20,
    maxWidth: 400,
    alignSelf: 'center',
  },
  endWorkoutModalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 12,
  },
  endWorkoutModalDescription: {
    fontSize: 14,
    color: '#FFFFFF',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  changesListContainer: {
    marginBottom: 20,
  },
  changesListTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  changesList: {
    flexShrink: 1,
  },
  changeItem: {
    fontSize: 13,
    color: '#9CA3AF',
    lineHeight: 20,
    marginBottom: 4,
  },
  endWorkoutModalButtons: {
    flexDirection: 'column',
    gap: 12,
  },
  endWorkoutModalButtonsInline: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginBottom: 12,
  },
  endWorkoutModalButton: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  endWorkoutModalButtonPink: {
    backgroundColor: '#FF3B82',
  },
  endWorkoutModalButtonText: {
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  endWorkoutModalButtonTextPink: {
    color: '#FF3B82',
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  endWorkoutModalButtonTextOnly: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  endWorkoutModalButtonBlueText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#007AFF',
    textAlign: 'center',
  },
  endWorkoutModalButtonRedText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FF3B30',
    textAlign: 'center',
  },
  routineNameInput: {
    backgroundColor: '#374151',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#FFFFFF',
    marginVertical: 16,
    borderWidth: 1,
    borderColor: '#4B5563',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuContainer: {
    backgroundColor: '#000000',
    borderRadius: 12,
    paddingVertical: 8,
    minWidth: 200,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  menuItemText: {
    fontSize: 17,
    color: '#FFFFFF',
    marginLeft: 12,
    fontWeight: '600',
    letterSpacing: -0.4,
  },
  disabledMenuItemText: {
    color: '#A1A1AA',
    fontWeight: '500',
    opacity: 0.7,
  },
  deleteMenuItemText: {
    color: '#EF4444',
  },
  setTypeModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  setTypeModalContainer: {
    backgroundColor: '#1C1C1E',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 40,
  },
  setTypeModalHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#6B7280',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  setTypeModalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 20,
  },
  setTypeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 4,
  },
  setTypeIconText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginRight: 16,
    width: 24,
    textAlign: 'center',
  },
  setTypeTextContainer: {
    flex: 1,
  },
  setTypeOptionText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '500',
    marginBottom: 2,
  },
  setTypeDescription: {
    fontSize: 12,
    color: '#9CA3AF',
    lineHeight: 16,
  },
  setTypeDivider: {
    height: 1,
    backgroundColor: '#2C2C2E',
    marginLeft: 40, // Align with text content (24px icon width + 16px margin)
  },
  removeSetText: {
    color: '#EF4444',
  },
  // Rest Timer Styles
  restTimerCountdown: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  restTimerControls: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    paddingVertical: 20,
    paddingHorizontal: 20,
    borderTopWidth: 1,
    borderTopColor: '#374151',
  },
  restTimerDisplay: {
    alignItems: 'center',
    marginBottom: 16,
  },
  restTimerText: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  restTimerButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  restTimerButton: {
    backgroundColor: '#374151',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    minWidth: 80,
    alignItems: 'center',
  },
  restTimerButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  // Rest Timer Modal Styles
  restTimerModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  restTimerModalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  restTimerModalContainer: {
    backgroundColor: '#000000',
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 40,
    minHeight: 380,
  },
  restTimerModalHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#6B7280',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  restTimerModalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 24,
  },
  restTimerTimeSelector: {
    marginBottom: 24,
  },
  timePickerContainer: {
    alignItems: 'center',
  },
  timePickerLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  timePickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  timePickerButton: {
    backgroundColor: '#374151',
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 20,
  },
  timePickerValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
    minWidth: 100,
    textAlign: 'center',
  },
  timePickerSubtext: {
    fontSize: 12,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  restTimerModalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  restTimerModalButton: {
    flex: 1,
    minWidth: 100,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#007AFF',
  },
  restTimerModalButtonPrimary: {
    backgroundColor: '#007AFF',
  },
  restTimerModalButtonOff: {
    backgroundColor: '#EF4444',
  },
  restTimerModalButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  restTimerModalButtonTextPrimary: {
    color: '#FFFFFF',
  },
  restTimerModalButtonTextOff: {
    color: '#FFFFFF',
  },
  // Reorder Modal Styles
  reorderModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  reorderModalContainer: {
    backgroundColor: '#1C1C1E',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: height * 0.85,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
    flex: 1,
  },
  reorderModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#2C2C2E',
  },
  reorderModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.4,
  },
  reorderScrollView: {
    flex: 1,
    flexGrow: 0,
  },
  reorderItemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 12,
    height: 60,
    borderBottomWidth: 1,
    borderBottomColor: '#2C2C2E',
    backgroundColor: '#1C1C1E',
  },
  reorderItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  reorderItemImageContainer: {
    width: 36,
    height: 36,
    borderRadius: 6,
    overflow: 'hidden',
    marginRight: 10,
    backgroundColor: '#2C2C2E',
  },
  reorderItemImage: {
    width: '100%',
    height: '100%',
  },
  reorderItemPlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#2C2C2E',
  },
  reorderItemName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
    flex: 1,
  },
  reorderItemControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  reorderButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#2C2C2E',
    justifyContent: 'center',
    alignItems: 'center',
  },
  reorderDragHandle: {
    padding: 8,
    marginLeft: 8,
    minWidth: 40,
    minHeight: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  reorderModalFooter: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#2C2C2E',
  },
  reorderCancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#2C2C2E',
    alignItems: 'center',
  },
  reorderCancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  reorderDoneButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#007AFF',
    alignItems: 'center',
  },
  reorderDoneButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

