// Helper function to get workout image source based on exercise name
// Maps exercise names to workout image filenames

// Since React Native doesn't support dynamic requires, we'll use a mapping function
// that converts exercise names to image filenames and returns null if no image exists
export const getWorkoutImageSource = (exerciseName, imageFilename) => {
  if (!imageFilename) return null;
  
  // Return the image filename - the ExerciseSelectorScreen will handle the require
  return imageFilename;
};

// Helper to normalize exercise name to match image filename format
// Image filenames are in format: EquipmentExerciseNameMuscle.jpg (no spaces, no hyphens, no parentheses content)
export const normalizeExerciseNameForImage = (exerciseName) => {
  if (!exerciseName) return null;
  
  // Remove all spaces, hyphens, and parentheses content
  let normalized = exerciseName
    .replace(/\s+/g, '') // Remove spaces
    .replace(/-/g, '') // Remove hyphens
    .replace(/\([^)]*\)/g, '') // Remove parentheses and content
    .trim();
  
  return normalized;
};

// Helper to find matching image filename from exercise name
export const findMatchingImageFilename = (exerciseName, availableImages) => {
  if (!exerciseName || !availableImages || availableImages.length === 0) return null;
  
  const normalized = normalizeExerciseNameForImage(exerciseName).toLowerCase();
  
  // Try exact match first
  let match = availableImages.find(img => 
    normalizeExerciseNameForImage(img).toLowerCase() === normalized
  );
  
  if (match) return match;
  
  // Try partial match - check if normalized exercise name contains image name parts
  // This handles cases where equipment is specified differently
  const exerciseWords = normalized.split(/(?=[A-Z])/).filter(w => w.length > 2);
  
  match = availableImages.find(img => {
    const imgNormalized = normalizeExerciseNameForImage(img).toLowerCase();
    // Check if key words from exercise name appear in image name
    return exerciseWords.some(word => imgNormalized.includes(word)) ||
           imgNormalized.split(/(?=[A-Z])/).some(imgWord => normalized.includes(imgWord));
  });
  
  return match;
};


