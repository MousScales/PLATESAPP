import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Calendar } from 'react-native-calendars';
import { useFirebase } from '../context/FirebaseContext';
import { useWeightUnit } from '../context/WeightUnitContext';
import firebaseService from '../services/firebaseService';
import ProfilePicture from '../components/ProfilePicture';
import { getWorkoutImageSource } from '../utils/workoutImageMap';
import { allExercisesFromImages } from '../data/exercisesFromImages';

const { width } = Dimensions.get('window');

export default function CalendarScreen({ navigation }) {
  const { user, isAuthenticated } = useFirebase();
  const { weightUnit, convertToDisplayUnit } = useWeightUnit();
  const [workoutDays, setWorkoutDays] = useState({});
  const [selectedDate, setSelectedDate] = useState(null);
  const [streak, setStreak] = useState(0);
  const [restDays, setRestDays] = useState(0);
  const [markedDates, setMarkedDates] = useState({});
  const [expandedWorkouts, setExpandedWorkouts] = useState(new Set());
  const [profileData, setProfileData] = useState({
    username: 'User',
    profilePicture: 'default',
    uploadedImage: null
  });

  useEffect(() => {
    if (isAuthenticated && user) {
      loadWorkoutData();
      loadProfileData();
    }
  }, [isAuthenticated, user]);

  const loadProfileData = async () => {
    try {
      if (!user?.uid) return;
      
      const result = await firebaseService.userService.getUser(user.uid);
      if (result.success && result.data) {
        setProfileData({
          username: result.data.username || 'User',
          profilePicture: result.data.profilePicture || 'default',
          uploadedImage: result.data.uploadedImage || null
        });
      }
    } catch (error) {
      console.error('Error loading profile data:', error);
    }
  };

  // Helper function to convert any date to local date string
  const toLocalDateString = (date) => {
    if (typeof date === 'string') {
      // If it's a date string in YYYY-MM-DD format, parse it manually to avoid timezone issues
      if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        const [year, month, day] = date.split('-').map(Number);
        // Create date in local timezone
        const localDate = new Date(year, month - 1, day);
        return localDate.getFullYear() + '-' + 
          String(localDate.getMonth() + 1).padStart(2, '0') + '-' + 
          String(localDate.getDate()).padStart(2, '0');
      }
      // Otherwise parse as Date object
      date = new Date(date);
    }
    // For Date objects, use local timezone methods
    return date.getFullYear() + '-' + 
      String(date.getMonth() + 1).padStart(2, '0') + '-' + 
      String(date.getDate()).padStart(2, '0');
  };

  const loadWorkoutData = async () => {
    try {
      if (!user?.uid) {
        console.log('No user UID available for workout data');
        return;
      }

      console.log('🔄 Loading workout data from Firebase...');
      
      // Load workouts from Firebase
      const result = await firebaseService.workoutService.getUserWorkouts(user.uid, 1000);
      
      if (!result.success || !result.data) {
        console.log('No workouts found in Firebase');
        setWorkoutDays({});
        setMarkedDates({});
        setStreak(0);
        setRestDays(0);
        return;
      }

      const workouts = result.data;
      const daysMap = {};
      const marked = {};
      
      console.log('Loaded workouts from Firebase:', workouts.length);
      
      // Group workouts by date using local timezone
      workouts.forEach(workout => {
        // Handle Firestore timestamp or regular date
        let workoutDate;
        if (workout.date) {
          // If date is already a string in YYYY-MM-DD format, use it directly
          if (typeof workout.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(workout.date)) {
            const localDateString = workout.date; // Already in correct format
            if (!daysMap[localDateString]) {
              daysMap[localDateString] = [];
            }
            
            // Convert Firebase workout format to calendar format
            const durationSeconds = workout.duration || 0;
            const durationMinutes = durationSeconds / 60;
            
            // Calculate volume from exercises if not available
            let volume = workout.totalVolume || workout.volume || 0;
            if (volume === 0 && workout.exercises && Array.isArray(workout.exercises)) {
              volume = workout.exercises.reduce((total, exercise) => {
                if (exercise.sets && Array.isArray(exercise.sets)) {
                  const exerciseVolume = exercise.sets.reduce((setTotal, set) => {
                    const weight = set.weight || 0;
                    const reps = set.reps || 0;
                    return setTotal + (weight * reps);
                  }, 0);
                  return total + exerciseVolume;
                }
                return total;
              }, 0);
            }
            
            const calendarWorkout = {
              id: workout.id,
              routineName: workout.routineName || workout.name || 'Workout',
              name: workout.routineName || workout.name || 'Workout',
              duration: durationMinutes,
              exercises: workout.exercises || [],
              exerciseCount: workout.exercises?.length || 0,
              totalVolume: volume,
              volume: volume,
              createdAt: workout.createdAt || workout.date
            };
            
            daysMap[localDateString].push(calendarWorkout);
            
            // Mark dates with workouts
            marked[localDateString] = {
              marked: true,
              dotColor: '#007AFF',
              selectedColor: '#007AFF',
            };
            return; // Skip the rest of the loop
          }
          // Otherwise parse as Date
          workoutDate = new Date(workout.date);
        } else if (workout.createdAt) {
          // Handle Firestore timestamp
          if (workout.createdAt.toDate) {
            workoutDate = workout.createdAt.toDate();
          } else if (workout.createdAt.seconds) {
            workoutDate = new Date(workout.createdAt.seconds * 1000);
          } else {
            workoutDate = new Date(workout.createdAt);
          }
        } else {
          console.warn('Workout missing date and createdAt:', workout.id);
          return; // Skip workouts without dates
        }
        
        // Use local timezone methods to get the date string
        const localDateString = toLocalDateString(workoutDate);
        
        console.log('Processing workout:', { 
          id: workout.id, 
          date: workout.date,
          createdAt: workout.createdAt,
          workoutDate: workoutDate,
          localDate: localDateString
        });
        
        if (!daysMap[localDateString]) {
          daysMap[localDateString] = [];
        }
        
        // Convert Firebase workout format to calendar format
        // Duration is stored in seconds in Firebase, convert to minutes for display
        const durationSeconds = workout.duration || 0;
        const durationMinutes = durationSeconds / 60; // Convert seconds to minutes
        
        // Calculate volume from exercises if not available
        let volume = workout.totalVolume || workout.volume || 0;
        if (volume === 0 && workout.exercises && Array.isArray(workout.exercises)) {
          volume = workout.exercises.reduce((total, exercise) => {
            if (exercise.sets && Array.isArray(exercise.sets)) {
              const exerciseVolume = exercise.sets.reduce((setTotal, set) => {
                const weight = set.weight || 0;
                const reps = set.reps || 0;
                return setTotal + (weight * reps);
              }, 0);
              return total + exerciseVolume;
            }
            return total;
          }, 0);
        }
        
        const calendarWorkout = {
          id: workout.id,
          routineName: workout.routineName || workout.name || 'Workout',
          name: workout.routineName || workout.name || 'Workout',
          duration: durationMinutes, // Store in minutes for formatTime function
          exercises: workout.exercises || [],
          exerciseCount: workout.exercises?.length || 0,
          totalVolume: volume,
          volume: volume,
          createdAt: workout.createdAt || workout.date
        };
        
        daysMap[localDateString].push(calendarWorkout);
        
        // Mark dates with workouts
        marked[localDateString] = {
          marked: true,
          dotColor: '#007AFF',
          selectedColor: '#007AFF',
        };
      });
      
      console.log('Workout days map:', daysMap);
      console.log('Marked dates:', marked);
      setWorkoutDays(daysMap);
      setMarkedDates(marked);
      
      // Calculate streak
      const streak = calculateStreak(workouts);
      setStreak(streak);
      
      // Calculate rest days
      const restDays = calculateRestDays(workouts);
      setRestDays(restDays);
    } catch (error) {
      console.error('Error loading workout data:', error);
    }
  };

  const calculateStreak = (workouts) => {
    if (workouts.length === 0) return 0;
    
    const sortedWorkouts = workouts.sort((a, b) => {
      let dateA, dateB;
      
      if (a.date) {
        dateA = new Date(a.date);
      } else if (a.createdAt?.toDate) {
        dateA = a.createdAt.toDate();
      } else if (a.createdAt?.seconds) {
        dateA = new Date(a.createdAt.seconds * 1000);
      } else {
        dateA = new Date(a.createdAt);
      }
      
      if (b.date) {
        dateB = new Date(b.date);
      } else if (b.createdAt?.toDate) {
        dateB = b.createdAt.toDate();
      } else if (b.createdAt?.seconds) {
        dateB = new Date(b.createdAt.seconds * 1000);
      } else {
        dateB = new Date(b.createdAt);
      }
      
      return dateB - dateA;
    });
    
    let streak = 0;
    const today = new Date();
    let currentDate = new Date(today);
    
    for (let i = 0; i < 365; i++) {
      // Use local date string for consistency
      const localDateString = currentDate.getFullYear() + '-' + 
        String(currentDate.getMonth() + 1).padStart(2, '0') + '-' + 
        String(currentDate.getDate()).padStart(2, '0');
      
      const hasWorkout = sortedWorkouts.some(workout => {
        let workoutDate;
        if (workout.date) {
          workoutDate = new Date(workout.date);
        } else if (workout.createdAt?.toDate) {
          workoutDate = workout.createdAt.toDate();
        } else if (workout.createdAt?.seconds) {
          workoutDate = new Date(workout.createdAt.seconds * 1000);
        } else {
          workoutDate = new Date(workout.createdAt);
        }
        
        const workoutLocalDateString = workoutDate.getFullYear() + '-' + 
          String(workoutDate.getMonth() + 1).padStart(2, '0') + '-' + 
          String(workoutDate.getDate()).padStart(2, '0');
        return workoutLocalDateString === localDateString;
      });
      
      if (hasWorkout) {
        streak++;
        currentDate.setDate(currentDate.getDate() - 1);
      } else {
        break;
      }
    }
    
    return streak;
  };

  const calculateRestDays = (workouts) => {
    if (workouts.length === 0) return 0;
    
    const sortedWorkouts = workouts.sort((a, b) => {
      let dateA, dateB;
      
      if (a.date) {
        dateA = new Date(a.date);
      } else if (a.createdAt?.toDate) {
        dateA = a.createdAt.toDate();
      } else if (a.createdAt?.seconds) {
        dateA = new Date(a.createdAt.seconds * 1000);
      } else {
        dateA = new Date(a.createdAt);
      }
      
      if (b.date) {
        dateB = new Date(b.date);
      } else if (b.createdAt?.toDate) {
        dateB = b.createdAt.toDate();
      } else if (b.createdAt?.seconds) {
        dateB = new Date(b.createdAt.seconds * 1000);
      } else {
        dateB = new Date(b.createdAt);
      }
      
      return dateB - dateA;
    });
    
    let lastWorkoutDate;
    if (sortedWorkouts[0].date) {
      lastWorkoutDate = new Date(sortedWorkouts[0].date);
    } else if (sortedWorkouts[0].createdAt?.toDate) {
      lastWorkoutDate = sortedWorkouts[0].createdAt.toDate();
    } else if (sortedWorkouts[0].createdAt?.seconds) {
      lastWorkoutDate = new Date(sortedWorkouts[0].createdAt.seconds * 1000);
    } else {
      lastWorkoutDate = new Date(sortedWorkouts[0].createdAt);
    }
    
    const today = new Date();
    
    // Calculate difference in days using local dates
    const lastWorkoutLocalDate = new Date(lastWorkoutDate.getFullYear(), lastWorkoutDate.getMonth(), lastWorkoutDate.getDate());
    const todayLocalDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const diffTime = todayLocalDate - lastWorkoutLocalDate;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return Math.max(0, diffDays);
  };

  const getWorkoutsForDate = (dateString) => {
    console.log('Getting workouts for date string:', dateString);
    console.log('Available workout days:', Object.keys(workoutDays));
    return workoutDays[dateString] || [];
  };

  const handleDatePress = (day) => {
    console.log('=== DATE PRESS DEBUG ===');
    console.log('Raw day object from calendar:', day);
    console.log('day.day:', day.day, 'day.month:', day.month, 'day.year:', day.year);
    console.log('day.dateString:', day.dateString);
    console.log('Available workout days:', Object.keys(workoutDays));
    
    // Use the calendar's dateString directly as the source of truth
    // The calendar component provides dateString in YYYY-MM-DD format
    const finalDateString = day.dateString;
    const finalWorkouts = getWorkoutsForDate(finalDateString);
    
    console.log('Final date string (from calendar):', finalDateString);
    console.log('Final workouts:', finalWorkouts);
    
    // Always set selected date, even if no workouts
    // Store the dateString and the day/month/year for display purposes
    setSelectedDate({ 
      day: day.day, 
      month: day.month - 1, // Calendar uses 1-based months, we need 0-based for Date constructor
      year: day.year, 
      dateString: finalDateString, // Use calendar's dateString as source of truth
      workouts: finalWorkouts
    });
  };

  const formatStreak = (days) => {
    if (days === 0) return '0 days';
    if (days === 1) return '1 day';
    if (days < 7) return `${days} days`;
    if (days < 14) return '1 week';
    if (days < 21) return '2 weeks';
    if (days < 28) return '3 weeks';
    return `${Math.floor(days / 7)} weeks`;
  };

  const formatRest = (days) => {
    if (days === 0) return 'Today';
    if (days === 1) return '1 day';
    return `${days} days`;
  };

  const renderCalendar = () => {
    return (
      <View style={styles.calendarContainer}>
        <Calendar
          onDayPress={handleDatePress}
          markedDates={{
            ...markedDates,
            ...(selectedDate && {
              [selectedDate.dateString]: {
                ...markedDates[selectedDate.dateString],
                selected: true,
                selectedColor: '#FF3B30',
              }
            })
          }}
          theme={{
            backgroundColor: '#1C1C1E',
            calendarBackground: '#1C1C1E',
            textSectionTitleColor: '#8E8E93',
            selectedDayBackgroundColor: '#FF3B30',
            selectedDayTextColor: '#FFFFFF',
            todayTextColor: '#007AFF',
            dayTextColor: '#FFFFFF',
            textDisabledColor: '#6B7280',
            dotColor: '#007AFF',
            selectedDotColor: '#FFFFFF',
            arrowColor: '#FFFFFF',
            disabledArrowColor: '#6B7280',
            monthTextColor: '#FFFFFF',
            indicatorColor: '#007AFF',
            textDayFontWeight: '500',
            textMonthFontWeight: '700',
            textDayHeaderFontWeight: '600',
            textDayFontSize: 16,
            textMonthFontSize: 18,
            textDayHeaderFontSize: 13,
          }}
          style={styles.calendar}
          // Force the calendar to use local timezone
          current={new Date().toISOString().split('T')[0]}
        />
      </View>
    );
  };

  const renderWorkoutDetails = () => {
    if (!selectedDate) return null;
    
    const { day, month, year, dateString, workouts } = selectedDate;
    
    console.log('Rendering workout details for:', { day, month, year, dateString });
    
    // Use the dateString directly to avoid timezone issues
    // Parse the dateString (format: YYYY-MM-DD) to create a date object in local timezone
    const [yearStr, monthStr, dayStr] = dateString.split('-');
    const dateObj = new Date(parseInt(yearStr), parseInt(monthStr) - 1, parseInt(dayStr));
    
    console.log('Created date object from dateString:', dateObj);
    console.log('Date object toString:', dateObj.toString());
    
    // Check if date is valid
    if (isNaN(dateObj.getTime())) {
      console.error('Invalid date:', { day, month, year, dateString });
      return (
        <View style={styles.workoutDetailsContainer}>
          <Text style={styles.errorText}>Invalid date format</Text>
        </View>
      );
    }
    
    // Format directly from dateString components to avoid any timezone issues
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 
                    'July', 'August', 'September', 'October', 'November', 'December'];
    const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const weekdayIndex = dateObj.getDay();
    const formattedDate = `${weekdays[weekdayIndex]}, ${months[parseInt(monthStr) - 1]} ${parseInt(dayStr)}, ${yearStr}`;
    
    console.log('Formatted date for display:', formattedDate);
    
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
    
    return (
      <View style={styles.workoutDetailsContainer}>
        <Text style={styles.workoutDetailsTitle}>{formattedDate}</Text>
        
        <Text style={styles.workoutCount}>
          {workouts.length} workout{workouts.length !== 1 ? 's' : ''} completed
        </Text>
        
        {workouts.length > 0 ? (
          workouts.map((workout, workoutIndex) => {
            const isExpanded = expandedWorkouts.has(workout.id || workoutIndex);
            const exercises = workout.exercises || [];
            const displayedExercises = isExpanded ? exercises : exercises.slice(0, 3);
            const hasMoreExercises = exercises.length > 3;
            
            // Calculate total volume
            const totalVolume = workout.totalVolume || workout.volume || 0;
            
            // Format duration
            const durationMinutes = workout.duration || 0;
            const durationHours = Math.floor(durationMinutes / 60);
            const remainingMinutes = Math.floor(durationMinutes % 60);
            const timeDisplay = durationHours > 0 
              ? `${durationHours}h ${remainingMinutes}min` 
              : `${remainingMinutes}min`;
            
            return (
              <View key={workout.id || workoutIndex}>
                {workoutIndex > 0 && <View style={styles.workoutSeparator} />}
                <View style={styles.workoutCardNew}>
                  {/* Header with Profile Picture, Username, Date, and Menu */}
                  <View style={styles.workoutCardHeaderNew}>
                    <View style={styles.workoutCardHeaderLeft}>
                      <ProfilePicture 
                        user={profileData} 
                        size="md" 
                        style={styles.workoutProfilePicture}
                      />
                      <View style={styles.workoutHeaderText}>
                        <Text style={styles.workoutUsername}>{profileData.username}</Text>
                        <Text style={styles.workoutDateNew}>{formattedDate}</Text>
                        {workout.name || workout.routineName ? (
                          <Text style={styles.workoutRoutineName}>{workout.name || workout.routineName}</Text>
                        ) : null}
                      </View>
                    </View>
                    <TouchableOpacity 
                      style={styles.workoutMenuNew}
                      onPress={() => {
                        navigation.navigate('WorkoutDetail', { workout });
                      }}
                    >
                      <Ionicons name="ellipsis-horizontal" size={20} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                  
                  {/* Time and Volume Stats */}
                  <View style={styles.workoutStatsNew}>
                    <View style={styles.workoutStatItemNew}>
                      <Text style={styles.workoutStatLabel}>Time</Text>
                      <Text style={styles.workoutStatValue}>{timeDisplay}</Text>
                    </View>
                    <View style={styles.workoutStatItemNew}>
                      <Text style={styles.workoutStatLabel}>Volume</Text>
                      <Text style={styles.workoutStatValue}>{convertToDisplayUnit(totalVolume, 'lbs').toFixed(0).toLocaleString()} {weightUnit}</Text>
                    </View>
                  </View>
                  
                  {/* Exercises List */}
                  <View style={styles.workoutExercisesList}>
                    {displayedExercises.map((exercise, exerciseIndex) => {
                      const setsCount = exercise.sets ? exercise.sets.length : 0;
                      let imageSource = null;
                      let imageFilename = exercise.imageFilename;
                      
                      // If imageFilename is missing, try to find it by exercise name
                      if (!imageFilename && exercise.name) {
                        const matchingExercise = allExercisesFromImages.find(
                          ex => ex.name.toLowerCase() === exercise.name.toLowerCase()
                        );
                        if (matchingExercise) {
                          imageFilename = matchingExercise.imageFilename;
                        }
                      }
                      
                      // Try to get image using the same method as routine screens
                      if (imageFilename) {
                        imageSource = getWorkoutImageSource(imageFilename);
                      }
                      
                      return (
                        <View key={exerciseIndex} style={styles.workoutExerciseItem}>
                          <View style={styles.workoutExerciseImageContainer}>
                            {imageSource ? (
                              <Image source={imageSource} style={styles.workoutExerciseImage} resizeMode="cover" />
                            ) : exercise.photo ? (
                              <Image source={{ uri: exercise.photo }} style={styles.workoutExerciseImage} resizeMode="cover" />
                            ) : (
                              <View style={styles.workoutExerciseIcon}>
                                <View style={styles.workoutExerciseIconPlaceholder} />
                              </View>
                            )}
                          </View>
                          <Text style={styles.workoutExerciseText}>
                            {setsCount} {setsCount === 1 ? 'set' : 'sets'} of {exercise.name}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                  
                  {/* See More Button */}
                  {hasMoreExercises && !isExpanded && (
                    <TouchableOpacity 
                      style={styles.workoutSeeMoreButton}
                      onPress={() => {
                        setExpandedWorkouts(prev => new Set([...prev, workout.id || workoutIndex]));
                      }}
                    >
                      <Text style={styles.workoutSeeMoreText}>See {exercises.length - 3} more exercises</Text>
                    </TouchableOpacity>
                  )}
                  
                  {isExpanded && hasMoreExercises && (
                    <TouchableOpacity 
                      style={styles.workoutSeeMoreButton}
                      onPress={() => {
                        const newSet = new Set(expandedWorkouts);
                        newSet.delete(workout.id || workoutIndex);
                        setExpandedWorkouts(newSet);
                      }}
                    >
                      <Text style={styles.workoutSeeMoreText}>Show less</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          })
        ) : (
          <View style={styles.noWorkoutsContainer}>
            <Ionicons name="barbell-outline" size={48} color="#6B7280" />
            <Text style={styles.noWorkoutsText}>No workouts on this date</Text>
            <Text style={styles.noWorkoutsSubtext}>Start a workout to see it here</Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Calendar</Text>
        <TouchableOpacity>
          <Ionicons name="options-outline" size={24} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Summary Cards */}
        <View style={styles.summaryContainer}>
          <View style={styles.summaryCard}>
            <Ionicons name="flame" size={24} color="#FF6B35" />
            <Text style={styles.summaryValue}>{formatStreak(streak)}</Text>
            <Text style={styles.summaryLabel}>Streak</Text>
          </View>
          <View style={styles.summaryCard}>
            <Ionicons name="moon" size={24} color="#8E8E93" />
            <Text style={styles.summaryValue}>{formatRest(restDays)}</Text>
            <Text style={styles.summaryLabel}>Rest</Text>
          </View>
        </View>

        {/* Calendar */}
        {renderCalendar()}

        {/* Workout Details Modal */}
        {renderWorkoutDetails()}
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
    paddingBottom: 20,
    borderBottomWidth: 0.5,
    borderBottomColor: '#1C1C1E',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  summaryContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 24,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#1C1C1E',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginHorizontal: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    marginTop: 8,
    marginBottom: 4,
    letterSpacing: -0.4,
  },
  summaryLabel: {
    fontSize: 13,
    color: '#8E8E93',
    fontWeight: '500',
    letterSpacing: -0.2,
  },
  calendarContainer: {
    backgroundColor: '#1C1C1E',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  calendar: {
    borderRadius: 12,
  },
  workoutDetailsContainer: {
    backgroundColor: 'transparent',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 0,
  },
  workoutDetailsTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.4,
    marginBottom: 8,
  },
  workoutCount: {
    fontSize: 16,
    color: '#8E8E93',
    marginBottom: 24,
    fontWeight: '500',
    letterSpacing: -0.2,
  },
  workoutCard: {
    backgroundColor: '#2C2C2E',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  workoutCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  workoutName: {
    fontSize: 17,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  workoutStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  workoutStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  workoutStatText: {
    fontSize: 13,
    color: '#8E8E93',
    marginLeft: 6,
    fontWeight: '500',
    letterSpacing: -0.2,
  },
  // New Workout Card Styles (matching ProfileScreen)
  workoutCardNew: {
    backgroundColor: 'transparent',
    padding: 20,
    paddingBottom: 16,
  },
  workoutSeparator: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginVertical: 8,
  },
  workoutCardHeaderNew: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  workoutCardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  workoutProfilePicture: {
    marginRight: 12,
  },
  workoutHeaderText: {
    flex: 1,
  },
  workoutUsername: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  workoutDateNew: {
    fontSize: 14,
    color: '#8E8E93',
    fontWeight: '500',
    marginBottom: 4,
  },
  workoutRoutineName: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
    marginTop: 4,
  },
  workoutMenuNew: {
    padding: 4,
  },
  workoutStatsNew: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  workoutStatItemNew: {
    alignItems: 'flex-start',
  },
  workoutStatLabel: {
    fontSize: 14,
    color: '#8E8E93',
    marginBottom: 4,
    fontWeight: '500',
  },
  workoutStatValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  workoutExercisesList: {
    marginBottom: 12,
  },
  workoutExerciseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  workoutExerciseImageContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
    marginRight: 12,
    backgroundColor: '#2C2C2E',
    justifyContent: 'center',
    alignItems: 'center',
  },
  workoutExerciseImage: {
    width: '100%',
    height: '100%',
  },
  workoutExerciseIcon: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  workoutExerciseIconPlaceholder: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#3C3C3E',
  },
  workoutExerciseText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '500',
    flex: 1,
  },
  workoutSeeMoreButton: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  workoutSeeMoreText: {
    fontSize: 14,
    color: '#8E8E93',
    fontWeight: '500',
  },
  errorText: {
    fontSize: 16,
    color: '#FF3B30',
    textAlign: 'center',
    padding: 20,
    fontWeight: '500',
  },
  noWorkoutsContainer: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  noWorkoutsText: {
    fontSize: 18,
    color: '#8E8E93',
    marginTop: 16,
    fontWeight: '600',
    letterSpacing: -0.3,
  },
  noWorkoutsSubtext: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 8,
    fontWeight: '500',
    letterSpacing: -0.2,
  },
});
