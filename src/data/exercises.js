// Comprehensive exercise database
// This file contains all exercises from the all_exercises.json file

import { getCorrectMuscleGroup } from '../utils/exerciseCategorizer';

// Helper function to ensure correct muscle categorization
const categorizeExercise = (exercise) => {
  const correctMuscle = getCorrectMuscleGroup(exercise.name);
  return {
    ...exercise,
    muscle: correctMuscle
  };
};

export const exercises = [
  {
    "id": 1,
    "name": "21s Bicep Curl",
    "muscle": "Biceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 2,
    "name": "Ab Scissors",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 3,
    "name": "Ab Wheel",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 4,
    "name": "Air Bike",
    "muscle": "Cardio",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 5,
    "name": "Arnold Press (Dumbbell)",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 6,
    "name": "Around The World",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 7,
    "name": "Assisted Pistol Squats",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 8,
    "name": "Back Extension (Hyperextension)",
    "muscle": "Lower Back",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 9,
    "name": "Back Extension (Machine)",
    "muscle": "Lower Back",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 10,
    "name": "Back Extension (Weighted Hyperextension)",
    "muscle": "Lower Back",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 11,
    "name": "Ball Slams",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 12,
    "name": "Band Pullaparts",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 13,
    "name": "Battle Ropes",
    "muscle": "Cardio",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 14,
    "name": "Behind the Back Bicep Wrist Curl (Barbell)",
    "muscle": "Forearms",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 15,
    "name": "Behind the Back Curl (Cable)",
    "muscle": "Biceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 16,
    "name": "Belt Squat (Machine)",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 17,
    "name": "Bench Dip",
    "muscle": "Triceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 18,
    "name": "Bench Press (Barbell)",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 19,
    "name": "Bench Press (Cable)",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 20,
    "name": "Bench Press (Dumbbell)",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 21,
    "name": "Bench Press (Smith Machine)",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 22,
    "name": "Bench Press - Close Grip (Barbell)",
    "muscle": "Triceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 23,
    "name": "Bench Press - Wide Grip (Barbell)",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 24,
    "name": "Bent Over Row (Band)",
    "muscle": "Upper Back",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 25,
    "name": "Bent Over Row (Barbell)",
    "muscle": "Upper Back",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 26,
    "name": "Bent Over Row (Dumbbell)",
    "muscle": "Upper Back",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 27,
    "name": "Bicep Curl (Barbell)",
    "muscle": "Biceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 28,
    "name": "Bicep Curl (Cable)",
    "muscle": "Biceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 29,
    "name": "Bicep Curl (Dumbbell)",
    "muscle": "Biceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 30,
    "name": "Bicep Curl (Machine)",
    "muscle": "Biceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 31,
    "name": "Bicep Curl (Suspension)",
    "muscle": "Biceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 32,
    "name": "Bicycle Crunch",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 33,
    "name": "Bicycle Crunch Raised Legs",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 34,
    "name": "Bird Dog",
    "muscle": "Glutes",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 35,
    "name": "Box Jump",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 36,
    "name": "Box Squat (Barbell)",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 37,
    "name": "Boxing",
    "muscle": "Cardio",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 38,
    "name": "Bulgarian Split Squat",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 39,
    "name": "Burpee",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 40,
    "name": "Burpee Over the Bar",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 41,
    "name": "Butterfly (Pec Deck)",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 42,
    "name": "Cable Core Palloff Press",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 43,
    "name": "Cable Crunch",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 44,
    "name": "Cable Fly Crossovers",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 45,
    "name": "Cable Pull Through",
    "muscle": "Glutes",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 46,
    "name": "Cable Twist (Down to up)",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 47,
    "name": "Cable Twist (Up to down)",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 48,
    "name": "Calf Extension (Machine)",
    "muscle": "Calves",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 49,
    "name": "Calf Press (Machine)",
    "muscle": "Calves",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 50,
    "name": "Chest Dip",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 51,
    "name": "Chest Dip (Assisted)",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 52,
    "name": "Chest Dip (Weighted)",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 53,
    "name": "Chest Fly (Band)",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 54,
    "name": "Chest Fly (Dumbbell)",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 55,
    "name": "Chest Fly (Machine)",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 56,
    "name": "Chest Fly (Suspension)",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 57,
    "name": "Chest Press (Band)",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 58,
    "name": "Chest Press (Machine)",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 59,
    "name": "Chest Supported Incline Row (Dumbbell)",
    "muscle": "Upper Back",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 60,
    "name": "Chest Supported Reverse Fly (Dumbbell)",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 61,
    "name": "Chest Supported Y Raise (Dumbbell)",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 62,
    "name": "Chin Up",
    "muscle": "Lats",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 63,
    "name": "Chin Up (Assisted)",
    "muscle": "Lats",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 64,
    "name": "Chin Up (Weighted)",
    "muscle": "Lats",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 65,
    "name": "Clamshell",
    "muscle": "Glutes",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 66,
    "name": "Clap Push Ups",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 67,
    "name": "Clean",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 68,
    "name": "Clean and Jerk",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 69,
    "name": "Clean and Press",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 70,
    "name": "Clean Pull",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 71,
    "name": "Climbing",
    "muscle": "Cardio",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 72,
    "name": "Concentration Curl",
    "muscle": "Biceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 73,
    "name": "Cross Body Hammer Curl",
    "muscle": "Biceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 74,
    "name": "Crunch",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 75,
    "name": "Crunch (Machine)",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 76,
    "name": "Crunch (Weighted)",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 77,
    "name": "Curtsy Lunge (Dumbbell)",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 78,
    "name": "Cycling",
    "muscle": "Cardio",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 79,
    "name": "Dead Bug",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 80,
    "name": "Dead Hang",
    "muscle": "Upper Back",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 81,
    "name": "Deadlift (Band)",
    "muscle": "Glutes",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 82,
    "name": "Deadlift (Barbell)",
    "muscle": "Glutes",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 83,
    "name": "Deadlift (Dumbbell)",
    "muscle": "Glutes",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 84,
    "name": "Deadlift (Smith Machine)",
    "muscle": "Glutes",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 85,
    "name": "Deadlift (Trap bar)",
    "muscle": "Glutes",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 86,
    "name": "Deadlift High Pull",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 87,
    "name": "Decline Bench Press (Barbell)",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 88,
    "name": "Decline Bench Press (Dumbbell)",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 89,
    "name": "Decline Bench Press (Machine)",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 90,
    "name": "Decline Bench Press (Smith Machine)",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 91,
    "name": "Decline Chest Fly (Dumbbell)",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 92,
    "name": "Decline Crunch",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 93,
    "name": "Decline Crunch (Weighted)",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 94,
    "name": "Decline Push Up",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 95,
    "name": "Diamond Push Up",
    "muscle": "Triceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 96,
    "name": "Downward Dog",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 97,
    "name": "Drag Curl",
    "muscle": "Biceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 98,
    "name": "Dragon Flag",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 99,
    "name": "Dragonfly",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 100,
    "name": "Dumbbell Row",
    "muscle": "Lats",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 101,
    "name": "Dumbbell Snatch",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 102,
    "name": "Dumbbell Squeeze Press",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 103,
    "name": "Dumbbell Step Up",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 104,
    "name": "Elbow to Knee",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 105,
    "name": "Elliptical Trainer",
    "muscle": "Cardio",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 106,
    "name": "EZ Bar Biceps Curl",
    "muscle": "Biceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 107,
    "name": "Face Pull",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 108,
    "name": "Farmers Walk",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 109,
    "name": "Feet Up Bench Press (Barbell)",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 110,
    "name": "Fire Hydrants",
    "muscle": "Glutes",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 111,
    "name": "Floor Press (Barbell)",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 112,
    "name": "Floor Press (Dumbbell)",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 113,
    "name": "Floor Triceps Dip",
    "muscle": "Triceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 114,
    "name": "Flutter Kicks",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 115,
    "name": "Frog Jumps",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 116,
    "name": "Frog Pumps (Dumbbell)",
    "muscle": "Glutes",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 117,
    "name": "Front Lever Hold",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 118,
    "name": "Front Lever Raise",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 119,
    "name": "Front Raise (Band)",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 120,
    "name": "Front Raise (Barbell)",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 121,
    "name": "Front Raise (Cable)",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 122,
    "name": "Front Raise (Dumbbell)",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 123,
    "name": "Front Raise (Suspension)",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 124,
    "name": "Front Squat",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 125,
    "name": "Full Squat",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 126,
    "name": "Glute Bridge",
    "muscle": "Glutes",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 127,
    "name": "Glute Ham Raise",
    "muscle": "Hamstrings",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 128,
    "name": "Glute Kickback (Machine)",
    "muscle": "Glutes",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 129,
    "name": "Glute Kickback on Floor",
    "muscle": "Glutes",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 130,
    "name": "Goblet Squat",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 131,
    "name": "Good Morning (Barbell)",
    "muscle": "Hamstrings",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 132,
    "name": "Gorilla Row (Kettlebell)",
    "muscle": "Upper Back",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 133,
    "name": "Hack Squat",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 134,
    "name": "Hack Squat (Machine)",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 135,
    "name": "Hammer Curl (Band)",
    "muscle": "Biceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 136,
    "name": "Hammer Curl (Cable)",
    "muscle": "Biceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 137,
    "name": "Hammer Curl (Dumbbell)",
    "muscle": "Biceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 138,
    "name": "Handstand Hold",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 139,
    "name": "Handstand Push Up",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 140,
    "name": "Hang Clean",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 141,
    "name": "Hang Snatch",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 142,
    "name": "Hanging Knee Raise",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 143,
    "name": "Hanging Leg Raise",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 144,
    "name": "Heel Taps",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 145,
    "name": "Hex Press (Dumbbell)",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 146,
    "name": "High Knee Skips",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 147,
    "name": "High Knees",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 148,
    "name": "HIIT",
    "muscle": "Cardio",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 149,
    "name": "Hiking",
    "muscle": "Cardio",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 150,
    "name": "Hip Abduction (Machine)",
    "muscle": "Abductors",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 151,
    "name": "Hip Adduction (Machine)",
    "muscle": "Adductors",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 152,
    "name": "Hip Thrust",
    "muscle": "Glutes",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 153,
    "name": "Hip Thrust (Barbell)",
    "muscle": "Glutes",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 154,
    "name": "Hip Thrust (Machine)",
    "muscle": "Glutes",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 155,
    "name": "Hip Thrust (Smith Machine)",
    "muscle": "Glutes",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 156,
    "name": "Hollow Rock",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 157,
    "name": "Incline Bench Press (Barbell)",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 158,
    "name": "Incline Bench Press (Dumbbell)",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 159,
    "name": "Incline Bench Press (Smith Machine)",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 160,
    "name": "Incline Chest Fly (Dumbbell)",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 161,
    "name": "Incline Chest Press (Machine)",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 162,
    "name": "Incline Push Ups",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 163,
    "name": "Inverted Row",
    "muscle": "Upper Back",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 164,
    "name": "Iso-Lateral Chest Press (Machine)",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 165,
    "name": "Iso-Lateral High Row (Machine)",
    "muscle": "Lats",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 166,
    "name": "Iso-Lateral Low Row",
    "muscle": "Upper Back",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 167,
    "name": "Iso-Lateral Row (Machine)",
    "muscle": "Upper Back",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 168,
    "name": "Jack Knife (Suspension)",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 169,
    "name": "Jackknife Sit Up",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 170,
    "name": "JM Press (Barbell)",
    "muscle": "Triceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 171,
    "name": "Jump Rope",
    "muscle": "Cardio",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 172,
    "name": "Jump Shrug",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 173,
    "name": "Jump Squat",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 174,
    "name": "Jumping Jack",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 175,
    "name": "Jumping Lunge",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 176,
    "name": "Kettlebell Around the World",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 177,
    "name": "Kettlebell Clean",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 178,
    "name": "Kettlebell Curl",
    "muscle": "Biceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 179,
    "name": "Kettlebell Goblet Squat",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 180,
    "name": "Kettlebell Halo",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 181,
    "name": "Kettlebell High Pull",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 182,
    "name": "Kettlebell Shoulder Press",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 183,
    "name": "Kettlebell Snatch",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 184,
    "name": "Kettlebell Swing",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 185,
    "name": "Kettlebell Turkish Get Up",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 186,
    "name": "Kipping Pull Up",
    "muscle": "Lats",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 187,
    "name": "Knee Raise Parallel Bars",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 188,
    "name": "Kneeling Pulldown (band)",
    "muscle": "Lats",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 189,
    "name": "Kneeling Push Up",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 190,
    "name": "L-Sit Hold",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 191,
    "name": "Landmine 180",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 192,
    "name": "Landmine Row",
    "muscle": "Upper Back",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 193,
    "name": "Landmine Squat and Press",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 194,
    "name": "Lat Pulldown (Band)",
    "muscle": "Lats",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 195,
    "name": "Lat Pulldown (Cable)",
    "muscle": "Lats",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 196,
    "name": "Lat Pulldown (Machine)",
    "muscle": "Lats",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 197,
    "name": "Lat Pulldown - Close Grip (Cable)",
    "muscle": "Lats",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 198,
    "name": "Lateral Band Walks",
    "muscle": "Glutes",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 199,
    "name": "Lateral Box Jump",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 200,
    "name": "Lateral Leg Raises",
    "muscle": "Glutes",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 201,
    "name": "Lateral Lunge",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 202,
    "name": "Lateral Raise (Band)",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 203,
    "name": "Lateral Raise (Cable)",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 204,
    "name": "Lateral Raise (Dumbbell)",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 205,
    "name": "Lateral Raise (Machine)",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 206,
    "name": "Lateral Squat",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 207,
    "name": "Leg Extension (Machine)",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 208,
    "name": "Leg Press (Machine)",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 209,
    "name": "Leg Press Horizontal (Machine)",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 210,
    "name": "Leg Raise Parallel Bars",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 211,
    "name": "Low Cable Fly Crossovers",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 212,
    "name": "Low Row (Suspension)",
    "muscle": "Upper Back",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 213,
    "name": "Lunge",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 214,
    "name": "Lunge (Barbell)",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 215,
    "name": "Lunge (Dumbbell)",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 216,
    "name": "Lying Knee Raise",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 217,
    "name": "Lying Leg Curl (Machine)",
    "muscle": "Hamstrings",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 218,
    "name": "Lying Leg Raise",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 219,
    "name": "Lying Neck Curls",
    "muscle": "Neck",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 220,
    "name": "Lying Neck Curls (Weighted)",
    "muscle": "Neck",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 221,
    "name": "Lying Neck Extension",
    "muscle": "Neck",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 222,
    "name": "Lying Neck Extension (Weighted)",
    "muscle": "Neck",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 223,
    "name": "Meadows Rows (Barbell)",
    "muscle": "Upper Back",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 224,
    "name": "Mountain Climber",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 225,
    "name": "Muscle Up",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 226,
    "name": "Negative Pull Up",
    "muscle": "Lats",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 227,
    "name": "Nordic Hamstrings Curls",
    "muscle": "Hamstrings",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 228,
    "name": "Oblique Crunch",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 229,
    "name": "One Arm Push Up",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 230,
    "name": "Overhead Curl (Cable)",
    "muscle": "Biceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 231,
    "name": "Overhead Dumbbell Lunge",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 232,
    "name": "Overhead Plate Raise",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 233,
    "name": "Overhead Press (Barbell)",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 234,
    "name": "Overhead Press (Dumbbell)",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 235,
    "name": "Overhead Press (Smith Machine)",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 236,
    "name": "Overhead Squat",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 237,
    "name": "Overhead Triceps Extension (Cable)",
    "muscle": "Triceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 238,
    "name": "Partial Glute Bridge (Barbell)",
    "muscle": "Glutes",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 239,
    "name": "Pause Squat (Barbell)",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 240,
    "name": "Pendlay Row (Barbell)",
    "muscle": "Upper Back",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 241,
    "name": "Pendulum Squat (Machine)",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 242,
    "name": "Pike Pushup",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 243,
    "name": "Pilates",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 244,
    "name": "Pinwheel Curl (Dumbbell)",
    "muscle": "Biceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 245,
    "name": "Pistol Squat",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 246,
    "name": "Plank",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 247,
    "name": "Plank Pushup",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 248,
    "name": "Plate Curl",
    "muscle": "Biceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 249,
    "name": "Plate Front Raise",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 250,
    "name": "Plate Press",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 251,
    "name": "Plate Squeeze (Svend Press)",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 252,
    "name": "Power Clean",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 253,
    "name": "Power Snatch",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 254,
    "name": "Preacher Curl (Barbell)",
    "muscle": "Biceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 255,
    "name": "Preacher Curl (Dumbbell)",
    "muscle": "Biceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 256,
    "name": "Preacher Curl (Machine)",
    "muscle": "Biceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 257,
    "name": "Press Under",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 258,
    "name": "Pull Up",
    "muscle": "Lats",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 259,
    "name": "Pull Up (Assisted)",
    "muscle": "Lats",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 260,
    "name": "Pull Up (Band)",
    "muscle": "Lats",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 261,
    "name": "Pull Up (Weighted)",
    "muscle": "Lats",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 262,
    "name": "Pullover (Dumbbell)",
    "muscle": "Lats",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 263,
    "name": "Pullover (Machine)",
    "muscle": "Lats",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 264,
    "name": "Push Press",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 265,
    "name": "Push Up",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 266,
    "name": "Push Up (Weighted)",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 267,
    "name": "Push Up - Close Grip",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 268,
    "name": "Rack Pull",
    "muscle": "Upper Back",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 269,
    "name": "Rear Delt Reverse Fly (Cable)",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 270,
    "name": "Rear Delt Reverse Fly (Dumbbell)",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 271,
    "name": "Rear Delt Reverse Fly (Machine)",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 272,
    "name": "Rear Kick (Machine)",
    "muscle": "Glutes",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 273,
    "name": "Renegade Row (Dumbbell)",
    "muscle": "Upper Back",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 274,
    "name": "Reverse Crunch",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 275,
    "name": "Reverse Curl (Barbell)",
    "muscle": "Biceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 276,
    "name": "Reverse Curl (Cable)",
    "muscle": "Biceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 277,
    "name": "Reverse Curl (Dumbbell)",
    "muscle": "Biceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 278,
    "name": "Reverse Fly Single Arm (Cable)",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 279,
    "name": "Reverse Grip Concentration Curl",
    "muscle": "Biceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 280,
    "name": "Reverse Grip Lat Pulldown (Cable)",
    "muscle": "Lats",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 281,
    "name": "Reverse Hyperextension",
    "muscle": "Glutes",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 282,
    "name": "Reverse Lunge",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 283,
    "name": "Reverse Lunge (Barbell)",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 284,
    "name": "Reverse Lunge (Dumbbell)",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 285,
    "name": "Reverse Plank",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 286,
    "name": "Ring Dips",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 287,
    "name": "Ring Pull Up",
    "muscle": "Lats",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 288,
    "name": "Ring Push Up",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 289,
    "name": "Romanian Deadlift (Barbell)",
    "muscle": "Hamstrings",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 290,
    "name": "Romanian Deadlift (Dumbbell)",
    "muscle": "Hamstrings",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 291,
    "name": "Rope Cable Curl",
    "muscle": "Biceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 292,
    "name": "Rope Straight Arm Pulldown",
    "muscle": "Lats",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 293,
    "name": "Rowing Machine",
    "muscle": "Cardio",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 294,
    "name": "Running",
    "muscle": "Cardio",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 295,
    "name": "Russian Twist (Bodyweight)",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 296,
    "name": "Russian Twist (Weighted)",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 297,
    "name": "Scapular Pull Ups",
    "muscle": "Upper Back",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 298,
    "name": "Seated Cable Row - Bar Grip",
    "muscle": "Upper Back",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 299,
    "name": "Seated Cable Row - Bar Wide Grip",
    "muscle": "Upper Back",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 300,
    "name": "Seated Cable Row - V Grip (Cable)",
    "muscle": "Upper Back",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 301,
    "name": "Seated Calf Raise",
    "muscle": "Calves",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 302,
    "name": "Seated Chest Flys (Cable)",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 303,
    "name": "Seated Dip Machine",
    "muscle": "Triceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 304,
    "name": "Seated Incline Curl (Dumbbell)",
    "muscle": "Biceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 305,
    "name": "Seated Lateral Raise (Dumbbell)",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 306,
    "name": "Seated Leg Curl (Machine)",
    "muscle": "Hamstrings",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 307,
    "name": "Seated Overhead Press (Barbell)",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 308,
    "name": "Seated Overhead Press (Dumbbell)",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 309,
    "name": "Seated Palms Up Wrist Curl",
    "muscle": "Forearms",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 310,
    "name": "Seated Row (Machine)",
    "muscle": "Upper Back",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 311,
    "name": "Seated Shoulder Press (Machine)",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 312,
    "name": "Seated Triceps Press",
    "muscle": "Triceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 313,
    "name": "Seated Wrist Extension (Barbell)",
    "muscle": "Forearms",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 314,
    "name": "Shoulder Press (Dumbbell)",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 315,
    "name": "Shoulder Press (Machine Plates)",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 316,
    "name": "Shoulder Taps",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 317,
    "name": "Shrug (Barbell)",
    "muscle": "Traps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 318,
    "name": "Shrug (Cable)",
    "muscle": "Traps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 319,
    "name": "Shrug (Dumbbell)",
    "muscle": "Traps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 320,
    "name": "Shrug (Machine)",
    "muscle": "Traps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 321,
    "name": "Shrug (Smith Machine)",
    "muscle": "Traps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 322,
    "name": "Side Bend",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 323,
    "name": "Side Bend (Dumbbell)",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 324,
    "name": "Side Plank",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 325,
    "name": "Single Arm Cable Crossover",
    "muscle": "Chest",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 326,
    "name": "Single Arm Cable Row",
    "muscle": "Upper Back",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 327,
    "name": "Single Arm Curl (Cable)",
    "muscle": "Biceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 328,
    "name": "Single Arm Landmine Press (Barbell)",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 329,
    "name": "Single Arm Lat Pulldown",
    "muscle": "Lats",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 330,
    "name": "Single Arm Lateral Raise (Cable)",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 331,
    "name": "Single Arm Tricep Extension (Dumbbell)",
    "muscle": "Triceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 332,
    "name": "Single Arm Triceps Pushdown (Cable)",
    "muscle": "Triceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 333,
    "name": "Single Leg Extensions",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 334,
    "name": "Single Leg Glute Bridge",
    "muscle": "Glutes",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 335,
    "name": "Single Leg Hip Thrust",
    "muscle": "Glutes",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 336,
    "name": "Single Leg Hip Thrust (Dumbbell)",
    "muscle": "Glutes",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 337,
    "name": "Single Leg Press (Machine)",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 338,
    "name": "Single Leg Romanian Deadlift (Barbell)",
    "muscle": "Hamstrings",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 339,
    "name": "Single Leg Romanian Deadlift (Dumbbell)",
    "muscle": "Hamstrings",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 340,
    "name": "Single Leg Standing Calf Raise",
    "muscle": "Calves",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 341,
    "name": "Single Leg Standing Calf Raise (Barbell)",
    "muscle": "Calves",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 342,
    "name": "Single Leg Standing Calf Raise (Dumbbell)",
    "muscle": "Calves",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 343,
    "name": "Single Leg Standing Calf Raise (Machine)",
    "muscle": "Calves",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 344,
    "name": "Sissy Squat (Weighted)",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 345,
    "name": "Sit Up",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 346,
    "name": "Sit Up (Weighted)",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 347,
    "name": "Skating",
    "muscle": "Cardio",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 348,
    "name": "Skiing",
    "muscle": "Cardio",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 349,
    "name": "Skullcrusher (Barbell)",
    "muscle": "Triceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 350,
    "name": "Skullcrusher (Dumbbell)",
    "muscle": "Triceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 351,
    "name": "Sled Push",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 352,
    "name": "Snatch",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 353,
    "name": "Snowboarding",
    "muscle": "Cardio",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 354,
    "name": "Spider Curl (Barbell)",
    "muscle": "Biceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 355,
    "name": "Spider Curl (Dumbbell)",
    "muscle": "Biceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 356,
    "name": "Spiderman",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 357,
    "name": "Spinning",
    "muscle": "Cardio",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 358,
    "name": "Split Jerk",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 359,
    "name": "Split Squat (Dumbbell)",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 360,
    "name": "Sprints",
    "muscle": "Cardio",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 361,
    "name": "Squat (Band)",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 362,
    "name": "Squat (Barbell)",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 363,
    "name": "Squat (Bodyweight)",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 364,
    "name": "Squat (Dumbbell)",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 365,
    "name": "Squat (Machine)",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 366,
    "name": "Squat (Smith Machine)",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 367,
    "name": "Squat (Suspension)",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 368,
    "name": "Squat Row",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 369,
    "name": "Stair Machine (Floors)",
    "muscle": "Cardio",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 370,
    "name": "Stair Machine (Steps)",
    "muscle": "Cardio",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 371,
    "name": "Standing Cable Glute Kickbacks",
    "muscle": "Glutes",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 372,
    "name": "Standing Calf Raise",
    "muscle": "Calves",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 373,
    "name": "Standing Calf Raise (Barbell)",
    "muscle": "Calves",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 374,
    "name": "Standing Calf Raise (Dumbbell)",
    "muscle": "Calves",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 375,
    "name": "Standing Calf Raise (Machine)",
    "muscle": "Calves",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 376,
    "name": "Standing Calf Raise (Smith)",
    "muscle": "Calves",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 377,
    "name": "Standing Leg Curls",
    "muscle": "Hamstrings",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 378,
    "name": "Standing Military Press (Barbell)",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 379,
    "name": "Step Up",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 380,
    "name": "Sternum Pull up (Gironda)",
    "muscle": "Lats",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 381,
    "name": "Straight Arm Lat Pulldown (Cable)",
    "muscle": "Lats",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 382,
    "name": "Straight Leg Deadlift",
    "muscle": "Hamstrings",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 383,
    "name": "Stretching",
    "muscle": "Other",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 384,
    "name": "Sumo Deadlift",
    "muscle": "Glutes",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 385,
    "name": "Sumo Squat",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 386,
    "name": "Sumo Squat (Barbell)",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 387,
    "name": "Sumo Squat (Dumbbell)",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 388,
    "name": "Sumo Squat (Kettlebell)",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 389,
    "name": "Superman",
    "muscle": "Lower Back",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 390,
    "name": "Swimming",
    "muscle": "Cardio",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 391,
    "name": "T Bar Row",
    "muscle": "Upper Back",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 392,
    "name": "Thruster (Barbell)",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 393,
    "name": "Thruster (Kettlebell)",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 394,
    "name": "Toe Touch",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 395,
    "name": "Toes to Bar",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 396,
    "name": "Torso Rotation",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 397,
    "name": "Treadmill",
    "muscle": "Cardio",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 398,
    "name": "Triceps Dip",
    "muscle": "Triceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 399,
    "name": "Triceps Dip (Assisted)",
    "muscle": "Triceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 400,
    "name": "Triceps Dip (Weighted)",
    "muscle": "Triceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 401,
    "name": "Triceps Extension (Barbell)",
    "muscle": "Triceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 402,
    "name": "Triceps Extension (Cable)",
    "muscle": "Triceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 403,
    "name": "Triceps Extension (Dumbbell)",
    "muscle": "Triceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 404,
    "name": "Triceps Extension (Machine)",
    "muscle": "Triceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 405,
    "name": "Triceps Extension (Suspension)",
    "muscle": "Triceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 406,
    "name": "Triceps Kickback (Cable)",
    "muscle": "Triceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 407,
    "name": "Triceps Kickback (Dumbbell)",
    "muscle": "Triceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 408,
    "name": "Triceps Pressdown",
    "muscle": "Triceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 409,
    "name": "Triceps Pushdown",
    "muscle": "Triceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 410,
    "name": "Triceps Rope Pushdown",
    "muscle": "Triceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 411,
    "name": "Upright Row (Barbell)",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 412,
    "name": "Upright Row (Cable)",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 413,
    "name": "Upright Row (Dumbbell)",
    "muscle": "Shoulders",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 414,
    "name": "V Up",
    "muscle": "Abdominals",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 415,
    "name": "Vertical Traction (Machine)",
    "muscle": "Lats",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 416,
    "name": "Waiter Curl (Dumbbell)",
    "muscle": "Biceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 417,
    "name": "Walking",
    "muscle": "Cardio",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 418,
    "name": "Walking Lunge",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 419,
    "name": "Walking Lunge (Dumbbell)",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 420,
    "name": "Wall Ball",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 421,
    "name": "Wall Sit",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 422,
    "name": "Warm Up",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 423,
    "name": "Wide Pull Up",
    "muscle": "Lats",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 424,
    "name": "Wide-Elbow Triceps Press (Dumbbell)",
    "muscle": "Triceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 425,
    "name": "Wrist Roller",
    "muscle": "Forearms",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 426,
    "name": "Yoga",
    "muscle": "Full Body",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 427,
    "name": "Zercher Squat",
    "muscle": "Quadriceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  },
  {
    "id": 428,
    "name": "Zottman Curl (Dumbbell)",
    "muscle": "Biceps",
    "equipment": "Bodyweight",
    "imagePath": null,
    "hasImage": false,
    "isRecent": false
  }
].map(categorizeExercise); // Apply categorization function to all exercises

export const muscleOptions = [
  "All Muscles",
  "Abdominals",
  "Abductors",
  "Adductors",
  "Biceps",
  "Calves",
  "Cardio",
  "Chest",
  "Forearms",
  "Full Body",
  "Glutes",
  "Hamstrings",
  "Lats",
  "Lower Back",
  "Neck",
  "Other",
  "Quadriceps",
  "Shoulders",
  "Traps",
  "Triceps",
  "Upper Back"
];

export const equipmentOptions = [
  "All Equipment",
  "Bodyweight"
];
