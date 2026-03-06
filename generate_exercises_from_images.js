// Script to generate exercises from workout images
const fs = require('fs');
const path = require('path');

// Read all image filenames
const workoutsDir = path.join(__dirname, 'workouts');
const imageFiles = fs.readdirSync(workoutsDir)
  .filter(f => f.endsWith('.jpg'))
  .map(f => f.replace('.jpg', ''))
  .sort();

// Muscle group mapping based on filename endings
const muscleMapping = {
  'Back': ['back', 'lat', 'row'],
  'Chest': ['chest', 'press', 'fly', 'pec'],
  'Shoulders': ['shoulder', 'press', 'raise', 'deltoid'],
  'Biceps': ['bicep', 'curl', 'arm'],
  'Triceps': ['tricep', 'extension', 'dip'],
  'Quadriceps': ['quad', 'thigh', 'squat', 'lunge', 'leg'],
  'Hamstrings': ['hamstring', 'legcurl'],
  'Glutes': ['glute', 'hip', 'thrust', 'bridge'],
  'Calves': ['calf', 'calves'],
  'Abdominals': ['waist', 'abs', 'abdominal', 'crunch', 'situp', 'plank', 'core'],
  'Forearms': ['forearm', 'wrist'],
  'Cardio': ['cardio', 'run', 'bike', 'elliptical', 'treadmill', 'rope', 'burpee'],
  'Full Body': ['weightlifts', 'clean', 'snatch', 'jerk', 'thruster'],
  'Lower Back': ['backextension', 'hyperextension'],
  'Neck': ['neck'],
  'Traps': ['shrug']
};

// Equipment mapping based on filename beginnings
const equipmentMapping = {
  'Barbell': ['barbell'],
  'Dumbbell': ['dumbbell'],
  'Cable': ['cable'],
  'Machine': ['lever', 'machine', 'smith'],
  'Kettlebell': ['kettlebell'],
  'Band': ['band'],
  'Suspension': ['suspender', 'suspension', 'ring'],
  'Plate': ['plate', 'weighted'],
  'Bodyweight': ['bodyweight', 'air', 'assisted', 'bench', 'decline', 'incline', 'kneeling', 'lying', 'seated', 'standing', 'hanging', 'jump', 'walking', 'burpee', 'boxing', 'battling', 'rowing', 'farmers', 'handstand', 'scapular', 'pullup', 'chinup', 'pushup', 'pull', 'dip', 'muscleup', 'captains', 'wheel', 'flutter', 'side', 'plank', 'spiderman', 'vup', 'russian', 'toe', 'hollow', 'deadbug', 'bicycle', 'oblique', 'reverse', 'dragon', 'jackknife', 'situp', 'crunches', 'bycicle', 'landmine', 'medicineball', 'power', 'sled', 'downward', 'assault']
};

// Function to infer muscle group from filename
function inferMuscleGroup(filename) {
  const lower = filename.toLowerCase();
  
  // Check for explicit muscle mentions first
  for (const [muscle, keywords] of Object.entries(muscleMapping)) {
    if (keywords.some(keyword => lower.includes(keyword))) {
      // Special handling for ambiguous cases
      if (muscle === 'Back' && (lower.includes('row') || lower.includes('lat') || lower.includes('pulldown'))) {
        return 'Upper Back';
      }
      if (muscle === 'Quadriceps' && lower.includes('squat')) {
        return 'Quadriceps';
      }
      if (muscle === 'Abdominals' && (lower.includes('waist') || lower.includes('crunch') || lower.includes('plank'))) {
        return 'Abdominals';
      }
      return muscle;
    }
  }
  
  return 'Other';
}

// Function to infer equipment from filename
function inferEquipment(filename) {
  const lower = filename.toLowerCase();
  
  // Check equipment patterns
  for (const [equipment, keywords] of Object.entries(equipmentMapping)) {
    if (keywords.some(keyword => lower.startsWith(keyword) || lower.includes(keyword))) {
      if (equipment !== 'Bodyweight') return equipment;
    }
  }
  
  return 'Bodyweight';
}

