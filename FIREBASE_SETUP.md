# Firebase Setup Guide for Plates App

## 1. Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Create a project" or "Add project"
3. Enter project name: "Plates App" (or your preferred name)
4. Enable Google Analytics (optional)
5. Click "Create project"

## 2. Add Web App to Firebase Project

1. In your Firebase project, click the web icon (`</>`) to add a web app
2. Register your app with a nickname: "Plates Web App"
3. Copy the Firebase configuration object

## 3. Update Firebase Configuration

1. Open `src/config/firebase.js`
2. Replace the placeholder values with your actual Firebase config:

```javascript
const firebaseConfig = {
  apiKey: "your-actual-api-key",
  authDomain: "your-project-id.firebaseapp.com",
  projectId: "your-actual-project-id",
  storageBucket: "your-project-id.appspot.com",
  messagingSenderId: "your-actual-sender-id",
  appId: "your-actual-app-id",
  measurementId: "your-actual-measurement-id"
};
```

## 4. Set up Firestore Database

1. In Firebase Console, go to "Firestore Database"
2. Click "Create database"
3. Choose "Start in test mode" (for development)
4. Select a location for your database
5. Click "Done"

## 5. Set up Authentication (Required for Login)

1. In Firebase Console, go to "Authentication"
2. Click "Get started"
3. Go to "Sign-in method" tab
4. Enable "Email/Password" authentication:
   - Click on "Email/Password"
   - Toggle "Enable" 
   - Click "Save"
5. (Optional) Enable "Anonymous" authentication for testing

## 6. Test Firebase Integration

1. Run your app: `npm start`
2. Navigate to a screen that uses the `FirebaseExample` component
3. Test the sign-in and data operations

## Available Services

The app now includes these Firebase services:

### User Management
- `userService.createOrUpdateUser(userId, userData)`
- `userService.getUser(userId)`

### Workout Management
- `workoutService.addWorkout(userId, workoutData)`
- `workoutService.getUserWorkouts(userId)`
- `workoutService.updateWorkout(workoutId, updateData)`
- `workoutService.deleteWorkout(workoutId)`

### Exercise Management
- `exerciseService.addExercise(userId, exerciseData)`
- `exerciseService.getUserExercises(userId)`

### Food Management
- `foodService.addFood(foodData)`
- `foodService.searchFoods(searchTerm)`
- `foodService.saveFoodForUser(userId, foodData)`
- `foodService.getUserSavedFoods(userId)`

### Body Analysis
- `bodyAnalysisService.addBodyAnalysis(userId, analysisData)`
- `bodyAnalysisService.getUserBodyAnalysis(userId)`

### Routine Management
- `routineService.addRoutine(userId, routineData)`
- `routineService.getUserRoutines(userId)`

### Progress Tracking
- `progressService.addProgress(userId, progressData)`
- `progressService.getUserProgress(userId)`

### Real-time Listeners
- `realtimeService.listenToUserWorkouts(userId, callback)`
- `realtimeService.listenToUserProgress(userId, callback)`

## Usage in Components

```javascript
import React from 'react';
import { useFirebase } from '../context/FirebaseContext';

const MyComponent = () => {
  const { 
    user, 
    isAuthenticated, 
    workoutService, 
    foodService 
  } = useFirebase();

  const addWorkout = async () => {
    if (!isAuthenticated) return;
    
    const result = await workoutService.addWorkout(user.uid, {
      name: 'Morning Workout',
      exercises: [...],
      duration: 45
    });
    
    if (result.success) {
      console.log('Workout added!');
    }
  };

  return (
    // Your component JSX
  );
};
```

## Security Rules (Production)

For production, update your Firestore security rules:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can only access their own data
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    match /workouts/{workoutId} {
      allow read, write: if request.auth != null && 
        request.auth.uid == resource.data.userId;
    }
    
    match /exercises/{exerciseId} {
      allow read, write: if request.auth != null && 
        request.auth.uid == resource.data.userId;
    }
    
    match /savedFoods/{foodId} {
      allow read, write: if request.auth != null && 
        request.auth.uid == resource.data.userId;
    }
    
    match /bodyAnalysis/{analysisId} {
      allow read, write: if request.auth != null && 
        request.auth.uid == resource.data.userId;
    }
    
    match /routines/{routineId} {
      allow read, write: if request.auth != null && 
        request.auth.uid == resource.data.userId;
    }
    
    match /progress/{progressId} {
      allow read, write: if request.auth != null && 
        request.auth.uid == resource.data.userId;
    }
    
    // Public food database (read-only)
    match /foods/{foodId} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

## Next Steps

1. Update your existing screens to use Firebase services
2. Add proper error handling and loading states
3. Implement offline support with Firestore offline persistence
4. Add data validation and sanitization
5. Set up proper security rules for production
