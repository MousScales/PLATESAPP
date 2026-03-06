import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator, RefreshControl, Animated, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { useFocusEffect } from '@react-navigation/native';
import { useFirebase } from '../context/FirebaseContext';
import firebaseService from '../services/firebaseService';
import AnimatedButton from '../components/AnimatedButton';
import AnimatedFoodItem from '../components/AnimatedFoodItem';
import { useScreenAnimation } from '../utils/useScreenAnimation';
import { RESPONSIVE, getResponsiveDimensions } from '../utils/responsive';
import { WidgetDataService } from '../services/widgetDataService';
let Haptics = null;
try {
  Haptics = require('expo-haptics');
} catch (error) {
  console.log('expo-haptics not available');
}

const gymImage = require('../../assets/thegymflick.png');

const dimensions = getResponsiveDimensions();

export default function RoutinesScreen({ navigation }) {
  const { user, isAuthenticated, routineService } = useFirebase();
  const { fadeAnim, slideAnim } = useScreenAnimation();
  const [routines, setRoutines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [routinesCollapsed, setRoutinesCollapsed] = useState(false);

  // Load user data on component mount
  useEffect(() => {
    if (isAuthenticated && user) {
      loadUserData();
    } else {
      setLoading(false);
    }
  }, [isAuthenticated, user]);

  // Refresh data when screen comes into focus (e.g., returning from CreateRoutine)
  useFocusEffect(
    React.useCallback(() => {
      if (isAuthenticated && user) {
        loadUserData(false, false); // Don't show loading when refreshing
      }
    }, [isAuthenticated, user])
  );

  const loadUserData = async (isRefresh = false, showLoading = true) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else if (showLoading) {
        setLoading(true);
      }
      
      // Load routines
      const routinesResult = await routineService.getUserRoutines(user.uid);
      if (routinesResult.success) {
        console.log('📱 Loaded routines:', routinesResult.data);
        let routines = routinesResult.data || [];
        
        // Update routines with correct username if needed
        routines = await updateRoutineUsernames(routines);
        
        setRoutines(routines);
        
        // Get current username for widget
        let currentUsername = 'User';
        try {
          if (user?.uid) {
            const result = await firebaseService.userService.getUser(user.uid);
            if (result.success && result.data) {
              currentUsername = result.data.username || user.displayName || user.email?.split('@')[0] || 'User';
            } else {
              currentUsername = user.displayName || user.email?.split('@')[0] || 'User';
            }
          } else {
            currentUsername = user.displayName || user.email?.split('@')[0] || 'User';
          }
        } catch (error) {
          console.error('Error loading username for widget:', error);
          currentUsername = user.displayName || user.email?.split('@')[0] || 'User';
        }
        
        // Sync routines to widget with username
        WidgetDataService.updateRoutineData(routines, currentUsername);
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    } finally {
      if (showLoading) {
        setLoading(false);
      }
      setRefreshing(false);
    }
  };

  const updateRoutineUsernames = async (routines) => {
    try {
      // Get current username from Firebase
      let currentUsername = 'User';
      try {
        if (user?.uid) {
          const result = await firebaseService.userService.getUser(user.uid);
          if (result.success && result.data) {
            currentUsername = result.data.username || user.displayName || user.email?.split('@')[0] || 'User';
          } else {
            currentUsername = user.displayName || user.email?.split('@')[0] || 'User';
          }
        } else {
          currentUsername = user.displayName || user.email?.split('@')[0] || 'User';
        }
      } catch (error) {
        console.error('Error loading username from Firebase:', error);
        currentUsername = user.displayName || user.email?.split('@')[0] || 'User';
      }

      // Update routines that have 'User' as createdBy
      const updatedRoutines = [];
      for (const routine of routines) {
        if (routine.createdBy === 'User' || !routine.createdBy) {
          // Update the routine in Firebase
          try {
            await routineService.updateRoutine(routine.id, {
              ...routine,
              createdBy: currentUsername
            });
            console.log('📱 Updated routine username:', routine.name, '->', currentUsername);
          } catch (error) {
            console.error('Error updating routine username:', error);
          }
          
          // Update the local routine data
          updatedRoutines.push({
            ...routine,
            createdBy: currentUsername
          });
        } else {
          updatedRoutines.push(routine);
        }
      }

      return updatedRoutines;
    } catch (error) {
      console.error('Error updating routine usernames:', error);
      return routines;
    }
  };

  const onRefresh = () => {
    loadUserData(true);
  };

  const handleAddRoutine = () => {
    if (Haptics) {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch (error) {}
    }
    navigation.navigate('CreateRoutine');
  };

  const handleEditRoutine = (routine) => {
    if (Haptics) {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch (error) {}
    }
    navigation.navigate('CreateRoutine', {
      routine: routine
    });
  };

  const handleRoutineOptions = (routine) => {
    if (Haptics) {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch (error) {}
    }
    Alert.alert(
      routine.name,
      'What would you like to do?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Edit Routine', onPress: () => handleEditRoutine(routine) },
        { text: 'Delete Routine', style: 'destructive', onPress: () => handleDeleteRoutine(routine) }
      ]
    );
  };

  const handleDeleteRoutine = async (routine) => {
    Alert.alert(
      'Delete Routine',
      `Are you sure you want to delete "${routine.name}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive', 
          onPress: async () => {
            try {
              const result = await routineService.deleteRoutine(routine.id);
              if (result.success) {
                setRoutines(prev => prev.filter(r => r.id !== routine.id));
                Alert.alert('Success', 'Routine deleted successfully');
              } else {
                Alert.alert('Error', result.error);
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to delete routine');
            }
          }
        }
      ]
    );
  };

  const handleStartWorkout = () => {
    if (Haptics) {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } catch (error) {}
    }
    if (!user) {
      Alert.alert('Error', 'Please sign in to start workouts');
      return;
    }

    // Create a completely blank workout object (no routine data)
    const emptyWorkout = {
      name: '',
      exercises: [],
      isEmptyWorkout: true,
      createdAt: new Date().toISOString()
    };

    // Navigate to workout execution with completely empty workout
    navigation.navigate('WorkoutExecution', { 
      routine: emptyWorkout,
      isEmptyWorkout: true 
    });
  };

  const handleStartRoutine = async (routine) => {
    if (Haptics) {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } catch (error) {}
    }
    // Load current username from Firebase to pass to workout screen
    let currentUsername = 'User';
    try {
      if (user?.uid) {
        const result = await firebaseService.userService.getUser(user.uid);
        if (result.success && result.data) {
          currentUsername = result.data.username || user.displayName || user.email?.split('@')[0] || 'User';
        } else {
          currentUsername = user.displayName || user.email?.split('@')[0] || 'User';
        }
      } else {
        currentUsername = user.displayName || user.email?.split('@')[0] || 'User';
      }
    } catch (error) {
      console.error('Error loading username from Firebase:', error);
      currentUsername = user.displayName || user.email?.split('@')[0] || 'User';
    }

    // Navigate to workout execution screen with routine and creator info
    navigation.navigate('WorkoutExecution', { 
      routine: {
        ...routine,
        createdBy: routine.createdBy || currentUsername
      }
    });
  };
  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.platesTitleContainer}>
          <Text style={styles.title}>PLATES</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#FFFFFF" />
          <Text style={styles.loadingText}>Loading your routines...</Text>
        </View>
      </View>
    );
  }

  if (!isAuthenticated) {
    return (
      <View style={styles.container}>
        <View style={styles.platesTitleContainer}>
          <Text style={styles.title}>PLATES</Text>
        </View>
        <View style={styles.emptyContainer}>
          <Ionicons name="lock-closed" size={48} color="#6B7280" />
          <Text style={styles.emptyTitle}>Please Sign In</Text>
          <Text style={styles.emptyDescription}>
            Sign in to view and manage your workout routines
          </Text>
        </View>
      </View>
    );
  }

  return (
    <Animated.View 
      style={[
        styles.container,
        {
          opacity: fadeAnim || 1,
          transform: [{ translateY: slideAnim || 0 }]
        }
      ]}
    >
      {/* PLATES Title */}
      <View style={styles.platesTitleContainer}>
        <Text style={styles.title}>PLATES</Text>
      </View>
      
      {/* Workout Content */}
      <ScrollView 
        style={styles.content} 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#FFFFFF"
            colors={['#FFFFFF']}
          />
        }
      >
        {/* Gym Finder Section */}
        <View style={styles.section}>
          <TouchableOpacity 
            style={styles.gymFinderPill}
            onPress={() => {
              if (Haptics) {
                try {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                } catch (error) {}
              }
              navigation.navigate('GymFinder');
            }}
            activeOpacity={0.8}
          >
            <Image 
              source={gymImage} 
              style={styles.gymFinderBackground}
              resizeMode="cover"
            />
            <BlurView intensity={20} style={styles.gymFinderBlur}>
              <Text style={styles.gymFinderText}>Gym Finder</Text>
            </BlurView>
          </TouchableOpacity>
        </View>

        {/* Quick Start Section */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.quickStartButton} onPress={() => {
            if (Haptics) {
              try {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              } catch (error) {}
            }
            handleStartWorkout();
          }}>
            <Ionicons name="add" size={20} color="#FFFFFF" />
            <Text style={styles.quickStartText}>Start Empty Workout</Text>
          </TouchableOpacity>
        </View>

        {/* Routines Section */}
        <View style={styles.section}>
          <View style={styles.routinesHeader}>
            <Text style={styles.sectionTitle}>Routines</Text>
            <AnimatedButton style={styles.addRoutineButton} onPress={handleAddRoutine}>
              <Ionicons name="add" size={20} color="#FFFFFF" />
            </AnimatedButton>
          </View>
          
          <TouchableOpacity 
            style={styles.myRoutinesHeader}
            onPress={() => {
              if (Haptics) {
                try {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                } catch (error) {}
              }
              setRoutinesCollapsed(!routinesCollapsed);
            }}
          >
            <Ionicons 
              name={routinesCollapsed ? "chevron-forward" : "chevron-down"} 
              size={16} 
              color="#FFFFFF" 
            />
            <Text style={styles.myRoutinesText}>My Routines ({routines.length})</Text>
          </TouchableOpacity>

          {/* Routine Cards */}
          {!routinesCollapsed && (
            <View style={styles.routineCards}>
              {routines.length === 0 ? (
                <View style={styles.emptyRoutineCard}>
                  <Text style={styles.emptyRoutineDescription}>
                    No routines yet
                  </Text>
                </View>
              ) : (
                routines.map((routine, index) => (
                  <AnimatedFoodItem key={routine.id} index={index} style={styles.routineCardWrapper}>
                    <View style={styles.routineCard}>
                      <View style={styles.routineCardHeader}>
                        <View style={styles.routineCardTitleContainer}>
                          <Text style={styles.routineCardTitle}>{routine.name}</Text>
                          <Text style={styles.routineFromText}>from {routine.createdBy || 'User'}</Text>
                          {routine.exercises && routine.exercises.length > 0 && (
                            <Text style={styles.routineExercisesList} numberOfLines={1} ellipsizeMode="tail">
                              {(() => {
                                const exerciseNames = routine.exercises.map(ex => ex.name).join(', ');
                                return exerciseNames.length > 60 ? exerciseNames.substring(0, 60) + '...' : exerciseNames;
                              })()}
                            </Text>
                          )}
                        </View>
                        <AnimatedButton onPress={() => {
                          if (Haptics) {
                            try {
                              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                            } catch (error) {}
                          }
                          handleRoutineOptions(routine);
                        }}>
                          <Ionicons name="ellipsis-horizontal" size={20} color="#FFFFFF" />
                        </AnimatedButton>
                      </View>
                      <AnimatedButton 
                        style={styles.startRoutineButton}
                        onPress={() => {
                          if (Haptics) {
                            try {
                              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                            } catch (error) {}
                          }
                          handleStartRoutine(routine);
                        }}
                      >
                        <Text style={styles.startRoutineText}>Start Routine</Text>
                      </AnimatedButton>
                    </View>
                  </AnimatedFoodItem>
                ))
              )}
            </View>
          )}
        </View>

        {/* Bottom spacing for better scrolling */}
        <View style={styles.bottomSpacing} />
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  platesTitleContainer: {
    paddingTop: RESPONSIVE.safeArea().paddingTop,
    paddingHorizontal: dimensions.padding.md,
    paddingBottom: 10,
    marginTop: 20,
  },
  title: {
    fontSize: dimensions.fontSize.huge * 1.1,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 4,
    lineHeight: RESPONSIVE.lineHeight(dimensions.fontSize.huge * 1.1),
  },
  content: {
    flex: 1,
    paddingHorizontal: dimensions.padding.md,
  },
  scrollContent: {
    paddingBottom: RESPONSIVE.padding(100),
  },
  bottomSpacing: {
    height: RESPONSIVE.padding(40),
  },
  section: {
    marginBottom: RESPONSIVE.padding(30),
  },
  sectionTitle: {
    fontSize: dimensions.fontSize.xxl,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: dimensions.padding.md,
    letterSpacing: -0.4,
  },
  quickStartButton: {
    backgroundColor: '#2C2C2E',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 6,
    alignSelf: 'stretch',
    width: '100%',
  },
  quickStartText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#FFFFFF',
    marginLeft: 6,
  },
  gymFinderPill: {
    height: RESPONSIVE.height(120),
    borderRadius: RESPONSIVE.borderRadius(16),
    marginBottom: RESPONSIVE.padding(20),
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: RESPONSIVE.padding(2) },
    shadowOpacity: 0.4,
    shadowRadius: RESPONSIVE.padding(6),
    elevation: 4,
  },
  gymFinderBackground: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  gymFinderBlur: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: RESPONSIVE.borderRadius(16),
  },
  gymFinderText: {
    fontSize: dimensions.fontSize.xl,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  routinesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: dimensions.padding.md,
  },
  addRoutineButton: {
    width: RESPONSIVE.width(32),
    height: RESPONSIVE.width(32),
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  myRoutinesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: dimensions.padding.md,
  },
  myRoutinesText: {
    fontSize: dimensions.fontSize.lg,
    fontWeight: '600',
    color: '#9CA3AF',
    marginLeft: dimensions.padding.sm,
    letterSpacing: -0.2,
  },
  routineCards: {
    gap: dimensions.padding.md,
  },
  routineCardWrapper: {
    // Animated wrapper for routine cards
  },
  routineCard: {
    backgroundColor: '#1C1C1E',
    borderRadius: RESPONSIVE.borderRadius(12),
    padding: RESPONSIVE.padding(20),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: RESPONSIVE.padding(1) },
    shadowOpacity: 0.3,
    shadowRadius: RESPONSIVE.padding(3),
    elevation: 2,
  },
  routineCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: dimensions.padding.md,
  },
  routineCardTitleContainer: {
    flex: 1,
    alignItems: 'flex-start',
  },
  routineCardTitle: {
    fontSize: dimensions.fontSize.xl,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'left',
    letterSpacing: -0.4,
  },
  routineFromText: {
    fontSize: dimensions.fontSize.sm,
    color: '#8E8E93',
    marginTop: RESPONSIVE.padding(2),
    fontWeight: '500',
    textAlign: 'left',
    letterSpacing: -0.1,
    fontStyle: 'italic',
  },
  routineExercisesList: {
    fontSize: dimensions.fontSize.md,
    color: '#6B7280',
    marginTop: 6,
    textAlign: 'left',
    letterSpacing: -0.1,
  },
  routineCardDescription: {
    fontSize: dimensions.fontSize.md,
    color: '#9CA3AF',
    marginBottom: dimensions.padding.md,
    lineHeight: RESPONSIVE.lineHeight(dimensions.fontSize.md),
  },
  startRoutineButton: {
    backgroundColor: '#007AFF',
    borderRadius: RESPONSIVE.borderRadius(20),
    paddingVertical: RESPONSIVE.padding(12),
    paddingHorizontal: RESPONSIVE.padding(20),
    alignItems: 'center',
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: RESPONSIVE.padding(3) },
    shadowOpacity: 0.3,
    shadowRadius: RESPONSIVE.padding(6),
    elevation: 4,
    minHeight: dimensions.buttonHeight.md,
  },
  startRoutineText: {
    fontSize: dimensions.fontSize.md,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: -0.1,
  },
  // Loading and Empty States
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: RESPONSIVE.padding(40),
  },
  loadingText: {
    fontSize: dimensions.fontSize.lg,
    color: '#8E8E93',
    marginTop: dimensions.padding.md,
    fontWeight: '500',
    letterSpacing: -0.2,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: RESPONSIVE.padding(40),
    paddingHorizontal: dimensions.padding.md,
  },
  emptyTitle: {
    fontSize: dimensions.fontSize.xxl,
    fontWeight: '700',
    color: '#FFFFFF',
    marginTop: dimensions.padding.md,
    marginBottom: dimensions.padding.sm,
    letterSpacing: -0.4,
  },
  emptyDescription: {
    fontSize: dimensions.fontSize.lg,
    color: '#8E8E93',
    textAlign: 'center',
    lineHeight: RESPONSIVE.lineHeight(dimensions.fontSize.lg),
    fontWeight: '500',
    letterSpacing: -0.2,
  },
  emptyRoutineCard: {
    padding: RESPONSIVE.padding(20),
    alignItems: 'center',
  },
  emptyRoutineDescription: {
    fontSize: dimensions.fontSize.md,
    color: '#8E8E93',
    textAlign: 'center',
    fontWeight: '400',
  },
});
