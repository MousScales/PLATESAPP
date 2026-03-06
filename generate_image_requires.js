// Script to generate require map for workout images
const fs = require('fs');
const path = require('path');

// Read all image filenames
const workoutsDir = path.join(__dirname, 'workouts');
const imageFiles = fs.readdirSync(workoutsDir)
  .filter(f => f.endsWith('.jpg'))
  .sort();

// Generate the require map
const requireMap = {};
const requireStatements = [];

imageFiles.forEach((filename) => {
  const key = filename.replace('.jpg', '');
  // Create a require statement for each image
  // Note: In React Native, we need to use require() with the actual path
  // Since images are in workouts/, we'll reference them relative to that
  // Use assets/workouts path for Expo/React Native
  // From src/utils/workoutImageMap.js, go up 2 levels to root, then into assets/workouts
  requireMap[key] = `require('../../assets/workouts/${filename}')`;
  requireStatements.push(`  '${key}': require('../../assets/workouts/${filename}'),`);
});

// Generate the module
const jsOutput = `// Auto-generated require map for workout images
// Generated from ${imageFiles.length} images in workouts folder
// This allows dynamic image loading based on imageFilename

export const workoutImageMap = {
${requireStatements.join('\n')}
};

// Helper function to get image source from filename
export const getWorkoutImageSource = (imageFilename) => {
  if (!imageFilename) return null;
  
  const key = imageFilename.replace('.jpg', '');
  return workoutImageMap[key] || null;
};
`;

fs.writeFileSync(path.join(__dirname, 'src/utils/workoutImageMap.js'), jsOutput);

console.log(`Generated require map for ${imageFiles.length} images`);
console.log(`Saved to src/utils/workoutImageMap.js`);

