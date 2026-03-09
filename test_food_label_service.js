/**
 * Test script for food label service
 * This script tests the food label analysis functionality
 */

import FoodLabelService from './src/services/foodLabelService';

async function testFoodLabelService() {
  console.log('🏷️ Testing Food Label Service');
  console.log('=' * 40);
  
  try {
    // Test 1: Service Health Check
    console.log('\n1. Testing Service Health Check...');
    const isHealthy = await FoodLabelService.checkServiceHealth();
    console.log(`Service Health: ${isHealthy ? '✅ Healthy' : '❌ Unhealthy'}`);
    
    // Test 2: Service Status
    console.log('\n2. Testing Service Status...');
    const status = FoodLabelService.getServiceStatus();
    console.log('Service Status:', JSON.stringify(status, null, 2));
    
    // Test 3: Mock Nutrition Label Analysis
    console.log('\n3. Testing Nutrition Label Analysis...');
    const mockImageUri = 'file://mock-nutrition-label.jpg';
    const analysisResult = await FoodLabelService.analyzeNutritionLabel(mockImageUri);
    console.log('Analysis Result:', JSON.stringify(analysisResult, null, 2));
    
    // Test 4: Text Parsing
    console.log('\n4. Testing Text Parsing...');
    const mockOcrText = `
      Nutrition Facts
      Serving Size: 1 cup (30g)
      Calories: 150
      Protein: 3g
      Carbohydrates: 30g
      Fat: 2g
      Fiber: 4g
      Sugars: 12g
      Sodium: 200mg
      Ingredients: Whole grain oats, Sugar, Salt, Natural flavors
    `;
    
    const parsedData = FoodLabelService.parseNutritionText(mockOcrText);
    console.log('Parsed Data:', JSON.stringify(parsedData, null, 2));
    
    console.log('\n✅ All tests completed successfully!');
    console.log('\n📱 To test the full integration:');
    console.log('1. Open the camera and select "Food label" mode');
    console.log('2. Take a photo of a nutrition label');
    console.log('3. Wait for analysis and review the results');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run the test
testFoodLabelService();
