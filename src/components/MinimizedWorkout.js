import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useWorkout } from '../context/WorkoutContext';

const { width, height } = Dimensions.get('window');

const MinimizedWorkout = ({ onResume, onDiscard }) => {
  const {
    activeWorkout,
    elapsedTime,
    currentExercise,
    formatTime,
    isWorkoutActive
  } = useWorkout();

  if (!activeWorkout) return null;

  const handleResume = () => {
    if (onResume) {
      onResume();
    }
  };

  const handleDiscard = () => {
    if (onDiscard) {
      onDiscard();
    }
  };

  return (
    <View style={styles.safeArea}>
      <View style={styles.container}>
        {/* Workout info section */}
        <View style={styles.workoutInfo}>
          <View style={styles.leftSection}>
            <View style={styles.metaRow}>
              <View style={styles.timerSection}>
                <Text style={styles.timerText}>
                  {formatTime(elapsedTime)}
                </Text>
                <Text style={styles.workoutName} numberOfLines={1}>
                  {activeWorkout.name || 'My Workout'}
                </Text>
              </View>
              <View style={styles.statusIndicator}>
                <View style={[
                  styles.statusDot,
                  { backgroundColor: isWorkoutActive ? '#4CAF50' : '#FF9800' }
                ]} />
                <Text style={styles.statusText}>
                  {isWorkoutActive ? 'Active' : 'Paused'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Action text links */}
        <View style={styles.actionsContainer}>
          <TouchableOpacity 
            onPress={handleDiscard}
            activeOpacity={0.7}
          >
            <Text style={styles.discardText}>Discard</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            onPress={handleResume}
            activeOpacity={0.7}
          >
            <Text style={styles.resumeText}>Resume</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
  },
  container: {
    backgroundColor: '#1C1C1E',
    borderBottomWidth: 1,
    borderBottomColor: '#2C2C2E',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 44 : 8,
    paddingBottom: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  workoutInfo: {
    marginBottom: 8,
  },
  leftSection: {
    flex: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timerSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  timerText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    marginRight: 8,
  },
  workoutName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#8E8E93',
    flex: 1,
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 12,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 4,
  },
  statusText: {
    fontSize: 11,
    color: '#8E8E93',
    fontWeight: '500',
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    paddingTop: 4,
  },
  discardText: {
    color: '#FF6B6B',
    fontSize: 13,
    fontWeight: '500',
  },
  resumeText: {
    color: '#4CAF50',
    fontSize: 13,
    fontWeight: '500',
  },
});

export default MinimizedWorkout;
