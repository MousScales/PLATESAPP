import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFirebase } from './FirebaseContext';
import firebaseService from '../services/firebaseService';

const WorkoutContext = createContext();

const ACTIVE_WORKOUT_KEY = '@activeWorkout';

export const WorkoutProvider = ({ children }) => {
  const { user } = useFirebase();
  const [activeWorkout, setActiveWorkout] = useState(null);
  const [isWorkoutMinimized, setIsWorkoutMinimized] = useState(false);
  const [workoutStartTime, setWorkoutStartTime] = useState(null);
  const [pausedTime, setPausedTime] = useState(0); // Total time paused in seconds
  const [pauseStartTime, setPauseStartTime] = useState(null); // When workout was paused
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [isWorkoutActive, setIsWorkoutActive] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  
  const timerRef = useRef(null);
  const appStateRef = useRef(AppState.currentState);

  // Load active workout from storage on app start
  useEffect(() => {
    if (user?.uid) {
      loadActiveWorkout();
    }
  }, [user]);

  // Timer update interval - recalculates based on actual time
  useEffect(() => {
    const calculateElapsedTime = () => {
      if (!workoutStartTime) return 0;
      
      const now = Date.now();
      const start = workoutStartTime.getTime();
      const totalElapsed = Math.floor((now - start) / 1000);
      
      // Subtract paused time
      let currentPausedTime = pausedTime;
      if (pauseStartTime && !isWorkoutActive) {
        // Currently paused, add time since pause started
        currentPausedTime += Math.floor((now - pauseStartTime.getTime()) / 1000);
      }
      
      return Math.max(0, totalElapsed - currentPausedTime);
    };

    if (workoutStartTime && isWorkoutActive) {
      // Start timer that recalculates every second
      timerRef.current = setInterval(() => {
        const calculated = calculateElapsedTime();
        setElapsedTime(calculated);
      }, 1000);
      
      // Set initial elapsed time
      setElapsedTime(calculateElapsedTime());
    } else {
      // Stop timer
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      
      // Update elapsed time one last time when paused/stopped
      if (workoutStartTime) {
        setElapsedTime(calculateElapsedTime());
      }
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [workoutStartTime, isWorkoutActive, pausedTime, pauseStartTime]);

  // Handle app state changes
  useEffect(() => {
    const handleAppStateChange = (nextAppState) => {
      if (appStateRef.current.match(/inactive|background/) && nextAppState === 'active') {
        // App has come to the foreground
        if (activeWorkout) {
          // Automatically show minimized banner when returning to app with active workout
          if (!isWorkoutMinimized) {
            setIsWorkoutMinimized(true);
            console.log('📱 App resumed with active workout - showing banner');
          }
          // Timer will automatically resume because isWorkoutActive is true
          if (isWorkoutActive) {
          console.log('📱 App resumed, workout timer continues');
          }
        }
      } else if (nextAppState.match(/inactive|background/)) {
        // App is going to background
        if (activeWorkout) {
          // Save current state and show banner when they return
          setIsWorkoutMinimized(true);
          saveActiveWorkout();
          console.log('📱 App going to background - saving workout state');
        }
      }
      appStateRef.current = nextAppState;
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  }, [activeWorkout, isWorkoutActive, isWorkoutMinimized]);

  const loadActiveWorkout = async () => {
    try {
      if (!user?.uid) {
        console.log('No user UID available for active workout');
        return;
      }
      
      const result = await firebaseService.workoutService.getActiveWorkout(user.uid);
      
      if (result.success && result.data) {
        const workoutData = result.data;
        
        // Only load if the workout is marked as active
        if (!workoutData.isActive && workoutData.isActive !== undefined) {
          console.log('📱 Found inactive workout in Firebase, clearing it');
          await firebaseService.workoutService.clearActiveWorkout(user.uid);
          return;
        }
        
        // Only load if workout data is valid and marked as active
        if (workoutData.routine && workoutData.isActive !== false) {
          setActiveWorkout(workoutData.routine);
          setWorkoutStartTime(new Date(workoutData.startTime));
          setPausedTime(workoutData.pausedTime || 0);
          setPauseStartTime(workoutData.pauseStartTime ? new Date(workoutData.pauseStartTime) : null);
          setCurrentExerciseIndex(workoutData.currentExerciseIndex || 0);
          setIsWorkoutActive(workoutData.isActive !== false);
          setIsWorkoutMinimized(workoutData.isMinimized || false);
          
          console.log('📱 Loaded active workout from Firebase');
        } else {
          console.log('📱 Invalid workout data in Firebase, clearing it');
          await firebaseService.workoutService.clearActiveWorkout(user.uid);
        }
      } else {
        console.log('📱 No active workout found in Firebase');
      }
    } catch (error) {
      console.error('Error loading active workout:', error);
      // On error, try to clear any corrupted workout data
      try {
        if (user?.uid) {
          await firebaseService.workoutService.clearActiveWorkout(user.uid);
        }
      } catch (clearError) {
        console.error('Error clearing workout on load error:', clearError);
      }
    }
  };

  const saveActiveWorkout = async () => {
    if (!activeWorkout || !user?.uid || !workoutStartTime) return;
    
    try {
      const workoutData = {
        routine: activeWorkout,
        startTime: workoutStartTime.toISOString(),
        pausedTime: pausedTime + (pauseStartTime && !isWorkoutActive ? Math.floor((Date.now() - pauseStartTime.getTime()) / 1000) : 0),
        pauseStartTime: pauseStartTime ? pauseStartTime.toISOString() : null,
        currentExerciseIndex,
        isActive: isWorkoutActive,
        isMinimized: isWorkoutMinimized,
        lastSaved: new Date().toISOString()
      };
      
      const result = await firebaseService.workoutService.saveActiveWorkout(user.uid, workoutData);
      
      if (!result.success) {
        console.error('Error saving active workout to Firebase:', result.error);
      } else {
        console.log('📱 Active workout saved to Firebase');
      }
    } catch (error) {
      console.error('Error saving active workout:', error);
    }
  };

  const startWorkout = async (routine) => {
    console.log('🏋️ Starting workout:', routine.name);
    
    // FIRST: Stop and clear any existing timer
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    
    // Clear any existing active workout from Firebase
    try {
      if (user?.uid) {
        await firebaseService.workoutService.clearActiveWorkout(user.uid);
        console.log('📱 Cleared existing active workout before starting new one');
      }
    } catch (error) {
      console.error('Error clearing existing workout:', error);
    }
    
    // Clear AsyncStorage
    try {
      await AsyncStorage.removeItem(ACTIVE_WORKOUT_KEY);
      console.log('📱 Cleared AsyncStorage before starting new workout');
    } catch (error) {
      console.error('Error clearing AsyncStorage:', error);
    }
    
    // Reset ALL state to initial values
    setActiveWorkout(null);
    setWorkoutStartTime(null);
    setPausedTime(0);
    setPauseStartTime(null);
    setCurrentExerciseIndex(0);
    setIsWorkoutActive(false);
    setIsWorkoutMinimized(false);
    setElapsedTime(0);
    
    // Wait a brief moment to ensure state is cleared
    await new Promise(resolve => setTimeout(resolve, 50));
    
    // NOW start fresh workout
    const newStartTime = new Date();
    setActiveWorkout(routine);
    setWorkoutStartTime(newStartTime);
    setPausedTime(0);
    setPauseStartTime(null);
    setCurrentExerciseIndex(0);
    setIsWorkoutActive(true);
    setIsWorkoutMinimized(false);
    setElapsedTime(0); // TIMER RESET TO 0 - Starting fresh
    
    console.log('🏋️ Workout started with fresh timer at:', newStartTime.toISOString());
    console.log('⏱️ Timer reset to 0 - elapsedTime:', 0);
    
    // Save the new workout state
    await saveActiveWorkout();
  };

  const pauseWorkout = () => {
    console.log('⏸️ Pausing workout');
    if (!isWorkoutActive) return;
    
    // Update paused time with current pause duration
    const now = Date.now();
    if (workoutStartTime) {
      const currentPaused = pausedTime;
      setPausedTime(currentPaused);
      setPauseStartTime(new Date(now));
    }
    
    setIsWorkoutActive(false);
    saveActiveWorkout();
  };

  const resumeWorkout = () => {
    console.log('▶️ Resuming workout');
    if (isWorkoutActive) return;
    
    // Calculate total paused time including current pause
    const now = Date.now();
    if (pauseStartTime && workoutStartTime) {
      const pauseDuration = Math.floor((now - pauseStartTime.getTime()) / 1000);
      setPausedTime(prev => prev + pauseDuration);
    }
    
    setPauseStartTime(null);
    setIsWorkoutActive(true);
    saveActiveWorkout();
  };

  const minimizeWorkout = () => {
    setIsWorkoutMinimized(true);
    saveActiveWorkout();
  };

  const maximizeWorkout = () => {
    setIsWorkoutMinimized(false);
    saveActiveWorkout();
  };

  const endWorkout = async () => {
    console.log('🏁 Ending workout');
    
    // Store workout data before clearing
    const workoutToSave = activeWorkout;
    const startTimeToSave = workoutStartTime;
    
    // Calculate final elapsed time before clearing
    let finalElapsedTime = 0;
    if (workoutStartTime) {
      const now = Date.now();
      const start = workoutStartTime.getTime();
      const totalElapsed = Math.floor((now - start) / 1000);
      let currentPausedTime = pausedTime;
      if (pauseStartTime && !isWorkoutActive) {
        currentPausedTime += Math.floor((now - pauseStartTime.getTime()) / 1000);
      }
      finalElapsedTime = Math.max(0, totalElapsed - currentPausedTime);
    }

    // FIRST: Stop timer completely - this must happen FIRST
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    
    // Clear workoutStartTime FIRST to stop the useEffect from running
    // This prevents the timer from restarting
    setWorkoutStartTime(null);
    setIsWorkoutActive(false);
    
    // Wait a tiny bit to ensure state updates propagate
    await new Promise(resolve => setTimeout(resolve, 10));

    // Clear from Firebase
    try {
      if (user?.uid) {
        const result = await firebaseService.workoutService.clearActiveWorkout(user.uid);
        if (result.success) {
          console.log('📱 Active workout cleared from Firebase');
        } else {
          console.error('Error clearing active workout from Firebase:', result.error);
        }
      }
    } catch (error) {
      console.error('Error clearing active workout:', error);
    }
    
    // Clear AsyncStorage
    try {
      await AsyncStorage.removeItem(ACTIVE_WORKOUT_KEY);
      console.log('📱 Cleared active workout from AsyncStorage');
    } catch (error) {
      console.error('Error clearing AsyncStorage:', error);
    }
    
    // Clear ALL remaining state - complete reset
    setActiveWorkout(null);
    setPausedTime(0);
    setPauseStartTime(null);
    setCurrentExerciseIndex(0);
    setIsWorkoutMinimized(false);
    setElapsedTime(0);
    
    console.log('📱 Workout state completely cleared');
    
    // Save workout session (do this after clearing so it doesn't interfere)
    if (workoutToSave && startTimeToSave) {
      try {
        const workoutSession = {
          startTime: startTimeToSave.toISOString(),
          duration: finalElapsedTime,
          routineName: workoutToSave.name,
          exercises: workoutToSave.exercises || [],
          totalVolume: 0,
          totalSets: workoutToSave.exercises?.reduce((total, exercise) => 
            total + (exercise.sets?.length || 0), 0) || 0,
          totalReps: 0
        };
        
        const { default: WorkoutTrackingService } = await import('../services/workoutTrackingService');
        await WorkoutTrackingService.saveWorkoutSession(workoutSession);
        console.log('📱 Workout session saved to history');
      } catch (error) {
        console.error('Error saving workout session:', error);
      }
    }
  };

  const discardWorkout = async () => {
    console.log('🗑️ Discarding workout - NOT saving to history');
    
    // FIRST: Stop timer completely - this must happen FIRST
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    
    // Clear workoutStartTime FIRST to stop the useEffect from running
    // This prevents the timer from restarting
    setWorkoutStartTime(null);
    setIsWorkoutActive(false);
    
    // Wait a tiny bit to ensure state updates propagate
    await new Promise(resolve => setTimeout(resolve, 10));
    
    // Clear from Firebase
    try {
      if (user?.uid) {
        const result = await firebaseService.workoutService.clearActiveWorkout(user.uid);
        if (result.success) {
          console.log('📱 Active workout discarded and cleared from Firebase');
        } else {
          console.error('Error clearing active workout from Firebase:', result.error);
        }
      }
    } catch (error) {
      console.error('Error clearing active workout:', error);
    }
    
    // Clear AsyncStorage
    try {
      await AsyncStorage.removeItem(ACTIVE_WORKOUT_KEY);
      console.log('📱 Cleared active workout from AsyncStorage');
    } catch (error) {
      console.error('Error clearing AsyncStorage:', error);
    }
    
    // Clear ALL remaining state - complete reset
    setActiveWorkout(null);
    setPausedTime(0);
    setPauseStartTime(null);
    setCurrentExerciseIndex(0);
    setIsWorkoutMinimized(false);
    setElapsedTime(0);
    
    console.log('📱 Workout state completely cleared (discarded)');
  };

  const updateWorkoutProgress = (updatedExercises, newCurrentIndex) => {
    if (activeWorkout) {
      const updatedWorkout = {
        ...activeWorkout,
        exercises: updatedExercises
      };
      setActiveWorkout(updatedWorkout);
      if (newCurrentIndex !== undefined) {
        setCurrentExerciseIndex(newCurrentIndex);
      }
      saveActiveWorkout();
    }
  };

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const getCurrentExercise = () => {
    if (!activeWorkout || !activeWorkout.exercises) return null;
    return activeWorkout.exercises[currentExerciseIndex] || null;
  };

  const value = {
    // State
    activeWorkout,
    isWorkoutMinimized,
    workoutStartTime,
    elapsedTime,
    currentExerciseIndex,
    isWorkoutActive,
    
    // Actions
    startWorkout,
    pauseWorkout,
    resumeWorkout,
    minimizeWorkout,
    maximizeWorkout,
    endWorkout,
    discardWorkout,
    updateWorkoutProgress,
    
    // Utilities
    formatTime,
    getCurrentExercise,
    
    // Computed
    hasActiveWorkout: !!activeWorkout,
    workoutDuration: elapsedTime,
    currentExercise: getCurrentExercise()
  };

  return (
    <WorkoutContext.Provider value={value}>
      {children}
    </WorkoutContext.Provider>
  );
};

export const useWorkout = () => {
  const context = useContext(WorkoutContext);
  if (!context) {
    throw new Error('useWorkout must be used within a WorkoutProvider');
  }
  return context;
};

export default WorkoutContext;
