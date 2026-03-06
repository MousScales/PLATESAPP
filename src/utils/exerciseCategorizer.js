// Comprehensive exercise categorization function
// This function uses exercise name patterns to determine the correct muscle group

export const getCorrectMuscleGroup = (exerciseName) => {
  const name = exerciseName.toLowerCase();
  
  // Comprehensive muscle group mapping based on exercise name patterns
  const muscleMappings = {
    // CHEST exercises
    'Chest': [
      'bench press', 'chest press', 'chest fly', 'pec deck', 'pec fly', 'push-up', 'pushup', 
      'dumbbell fly', 'cable fly', 'incline press', 'decline press', 'floor press', 
      'hex press', 'squeeze press', 'around the world', 'dips', 'chest dip', 'pec',
      'iso-lateral chest', 'chest supported', 'wide grip press', 'narrow grip press',
      'guillotine press', 'spoto press', 'pin press', 'board press', 'pause bench',
      'reverse grip bench', 'feet up bench', 'close grip bench', 'wide grip bench'
    ],
    
    // SHOULDERS exercises
    'Shoulders': [
      'shoulder press', 'overhead press', 'ohp', 'arnold press', 'lateral raise', 
      'front raise', 'rear delt', 'rear deltoid', 'deltoid', 'shoulder', 'delts',
      'upright row', 'face pull', 'band pullapart', 'pullapart', 'scarecrow',
      'pike push', 'handstand push', 'military press', 'bradford press', 'behind neck press',
      'landmine press', 'single arm press', 'seated press', 'standing press',
      'cable lateral', 'dumbbell lateral', 'reverse fly', 'rear fly', 'y raise', 'w raise',
      'cuban press', 'bent over lateral', 'prone lateral', 'wall handstand'
    ],
    
    // BICEPS exercises
    'Biceps': [
      'bicep curl', 'biceps curl', 'curl', 'hammer curl', 'concentration curl',
      'preacher curl', 'spider curl', 'drag curl', '21s', 'zottman curl',
      'cross body curl', 'incline curl', 'cable curl', 'barbell curl', 'dumbbell curl',
      'ez bar curl', 'reverse curl', 'overhead curl', 'behind back curl', 'kettlebell curl'
    ],
    
    // TRICEPS exercises
    'Triceps': [
      'tricep', 'triceps', 'extension', 'overhead extension', 'skull crusher', 'lying extension',
      'cable extension', 'rope extension', 'dip', 'close grip press', 'jm press',
      'french press', 'kickback', 'overhead tricep', 'diamond push', 'tricep pushdown',
      'single arm extension', 'bench dip', 'chair dip', 'weighted dip', 'ring dip'
    ],
    
    // BACK exercises (Upper Back / Lats)
    'Lats': [
      'lat pulldown', 'pull-up', 'pullup', 'chin-up', 'chinups', 'lat pull', 'wide grip pull',
      'close grip pull', 'reverse grip pull', 'assisted pull', 'weighted pull',
      'one arm pull', 'commando pull', 'archer pull', 'l-sit pull', 'muscle up'
    ],
    
    'Upper Back': [
      'row', 'bent over row', 'seated row', 'cable row', 't-bar row', 'meadows row',
      'landmine row', 'chest supported row', 'incline row', 'inverted row', 'gorilla row',
      'yates row', 'pendlay row', 'kroc row', 'one arm row', 'dumbbell row', 'barbell row',
      'reverse fly', 'rear delt fly', 'face pull', 'high row', 'low row', 'iso-lateral row',
      'wide grip row', 'narrow grip row', 'underhand row', 'overhand row'
    ],
    
    'Lower Back': [
      'back extension', 'hyperextension', 'good morning', 'reverse hyper', 'stiff leg deadlift',
      'romanian deadlift', 'rdl', 'superman', 'reverse plank', 'back raise', 'hip raise'
    ],
    
    // LEGS exercises
    'Quadriceps': [
      'squat', 'leg press', 'hack squat', 'front squat', 'back squat', 'overhead squat',
      'goblet squat', 'bulgarian split', 'lunge', 'split squat', 'pistol squat',
      'jump squat', 'box squat', 'pause squat', 'belt squat', 'sissy squat', 'wall sit',
      'leg extension', 'quad extension', 'step up', 'walking lunge', 'reverse lunge',
      'lateral lunge', 'curtsy lunge', 'jumping lunge', 'thruster', 'landmine squat'
    ],
    
    'Hamstrings': [
      'hamstring', 'leg curl', 'lying curl', 'seated curl', 'standing curl', 'nordic curl',
      'romanian deadlift', 'rdl', 'stiff leg deadlift', 'good morning', 'hip hinge',
      'single leg deadlift', 'swiss ball curl', 'glute ham raise', 'ghr'
    ],
    
    'Glutes': [
      'glute', 'hip thrust', 'bridge', 'hip raise', 'glute bridge', 'single leg bridge',
      'weighted bridge', 'frog pump', 'clamshell', 'fire hydrant', 'donkey kick',
      'hip abduction', 'hip adduction', 'cable kickback', 'glute kickback', 'bulgarian split',
      'reverse lunge', 'curtsy lunge', 'sumo squat', 'wide squat', 'goblet squat'
    ],
    
    'Calves': [
      'calf', 'calves', 'calf raise', 'standing raise', 'seated raise', 'donkey raise',
      'single leg raise', 'weighted raise', 'calf press', 'toe raise', 'heel raise'
    ],
    
    // ABS exercises
    'Abdominals': [
      'ab', 'abs', 'abdominal', 'crunch', 'sit-up', 'situp', 'plank', 'side plank',
      'russian twist', 'bicycle crunch', 'leg raise', 'hanging raise', 'knee raise',
      'toe touch', 'v-up', 'hollow hold', 'dead bug', 'bird dog', 'mountain climber',
      'flutter kick', 'scissor', 'reverse crunch', 'cable crunch', 'ab wheel',
      'dragon flag', 'l-sit', 'windshield wiper', 'pike', 'jackknife', 'spiderman',
      'oblique', 'side crunch', 'woodchopper', 'pallof press', 'cable core'
    ],
    
    // FOREARMS exercises
    'Forearms': [
      'forearm', 'wrist', 'wrist curl', 'reverse curl', 'farmer walk', 'farmer carry',
      'wrist roller', 'grip', 'pinch', 'plate pinch', 'towel pull', 'wrist extension',
      'reverse wrist', 'behind back curl', 'hammer curl' // hammer curl is biceps but also works forearms
    ],
    
    // TRAPS exercises
    'Traps': [
      'shrug', 'trap', 'upright row', 'high pull', 'clean', 'snatch', 'power clean',
      'hang clean', 'trap bar', 'farmer walk', 'yoke walk'
    ],
    
    // NECK exercises
    'Neck': [
      'neck', 'neck curl', 'neck extension', 'neck flexion', 'lateral neck'
    ],
    
    // FULL BODY exercises
    'Full Body': [
      'clean', 'snatch', 'jerk', 'thruster', 'burpee', 'ball slam', 'wall ball',
      'kettlebell swing', 'kb swing', 'turkish get-up', 'tgu', 'man makers',
      'devil press', 'devil\'s press', 'complex', 'circuit', 'metcon', 'amrap',
      'emom', 'chipper', 'full body', 'total body'
    ],
    
    // CARDIO exercises
    'Cardio': [
      'run', 'running', 'jog', 'sprint', 'bike', 'cycling', 'elliptical', 'treadmill',
      'rower', 'rowing', 'assault bike', 'air bike', 'battle rope', 'jump rope',
      'skipping', 'hiit', 'cardio', 'aerobic', 'endurance', 'stair', 'climber',
      'step mill', 'arc trainer', 'cross trainer'
    ],
    
    // ABDUCTORS / ADDUCTORS
    'Abductors': [
      'abduction', 'hip abduction', 'side leg raise', 'clamshell', 'fire hydrant',
      'lateral leg raise', 'standing abduction'
    ],
    
    'Adductors': [
      'adduction', 'hip adduction', 'cable adduction', 'sumo squat', 'wide squat',
      'cossack squat', 'side lunge'
    ]
  };
  
  // Check each muscle group mapping
  for (const [muscleGroup, patterns] of Object.entries(muscleMappings)) {
    for (const pattern of patterns) {
      if (name.includes(pattern)) {
        // Special handling for ambiguous cases
        if (muscleGroup === 'Chest' && (name.includes('close grip') || name.includes('narrow grip'))) {
          // Close grip bench press is primarily triceps
          if (name.includes('press') || name.includes('bench')) {
            return 'Triceps';
          }
        }
        
        if (muscleGroup === 'Biceps' && name.includes('wrist')) {
          // Wrist curls are forearms, not biceps
          return 'Forearms';
        }
        
        if (muscleGroup === 'Shoulders' && name.includes('upright row')) {
          // Upright rows are primarily traps
          return 'Traps';
        }
        
        if (muscleGroup === 'Full Body' && (name.includes('deadlift') || name.includes('squat'))) {
          // Deadlifts and squats are compound but have primary muscle groups
          if (name.includes('deadlift')) {
            return name.includes('romanian') || name.includes('rdl') || name.includes('stiff') 
              ? 'Hamstrings' : 'Lower Back';
          }
          if (name.includes('squat')) {
            return 'Quadriceps';
          }
        }
        
        return muscleGroup;
      }
    }
  }
  
  // Default fallback
  return 'Other';
};

// Function to fix all exercises in an array
export const fixExerciseCategories = (exercises) => {
  return exercises.map(exercise => {
    const correctMuscle = getCorrectMuscleGroup(exercise.name);
    return {
      ...exercise,
      muscle: correctMuscle
    };
  });
};
