import React, { useState } from 'react';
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
  Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFirebase } from '../context/FirebaseContext';
import { useWeightUnit } from '../context/WeightUnitContext';
import firebaseService from '../services/firebaseService';
import { getWorkoutImageSource } from '../utils/workoutImageMap';
let Haptics = null;
try {
  Haptics = require('expo-haptics');
} catch (error) {
  console.log('expo-haptics not available');
}

const { width, height } = Dimensions.get('window');

export default function RoutineBuilderScreen({ navigation, route }) {
  const { user, isAuthenticated, routineService } = useFirebase();
  const { weightUnit, convertToDisplayUnit, convertToStorageUnit } = useWeightUnit();
  const [routineTitle, setRoutineTitle] = useState('');
  const [exercises, setExercises] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const [showExerciseMenu, setShowExerciseMenu] = useState(false);
  const [selectedExerciseIndex, setSelectedExerciseIndex] = useState(null);
  const [showSetTypeModal, setShowSetTypeModal] = useState(false);
  const [selectedSetInfo, setSelectedSetInfo] = useState(null);
  const [repsMode, setRepsMode] = useState('reps'); // 'reps' or 'range'
  const [isSaving, setIsSaving] = useState(false);
  const [showRestTimerModal, setShowRestTimerModal] = useState(false);
  const [restTimerDuration, setRestTimerDuration] = useState(120); // Default 2 minutes
  const [restTimerEnabled, setRestTimerEnabled] = useState(false);

  // Get routine data if editing
  React.useEffect(() => {
    if (route?.params?.routine) {
      const routine = route.params.routine;
      setRoutineTitle(routine.name);
      setExercises(routine.exercises || []);
      setRestTimerEnabled(routine.restTimerEnabled || false);
      setRestTimerDuration(routine.restTimerDuration || 120);
      setIsEditing(true);
    }
  }, [route?.params]);

  const handleSave = async () => {
    if (Haptics) {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } catch (error) {}
    }
    if (!routineTitle.trim()) {
      Alert.alert('Error', 'Please enter a routine title');
      return;
    }

    if (!isAuthenticated || !user) {
      Alert.alert('Error', 'Please sign in to save routines');
      return;
    }

    if (exercises.length === 0) {
      Alert.alert('Error', 'Please add at least one exercise to your routine');
      return;
    }

    try {
      setIsSaving(true);

      // Load username from Firebase
      let username = 'User';
      try {
        if (user?.uid) {
          const result = await firebaseService.userService.getUser(user.uid);
          if (result.success && result.data) {
            username = result.data.username || user.displayName || user.email?.split('@')[0] || 'User';
          } else {
            username = user.displayName || user.email?.split('@')[0] || 'User';
          }
        } else {
          username = user.displayName || user.email?.split('@')[0] || 'User';
        }
      } catch (error) {
        console.error('Error loading username from Firebase:', error);
        username = user.displayName || user.email?.split('@')[0] || 'User';
      }

      const routineData = {
        name: routineTitle.trim(),
        description: `${exercises.length} exercises • ${calculateSetCount()} sets • ${calculateDuration()} min`,
        exercises: exercises,
        duration: calculateDuration(),
        exerciseCount: exercises.length,
        setCount: calculateSetCount(),
        restTimerEnabled: restTimerEnabled,
        restTimerDuration: restTimerDuration,
        createdBy: username,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      let result;
      if (isEditing && route?.params?.routine?.id) {
        // Update existing routine
        result = await routineService.updateRoutine(route.params.routine.id, routineData);
      } else {
        // Create new routine
        result = await routineService.addRoutine(user.uid, routineData);
      }

      if (result.success) {
        Alert.alert(
          'Success', 
          isEditing ? 'Routine updated successfully!' : 'Routine created successfully!',
          [
            {
              text: 'OK',
              onPress: () => navigation.goBack()
            }
          ]
        );
      } else {
        Alert.alert('Error', result.error || 'Failed to save routine');
      }
    } catch (error) {
      console.error('Error saving routine:', error);
      Alert.alert('Error', 'Failed to save routine. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    if (Haptics) {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch (error) {}
    }
    navigation.goBack();
  };

  const handleAddExercise = () => {
    if (Haptics) {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } catch (error) {}
    }
    // Navigate to exercise selection screen
    navigation.navigate('AddExercise', {
      routineTitle: routineTitle,
      existingExercises: exercises,
      onExercisesAdded: (newExercises) => {
        // Initialize each exercise with empty sets, notes, and rest timer
        const exercisesWithSets = newExercises.map(exercise => ({
          ...exercise,
          sets: [{ weight: '', reps: '', type: 'normal' }], // Start with one empty set
          notes: '', // Initialize notes as empty
          restTimer: false // Initialize rest timer as off
        }));
        setExercises([...exercises, ...exercisesWithSets]);
      }
    });
  };

  const handleAddSet = (exerciseIndex) => {
    const updatedExercises = [...exercises];
    updatedExercises[exerciseIndex].sets.push({ weight: '', reps: '', type: 'normal' });
    setExercises(updatedExercises);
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
  };

  const handleRemoveExercise = (exerciseIndex) => {
    const updatedExercises = exercises.filter((_, index) => index !== exerciseIndex);
    setExercises(updatedExercises);
    setShowExerciseMenu(false);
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
  };

  const handleExerciseRestTimerToggle = (exerciseIndex) => {
    const updatedExercises = [...exercises];
    updatedExercises[exerciseIndex].restTimer = !updatedExercises[exerciseIndex].restTimer;
    setExercises(updatedExercises);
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
  };

  const handleRangeModeToggle = (exerciseIndex) => {
    const updatedExercises = [...exercises];
    updatedExercises[exerciseIndex].rangeMode = !updatedExercises[exerciseIndex].rangeMode;
    setExercises(updatedExercises);
  };

  const handleSetNumberPress = (exerciseIndex, setIndex) => {
    setSelectedSetInfo({ exerciseIndex, setIndex });
    setShowSetTypeModal(true);
  };

  const handleSetTypeSelect = (setType) => {
    if (selectedSetInfo) {
      const { exerciseIndex, setIndex } = selectedSetInfo;
      const updatedExercises = [...exercises];
      updatedExercises[exerciseIndex].sets[setIndex].type = setType;
      
      // If a non-normal set is selected, ensure the first normal set is numbered 1
      if (setType !== 'normal') {
        const normalSets = updatedExercises[exerciseIndex].sets.filter(set => set.type === 'normal');
        if (normalSets.length > 0) {
          // Find the first normal set and ensure it's numbered 1
          const firstNormalSetIndex = updatedExercises[exerciseIndex].sets.findIndex(set => set.type === 'normal');
          if (firstNormalSetIndex !== -1) {
            // Reorder sets so the first normal set comes first
            const sets = updatedExercises[exerciseIndex].sets;
            const firstNormalSet = sets[firstNormalSetIndex];
            const otherSets = sets.filter((_, index) => index !== firstNormalSetIndex);
            updatedExercises[exerciseIndex].sets = [firstNormalSet, ...otherSets];
          }
        }
      }
      
      setExercises(updatedExercises);
    }
    setShowSetTypeModal(false);
    setSelectedSetInfo(null);
  };

  const handleRemoveSet = () => {
    if (selectedSetInfo) {
      const { exerciseIndex, setIndex } = selectedSetInfo;
      const updatedExercises = [...exercises];
      updatedExercises[exerciseIndex].sets.splice(setIndex, 1);
      setExercises(updatedExercises);
    }
    setShowSetTypeModal(false);
    setSelectedSetInfo(null);
  };

  const calculateDuration = () => {
    // Calculate estimated duration based on exercises
    return exercises.length * 5; // 5 minutes per exercise estimate
  };

  const calculateSetCount = () => {
    // Calculate total sets across all exercises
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
    // Count how many normal sets come before the current set
    const normalSetsBefore = sets.slice(0, currentSetIndex).filter(set => set.type === 'normal').length;
    return normalSetsBefore + 1;
  };

  const handleRepsHeaderPress = () => {
    setRepsMode(repsMode === 'reps' ? 'range' : 'reps');
  };

  const handleRestTimerPress = () => {
    if (restTimerEnabled) {
      // If timer is enabled, turn it off
      setRestTimerEnabled(false);
    } else {
      // If timer is disabled, show modal to set duration
      setShowRestTimerModal(true);
    }
  };

  const handleRestTimerConfirm = () => {
    setRestTimerEnabled(true);
    setShowRestTimerModal(false);
  };

  const validateRepsRange = (value) => {
    if (repsMode === 'range') {
      // Check if it's a valid range format (e.g., "8-12", "10-15")
      const rangePattern = /^\d+-\d+$/;
      return rangePattern.test(value) || value === '';
    }
    return true;
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => {
          if (Haptics) {
            try {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            } catch (error) {}
          }
          handleCancel();
        }}>
          <Text style={styles.cancelButton}>Cancel</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Create Routine</Text>
        <TouchableOpacity onPress={() => {
          if (Haptics) {
            try {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            } catch (error) {}
          }
          handleSave();
        }} disabled={isSaving}>
          <View style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}>
            <Text style={styles.saveButtonText}>
              {isSaving ? 'Saving...' : (isEditing ? 'Update' : 'Save')}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Exercises Section */}
      <ScrollView 
        style={styles.exercisesSection} 
        contentContainerStyle={styles.scrollViewContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Stats Bar */}
        <View style={styles.statsBar}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{calculateDuration()}min</Text>
            <Text style={styles.statLabel}>Est Duration</Text>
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

        {/* Routine Title Input */}
        <View style={styles.titleSection}>
          <TextInput
            style={styles.titleInput}
            placeholder="Enter routine name"
            placeholderTextColor="#9CA3AF"
            value={routineTitle}
            onChangeText={setRoutineTitle}
            autoFocus={!isEditing}
          />
          {/* Show creator info when editing existing routine */}
          {isEditing && route?.params?.routine?.createdBy && (
            <Text style={styles.fromText}>from {route.params.routine.createdBy}</Text>
          )}
          <View style={styles.titleSeparator} />
        </View>
        {exercises.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="barbell-outline" size={80} color="#6B7280" />
            <Text style={styles.emptyStateText}>
              Get started by adding an exercise to your routine.
            </Text>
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
                    <Text style={styles.exerciseTitle}>{exercise.name}</Text>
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
                  <TouchableOpacity onPress={handleRestTimerPress}>
                    <Text style={styles.exerciseControlText}>
                      Rest Timer: {restTimerEnabled ? 'ON' : 'OFF'}
                      {restTimerEnabled && (
                        <Text style={styles.restTimerCountdown}> • {Math.floor(restTimerDuration / 60)}:{(restTimerDuration % 60).toString().padStart(2, '0')}</Text>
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
                    <Text style={styles.setsHeaderText}>{weightUnit.toUpperCase()}</Text>
                    {exercise.unilateral ? (
                      <>
                        <Text style={styles.setsHeaderText}>LEFT</Text>
                        <Text style={styles.setsHeaderText}>RIGHT</Text>
                      </>
                    ) : (
                      <Text style={styles.setsHeaderText}>REPS</Text>
                    )}
                  </View>
                  
                  {exercise.sets?.map((set, setIndex) => (
                    <View key={setIndex} style={[styles.setRow, setIndex % 2 === 1 && styles.setRowAlternate]}>
                      <TouchableOpacity 
                        style={styles.setNumberContainer}
                        onPress={() => handleSetNumberPress(exerciseIndex, setIndex)}
                      >
                        <View style={[styles.setTypeIndicator, styles[`${set.type}SetIndicator`]]}>
                          <Text style={[
                            styles.setTypeText,
                            styles[`${set.type}SetText`]
                          ]}>
                            {set.type === 'warmup' ? 'W' : 
                             set.type === 'normal' ? getNormalSetNumber(exercise.sets, setIndex) : 
                             set.type === 'failure' ? 'F' : 
                             set.type === 'dropset' ? 'D' : setIndex + 1}
                          </Text>
                        </View>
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
                    </View>
                  ))}
                </View>

                {/* Add Set Button */}
                <TouchableOpacity 
                  style={styles.addSetButton}
                  onPress={() => handleAddSet(exerciseIndex)}
                >
                  <Ionicons name="add" size={20} color="#FFFFFF" />
                  <Text style={styles.addSetText}>Add Set</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* Bottom Buttons - Inside ScrollView */}
        <View style={styles.bottomSection}>
          <TouchableOpacity style={styles.addExerciseButton} onPress={() => {
            if (Haptics) {
              try {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              } catch (error) {}
            }
            handleAddExercise();
          }}>
            <Text style={styles.addExerciseText}>Add exercise</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Rest Timer Time Selection Modal */}
      <Modal
        visible={showRestTimerModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowRestTimerModal(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowRestTimerModal(false)}
        >
          <View style={styles.restTimerModalContainer}>
            <View style={styles.restTimerModalHandle} />
            <Text style={styles.restTimerModalTitle}>Set Rest Timer Duration</Text>
            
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
                onPress={() => setShowRestTimerModal(false)}
              >
                <Text style={styles.restTimerModalButtonText}>Cancel</Text>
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
              onPress={handleMoveUp}
              disabled={selectedExerciseIndex === 0}
            >
              <Ionicons 
                name="arrow-up" 
                size={20} 
                color={selectedExerciseIndex === 0 ? "#6B7280" : "#FFFFFF"} 
              />
              <Text style={[
                styles.menuItemText,
                selectedExerciseIndex === 0 && styles.disabledMenuItemText
              ]}>
                Move Up
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.menuItem}
              onPress={handleMoveDown}
              disabled={selectedExerciseIndex === exercises.length - 1}
            >
              <Ionicons 
                name="arrow-down" 
                size={20} 
                color={selectedExerciseIndex === exercises.length - 1 ? "#6B7280" : "#FFFFFF"} 
              />
              <Text style={[
                styles.menuItemText,
                selectedExerciseIndex === exercises.length - 1 && styles.disabledMenuItemText
              ]}>
                Move Down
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
              onPress={handleRemoveSet}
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 12,
  },
  cancelButton: {
    fontSize: 16,
    color: '#EF4444',
    fontWeight: '500',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  saveButton: {
    backgroundColor: 'transparent',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  saveButtonText: {
    fontSize: 16,
    color: '#007AFF',
    fontWeight: '500',
  },
  saveButtonDisabled: {
    opacity: 0.5,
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
  titleInput: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '600',
    borderBottomWidth: 0,
    paddingBottom: 0,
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
    fontSize: 17,
    color: '#8E8E93',
    textAlign: 'center',
    marginTop: 16,
    lineHeight: 24,
    fontWeight: '500',
    letterSpacing: -0.2,
  },
  exercisesList: {
    paddingBottom: 20,
  },
  exerciseSeparator: {
    height: 1,
    backgroundColor: '#374151',
    marginVertical: 20,
  },
  exerciseCard: {
    backgroundColor: 'transparent',
    paddingVertical: 8,
    paddingHorizontal: 0,
  },
  exerciseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 20,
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
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.4,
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
  setNumber: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
    paddingHorizontal: 0,
  },
  setInput: {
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
  repRangeContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingHorizontal: 0,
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
  weightInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 0,
  },
  repInputContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 0,
  },
  repRangeDash: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: 'bold',
    marginHorizontal: 4,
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
    marginBottom: 16,
    paddingHorizontal: 20,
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
    marginTop: 12,
    marginBottom: 12,
    gap: 8,
    flexWrap: 'wrap',
    paddingHorizontal: 20,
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
    textAlign: 'center',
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
    fontWeight: '500',
    letterSpacing: -0.2,
  },
  disabledMenuItemText: {
    color: '#6B7280',
  },
  deleteMenuItemText: {
    color: '#EF4444',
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
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 20,
    letterSpacing: -0.4,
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
    fontSize: 17,
    color: '#FFFFFF',
    fontWeight: '600',
    marginBottom: 2,
    letterSpacing: -0.2,
  },
  setTypeDescription: {
    fontSize: 13,
    color: '#8E8E93',
    lineHeight: 16,
    fontWeight: '500',
    letterSpacing: -0.1,
  },
  setTypeDivider: {
    height: 1,
    backgroundColor: '#2C2C2E',
    marginLeft: 40, // Align with text content (24px icon width + 16px margin)
  },
  removeSetText: {
    color: '#EF4444',
  },
  // Rest Timer Modal Styles
  restTimerModalContainer: {
    backgroundColor: '#1C1C1E',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 40,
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
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 24,
    letterSpacing: -0.4,
  },
  restTimerTimeSelector: {
    marginBottom: 24,
  },
  timePickerContainer: {
    alignItems: 'center',
  },
  timePickerLabel: {
    fontSize: 17,
    fontWeight: '600',
    color: '#8E8E93',
    marginBottom: 16,
    letterSpacing: -0.2,
  },
  timePickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  timePickerButton: {
    backgroundColor: '#8E8E93',
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 2,
  },
  timePickerValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
    minWidth: 100,
    textAlign: 'center',
  },
  timePickerSubtext: {
    fontSize: 13,
    color: '#8E8E93',
    textAlign: 'center',
    fontWeight: '500',
    letterSpacing: -0.1,
  },
  restTimerModalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  restTimerModalButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginHorizontal: 4,
    alignItems: 'center',
  },
  restTimerModalButtonPrimary: {
    backgroundColor: '#8E8E93',
  },
  restTimerModalButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: -0.1,
  },
  restTimerModalButtonTextPrimary: {
    color: '#FFFFFF',
  },
});
