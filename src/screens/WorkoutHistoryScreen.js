import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useWeightUnit } from '../context/WeightUnitContext';
import { getWorkoutImageSource } from '../utils/workoutImageMap';

export default function WorkoutHistoryScreen({ navigation, route }) {
  const { workout } = route.params || {};
  const { weightUnit, convertToDisplayUnit } = useWeightUnit();

  if (!workout) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Workout Details</Text>
          <View style={styles.placeholder} />
        </View>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>No workout data available</Text>
        </View>
      </View>
    );
  }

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

  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown Date';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Unknown Date';
    const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${weekdays[date.getDay()]}, ${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
  };

  const exercises = workout.exercises || [];
  const totalSets = exercises.reduce((total, ex) => total + (ex.sets?.length || 0), 0);
  const totalVolume = workout.totalVolume || workout.volume || 0;

  const getNormalSetNumber = (sets, currentIndex) => {
    const normalSets = sets.filter(s => s.type === 'normal');
    const normalSetIndex = sets.slice(0, currentIndex + 1).filter(s => s.type === 'normal').length;
    return normalSetIndex;
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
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
            <Text style={styles.statValue}>{formatTime(workout.duration || 0)}</Text>
            <Text style={styles.statLabel}>Duration</Text>
          </View>
          <View style={styles.statSeparator} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{exercises.length}</Text>
            <Text style={styles.statLabel}>Exercises</Text>
          </View>
          <View style={styles.statSeparator} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{totalSets}</Text>
            <Text style={styles.statLabel}>Sets</Text>
          </View>
          <View style={styles.statSeparator} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{convertToDisplayUnit(totalVolume, 'lbs').toFixed(0).toLocaleString()}</Text>
            <Text style={styles.statLabel}>Volume</Text>
          </View>
        </View>

        {/* Title Section */}
        <View style={styles.titleSection}>
          <Text style={styles.titleText}>{workout.name || workout.routineName || 'Workout'}</Text>
          <View style={styles.fromContainer}>
            <Text style={styles.fromText}>{formatDate(workout.date || workout.createdAt)}</Text>
          </View>
          <View style={styles.titleSeparator} />
        </View>

        {/* Exercise Breakdown */}
        <View style={styles.exercisesSection}>
          <Text style={styles.sectionTitle}>Exercise Breakdown</Text>
          {exercises.map((exercise, index) => (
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
                    <Text style={styles.setsHeaderText}>✓</Text>
                  </View>
                  
                  {exercise.sets.map((set, setIndex) => {
                    return (
                      <View 
                        key={setIndex} 
                        style={[
                          styles.setRow, 
                          setIndex % 2 === 1 && styles.setRowAlternate,
                          set.completed && styles.setRowCompleted
                        ]}
                      >
                        <View style={styles.setNumberContainer}>
                          <View style={[
                            styles.setTypeIndicator,
                            set.type === 'warmup' && styles.warmupSetIndicator,
                            set.type === 'normal' && styles.normalSetIndicator,
                            set.type === 'failure' && styles.failureSetIndicator,
                            set.type === 'dropset' && styles.dropsetSetIndicator
                          ]}>
                            <Text style={[
                              styles.setTypeText,
                              set.type === 'warmup' && styles.warmupSetText,
                              set.type === 'normal' && styles.normalSetText,
                              set.type === 'failure' && styles.failureSetText,
                              set.type === 'dropset' && styles.dropsetSetText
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
                        <View style={styles.checkmarkContainer}>
                          <View style={[styles.checkbox, set.completed && styles.checkboxChecked]}>
                            <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                          </View>
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          ))}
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    color: '#9CA3AF',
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
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  exerciseEquipment: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 4,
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
  setRowCompleted: {
    backgroundColor: 'rgba(34, 197, 94, 0.15)',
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
});