// Function to convert filename to exercise name
function filenameToExerciseName(filename) {
  // Remove common prefixes
  let name = filename
    .replace(/^Barbell/, '')
    .replace(/^Dumbbell/, '')
    .replace(/^Cable/, '')
    .replace(/^Kettlebell/, '')
    .replace(/^Band/, '')
    .replace(/^Smith/, '')
    .replace(/^Lever/, '')
    .replace(/^Suspender/, '')
    .replace(/^Weighted/, '')
    .replace(/^Assisted/, '')
    .replace(/^Bodyweight/, '');
  
  // Remove muscle group suffixes (common patterns)
  const muscleSuffixes = [
    'Back', 'Chest', 'Shoulders', 'Shoulder', 'Sho', 'UpperArms', 'Upperarms', 
    'Forearm', 'Forearms', 'Thighs', 'Hips', 'Hip', 'Calves', 'Calf', 
    'Waist', 'Cardio', 'Plyometrics', 'Weightlifts', 'Weightlifting', 'BackThighs'
  ];
  
  for (const suffix of muscleSuffixes) {
    if (name.endsWith(suffix)) {
      name = name.slice(0, -suffix.length);
    }
  }
  
  // Add spaces before capital letters (basic camelCase conversion)
  name = name.replace(/([a-z])([A-Z])/g, '$1 $2');
  
  // Clean up numbers and special cases
  name = name
    .replace(/^(\d+)/, '') // Remove leading numbers
    .replace(/(\d+)([A-Z])/g, '$1 $2') // Add space after numbers
    .trim();
  
  // Capitalize first letter of each word
  name = name.split(' ').map(word => {
    if (word.length === 0) return '';
    return word[0].toUpperCase() + word.slice(1).toLowerCase();
  }).join(' ');
  
  // Handle special cases
  if (!name || name.length < 2) {
    // Fallback: use original filename with basic formatting
    name = filename
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .split(' ')
      .map(w => w[0].toUpperCase() + w.slice(1).toLowerCase())
      .join(' ');
  }
  
  return name || filename;
}

// Generate exercises
const exercises = imageFiles.map((filename, index) => {
  const muscle = inferMuscleGroup(filename);
  const equipment = inferEquipment(filename);
  const name = filenameToExerciseName(filename);
  
  return {
    id: `img_${index}_${filename}`,
    name: name,
    muscle: muscle,
    equipment: equipment,
    imageFilename: filename + '.jpg'
  };
});

// Output as JavaScript module
const jsOutput = `// Auto-generated exercises from workout images
// Generated from ${imageFiles.length} images in workouts folder

export const imageBasedExercises = ${JSON.stringify(exercises, null, 2)};

// Export as allExercises format compatible with exerciseData.js
export const allExercisesFromImages = imageBasedExercises.map((ex, index) => ({
  id: ex.id,
  name: ex.name,
  muscle: ex.muscle,
  equipment: ex.equipment,
  imageFilename: ex.imageFilename
}));
`;

fs.writeFileSync(path.join(__dirname, 'src/data/exercisesFromImages.js'), jsOutput);

console.log(`Generated ${exercises.length} exercises from images`);
console.log(`Saved to src/data/exercisesFromImages.js`);

// Also create a summary
const summary = {
  totalExercises: exercises.length,
  byMuscle: {},
  byEquipment: {}
};

exercises.forEach(ex => {
  summary.byMuscle[ex.muscle] = (summary.byMuscle[ex.muscle] || 0) + 1;
  summary.byEquipment[ex.equipment] = (summary.byEquipment[ex.equipment] || 0) + 1;
});

console.log('\nSummary:');
console.log(JSON.stringify(summary, null, 2));


