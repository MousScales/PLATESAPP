/**
 * Test script for meal analyzer integration
 * This script tests the meal analysis service functionality
 */

import MealAnalysisService from './src/services/mealAnalysisService';

// Test data
const testImageUri = 'https://example.com/test-food-image.jpg';

async function testMealAnalyzerIntegration() {
  console.log('🧪 Testing Meal Analyzer Integration');
  console.log('=' * 40);
  
  try {
    // Test 1: API Health Check
    console.log('\n1. Testing API Health Check...');
    const isHealthy = await MealAnalysisService.checkApiHealth();
    console.log(`API Health: ${isHealthy ? '✅ Healthy' : '❌ Unhealthy'}`);
    
    if (!isHealthy) {
      console.log('⚠️  API is not available. Make sure to start the backend server:');
      console.log('   python3 start_meal_analyzer.py');
      return;
    }
    
    // Test 2: Parse Analysis Result
    console.log('\n2. Testing Analysis Result Parsing...');
    const mockAnalysisResult = `{
      "food_name": "Grilled Chicken Salad",
      "calories": 350,
      "protein": 25,
      "carbs": 15,
      "fat": 20,
      "ingredients": ["chicken breast", "lettuce", "tomatoes", "cucumber", "olive oil"],
      "vitamins": "Vitamin A, C, K",
      "health_tips": "High protein, low carb meal"
    }`;
    
    const parsedResult = MealAnalysisService.parseAnalysisResult(mockAnalysisResult);
    console.log('Parsed Result:', JSON.stringify(parsedResult, null, 2));
    
    // Test 3: Extract Ingredients
    console.log('\n3. Testing Ingredients Extraction...');
    const ingredientsText = "Main ingredients: chicken, rice, vegetables, olive oil";
    const extractedIngredients = MealAnalysisService.extractIngredients(ingredientsText);
    console.log('Extracted Ingredients:', extractedIngredients);
    
    console.log('\n✅ All tests completed successfully!');
    console.log('\n📱 To test the full integration:');
    console.log('1. Start the backend: python3 start_meal_analyzer.py');
    console.log('2. Start the React Native app: npm start');
    console.log('3. Open the camera and select "Scan Food" mode');
    console.log('4. Take a photo of food and wait for analysis');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run the test
testMealAnalyzerIntegration();
