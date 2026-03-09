import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useFirebase } from '../context/FirebaseContext';

const FirebaseExample = () => {
  const { 
    user, 
    loading, 
    isAuthenticated, 
    signInAnonymouslyUser, 
    signOutUser,
    initializeUserProfile,
    workoutService 
  } = useFirebase();
  
  const [workouts, setWorkouts] = useState([]);

  useEffect(() => {
    if (isAuthenticated) {
      loadWorkouts();
    }
  }, [isAuthenticated]);

  const loadWorkouts = async () => {
    if (!user) return;
    
    const result = await workoutService.getUserWorkouts(user.uid);
    if (result.success) {
      setWorkouts(result.data);
    } else {
      Alert.alert('Error', result.error);
    }
  };

  const handleSignIn = async () => {
    const result = await signInAnonymouslyUser();
    if (result.success) {
      await initializeUserProfile();
      Alert.alert('Success', 'Signed in successfully!');
    } else {
      Alert.alert('Error', result.error);
    }
  };

  const handleSignOut = async () => {
    const result = await signOutUser();
    if (result.success) {
      setWorkouts([]);
      Alert.alert('Success', 'Signed out successfully!');
    } else {
      Alert.alert('Error', result.error);
    }
  };

  const addSampleWorkout = async () => {
    if (!user) return;
    
    const workoutData = {
      name: 'Sample Workout',
      exercises: [
        { name: 'Push-ups', sets: 3, reps: 10 },
        { name: 'Squats', sets: 3, reps: 15 }
      ],
      duration: 30,
      calories: 150
    };
    
    const result = await workoutService.addWorkout(user.uid, workoutData);
    if (result.success) {
      Alert.alert('Success', 'Workout added!');
      loadWorkouts();
    } else {
      Alert.alert('Error', result.error);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Firebase Integration Test</Text>
      
      {!isAuthenticated ? (
        <TouchableOpacity style={styles.button} onPress={handleSignIn}>
          <Text style={styles.buttonText}>Sign In Anonymously</Text>
        </TouchableOpacity>
      ) : (
        <View>
          <Text style={styles.welcomeText}>
            Welcome! User ID: {user?.uid}
          </Text>
          
          <TouchableOpacity style={styles.button} onPress={addSampleWorkout}>
            <Text style={styles.buttonText}>Add Sample Workout</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={[styles.button, styles.signOutButton]} onPress={handleSignOut}>
            <Text style={styles.buttonText}>Sign Out</Text>
          </TouchableOpacity>
          
          <Text style={styles.workoutsTitle}>Your Workouts ({workouts.length})</Text>
          {workouts.map((workout, index) => (
            <View key={workout.id || index} style={styles.workoutItem}>
              <Text style={styles.workoutName}>{workout.name}</Text>
              <Text style={styles.workoutDetails}>
                {workout.duration} min • {workout.calories} cal
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  welcomeText: {
    fontSize: 16,
    marginBottom: 20,
    textAlign: 'center',
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
  },
  signOutButton: {
    backgroundColor: '#FF3B30',
  },
  buttonText: {
    color: 'white',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  workoutsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 20,
    marginBottom: 10,
  },
  workoutItem: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  workoutName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  workoutDetails: {
    fontSize: 14,
    color: '#666',
  },
});

export default FirebaseExample;
