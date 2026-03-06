import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  Image,
  ImageBackground,
  ActivityIndicator,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export default function WorkoutsScreen({ navigation, route }) {
  const { bodyPart, scanData } = route.params || {};
  const [selectedDifficulty, setSelectedDifficulty] = useState('All');
  const [workouts, setWorkouts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Map body parts to Wger muscle group IDs
  const getMuscleGroupId = (bodyPartName) => {
    const muscleMap = {
      'Biceps': 1,
      'Triceps': 2,
      'Back': 3,
      'Chest': 4,
      'Shoulders': 5,
      'Abs/Core': 6,
      'Quads': 7,
      'Hamstrings': 8,
      'Glutes': 9,
      'Calves': 10,
      'Hip Flexors': 11,
      'Lower Back': 12
    };
    return muscleMap[bodyPartName] || 1;
  };

  // Fetch workouts from Wger API
  const fetchWorkouts = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const muscleGroupId = getMuscleGroupId(bodyPart?.name);
      const response = await fetch(
        `https://wger.de/api/v2/exercise/?muscles=${muscleGroupId}&status=2&language=2&limit=20`
      );
      
      if (!response.ok) {
        throw new Error('Failed to fetch workouts');
      }
      
      const data = await response.json();
      
      // Transform API data to our format
      const transformedWorkouts = data.results.map((exercise, index) => ({
        id: exercise.id,
        name: exercise.name,
        description: exercise.description,
        image: exercise.images?.[0]?.image || null,
        equipment: exercise.equipment?.[0]?.name || 'Body Weight',
        difficulty: getDifficultyFromEquipment(exercise.equipment?.[0]?.name || 'Body Weight'),
        focus: getFocusFromMuscles(exercise.muscles),
        sets: '3-4',
        reps: '8-12'
      }));
      
      setWorkouts(transformedWorkouts);
    } catch (err) {
      console.error('Error fetching workouts:', err);
      setError('Failed to load workouts. Please try again.');
      // Fallback to static data
      setWorkouts(getFallbackWorkouts());
    } finally {
      setLoading(false);
    }
  };

  // Helper functions
  const getDifficultyFromEquipment = (equipment) => {
    if (equipment.includes('Barbell') || equipment.includes('Dumbbell')) return 'Intermediate';
    if (equipment.includes('Machine') || equipment.includes('Cable')) return 'Beginner';
    if (equipment.includes('Body Weight')) return 'Beginner';
    return 'Intermediate';
  };

  const getFocusFromMuscles = (muscles) => {
    if (!muscles || muscles.length === 0) return 'strength';
    // Map muscle groups to focus areas
    const muscleFocusMap = {
      1: 'hypertrophy', // Biceps
      2: 'hypertrophy', // Triceps
      3: 'strength',    // Back
      4: 'strength',    // Chest
      5: 'stability',   // Shoulders
      6: 'stability',   // Core
      7: 'strength',    // Quads
      8: 'strength',    // Hamstrings
      9: 'hypertrophy', // Glutes
      10: 'hypertrophy', // Calves
      11: 'mobility',   // Hip Flexors
      12: 'stability'   // Lower Back
    };
    return muscleFocusMap[muscles[0]] || 'strength';
  };


  // Fallback workouts if API fails
  const getFallbackWorkouts = () => {
    return getWorkoutsForBodyPart(bodyPart?.name || '');
  };

  useEffect(() => {
    fetchWorkouts();
  }, [bodyPart?.name]);

  // Workout data for each body part
  const getWorkoutsForBodyPart = (bodyPartName) => {
    const workouts = {
      'Biceps': [
        { name: 'Barbell Curls', sets: '3-4', reps: '8-12', difficulty: 'Beginner', focus: 'strength' },
        { name: 'Hammer Curls', sets: '3-4', reps: '10-15', difficulty: 'Beginner', focus: 'hypertrophy' },
        { name: 'Chin-ups', sets: '3-5', reps: '5-12', difficulty: 'Intermediate', focus: 'strength' },
        { name: 'Cable Curls', sets: '3-4', reps: '10-15', difficulty: 'Beginner', focus: 'hypertrophy' },
        { name: 'Preacher Curls', sets: '3-4', reps: '8-12', difficulty: 'Intermediate', focus: 'isolation' },
        { name: 'Concentration Curls', sets: '3-4', reps: '10-15', difficulty: 'Beginner', focus: 'isolation' }
      ],
      'Triceps': [
        { name: 'Close-Grip Bench Press', sets: '3-4', reps: '8-12', difficulty: 'Intermediate', focus: 'strength' },
        { name: 'Dips', sets: '3-4', reps: '8-15', difficulty: 'Intermediate', focus: 'strength' },
        { name: 'Overhead Tricep Extension', sets: '3-4', reps: '10-15', difficulty: 'Beginner', focus: 'hypertrophy' },
        { name: 'Tricep Pushdowns', sets: '3-4', reps: '12-20', difficulty: 'Beginner', focus: 'hypertrophy' },
        { name: 'Diamond Push-ups', sets: '3-4', reps: '8-15', difficulty: 'Advanced', focus: 'strength' },
        { name: 'Overhead Cable Extension', sets: '3-4', reps: '10-15', difficulty: 'Beginner', focus: 'isolation' }
      ],
      'Back': [
        { name: 'Pull-ups', sets: '3-5', reps: '5-12', difficulty: 'Intermediate', focus: 'strength' },
        { name: 'Bent-over Rows', sets: '3-4', reps: '8-12', difficulty: 'Intermediate', focus: 'strength' },
        { name: 'Lat Pulldowns', sets: '3-4', reps: '10-15', difficulty: 'Beginner', focus: 'hypertrophy' },
        { name: 'Deadlifts', sets: '3-4', reps: '5-8', difficulty: 'Advanced', focus: 'strength' },
        { name: 'T-Bar Rows', sets: '3-4', reps: '8-12', difficulty: 'Intermediate', focus: 'strength' },
        { name: 'Face Pulls', sets: '3-4', reps: '15-25', difficulty: 'Beginner', focus: 'rehabilitation' }
      ],
      'Chest': [
        { name: 'Bench Press', sets: '3-4', reps: '6-12', difficulty: 'Intermediate', focus: 'strength' },
        { name: 'Push-ups', sets: '3-4', reps: '10-20', difficulty: 'Beginner', focus: 'strength' },
        { name: 'Incline Dumbbell Press', sets: '3-4', reps: '8-12', difficulty: 'Intermediate', focus: 'hypertrophy' },
        { name: 'Chest Flyes', sets: '3-4', reps: '10-15', difficulty: 'Beginner', focus: 'hypertrophy' },
        { name: 'Dips', sets: '3-4', reps: '8-15', difficulty: 'Intermediate', focus: 'strength' },
        { name: 'Cable Flyes', sets: '3-4', reps: '12-20', difficulty: 'Beginner', focus: 'isolation' }
      ],
      'Shoulders': [
        { name: 'Overhead Press', sets: '3-4', reps: '6-12', difficulty: 'Intermediate', focus: 'strength' },
        { name: 'Lateral Raises', sets: '3-4', reps: '12-20', difficulty: 'Beginner', focus: 'hypertrophy' },
        { name: 'Front Raises', sets: '3-4', reps: '10-15', difficulty: 'Beginner', focus: 'hypertrophy' },
        { name: 'Rear Delt Flyes', sets: '3-4', reps: '12-20', difficulty: 'Beginner', focus: 'rehabilitation' },
        { name: 'Face Pulls', sets: '3-4', reps: '15-25', difficulty: 'Beginner', focus: 'rehabilitation' },
        { name: 'Arnold Press', sets: '3-4', reps: '8-12', difficulty: 'Intermediate', focus: 'hypertrophy' }
      ],
      'Abs/Core': [
        { name: 'Plank', sets: '3-4', reps: '30-60s', difficulty: 'Beginner', focus: 'stability' },
        { name: 'Russian Twists', sets: '3-4', reps: '20-30', difficulty: 'Beginner', focus: 'rotation' },
        { name: 'Mountain Climbers', sets: '3-4', reps: '20-30', difficulty: 'Intermediate', focus: 'cardio' },
        { name: 'Dead Bug', sets: '3-4', reps: '10-15', difficulty: 'Beginner', focus: 'stability' },
        { name: 'Hanging Leg Raises', sets: '3-4', reps: '8-15', difficulty: 'Advanced', focus: 'strength' },
        { name: 'Bicycle Crunches', sets: '3-4', reps: '20-30', difficulty: 'Beginner', focus: 'rotation' }
      ],
      'Quads': [
        { name: 'Squats', sets: '3-4', reps: '8-15', difficulty: 'Beginner', focus: 'strength' },
        { name: 'Leg Press', sets: '3-4', reps: '10-20', difficulty: 'Beginner', focus: 'hypertrophy' },
        { name: 'Lunges', sets: '3-4', reps: '10-15', difficulty: 'Beginner', focus: 'strength' },
        { name: 'Bulgarian Split Squats', sets: '3-4', reps: '8-12', difficulty: 'Intermediate', focus: 'strength' },
        { name: 'Leg Extensions', sets: '3-4', reps: '12-20', difficulty: 'Beginner', focus: 'isolation' },
        { name: 'Wall Sits', sets: '3-4', reps: '30-60s', difficulty: 'Beginner', focus: 'endurance' }
      ],
      'Hamstrings': [
        { name: 'Romanian Deadlifts', sets: '3-4', reps: '8-12', difficulty: 'Intermediate', focus: 'strength' },
        { name: 'Leg Curls', sets: '3-4', reps: '10-15', difficulty: 'Beginner', focus: 'hypertrophy' },
        { name: 'Good Mornings', sets: '3-4', reps: '8-12', difficulty: 'Intermediate', focus: 'strength' },
        { name: 'Stiff Leg Deadlifts', sets: '3-4', reps: '8-12', difficulty: 'Advanced', focus: 'strength' },
        { name: 'Glute Ham Raises', sets: '3-4', reps: '8-12', difficulty: 'Advanced', focus: 'strength' },
        { name: 'Nordic Curls', sets: '3-4', reps: '5-10', difficulty: 'Advanced', focus: 'strength' }
      ],
      'Glutes': [
        { name: 'Hip Thrusts', sets: '3-4', reps: '10-15', difficulty: 'Beginner', focus: 'hypertrophy' },
        { name: 'Glute Bridges', sets: '3-4', reps: '12-20', difficulty: 'Beginner', focus: 'activation' },
        { name: 'Lunges', sets: '3-4', reps: '10-15', difficulty: 'Beginner', focus: 'strength' },
        { name: 'Bulgarian Split Squats', sets: '3-4', reps: '8-12', difficulty: 'Intermediate', focus: 'strength' },
        { name: 'Clamshells', sets: '3-4', reps: '15-25', difficulty: 'Beginner', focus: 'activation' },
        { name: 'Single Leg Glute Bridges', sets: '3-4', reps: '8-12', difficulty: 'Intermediate', focus: 'stability' }
      ],
      'Calves': [
        { name: 'Calf Raises', sets: '3-4', reps: '15-25', difficulty: 'Beginner', focus: 'hypertrophy' },
        { name: 'Seated Calf Raises', sets: '3-4', reps: '15-25', difficulty: 'Beginner', focus: 'hypertrophy' },
        { name: 'Single Leg Calf Raises', sets: '3-4', reps: '10-15', difficulty: 'Intermediate', focus: 'strength' },
        { name: 'Jump Rope', sets: '3-4', reps: '30-60s', difficulty: 'Beginner', focus: 'cardio' },
        { name: 'Box Jumps', sets: '3-4', reps: '8-12', difficulty: 'Intermediate', focus: 'power' },
        { name: 'Donkey Calf Raises', sets: '3-4', reps: '15-25', difficulty: 'Beginner', focus: 'hypertrophy' }
      ],
      'Hip Flexors': [
        { name: 'Hip Flexor Stretches', sets: '3-4', reps: '30-60s', difficulty: 'Beginner', focus: 'mobility' },
        { name: 'Leg Raises', sets: '3-4', reps: '10-15', difficulty: 'Beginner', focus: 'strength' },
        { name: 'Mountain Climbers', sets: '3-4', reps: '20-30', difficulty: 'Intermediate', focus: 'cardio' },
        { name: 'High Knees', sets: '3-4', reps: '20-30', difficulty: 'Beginner', focus: 'cardio' },
        { name: 'Hip Thrusts', sets: '3-4', reps: '10-15', difficulty: 'Beginner', focus: 'strength' },
        { name: 'Psoas March', sets: '3-4', reps: '10-15', difficulty: 'Beginner', focus: 'stability' }
      ],
      'Lower Back': [
        { name: 'Superman', sets: '3-4', reps: '10-15', difficulty: 'Beginner', focus: 'strength' },
        { name: 'Bird Dog', sets: '3-4', reps: '8-12', difficulty: 'Beginner', focus: 'stability' },
        { name: 'Deadlifts', sets: '3-4', reps: '5-8', difficulty: 'Advanced', focus: 'strength' },
        { name: 'Good Mornings', sets: '3-4', reps: '8-12', difficulty: 'Intermediate', focus: 'strength' },
        { name: 'Back Extensions', sets: '3-4', reps: '10-15', difficulty: 'Beginner', focus: 'strength' },
        { name: 'Cat-Cow Stretch', sets: '3-4', reps: '10-15', difficulty: 'Beginner', focus: 'mobility' }
      ]
    };
    return workouts[bodyPartName] || [];
  };

  const getDifficultyColor = (difficulty) => {
    switch (difficulty) {
      case 'Beginner': return '#10B981';
      case 'Intermediate': return '#F59E0B';
      case 'Advanced': return '#EF4444';
      default: return '#6B7280';
    }
  };

  const getFocusColor = (focus) => {
    switch (focus) {
      case 'strength': return '#3B82F6';
      case 'hypertrophy': return '#8B5CF6';
      case 'cardio': return '#EF4444';
      case 'stability': return '#10B981';
      case 'mobility': return '#F59E0B';
      case 'isolation': return '#06B6D4';
      case 'activation': return '#84CC16';
      case 'rehabilitation': return '#F97316';
      case 'rotation': return '#EC4899';
      case 'endurance': return '#6366F1';
      case 'power': return '#DC2626';
      default: return '#6B7280';
    }
  };

  const getScoreBasedSuggestions = (score) => {
    if (score >= 85) {
      return {
        level: 'Excellent',
        color: '#10B981',
        message: 'Great job! Maintain your current routine and focus on advanced techniques.',
        focus: 'Maintenance & Advanced Training'
      };
    } else if (score >= 75) {
      return {
        level: 'Good',
        color: '#F59E0B',
        message: 'You\'re doing well! Focus on progressive overload and consistency.',
        focus: 'Progressive Overload & Consistency'
      };
    } else if (score >= 65) {
      return {
        level: 'Needs Improvement',
        color: '#EF4444',
        message: 'Focus on building strength and muscle mass with compound movements.',
        focus: 'Strength Building & Muscle Mass'
      };
    } else {
      return {
        level: 'Requires Attention',
        color: '#DC2626',
        message: 'Start with basic movements and focus on proper form and technique.',
        focus: 'Foundation Building & Technique'
      };
    }
  };

  const getFilteredWorkouts = () => {
    if (selectedDifficulty === 'All') return workouts;
    return workouts.filter(workout => workout.difficulty === selectedDifficulty);
  };

  const suggestions = getScoreBasedSuggestions(bodyPart?.score || 0);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="chevron-back" size={24} color="#374151" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <View style={styles.logoContainer}>
            <Ionicons name="fitness" size={20} color="#000000" />
          </View>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>Plates</Text>
            <Text style={styles.headerSubtitle}>Workouts</Text>
          </View>
        </View>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {/* Body Part Score Card */}
          <View style={styles.scoreCard}>
            <View style={styles.scoreHeader}>
              <Text style={styles.bodyPartName}>{bodyPart?.name || 'Unknown'}</Text>
              <View style={[styles.scoreBadge, { backgroundColor: bodyPart?.color || '#6B7280' }]}>
                <Text style={styles.scoreText}>{bodyPart?.score || 0}%</Text>
              </View>
            </View>
            <View style={styles.scoreProgressContainer}>
              <View style={styles.scoreProgressBar}>
                <View style={[styles.scoreProgressFill, { 
                  width: `${bodyPart?.score || 0}%`, 
                  backgroundColor: bodyPart?.color || '#6B7280' 
                }]} />
              </View>
            </View>
          </View>

          {/* Suggestions Card */}
          <View style={styles.suggestionsCard}>
            <View style={styles.suggestionsHeader}>
              <Ionicons name="bulb" size={20} color={suggestions.color} />
              <Text style={styles.suggestionsTitle}>AI Recommendations</Text>
            </View>
            <Text style={[styles.suggestionsLevel, { color: suggestions.color }]}>
              {suggestions.level}
            </Text>
            <Text style={styles.suggestionsMessage}>{suggestions.message}</Text>
            <View style={styles.focusContainer}>
              <Text style={styles.focusLabel}>Focus Area:</Text>
              <Text style={[styles.focusText, { color: suggestions.color }]}>
                {suggestions.focus}
              </Text>
            </View>
          </View>

          {/* Difficulty Filter */}
          <View style={styles.filterContainer}>
            <Text style={styles.filterTitle}>Filter by Difficulty</Text>
            <View style={styles.filterButtons}>
              {['All', 'Beginner', 'Intermediate', 'Advanced'].map((difficulty) => (
                <TouchableOpacity
                  key={difficulty}
                  style={[
                    styles.filterButton,
                    selectedDifficulty === difficulty && styles.filterButtonActive
                  ]}
                  onPress={() => setSelectedDifficulty(difficulty)}
                >
                  <Text style={[
                    styles.filterButtonText,
                    selectedDifficulty === difficulty && styles.filterButtonTextActive
                  ]}>
                    {difficulty}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Workouts List */}
          <View style={styles.workoutsContainer}>
            <Text style={styles.workoutsTitle}>Workouts</Text>
            
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#8E8E93" />
                <Text style={styles.loadingText}>Loading workouts...</Text>
              </View>
            ) : error ? (
              <View style={styles.errorContainer}>
                <Ionicons name="alert-circle" size={48} color="#EF4444" />
                <Text style={styles.errorText}>{error}</Text>
                <TouchableOpacity style={styles.retryButton} onPress={fetchWorkouts}>
                  <Text style={styles.retryButtonText}>Try Again</Text>
                </TouchableOpacity>
              </View>
            ) : (
              getFilteredWorkouts().map((workout, index) => (
                <View key={workout.id || index} style={styles.workoutCard}>
                  {/* Exercise Image */}
                  {workout.image && (
                    <View style={styles.workoutImageContainer}>
                      <Image 
                        source={{ uri: workout.image }} 
                        style={styles.workoutImage}
                        resizeMode="cover"
                      />
                    </View>
                  )}
                  
                  <View style={styles.workoutContent}>
                    <View style={styles.workoutHeader}>
                      <Text style={styles.workoutName}>{workout.name}</Text>
                      <View style={[
                        styles.difficultyBadge,
                        { backgroundColor: getDifficultyColor(workout.difficulty) }
                      ]}>
                        <Text style={styles.difficultyText}>{workout.difficulty}</Text>
                      </View>
                    </View>
                    
                    <View style={styles.workoutDetails}>
                      <View style={styles.workoutDetailItem}>
                        <Ionicons name="repeat" size={16} color="#6B7280" />
                        <Text style={styles.workoutDetailText}>{workout.sets} sets</Text>
                      </View>
                      <View style={styles.workoutDetailItem}>
                        <Ionicons name="fitness" size={16} color="#6B7280" />
                        <Text style={styles.workoutDetailText}>{workout.reps} reps</Text>
                      </View>
                      <View style={styles.workoutDetailItem}>
                        <Ionicons name="construct" size={16} color="#6B7280" />
                        <Text style={styles.workoutDetailText}>{workout.equipment}</Text>
                      </View>
                    </View>

                    <View style={styles.workoutFocus}>
                      <View style={[
                        styles.focusBadge,
                        { backgroundColor: getFocusColor(workout.focus) }
                      ]}>
                        <Text style={styles.focusBadgeText}>{workout.focus}</Text>
                      </View>
                    </View>
                  </View>
                </View>
              ))
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerTextContainer: {
    flexDirection: 'column',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#374151',
  },
  headerSubtitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#374151',
    marginTop: 2,
  },
  placeholder: {
    width: 44,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  content: {
    paddingBottom: 40,
  },
  scoreCard: {
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  scoreHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  bodyPartName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  scoreBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  scoreText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  scoreProgressContainer: {
    marginTop: 8,
  },
  scoreProgressBar: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    overflow: 'hidden',
  },
  scoreProgressFill: {
    height: '100%',
    borderRadius: 4,
  },
  suggestionsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  suggestionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  suggestionsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginLeft: 8,
  },
  suggestionsLevel: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  suggestionsMessage: {
    fontSize: 16,
    color: '#6B7280',
    lineHeight: 24,
    marginBottom: 12,
  },
  focusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  focusLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginRight: 8,
  },
  focusText: {
    fontSize: 14,
    fontWeight: '600',
  },
  filterContainer: {
    marginBottom: 20,
  },
  filterTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 12,
  },
  filterButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  filterButtonActive: {
    backgroundColor: '#8E8E93',
    borderColor: '#8E8E93',
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  filterButtonTextActive: {
    color: '#FFFFFF',
  },
  workoutsContainer: {
    marginBottom: 20,
  },
  workoutsTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 16,
  },
  workoutCard: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
    overflow: 'hidden',
  },
  workoutImageContainer: {
    height: 200,
    width: '100%',
  },
  workoutImage: {
    width: '100%',
    height: '100%',
  },
  workoutContent: {
    padding: 16,
  },
  workoutHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  workoutName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    flex: 1,
  },
  difficultyBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  difficultyText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  workoutDetails: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 12,
  },
  workoutDetailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  workoutDetailText: {
    fontSize: 14,
    color: '#6B7280',
  },
  workoutFocus: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  focusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  focusBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
    textTransform: 'capitalize',
  },
  // Loading and Error States
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 12,
  },
  errorContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  errorText: {
    fontSize: 16,
    color: '#EF4444',
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#8E8E93',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
