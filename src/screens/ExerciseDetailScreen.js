import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  ScrollView,
  Image,
  Dimensions,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFirebase } from '../context/FirebaseContext';
import { useWeightUnit } from '../context/WeightUnitContext';
import WorkoutTrackingService from '../services/workoutTrackingService';
import { getWorkoutImageSource } from '../utils/workoutImageMap';
import ProfilePicture from '../components/ProfilePicture';

const { width, height } = Dimensions.get('window');

export default function ExerciseDetailScreen({ navigation, route }) {
  const { user, isAuthenticated, workoutService } = useFirebase();
  const { weightUnit, convertToDisplayUnit } = useWeightUnit();
  const [activeTab, setActiveTab] = useState('summary');
  const [exerciseHistory, setExerciseHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userProfile, setUserProfile] = useState(null);
  
  const { exercise } = route.params;

  useEffect(() => {
    if (exercise) {
      loadExerciseHistory();
      loadUserProfile();
    }
  }, [exercise]);

  const loadUserProfile = async () => {
    try {
      if (user) {
        // Get user profile data
        const profileData = {
          id: user.uid,
          username: user.displayName || user.email?.split('@')[0] || 'User',
          uploadedImage: user.photoURL || null,
          profilePicture: user.photoURL || null
        };
        setUserProfile(profileData);
      }
    } catch (error) {
      console.error('Error loading user profile:', error);
    }
  };


  const loadExerciseHistory = async () => {
    try {
      setLoading(true);
      
      // Get all workout sessions
      const sessions = await WorkoutTrackingService.getWorkoutSessions();
      
      // Filter sessions that contain this exercise
      const exerciseSessions = [];
      
      sessions.forEach(session => {
        if (session.exercises && Array.isArray(session.exercises)) {
          const exerciseInSession = session.exercises.find(ex => 
            ex.name && ex.name.toLowerCase() === exercise.name.toLowerCase()
          );
          
          if (exerciseInSession && exerciseInSession.sets && exerciseInSession.sets.length > 0) {
            // Calculate exercise stats
            const totalVolume = exerciseInSession.sets.reduce((total, set) => 
              total + ((set.weight || 0) * (set.reps || 0)), 0
            );
            
            const maxWeight = Math.max(...exerciseInSession.sets.map(set => set.weight || 0));
            
            exerciseSessions.push({
              id: `${session.id}-${exerciseInSession.name}`,
              date: session.createdAt,
              workoutName: session.routineName,
              sets: exerciseInSession.sets,
              totalVolume: totalVolume,
              maxWeight: maxWeight,
              sessionId: session.id,
              image: session.image || session.workoutImage || null
            });
          }
        }
      });
      
      // Sort by date (most recent first)
      exerciseSessions.sort((a, b) => new Date(b.date) - new Date(a.date));
      
      setExerciseHistory(exerciseSessions);
      console.log('📊 Loaded exercise history:', {
        exerciseName: exercise.name,
        totalSessions: exerciseSessions.length,
        sessions: exerciseSessions.map(s => ({ 
          date: s.date, 
          sets: s.sets.length,
          setTypes: s.sets.map(set => set.type)
        }))
      });
    } catch (error) {
      console.error('Error loading exercise history:', error);
      Alert.alert('Error', 'Failed to load exercise history');
    } finally {
      setLoading(false);
    }
  };

  const getExerciseInstructions = (exerciseName, exercise) => {
    // Comprehensive exercise instructions database
    const instructions = {
      // Chest Exercises
      'Bench Press (Barbell)': {
        steps: [
          'Lie flat on a bench with your feet firmly planted on the floor',
          'Grip the barbell with hands slightly wider than shoulder-width',
          'Lower the bar to your chest with control',
          'Press the bar up explosively until arms are fully extended',
          'Keep your core tight and maintain a slight arch in your back'
        ],
        tips: [
          'Keep your shoulder blades retracted throughout the movement',
          'Don\'t bounce the bar off your chest',
          'Use a spotter for heavy weights',
          'Focus on controlled movement rather than speed'
        ],
        muscles: ['Chest', 'Anterior Deltoids', 'Triceps'],
        equipment: 'Barbell, Bench'
      },
      'Bench Press (Dumbbell)': {
        steps: [
          'Lie flat on a bench holding dumbbells at chest level',
          'Press the dumbbells up until arms are fully extended',
          'Lower the dumbbells with control to chest level',
          'Keep your core tight and maintain stability',
          'Repeat for desired reps'
        ],
        tips: [
          'Use a spotter for heavy weights',
          'Keep your wrists straight throughout the movement',
          'Don\'t let the dumbbells drift too wide',
          'Focus on the stretch at the bottom'
        ],
        muscles: ['Chest', 'Anterior Deltoids', 'Triceps'],
        equipment: 'Dumbbells, Bench'
      },
      'Push Up': {
        steps: [
          'Start in a plank position with hands slightly wider than shoulders',
          'Keep your body in a straight line from head to heels',
          'Lower your chest toward the ground by bending your elbows',
          'Push back up to the starting position',
          'Keep your core tight throughout the movement'
        ],
        tips: [
          'Keep your elbows at a 45-degree angle to your body',
          'Don\'t let your hips sag or pike up',
          'Breathe out on the way up, in on the way down',
          'Start with knees on the ground if needed'
        ],
        muscles: ['Chest', 'Anterior Deltoids', 'Triceps', 'Core'],
        equipment: 'Bodyweight'
      },
      'Chest Fly (Dumbbell)': {
        steps: [
          'Lie flat on a bench holding dumbbells with arms extended',
          'Lower the dumbbells in a wide arc until you feel a stretch',
          'Bring the dumbbells together in a hugging motion',
          'Squeeze your chest at the top of the movement',
          'Return to the starting position with control'
        ],
        tips: [
          'Keep a slight bend in your elbows throughout',
          'Focus on the stretch and squeeze',
          'Don\'t go too heavy - form is more important',
          'Keep your shoulder blades retracted'
        ],
        muscles: ['Chest', 'Anterior Deltoids'],
        equipment: 'Dumbbells, Bench'
      },

      // Back Exercises
      'Pull Up': {
        steps: [
          'Hang from a pull-up bar with hands slightly wider than shoulders',
          'Engage your lats and pull your shoulder blades down',
          'Pull your body up until your chin clears the bar',
          'Lower yourself with control to full arm extension',
          'Keep your core tight throughout the movement'
        ],
        tips: [
          'Start with assisted pull-ups if needed',
          'Focus on pulling with your back, not just your arms',
          'Don\'t swing or use momentum',
          'Keep your chest up and shoulders back'
        ],
        muscles: ['Lats', 'Rhomboids', 'Middle Traps', 'Biceps'],
        equipment: 'Pull-up Bar'
      },
      'Bent Over Row (Barbell)': {
        steps: [
          'Stand with feet hip-width apart, holding a barbell',
          'Hinge at the hips and bend forward to about 45 degrees',
          'Pull the bar to your lower chest/upper abdomen',
          'Squeeze your shoulder blades together at the top',
          'Lower the bar with control to full arm extension'
        ],
        tips: [
          'Keep your back straight and core tight',
          'Pull with your elbows, not your hands',
          'Don\'t let your chest collapse',
          'Focus on squeezing your shoulder blades together'
        ],
        muscles: ['Lats', 'Rhomboids', 'Middle Traps', 'Rear Delts', 'Biceps'],
        equipment: 'Barbell'
      },
      'Lat Pulldown (Cable)': {
        steps: [
          'Sit at a lat pulldown machine with thighs secured',
          'Grip the bar with hands wider than shoulders',
          'Pull the bar down to your upper chest',
          'Squeeze your lats at the bottom of the movement',
          'Return to the starting position with control'
        ],
        tips: [
          'Lean back slightly but don\'t swing',
          'Pull with your lats, not your arms',
          'Keep your chest up and shoulders back',
          'Focus on the stretch at the top'
        ],
        muscles: ['Lats', 'Rhomboids', 'Middle Traps', 'Biceps'],
        equipment: 'Cable Machine'
      },

      // Leg Exercises
      'Squat (Barbell)': {
        steps: [
          'Position the barbell on your upper back, not your neck',
          'Stand with feet shoulder-width apart, toes slightly pointed out',
          'Lower your body by bending at the hips and knees',
          'Descend until your thighs are parallel to the floor',
          'Drive through your heels to return to standing position'
        ],
        tips: [
          'Keep your chest up and core tight',
          'Don\'t let your knees cave inward',
          'Go full depth for maximum muscle activation',
          'Breathe in on the way down, out on the way up'
        ],
        muscles: ['Quadriceps', 'Glutes', 'Hamstrings', 'Core'],
        equipment: 'Barbell, Squat Rack'
      },
      'Deadlift (Barbell)': {
        steps: [
          'Stand with feet hip-width apart, bar over mid-foot',
          'Bend down and grip the bar with hands just outside your legs',
          'Keep your back straight and chest up',
          'Drive through your heels and lift the bar by extending hips and knees',
          'Stand tall with shoulders back, then lower with control'
        ],
        tips: [
          'Keep the bar close to your body throughout the movement',
          'Don\'t round your back - keep it neutral',
          'Engage your lats by pulling the bar into your legs',
          'Use a mixed grip for heavy weights'
        ],
        muscles: ['Hamstrings', 'Glutes', 'Erector Spinae', 'Traps', 'Lats'],
        equipment: 'Barbell, Plates'
      },
      'Lunge': {
        steps: [
          'Stand with feet hip-width apart',
          'Step forward with one leg, lowering your hips',
          'Lower until both knees are bent at 90 degrees',
          'Push back to the starting position',
          'Repeat with the other leg'
        ],
        tips: [
          'Keep your front knee over your ankle',
          'Don\'t let your knee cave inward',
          'Keep your torso upright',
          'Focus on the stretch in your hip flexors'
        ],
        muscles: ['Quadriceps', 'Glutes', 'Hamstrings'],
        equipment: 'Bodyweight'
      },
      'Leg Press (Machine)': {
        steps: [
          'Sit in the leg press machine with your back flat',
          'Place your feet shoulder-width apart on the platform',
          'Lower the weight by bending your knees',
          'Press through your heels to extend your legs',
          'Keep your knees in line with your toes'
        ],
        tips: [
          'Don\'t let your knees cave inward',
          'Keep your core tight throughout',
          'Don\'t lock your knees at the top',
          'Use a full range of motion'
        ],
        muscles: ['Quadriceps', 'Glutes', 'Hamstrings'],
        equipment: 'Leg Press Machine'
      },

      // Shoulder Exercises
      'Overhead Press (Barbell)': {
        steps: [
          'Stand with feet hip-width apart, holding a barbell at shoulder level',
          'Press the bar straight up overhead',
          'Keep your core tight and avoid arching your back',
          'Lower the bar with control to shoulder level',
          'Keep your elbows slightly in front of the bar'
        ],
        tips: [
          'Keep your core tight throughout',
          'Don\'t let your lower back arch excessively',
          'Press straight up, not forward',
          'Use your legs to help with heavy weights'
        ],
        muscles: ['Anterior Deltoids', 'Lateral Deltoids', 'Triceps', 'Core'],
        equipment: 'Barbell'
      },
      'Lateral Raise (Dumbbell)': {
        steps: [
          'Stand with feet hip-width apart, holding dumbbells at your sides',
          'Raise your arms out to the sides until parallel to the floor',
          'Keep a slight bend in your elbows',
          'Lower the dumbbells with control',
          'Keep your core tight throughout'
        ],
        tips: [
          'Don\'t swing the weights - use controlled movement',
          'Keep your shoulders down and back',
          'Focus on the squeeze at the top',
          'Don\'t go too heavy - form is key'
        ],
        muscles: ['Lateral Deltoids', 'Anterior Deltoids'],
        equipment: 'Dumbbells'
      },

      // Arm Exercises
      'Bicep Curl (Dumbbell)': {
        steps: [
          'Stand with feet hip-width apart, holding dumbbells at your sides',
          'Keep your elbows close to your body',
          'Curl the weights up by flexing your biceps',
          'Squeeze your biceps at the top of the movement',
          'Lower the weights with control'
        ],
        tips: [
          'Don\'t swing the weights - use controlled movement',
          'Keep your elbows stationary',
          'Focus on the squeeze at the top',
          'Don\'t let your shoulders roll forward'
        ],
        muscles: ['Biceps', 'Brachialis'],
        equipment: 'Dumbbells'
      },
      'Triceps Extension (Dumbbell)': {
        steps: [
          'Stand with feet hip-width apart, holding a dumbbell overhead',
          'Keep your elbows close to your head',
          'Lower the weight behind your head by bending your elbows',
          'Extend your arms to return to the starting position',
          'Keep your core tight throughout'
        ],
        tips: [
          'Keep your elbows pointing forward',
          'Don\'t let your elbows flare out',
          'Focus on the stretch at the bottom',
          'Use a controlled movement'
        ],
        muscles: ['Triceps'],
        equipment: 'Dumbbell'
      },

      // Core Exercises
      'Plank': {
        steps: [
          'Start in a push-up position on your forearms',
          'Keep your body in a straight line from head to heels',
          'Engage your core and hold the position',
          'Keep your hips level and don\'t let them sag',
          'Breathe normally throughout the hold'
        ],
        tips: [
          'Keep your core tight throughout',
          'Don\'t let your hips sag or pike up',
          'Keep your shoulders over your elbows',
          'Start with shorter holds and build up'
        ],
        muscles: ['Core', 'Shoulders', 'Glutes'],
        equipment: 'Bodyweight'
      },
      'Crunch': {
        steps: [
          'Lie on your back with knees bent and feet flat',
          'Place your hands behind your head or across your chest',
          'Lift your shoulders off the ground by contracting your abs',
          'Lower back down with control',
          'Keep your lower back pressed to the floor'
        ],
        tips: [
          'Don\'t pull on your neck with your hands',
          'Focus on lifting with your abs, not your neck',
          'Keep your chin off your chest',
          'Exhale as you crunch up'
        ],
        muscles: ['Rectus Abdominis', 'Obliques'],
        equipment: 'Bodyweight'
      }
    };

    // If we have specific instructions, use them
    if (instructions[exerciseName]) {
      return instructions[exerciseName];
    }

    // Generate generic instructions based on exercise type and muscle group
    const muscleGroup = exercise.muscle;
    const equipment = exercise.equipment;

    let genericSteps = [];
    let genericTips = [];
    let difficulty = 'Beginner';

    // Generate steps based on muscle group
    if (muscleGroup === 'Chest') {
      genericSteps = [
        'Position yourself appropriately for the exercise',
        'Engage your core and maintain proper posture',
        'Perform the movement with controlled motion',
        'Focus on contracting your chest muscles',
        'Return to starting position with control'
      ];
      genericTips = [
        'Keep your shoulder blades retracted',
        'Focus on the stretch and squeeze',
        'Don\'t bounce or use momentum',
        'Breathe out during the exertion phase'
      ];
    } else if (muscleGroup === 'Back') {
      genericSteps = [
        'Set up in the starting position',
        'Engage your lats and pull your shoulder blades down',
        'Pull with your back muscles, not just your arms',
        'Squeeze your shoulder blades together at the peak',
        'Return to starting position with control'
      ];
      genericTips = [
        'Keep your chest up and shoulders back',
        'Focus on pulling with your elbows',
        'Don\'t let your chest collapse',
        'Engage your core throughout'
      ];
    } else if (muscleGroup === 'Quadriceps' || muscleGroup === 'Glutes') {
      genericSteps = [
        'Stand with proper foot positioning',
        'Engage your core and maintain upright posture',
        'Lower your body with controlled movement',
        'Drive through your heels to return up',
        'Keep your knees tracking over your toes'
      ];
      genericTips = [
        'Keep your chest up and core tight',
        'Don\'t let your knees cave inward',
        'Use full range of motion',
        'Breathe in on the way down, out on the way up'
      ];
    } else if (muscleGroup === 'Shoulders') {
      genericSteps = [
        'Start in the appropriate position',
        'Engage your core for stability',
        'Perform the movement with controlled motion',
        'Focus on the target muscle group',
        'Return to starting position with control'
      ];
      genericTips = [
        'Keep your core tight throughout',
        'Don\'t use momentum or swinging',
        'Focus on the squeeze at the peak',
        'Keep your shoulders down and back'
      ];
    } else if (muscleGroup === 'Biceps' || muscleGroup === 'Triceps') {
      genericSteps = [
        'Position yourself with proper form',
        'Keep your elbows stable',
        'Perform the movement with controlled motion',
        'Focus on the target muscle contraction',
        'Return to starting position with control'
      ];
      genericTips = [
        'Don\'t swing the weights',
        'Keep your elbows stationary',
        'Focus on the squeeze at the peak',
        'Use controlled movement throughout'
      ];
    } else if (muscleGroup === 'Abdominals') {
      genericSteps = [
        'Start in the appropriate position',
        'Engage your core muscles',
        'Perform the movement with controlled motion',
        'Focus on contracting your abs',
        'Return to starting position with control'
      ];
      genericTips = [
        'Keep your core tight throughout',
        'Don\'t pull on your neck',
        'Focus on lifting with your abs',
        'Breathe out during the exertion'
      ];
    } else {
      // Generic fallback
      genericSteps = [
        'Set up in the proper starting position',
        'Engage your core and maintain good posture',
        'Perform the movement with controlled motion',
        'Focus on the target muscle group',
        'Return to starting position with control'
      ];
      genericTips = [
        'Keep your core tight throughout',
        'Use controlled movement, not momentum',
        'Focus on proper form over heavy weight',
        'Breathe properly throughout the movement'
      ];
    }

    // Adjust difficulty based on equipment
    if (equipment === 'Barbell' || equipment === 'Machine') {
      difficulty = 'Intermediate';
    } else if (equipment === 'Bodyweight') {
      difficulty = 'Beginner';
    } else if (equipment === 'Cable' || equipment === 'Kettlebell') {
      difficulty = 'Intermediate';
    }

    return {
      steps: genericSteps,
      tips: genericTips,
      muscles: [muscleGroup],
      equipment: equipment,
      difficulty: difficulty
    };
  };

  const renderSummaryTab = () => {
    const latestWorkout = exerciseHistory[0];
    const personalBest = exerciseHistory.length > 0 ? Math.max(...exerciseHistory.map(w => w.maxWeight)) : 0;
    const totalWorkouts = exerciseHistory.length;
    const avgVolume = exerciseHistory.length > 0 ? 
      exerciseHistory.reduce((sum, w) => sum + w.totalVolume, 0) / totalWorkouts : 0;

    if (loading) {
      return (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading exercise data...</Text>
        </View>
      );
    }

    if (exerciseHistory.length === 0) {
      return (
        <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
          {/* Exercise Info Card */}
          <View style={styles.exerciseInfoCard}>
            <View style={styles.exerciseHeader}>
              <View style={styles.exerciseImageContainer}>
                {exercise.imageFilename ? (
                  (() => {
                    const imageSource = getWorkoutImageSource(exercise.imageFilename);
                    return imageSource ? (
                      <Image source={imageSource} style={styles.exerciseImage} resizeMode="cover" />
                    ) : (
                      <View style={styles.exerciseIcon}>
                        <Ionicons name="fitness" size={32} color="#FFFFFF" />
                      </View>
                    );
                  })()
                ) : exercise.photo ? (
                  <Image source={{ uri: exercise.photo }} style={styles.exerciseImage} resizeMode="cover" />
                ) : (
                  <View style={styles.exerciseIcon}>
                    <Ionicons name="fitness" size={32} color="#FFFFFF" />
                  </View>
                )}
              </View>
              <View style={styles.exerciseDetails}>
                <Text style={styles.exerciseName}>{exercise.name}</Text>
                <Text style={styles.exerciseMuscle}>{exercise.muscle}</Text>
                <Text style={styles.exerciseEquipment}>{exercise.equipment}</Text>
              </View>
            </View>
          </View>

          {/* Empty State */}
          <View style={styles.emptyState}>
            <Ionicons name="barbell-outline" size={64} color="#6B7280" />
            <Text style={styles.emptyTitle}>No Workout History</Text>
            <Text style={styles.emptyDescription}>
              You haven't performed this exercise in any workouts yet. Start working out to track your progress!
            </Text>
          </View>
        </ScrollView>
      );
    }

    return (
      <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
        {/* Exercise Info Card */}
        <View style={styles.exerciseInfoCard}>
          <View style={styles.exerciseHeader}>
            <View style={styles.exerciseImageContainer}>
              {exercise.imageFilename ? (
                (() => {
                  const imageSource = getWorkoutImageSource(exercise.imageFilename);
                  return imageSource ? (
                    <Image source={imageSource} style={styles.exerciseImage} resizeMode="cover" />
                  ) : (
                    <View style={styles.exerciseIcon}>
                      <Ionicons name="fitness" size={32} color="#FFFFFF" />
                    </View>
                  );
                })()
              ) : exercise.photo ? (
                <Image source={{ uri: exercise.photo }} style={styles.exerciseImage} resizeMode="cover" />
              ) : (
                <View style={styles.exerciseIcon}>
                  <Ionicons name="fitness" size={32} color="#FFFFFF" />
                </View>
              )}
            </View>
            <View style={styles.exerciseDetails}>
              <Text style={styles.exerciseName}>{exercise.name}</Text>
              <Text style={styles.exerciseMuscle}>{exercise.muscle}</Text>
              <Text style={styles.exerciseEquipment}>{exercise.equipment}</Text>
            </View>
          </View>
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Ionicons name="trophy" size={24} color="#F59E0B" />
            <Text style={styles.statValue}>{convertToDisplayUnit(personalBest, 'lbs').toFixed(1)} {weightUnit}</Text>
            <Text style={styles.statLabel}>Personal Best</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="calendar" size={24} color="#8E8E93" />
            <Text style={styles.statValue}>{totalWorkouts}</Text>
            <Text style={styles.statLabel}>Workouts</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="bar-chart" size={24} color="#10B981" />
            <Text style={styles.statValue}>{Math.round(avgVolume)}</Text>
            <Text style={styles.statLabel}>Avg Volume</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="trending-up" size={24} color="#EF4444" />
            <Text style={styles.statValue}>
              {latestWorkout ? `${convertToDisplayUnit(latestWorkout.maxWeight, 'lbs').toFixed(1)} ${weightUnit}` : 'N/A'}
            </Text>
            <Text style={styles.statLabel}>Last Workout</Text>
          </View>
        </View>

        {/* Recent Performance */}
        {latestWorkout && (
          <View style={styles.recentPerformanceContainer}>
            <View style={styles.recentPerformanceHeader}>
              <Text style={styles.cardTitle}>Recent Performance</Text>
              <Text style={styles.recentPerformanceDate}>
                {new Date(latestWorkout.date).toLocaleDateString('en-US', { 
                  month: 'short', 
                  day: 'numeric',
                  year: 'numeric'
                })}
              </Text>
            </View>
            {/* Column Headers */}
            <View style={styles.setHeaderRow}>
              <View style={styles.setNumberContainer}>
                <Text style={styles.setHeaderText}>Set</Text>
              </View>
              <View style={styles.weightInputContainer}>
                <Text style={styles.setHeaderText}>Weight</Text>
              </View>
              <View style={styles.repInputContainer}>
                <Text style={styles.setHeaderText}>Reps</Text>
              </View>
              <View style={styles.checkmarkContainer}>
                <Text style={styles.setHeaderText}>Done</Text>
              </View>
            </View>
            <View style={styles.setsList}>
              {latestWorkout.sets.map((set, index) => (
                <View 
                  key={index}
                  style={[
                    styles.setRow,
                    set.completed ? styles.setRowCompleted : (index % 2 === 1 && styles.setRowAlternate),
                  ]}
                >
                  <View style={styles.setNumberContainer}>
                    <View style={[
                      styles.setTypeIndicator,
                      styles[`${set.type}SetIndicator`]
                    ]}>
                      <Text style={[
                        styles.setTypeText,
                        styles[`${set.type}SetText`]
                      ]}>
                        {set.type === 'warmup' ? 'W' : 
                         set.type === 'normal' ? getNormalSetNumber(latestWorkout.sets, index) : 
                         set.type === 'failure' ? 'F' : 
                         set.type === 'dropset' ? 'D' : index + 1}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.weightInputContainer}>
                    <Text style={styles.setInput}>
                      {set.weight ? `${convertToDisplayUnit(parseFloat(set.weight), 'lbs').toFixed(1)} ${weightUnit}` : '-'}
                    </Text>
                  </View>
                  <View style={styles.repInputContainer}>
                    <Text style={styles.setInput}>
                      {set.reps || '-'}
                    </Text>
                  </View>
                  <View style={styles.checkmarkContainer}>
                    <View style={[styles.checkbox, set.completed && styles.checkboxChecked]}>
                      {set.completed && <Ionicons name="checkmark" size={16} color="#FFFFFF" />}
                    </View>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    );
  };

  const renderHistoryTab = () => {
    if (loading) {
      return (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading history...</Text>
        </View>
      );
    }

    if (exerciseHistory.length === 0) {
      return (
        <View style={styles.emptyState}>
          <Ionicons name="time-outline" size={64} color="#6B7280" />
          <Text style={styles.emptyTitle}>No History Yet</Text>
          <Text style={styles.emptyDescription}>
            Complete your first workout with this exercise to see your progress here.
          </Text>
        </View>
      );
    }

    return (
      <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
        {exerciseHistory.map((workout, index) => (
          <View key={workout.id} style={styles.historyWorkoutContainer}>
            {/* Exercise Header */}
            <View style={styles.historyExerciseCard}>
              <View style={styles.historyExerciseHeader}>
                <View style={styles.historyExerciseImageContainer}>
                  {exercise.imageFilename ? (
                    (() => {
                      const imageSource = getWorkoutImageSource(exercise.imageFilename);
                      return imageSource ? (
                        <Image source={imageSource} style={styles.historyExerciseImage} resizeMode="cover" />
                      ) : (
                        <View style={styles.historyExerciseIcon}>
                          <View style={styles.historyPlaceholderCircle} />
                        </View>
                      );
                    })()
                  ) : exercise.photo ? (
                    <Image source={{ uri: exercise.photo }} style={styles.historyExerciseImage} resizeMode="cover" />
                  ) : (
                    <View style={styles.historyExerciseIcon}>
                      <View style={styles.historyPlaceholderCircle} />
                    </View>
                  )}
                </View>
                <View style={styles.historyExerciseInfo}>
                  <Text style={styles.historyExerciseName}>{exercise.name}</Text>
                  <Text style={styles.historyExerciseEquipment}>{exercise.equipment || 'Bodyweight'}</Text>
                </View>
              </View>
            </View>

            {/* Workout Info */}
            <View style={styles.historyWorkoutInfo}>
              <Text style={styles.historyWorkoutName}>{workout.workoutName}</Text>
              <Text style={styles.historyDate}>
                {new Date(workout.date).toLocaleDateString('en-US', { 
                  month: 'short', 
                  day: 'numeric',
                  year: 'numeric'
                })}
              </Text>
            </View>

            {/* Sets Table */}
            {workout.sets && workout.sets.length > 0 && (
              <View style={styles.historySetsTable}>
                <View style={styles.historySetsHeader}>
                  <Text style={styles.historySetsHeaderText}>SET</Text>
                  <Text style={styles.historySetsHeaderText}>{weightUnit.toUpperCase()}</Text>
                  <Text style={styles.historySetsHeaderText}>REPS</Text>
                  <Text style={styles.historySetsHeaderText}>✓</Text>
                </View>
                
                {workout.sets.map((set, setIndex) => (
                  <View 
                    key={setIndex} 
                    style={[
                      styles.historySetRow, 
                      set.completed ? styles.historySetRowCompleted : (setIndex % 2 === 1 && styles.historySetRowAlternate)
                    ]}
                  >
                    <View style={styles.historySetNumberContainer}>
                      <View style={[
                        styles.historySetTypeIndicator,
                        set.type === 'warmup' && styles.historyWarmupSetIndicator,
                        set.type === 'normal' && styles.historyNormalSetIndicator,
                        set.type === 'failure' && styles.historyFailureSetIndicator,
                        set.type === 'dropset' && styles.historyDropsetSetIndicator
                      ]}>
                        <Text style={[
                          styles.historySetTypeText,
                          set.type === 'warmup' && styles.historyWarmupSetText,
                          set.type === 'normal' && styles.historyNormalSetText,
                          set.type === 'failure' && styles.historyFailureSetText,
                          set.type === 'dropset' && styles.historyDropsetSetText
                        ]}>
                          {set.type === 'warmup' ? 'W' : 
                           set.type === 'normal' ? getNormalSetNumber(workout.sets, setIndex) : 
                           set.type === 'failure' ? 'F' : 
                           set.type === 'dropset' ? 'D' : setIndex + 1}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.historyWeightInputContainer}>
                      <Text style={styles.historySetInput}>
                        {set.weight ? convertToDisplayUnit(parseFloat(set.weight), 'lbs').toFixed(1) : '-'}
                      </Text>
                    </View>
                    <View style={styles.historyRepInputContainer}>
                      <Text style={styles.historySetInput}>{set.reps || '-'}</Text>
                    </View>
                    <View style={styles.historyCheckmarkContainer}>
                      <View style={[styles.historyCheckbox, set.completed && styles.historyCheckboxChecked]}>
                        <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        ))}
      </ScrollView>
    );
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

  const getSetTypeLabel = (type) => {
    const labels = {
      warmup: 'Warm-up',
      normal: 'Normal',
      failure: 'Failure',
      dropset: 'Drop',
      rest: 'Rest'
    };
    return labels[type] || 'Set';
  };

  const getNormalSetNumber = (sets, setIndex) => {
    // Count only normal sets up to this index
    let normalSetCount = 0;
    for (let i = 0; i <= setIndex; i++) {
      if (sets[i] && sets[i].type === 'normal') {
        normalSetCount++;
      }
    }
    return normalSetCount.toString();
  };

  const tabs = [
    { id: 'summary', label: 'Summary' },
    { id: 'history', label: 'History' }
  ];

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Exercise Details</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Tab Navigation */}
      <View style={styles.tabNavigation}>
        {tabs.map((tab) => (
          <TouchableOpacity
            key={tab.id}
            style={styles.tabButton}
            onPress={() => setActiveTab(tab.id)}
          >
            <Text style={[
              styles.tabButtonText, 
              activeTab === tab.id && styles.activeTabButtonText
            ]}>
              {tab.label}
            </Text>
            {activeTab === tab.id && <View style={styles.tabUnderline} />}
          </TouchableOpacity>
        ))}
      </View>

      {/* Tab Content */}
      {activeTab === 'summary' && renderSummaryTab()}
      {activeTab === 'history' && renderHistoryTab()}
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
    backgroundColor: '#000000',
    borderBottomWidth: 0.5,
    borderBottomColor: '#1C1C1E',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.4,
  },
  tabNavigation: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#000000',
    borderBottomWidth: 0.5,
    borderBottomColor: '#1C1C1E',
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    position: 'relative',
  },
  tabButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#8E8E93',
    letterSpacing: -0.2,
  },
  activeTabButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  tabUnderline: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: '#FFFFFF',
  },
  tabContent: {
    flex: 1,
    paddingHorizontal: 0,
  },
  exerciseInfoCard: {
    backgroundColor: '#1C1C1E',
    borderRadius: 16,
    padding: 20,
    marginVertical: 16,
    marginHorizontal: 20,
  },
  exerciseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  exerciseImageContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 16,
    overflow: 'hidden',
  },
  exerciseImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  exerciseIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#8E8E93',
    justifyContent: 'center',
    alignItems: 'center',
  },
  exerciseDetails: {
    flex: 1,
  },
  exerciseName: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 6,
    letterSpacing: -0.4,
  },
  exerciseMuscle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#8E8E93',
    marginBottom: 4,
    letterSpacing: -0.2,
  },
  exerciseEquipment: {
    fontSize: 14,
    fontWeight: '500',
    color: '#8E8E93',
    letterSpacing: -0.2,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginVertical: 16,
    marginHorizontal: 20,
  },
  statCard: {
    width: '48%',
    backgroundColor: '#1C1C1E',
    borderRadius: 16,
    padding: 16,
    margin: '1%',
    alignItems: 'center',
  },
  statValue: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
    marginTop: 8,
    marginBottom: 4,
    letterSpacing: -0.4,
  },
  statLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: '#8E8E93',
    letterSpacing: -0.2,
  },
  recentPerformanceContainer: {
    marginVertical: 16,
    backgroundColor: '#1C1C1E',
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 20,
  },
  recentPerformanceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  recentPerformanceDate: {
    fontSize: 14,
    color: '#8E8E93',
    fontWeight: '500',
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.4,
  },
  setsList: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  setHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 0,
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#2C2C2E',
  },
  setHeaderText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#8E8E93',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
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
    minHeight: 40,
    paddingHorizontal: 8,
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
    paddingHorizontal: 8,
  },
  repInputContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  setInput: {
    width: '100%',
    backgroundColor: 'transparent',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 4,
    fontSize: 16,
    color: '#FFFFFF',
    textAlign: 'center',
    borderWidth: 0,
    minHeight: 40,
    textAlignVertical: 'center',
    fontWeight: '600',
  },
  setTypeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  setTypeText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#9CA3AF',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 16,
    color: '#9CA3AF',
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  historyWorkoutContainer: {
    marginBottom: 24,
    paddingHorizontal: 0,
  },
  historyExerciseCard: {
    backgroundColor: 'transparent',
    paddingHorizontal: 0,
    paddingVertical: 8,
    marginHorizontal: 0,
    width: '100%',
    alignSelf: 'stretch',
  },
  historyExerciseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 16,
  },
  historyExerciseImageContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
    overflow: 'hidden',
  },
  historyExerciseImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  historyExerciseIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
  },
  historyPlaceholderCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
  },
  historyExerciseInfo: {
    flex: 1,
  },
  historyExerciseName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  historyExerciseEquipment: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 4,
  },
  historyWorkoutInfo: {
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  historyWorkoutName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  historyDate: {
    fontSize: 12,
    color: '#9CA3AF',
    fontStyle: 'italic',
  },
  historySetsTable: {
    marginBottom: 16,
    width: '100%',
    marginHorizontal: 0,
    alignSelf: 'stretch',
    position: 'relative',
    left: 0,
    right: 0,
  },
  historySetsHeader: {
    flexDirection: 'row',
    marginBottom: 0,
    marginHorizontal: 0,
    paddingHorizontal: 0,
    paddingVertical: 8,
    backgroundColor: '#000000',
    width: '100%',
  },
  historySetsHeaderText: {
    flex: 1,
    fontSize: 10,
    fontWeight: '600',
    color: '#9CA3AF',
    textAlign: 'center',
    paddingHorizontal: 0,
  },
  historySetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 0,
    marginHorizontal: 0,
    backgroundColor: '#000000',
    width: '100%',
  },
  historySetRowAlternate: {
    backgroundColor: '#1C1C1E',
  },
  historySetRowCompleted: {
    backgroundColor: 'rgba(34, 197, 94, 0.15)',
  },
  historySetNumberContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 32,
    paddingHorizontal: 0,
  },
  historySetTypeIndicator: {
    width: 36,
    height: 36,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  historyWarmupSetIndicator: {
    backgroundColor: 'transparent',
  },
  historyNormalSetIndicator: {
    backgroundColor: 'transparent',
  },
  historyFailureSetIndicator: {
    backgroundColor: 'transparent',
  },
  historyDropsetSetIndicator: {
    backgroundColor: 'transparent',
  },
  historySetTypeText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  historyWarmupSetText: {
    color: '#F59E0B',
  },
  historyNormalSetText: {
    color: '#FFFFFF',
  },
  historyFailureSetText: {
    color: '#EF4444',
  },
  historyDropsetSetText: {
    color: '#3B82F6',
  },
  historyWeightInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 0,
  },
  historyRepInputContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 0,
  },
  historySetInput: {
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
  historyCheckmarkContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 32,
    paddingHorizontal: 0,
  },
  historyCheckbox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    backgroundColor: '#6B7280',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0,
  },
  historyCheckboxChecked: {
    backgroundColor: '#22C55E',
  },
  historySetTypeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  historySetTypeText: {
    fontSize: 10,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  instructionsCard: {
    backgroundColor: '#1C1C1E',
    borderRadius: 12,
    padding: 20,
    marginVertical: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 2,
  },
  stepsList: {
    gap: 16,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#8E8E93',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  stepNumberText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  stepText: {
    flex: 1,
    fontSize: 16,
    color: '#FFFFFF',
    lineHeight: 24,
  },
  tipsCard: {
    backgroundColor: '#1F2937',
    borderRadius: 12,
    padding: 20,
    marginVertical: 16,
  },
  tipsList: {
    gap: 12,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  tipText: {
    flex: 1,
    fontSize: 14,
    color: '#FFFFFF',
    marginLeft: 8,
    lineHeight: 20,
  },
  exerciseDetailsCard: {
    backgroundColor: '#1F2937',
    borderRadius: 12,
    padding: 20,
    marginVertical: 16,
  },
  detailsList: {
    gap: 12,
  },
  detailItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  detailValue: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '500',
  },
});
