// Helper to load workout images
// Since React Native requires static requires, we need to create a mapping
// For now, we'll return null and handle it in the component using a different approach

// This is a placeholder - in a real implementation, you would need to either:
// 1. Move images to assets/workouts and create a static require map
// 2. Use a dynamic image loader service
// 3. Use expo-asset or similar

export const getWorkoutImageSource = (imageFilename) => {
  if (!imageFilename) return null;
  
  // For now, return null - we'll handle this differently in the component
  // by using the imageFilename to construct a path
  return null;
};

// Alternative: Return the filename so the component can handle it
export const getWorkoutImageFilename = (imageFilename) => {
  return imageFilename || null;
};


