import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity,
  TextInput,
  Alert,
  Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import WorkoutTrackingService from '../services/workoutTrackingService';
import { getWorkoutImageSource } from '../utils/workoutImageMap';
import { getCorrectMuscleGroup } from '../utils/exerciseCategorizer';

export default function MyExercisesScreen({ navigation }) {
  const [exercises, setExercises] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState('All Muscles');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadExercises();
  }, []);

  const loadExercises = async () => {
    try {
      setLoading(true);
      const sessions = await WorkoutTrackingService.getWorkoutSessions();
      
      // Extract all unique exercises from workout sessions
      const exerciseMap = new Map();
      
      sessions.forEach(session => {
        if (session.exercises && Array.isArray(session.exercises)) {
          session.exercises.forEach(exercise => {
            if (exercise.name) {
              const key = exercise.name.toLowerCase();
              if (exerciseMap.has(key)) {
                const existing = exerciseMap.get(key);
                existing.count += 1;
                existing.lastPerformed = session.createdAt;
                // Update image if available (prefer the most recent one)
                if (exercise.imageFilename) existing.imageFilename = exercise.imageFilename;
                if (exercise.photo) existing.photo = exercise.photo;
                // Update equipment if available
                if (exercise.equipment) existing.equipment = exercise.equipment;
              } else {
                // Use correct muscle group categorization
                const correctMuscle = getCorrectMuscleGroup(exercise.name);
                exerciseMap.set(key, {
                  name: exercise.name,
                  muscle: correctMuscle,
                  equipment: exercise.equipment || 'Unknown',
                  imageFilename: exercise.imageFilename || null,
                  photo: exercise.photo || null,
                  count: 1,
                  lastPerformed: session.createdAt
                });
              }
            }
          });
        }
      });
      
      // Convert map to array, apply correct categorization, and sort by count (most performed first)
      const exerciseList = Array.from(exerciseMap.values())
        .map(exercise => ({
          ...exercise,
          muscle: getCorrectMuscleGroup(exercise.name) // Ensure correct categorization
        }))
        .sort((a, b) => b.count - a.count);
      
      setExercises(exerciseList);
      console.log('📊 Loaded exercises:', exerciseList.length);
    } catch (error) {
      console.error('Error loading exercises:', error);
      Alert.alert('Error', 'Failed to load exercises');
    } finally {
      setLoading(false);
    }
  };

  // Get unique muscle groups from exercises
  const muscleGroups = ['All Muscles', ...new Set(exercises.map(ex => ex.muscle).filter(Boolean))];

  // Filter exercises based on search and muscle group
  const filteredExercises = exercises.filter(exercise => {
    const matchesSearch = searchQuery === '' || 
                         exercise.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         exercise.muscle.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesMuscle = selectedMuscle === 'All Muscles' || exercise.muscle === selectedMuscle;
    
    return matchesSearch && matchesMuscle;
  });

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: 'numeric'
    });
  };

  const handleInfoPress = (exercise) => {
    navigation.navigate('ExerciseDetail', { exercise });
  };

  const renderExerciseItem = (exercise, index) => (
    <View key={index} style={styles.exerciseCard}>
      <View style={styles.exerciseHeader}>
        <View style={styles.exerciseImageContainer}>
          {exercise.imageFilename ? (
            (() => {
              const imageSource = getWorkoutImageSource(exercise.imageFilename);
              return imageSource ? (
                <Image source={imageSource} style={styles.exerciseImage} resizeMode="cover" />
              ) : (
                <View style={styles.exerciseIcon}>
                  <Text style={styles.exerciseIconText}>
                    {exercise.name.split(' ').map(word => word[0]).join('').substring(0, 2)}
                  </Text>
                </View>
              );
            })()
          ) : exercise.photo ? (
            <Image source={{ uri: exercise.photo }} style={styles.exerciseImage} resizeMode="cover" />
          ) : (
            <View style={styles.exerciseIcon}>
              <Text style={styles.exerciseIconText}>
                {exercise.name.split(' ').map(word => word[0]).join('').substring(0, 2)}
              </Text>
            </View>
          )}
        </View>
        <View style={styles.exerciseInfo}>
          <Text style={styles.exerciseName}>{exercise.name}</Text>
          <View style={styles.exerciseTags}>
            <Text style={styles.muscleTag}>{exercise.muscle}</Text>
            <Text style={styles.equipmentTag}>{exercise.equipment}</Text>
          </View>
        </View>
        <TouchableOpacity 
          style={styles.infoButton}
          onPress={() => handleInfoPress(exercise)}
        >
          <Ionicons name="information-circle-outline" size={24} color="#8E8E93" />
        </TouchableOpacity>
      </View>
      
      <View style={styles.exerciseStats}>
        <View style={styles.statItem}>
          <Ionicons name="repeat" size={16} color="#9CA3AF" />
          <Text style={styles.statText}>{exercise.count} time{exercise.count !== 1 ? 's' : ''}</Text>
        </View>
        <View style={styles.statItem}>
          <Ionicons name="calendar" size={16} color="#9CA3AF" />
          <Text style={styles.statText}>Last: {formatDate(exercise.lastPerformed)}</Text>
        </View>
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>My Exercises</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading exercises...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Exercises</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Search and Filter */}
        <View style={styles.searchContainer}>
          <View style={styles.searchInputContainer}>
            <Ionicons name="search" size={20} color="#9CA3AF" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search exercises..."
              placeholderTextColor="#9CA3AF"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
          
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            style={styles.filterContainer}
          >
            {muscleGroups.map((muscle, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.filterChip,
                  selectedMuscle === muscle && styles.filterChipActive
                ]}
                onPress={() => setSelectedMuscle(muscle)}
              >
                <Text style={[
                  styles.filterChipText,
                  selectedMuscle === muscle && styles.filterChipTextActive
                ]}>
                  {muscle}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Exercise Count */}
        <View style={styles.countContainer}>
          <Text style={styles.countText}>
            {filteredExercises.length} exercise{filteredExercises.length !== 1 ? 's' : ''} found
          </Text>
        </View>

        {/* Exercises List */}
        {filteredExercises.length > 0 ? (
          filteredExercises.map((exercise, index) => renderExerciseItem(exercise, index))
        ) : (
          <View style={styles.emptyContainer}>
            <Ionicons name="barbell-outline" size={64} color="#6B7280" />
            <Text style={styles.emptyTitle}>No Exercises Found</Text>
            <Text style={styles.emptyText}>
              {exercises.length === 0 
                ? "Start working out to see your exercises here!"
                : "Try adjusting your search or filter criteria."
              }
            </Text>
          </View>
        )}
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
    paddingVertical: 20,
    paddingHorizontal: 20,
    marginTop: 80,
    borderBottomWidth: 1,
    borderBottomColor: '#374151',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 17,
    color: '#8E8E93',
    fontWeight: '500',
    letterSpacing: -0.2,
  },
  searchContainer: {
    marginVertical: 20,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1C1C1E',
    borderRadius: 16,
    paddingHorizontal: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 17,
    color: '#FFFFFF',
    paddingVertical: 18,
    fontWeight: '400',
    letterSpacing: -0.2,
  },
  filterContainer: {
    marginBottom: 8,
  },
  filterChip: {
    backgroundColor: '#1C1C1E',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 24,
    marginRight: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  filterChipActive: {
    backgroundColor: '#3B82F6',
  },
  filterChipText: {
    fontSize: 15,
    color: '#8E8E93',
    fontWeight: '500',
    letterSpacing: -0.2,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  countContainer: {
    marginBottom: 16,
  },
  countText: {
    fontSize: 15,
    color: '#8E8E93',
    fontWeight: '500',
    letterSpacing: -0.2,
  },
  exerciseCard: {
    backgroundColor: '#1C1C1E',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  exerciseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  exerciseImageContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
    overflow: 'hidden',
  },
  exerciseImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  exerciseIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  exerciseIconText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  exerciseInfo: {
    flex: 1,
  },
  exerciseName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 12,
    letterSpacing: -0.3,
  },
  exerciseTags: {
    flexDirection: 'row',
    gap: 8,
  },
  muscleTag: {
    fontSize: 13,
    color: '#FFFFFF',
    backgroundColor: '#3B82F6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    fontWeight: '500',
    letterSpacing: -0.1,
  },
  equipmentTag: {
    fontSize: 13,
    color: '#FFFFFF',
    backgroundColor: '#3B82F6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    fontWeight: '500',
    letterSpacing: -0.1,
  },
  infoButton: {
    padding: 4,
  },
  exerciseStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statText: {
    fontSize: 14,
    color: '#8E8E93',
    marginLeft: 6,
    fontWeight: '500',
    letterSpacing: -0.2,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 64,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
    marginTop: 20,
    marginBottom: 12,
    letterSpacing: -0.4,
  },
  emptyText: {
    fontSize: 17,
    color: '#8E8E93',
    textAlign: 'center',
    lineHeight: 26,
    fontWeight: '400',
    letterSpacing: -0.2,
  },
});
