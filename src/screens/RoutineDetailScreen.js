import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Dimensions,
  Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFirebase } from '../context/FirebaseContext';
import { useWeightUnit } from '../context/WeightUnitContext';
import { getWorkoutImageSource } from '../utils/workoutImageMap';
let Haptics = null;
try {
  Haptics = require('expo-haptics');
} catch (error) {
  console.log('expo-haptics not available');
}

const { width, height } = Dimensions.get('window');

export default function RoutineDetailScreen({ navigation, route }) {
  const { user, routineService } = useFirebase();
  const { weightUnit, convertToDisplayUnit } = useWeightUnit();
  const { routine } = route.params;
  const [loading, setLoading] = useState(false);

  const formatTime = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = Math.floor(minutes % 60);
    const secs = Math.floor((minutes % 1) * 60);
    
    if (hours > 0) {
      return `${hours}h ${mins}m ${secs}s`;
    }
    if (mins > 0) {
      return `${mins}m ${secs}s`;
    }
    return `${secs}s`;
  };

  const getExerciseIcon = (exerciseName) => {
    const name = exerciseName.toLowerCase();
    if (name.includes('bench') || name.includes('press')) return 'barbell';
    if (name.includes('squat')) return 'fitness';
    if (name.includes('deadlift')) return 'barbell';
    if (name.includes('curl')) return 'fitness';
    if (name.includes('pull') || name.includes('row')) return 'fitness';
    if (name.includes('push') || name.includes('press')) return 'fitness';
    if (name.includes('leg')) return 'fitness';
    if (name.includes('arm')) return 'fitness';
    if (name.includes('chest')) return 'fitness';
    if (name.includes('back')) return 'fitness';
    if (name.includes('shoulder')) return 'fitness';
    return 'barbell';
  };

  const calculateRoutineStats = () => {
    const exerciseCount = routine.exercises?.length || 0;
    const totalSets = routine.exercises?.reduce((total, exercise) => {
      return total + (exercise.sets?.length || 0);
    }, 0) || 0;
    
    // Estimate time: 2 minutes per set + 1 minute per exercise
    const estimatedMinutes = (totalSets * 2) + (exerciseCount * 1);
    
    return {
      exercises: exerciseCount,
      sets: totalSets,
      minutes: estimatedMinutes
    };
  };

  const handleAddToMyRoutines = async () => {
    if (Haptics) {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch (error) {}
    }
    if (!user) {
      Alert.alert('Error', 'Please sign in to add routines');
      return;
    }

    setLoading(true);
    try {
      // Create a new routine from the existing routine
      const newRoutine = {
        name: routine.name,
        exercises: routine.exercises.map(exercise => ({
          ...exercise,
          sets: exercise.sets || [{ reps: 0, weight: 0, completed: false }]
        })),
        description: routine.description || '',
        isFromOtherUser: true,
        originalRoutineId: routine.id,
        originalCreator: routine.createdBy || 'User'
      };

      // Save to Firebase using routine service
      const result = await routineService.addRoutine(user.uid, newRoutine);
      
      if (result.success) {
        Alert.alert(
          'Routine Added!',
          `"${newRoutine.name}" has been added to your routines. You can find it in the Workouts section.`,
          [
            { text: 'OK', onPress: () => navigation.goBack() }
          ]
        );
      } else {
        Alert.alert('Error', result.error || 'Failed to add routine');
      }
    } catch (error) {
      console.error('Error adding routine:', error);
      Alert.alert('Error', 'Failed to add routine. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleStartWorkout = async () => {
    if (Haptics) {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } catch (error) {}
    }
    if (!user) {
      Alert.alert('Error', 'Please sign in to start workouts');
      return;
    }

    setLoading(true);
    try {
      // Create a new routine from the existing routine
      const newRoutine = {
        name: routine.name,
        exercises: routine.exercises.map(exercise => ({
          ...exercise,
          sets: exercise.sets || [{ reps: 0, weight: 0, completed: false }]
        })),
        description: routine.description || '',
        isFromOtherUser: true,
        originalRoutineId: routine.id,
        originalCreator: routine.createdBy || 'User'
      };

      // Navigate to workout execution with the new routine
      navigation.navigate('WorkoutExecution', { 
        routine: {
          ...newRoutine,
          createdBy: routine.createdBy || 'User'
        },
        isFromOtherUser: true 
      });
    } catch (error) {
      console.error('Error starting workout:', error);
      Alert.alert('Error', 'Failed to start workout. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getNormalSetNumber = (sets, setIndex) => {
    const normalSets = sets.filter(set => set.type === 'normal');
    const normalSetIndex = sets.slice(0, setIndex + 1).filter(set => set.type === 'normal').length;
    return normalSetIndex;
  };

  const getSetTypeColor = (type) => {
    const colors = {
      warmup: '#FF9500',  // Orange
      normal: '#FFFFFF',  // White
      failure: '#FF3B30', // Red
      dropset: '#007AFF'  // Blue
    };
    return colors[type] || '#6B7280';
  };

  if (!routine) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>No routine data available.</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => {
          if (Haptics) {
            try {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            } catch (error) {}
          }
          navigation.goBack();
        }}>
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const stats = calculateRoutineStats();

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
          navigation.goBack();
        }}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Routine Details</Text>
        <TouchableOpacity 
          style={styles.addButton}
          onPress={() => {
            if (Haptics) {
              try {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              } catch (error) {}
            }
            handleAddToMyRoutines();
          }}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Text style={styles.addButtonText}>Add</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Profile Header - Instagram Style */}
      <View style={styles.profileHeader}>
        <View style={styles.profileImageContainer}>
          <View style={styles.profileImage}>
            <Ionicons name="barbell" size={40} color="#FFFFFF" />
          </View>
        </View>
        <View style={styles.profileStats}>
          <View style={styles.profileStatItem}>
            <Text style={styles.profileStatNumber}>{stats.exercises}</Text>
            <Text style={styles.profileStatLabel}>Exercises</Text>
          </View>
          <View style={styles.profileStatItem}>
            <Text style={styles.profileStatNumber}>{stats.sets}</Text>
            <Text style={styles.profileStatLabel}>Sets</Text>
          </View>
          <View style={styles.profileStatItem}>
            <Text style={styles.profileStatNumber}>{formatTime(stats.minutes)}</Text>
            <Text style={styles.profileStatLabel}>Est. Time</Text>
          </View>
        </View>
      </View>

      {/* Profile Info */}
      <View style={styles.profileInfo}>
        <Text style={styles.profileUsername}>{routine.name}</Text>
        <Text style={styles.profileCreator}>by {routine.createdBy || 'User'}</Text>
        
        {/* Description */}
        {routine.description && (
          <Text style={styles.profileBio}>{routine.description}</Text>
        )}
      </View>

      {/* Exercises List */}
      <ScrollView style={styles.exercisesSection} showsVerticalScrollIndicator={false}>
        {routine.exercises && routine.exercises.length > 0 ? (
          <View style={styles.exercisesList}>
            {routine.exercises.map((exercise, exerciseIndex) => (
              <View key={exerciseIndex}>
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
                              <Ionicons name={getExerciseIcon(exercise.name)} size={20} color="#FFFFFF" />
                            </View>
                          );
                        })()
                      ) : exercise.photo ? (
                        <Image source={{ uri: exercise.photo }} style={styles.exerciseImage} resizeMode="cover" />
                      ) : (
                        <View style={styles.exerciseIcon}>
                          <Ionicons name={getExerciseIcon(exercise.name)} size={20} color="#FFFFFF" />
                        </View>
                      )}
                    </View>
                    <View style={styles.exerciseInfo}>
                      <Text style={styles.exerciseName}>{exercise.name}</Text>
                      <Text style={styles.exerciseDetails}>
                        {exercise.muscle} • {exercise.equipment}
                      </Text>
                    </View>
                  </View>

                  {/* Exercise Notes */}
                  {exercise.notes && (
                    <Text style={styles.exerciseNotesText}>{exercise.notes}</Text>
                  )}

                  {/* Sets List */}
                  {exercise.sets && exercise.sets.length > 0 ? (
                    <View style={styles.setsList}>
                      {exercise.sets.map((set, setIndex) => (
                        <View key={setIndex} style={[styles.setItem, setIndex % 2 === 1 && styles.setRowAlternate]}>
                          <Text style={[styles.setNumber, { color: getSetTypeColor(set.type) }]}>
                            {set.type === 'warmup' ? 'W' : 
                             set.type === 'normal' ? getNormalSetNumber(exercise.sets, setIndex) : 
                             set.type === 'failure' ? 'F' : 
                             set.type === 'dropset' ? 'D' : setIndex + 1}
                          </Text>
                          <Text style={styles.setDetails}>
                            {set.weight ? `${convertToDisplayUnit(parseFloat(set.weight), 'lbs').toFixed(1)} ${weightUnit}` : '-'} × {
                              exercise.unilateral ? 
                              `L: ${set.leftReps || '-'} / R: ${set.rightReps || '-'}` : 
                              `${set.reps || '-'} reps`
                            }
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : (
                    <Text style={styles.noSetsText}>No sets recorded</Text>
                  )}
                </View>
                
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="barbell-outline" size={48} color="#6B7280" />
            <Text style={styles.emptyStateText}>No exercises in this routine</Text>
          </View>
        )}
      </ScrollView>

      {/* Bottom Action Button */}
      <View style={styles.bottomSection}>
        <TouchableOpacity 
          style={styles.startWorkoutButton} 
          onPress={() => {
            if (Haptics) {
              try {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              } catch (error) {}
            }
            handleStartWorkout();
          }}
          disabled={loading}
        >
          <Ionicons name="play" size={20} color="#FFFFFF" />
          <Text style={styles.startWorkoutButtonText}>Start Workout</Text>
        </TouchableOpacity>
      </View>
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: '#1C1C1E',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  addButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addButtonText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  profileHeader: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 24,
    alignItems: 'center',
  },
  profileImageContainer: {
    marginRight: 24,
  },
  profileImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 2,
    borderColor: '#1C1C1E',
    backgroundColor: '#8E8E93',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileStats: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  profileStatItem: {
    alignItems: 'center',
    flex: 1,
  },
  profileStatNumber: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 6,
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  profileStatLabel: {
    fontSize: 15,
    color: '#8E8E93',
    fontWeight: '500',
    letterSpacing: -0.2,
    textAlign: 'center',
  },
  profileInfo: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  profileUsername: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
    letterSpacing: -0.4,
  },
  profileCreator: {
    fontSize: 16,
    color: '#8E8E93',
    marginBottom: 16,
    lineHeight: 22,
    letterSpacing: -0.2,
  },
  profileBio: {
    fontSize: 16,
    color: '#8E8E93',
    marginBottom: 16,
    lineHeight: 22,
    letterSpacing: -0.2,
  },
  exercisesSection: {
    flex: 1,
    paddingHorizontal: 0,
  },
  exercisesList: {
    paddingBottom: 20,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyStateText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 8,
    letterSpacing: -0.2,
  },
  exerciseSeparator: {
    height: 1,
    backgroundColor: '#1F2937',
    marginVertical: 20,
    marginHorizontal: 20,
  },
  exerciseCard: {
    backgroundColor: '#000000',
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
    backgroundColor: '#8E8E93',
    justifyContent: 'center',
    alignItems: 'center',
  },
  exerciseInfo: {
    flex: 1,
  },
  exerciseName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
    letterSpacing: -0.3,
  },
  exerciseDetails: {
    fontSize: 14,
    fontWeight: '500',
    color: '#8E8E93',
    letterSpacing: -0.2,
  },
  exerciseNotesText: {
    fontSize: 14,
    color: '#8E8E93',
    lineHeight: 20,
    letterSpacing: -0.2,
    marginBottom: 12,
    fontStyle: 'italic',
    paddingHorizontal: 20,
  },
  setsList: {
    marginTop: 8,
    width: '100%',
  },
  setItem: {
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
    fontSize: 16,
    fontWeight: '600',
    width: 40,
    paddingHorizontal: 0,
    textAlign: 'center',
  },
  setDetails: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    flex: 1,
    marginLeft: 12,
  },
  noSetsText: {
    fontSize: 14,
    color: '#8E8E93',
    fontStyle: 'italic',
    marginTop: 8,
  },
  bottomSection: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#1F2937',
    backgroundColor: '#000000',
  },
  startWorkoutButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
    minHeight: 50,
  },
  startWorkoutButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
    marginLeft: 8,
    letterSpacing: -0.1,
  },
  errorText: {
    color: '#EF4444',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 20,
  },
  backButtonText: {
    color: '#8E8E93',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 10,
  },
});
