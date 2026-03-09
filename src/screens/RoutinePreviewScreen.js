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
import AsyncStorage from '@react-native-async-storage/async-storage';
import { RESPONSIVE, getResponsiveDimensions } from '../utils/responsive';
import { responsiveStyles } from '../utils/responsiveStyles';
import { getWorkoutImageSource } from '../utils/workoutImageMap';
let Haptics = null;
try {
  Haptics = require('expo-haptics');
} catch (error) {
  console.log('expo-haptics not available');
}

const { width } = Dimensions.get('window');
const dimensions = getResponsiveDimensions();

export default function RoutinePreviewScreen({ navigation, route }) {
  const { user, routineService } = useFirebase();
  const { weightUnit, convertToDisplayUnit } = useWeightUnit();
  const { post } = route.params;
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


  const handleAddToRoutines = async () => {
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
      // Create a new routine from the post data
      const newRoutine = {
        name: post.workout.name,
        exercises: post.workout.exercises.map(exercise => ({
          ...exercise,
          sets: exercise.sets || [{ reps: 0, weight: 0, completed: false }]
        })),
        isFromPost: true,
        originalPostId: post.id,
        originalUser: post.user.username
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
      // Create a new routine from the post data
      const newRoutine = {
        name: post.workout.name,
        exercises: post.workout.exercises.map(exercise => ({
          ...exercise,
          sets: exercise.sets || [{ reps: 0, weight: 0, completed: false }]
        })),
        isFromPost: true,
        originalPostId: post.id,
        originalUser: post.user.username
      };

      // Navigate to workout execution with the new routine
      navigation.navigate('WorkoutExecution', { 
        routine: {
          ...newRoutine,
          createdBy: post.user.username || 'User'
        },
        isFromPost: true 
      });
    } catch (error) {
      console.error('Error starting workout:', error);
      Alert.alert('Error', 'Failed to start workout. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => {
            if (Haptics) {
              try {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              } catch (error) {}
            }
            navigation.goBack();
          }}
        >
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Workout Details</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Stats Bar */}
        <View style={styles.statsBar}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{formatTime(post.workout.duration)}</Text>
            <Text style={styles.statLabel}>Duration</Text>
          </View>
          <View style={styles.statSeparator} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{post.workout.exercises.length}</Text>
            <Text style={styles.statLabel}>Exercises</Text>
          </View>
          <View style={styles.statSeparator} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{post.workout.exercises.reduce((total, ex) => total + (ex.sets?.length || 0), 0)}</Text>
            <Text style={styles.statLabel}>Sets</Text>
          </View>
          <View style={styles.statSeparator} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{convertToDisplayUnit(post.workout.totalVolume, 'lbs').toFixed(0).toLocaleString()}</Text>
            <Text style={styles.statLabel}>Volume</Text>
          </View>
        </View>

        {/* Title Section */}
        <View style={styles.titleSection}>
          <Text style={styles.titleText}>{post.workout.name}</Text>
          <View style={styles.fromContainer}>
            <View style={styles.fromProfilePicture}>
              {post.user?.uploadedImage ? (
                <Image source={{ uri: post.user.uploadedImage }} style={styles.fromProfileImage} />
              ) : post.user?.profilePicture && post.user.profilePicture !== 'default' ? (
                <Image source={{ uri: post.user.profilePicture }} style={styles.fromProfileImage} />
              ) : (
                <Image source={require('../../assets/blankpfp.png')} style={styles.fromProfileImage} />
              )}
            </View>
            <Text style={styles.fromText}>{post.user?.username || 'User'}</Text>
            {post.location && (
              <Text style={styles.fromText}> • {post.location}</Text>
            )}
          </View>
          <View style={styles.titleSeparator} />
        </View>


        {/* Exercise Breakdown */}
        <View style={styles.exercisesSection}>
          <Text style={styles.sectionTitle}>Exercise Breakdown</Text>
          {post.workout.exercises.map((exercise, index) => (
            <View key={index} style={{ width: '100%' }}>
              <View style={styles.exerciseCard}>
                <View style={styles.exerciseHeader}>
                  <View style={styles.exerciseImageContainer}>
                    {exercise.imageFilename ? (
                      (() => {
                        const imageSource = getWorkoutImageSource(exercise.imageFilename);
                        return imageSource ? (
                          <Image source={imageSource} style={styles.exerciseImage} resizeMode="cover" />
                        ) : (
                          <View style={styles.exerciseIcon}>
                            <View style={styles.placeholderCircle} />
                          </View>
                        );
                      })()
                    ) : exercise.photo ? (
                      <Image source={{ uri: exercise.photo }} style={styles.exerciseImage} resizeMode="cover" />
                    ) : (
                      <View style={styles.exerciseIcon}>
                        <View style={styles.placeholderCircle} />
                      </View>
                    )}
                  </View>
                  <View style={styles.exerciseInfo}>
                    <Text style={styles.exerciseName}>{exercise.name}</Text>
                    <Text style={styles.exerciseEquipment}>{exercise.equipment || 'Bodyweight'}</Text>
                  </View>
                </View>
              </View>
              
              {exercise.sets && exercise.sets.length > 0 && (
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
                  
                  {exercise.sets.map((set, setIndex) => {
                    const getNormalSetNumber = (sets, currentIndex) => {
                      const normalSets = sets.filter(s => s.type === 'normal');
                      const normalSetIndex = sets.slice(0, currentIndex + 1).filter(s => s.type === 'normal').length;
                      return normalSetIndex;
                    };
                    
                    return (
                      <View 
                        key={setIndex} 
                        style={[
                          styles.setRow, 
                          setIndex % 2 === 1 && styles.setRowAlternate
                        ]}
                      >
                        <View style={styles.setNumberContainer}>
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
                        </View>
                        <View style={styles.weightInputContainer}>
                          <Text style={styles.setInput}>
                            {set.weight ? convertToDisplayUnit(parseFloat(set.weight), 'lbs').toFixed(1) : '-'}
                          </Text>
                        </View>
                        {exercise.unilateral ? (
                          <>
                            <View style={styles.repInputContainer}>
                              <Text style={styles.setInput}>{set.leftReps || '-'}</Text>
                            </View>
                            <View style={styles.repInputContainer}>
                              <Text style={styles.setInput}>{set.rightReps || '-'}</Text>
                            </View>
                          </>
                        ) : (
                          <View style={styles.repInputContainer}>
                            <Text style={styles.setInput}>{set.reps || '-'}</Text>
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          ))}
        </View>

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity 
            style={styles.addButton}
            onPress={handleAddToRoutines}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#007AFF" size="small" />
            ) : (
              <Text style={styles.addButtonText}>Add Routine</Text>
            )}
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.startButton}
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
            {loading ? (
              <ActivityIndicator color="#FF6B35" size="small" />
            ) : (
              <Text style={styles.startButtonText}>Start</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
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
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 12,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    paddingHorizontal: 0,
  },
  statsBar: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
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
  titleText: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  fromContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  fromProfilePicture: {
    width: 20,
    height: 20,
    borderRadius: 10,
    marginRight: 8,
    overflow: 'hidden',
  },
  fromProfileImage: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  fromText: {
    fontSize: 12,
    color: '#9CA3AF',
    fontStyle: 'italic',
  },
  titleSeparator: {
    height: 1,
    backgroundColor: '#2C2C2E',
    marginTop: 12,
    width: '100%',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#1C1C1E',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 2,
  },
  statItem: {
    alignItems: 'center',
  },
  statText: {
    fontSize: 15,
    color: '#FFFFFF',
    marginTop: 6,
    fontWeight: '600',
  },
  exercisesSection: {
    marginTop: 0,
    marginBottom: 20,
    paddingHorizontal: 0,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 24,
    letterSpacing: -0.6,
    paddingHorizontal: 16,
  },
  exerciseCard: {
    backgroundColor: 'transparent',
    paddingVertical: 8,
    paddingHorizontal: 0,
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
  placeholderCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
  },
  exerciseInfo: {
    flex: 1,
  },
  exerciseName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: -0.4,
  },
  exerciseEquipment: {
    fontSize: 16,
    color: '#8E8E93',
    marginTop: 4,
    fontWeight: '500',
    letterSpacing: -0.2,
  },
  exerciseSets: {
    fontSize: 16,
    color: '#8E8E93',
    fontWeight: '600',
    letterSpacing: -0.2,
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
  warmupSetIndicator: {
    backgroundColor: 'transparent',
  },
  normalSetIndicator: {
    backgroundColor: 'transparent',
  },
  failureSetIndicator: {
    backgroundColor: 'transparent',
  },
  dropsetSetIndicator: {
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
  actionButtons: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingBottom: 20,
    paddingTop: 12,
    gap: 12,
    backgroundColor: '#000000',
    width: '100%',
  },
  addButton: {
    flex: 1,
    backgroundColor: '#1C1C1E',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 12,
  },
  addButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#007AFF',
    textAlign: 'center',
  },
  startButton: {
    flex: 1,
    backgroundColor: '#1C1C1E',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 12,
  },
  startButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#FF6B35',
    textAlign: 'center',
  },
});
