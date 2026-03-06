/**
 * Meal Analysis Service
 * Handles image analysis using the meal analyzer API
 */

const API_BASE_URL = 'http://localhost:5001';

class MealAnalysisService {
  /**
   * Analyze a meal image and return nutrition data
   * @param {string} imageUri - URI of the image to analyze
   * @returns {Promise<Object>} Analysis results with nutrition data
   */
  static async analyzeMealImage(imageUri) {
    try {
      console.log('🍽️ Starting meal analysis for:', imageUri);
      
      // Convert image URI to blob for upload
      const response = await fetch(imageUri);
      const blob = await response.blob();
      
      // Create FormData for file upload
      const formData = new FormData();
      formData.append('file', blob, 'meal_image.jpg');
      
      // Generate temporary file path
      const tempPath = `/tmp/meal_${Date.now()}.jpg`;
      formData.append('path', tempPath);
      
      // Save file temporarily
      console.log('💾 Saving file temporarily...');
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
      
      const saveResponse = await fetch(`${API_BASE_URL}/save-temp`, {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      
      if (!saveResponse.ok) {
        const errorData = await saveResponse.json();
        throw new Error(errorData.error || 'Failed to save file');
      }
      
      const saveData = await saveResponse.json();
      const savedPath = saveData.path;
      
      // Run analysis
      console.log('🔍 Running analysis...');
      const analysisController = new AbortController();
      const analysisTimeoutId = setTimeout(() => analysisController.abort(), 60000); // 60 second timeout for analysis
      
      const analysisResponse = await fetch(`${API_BASE_URL}/run-analysis`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ imagePath: savedPath }),
        signal: analysisController.signal,
      });
      
      clearTimeout(analysisTimeoutId);
      
      if (!analysisResponse.ok) {
        const errorData = await analysisResponse.json();
        throw new Error(errorData.error || 'Analysis failed');
      }
      
      const analysisData = await analysisResponse.json();
      
      // Clean up temporary file
      try {
        await fetch(`${API_BASE_URL}/cleanup`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ path: savedPath }),
        });
      } catch (cleanupError) {
        console.warn('Failed to cleanup temp file:', cleanupError);
      }
      
      // Parse the analysis result
      const parsedResult = this.parseAnalysisResult(analysisData.analysis);
      
      console.log('✅ Analysis completed successfully');
      return parsedResult;
      
    } catch (error) {
      console.error('❌ Meal analysis failed:', error);
      throw new Error(`Meal analysis failed: ${error.message}`);
    }
  }
  
  /**
   * Parse the analysis result from OpenAI
   * @param {string} analysisText - Raw analysis text from OpenAI
   * @returns {Object} Parsed nutrition data
   */
  static parseAnalysisResult(analysisText) {
    try {
      // Try to parse as JSON first
      if (analysisText.trim().startsWith('{')) {
        return JSON.parse(analysisText);
      }
      
      // If not JSON, try to extract data using regex patterns
      const result = {
        food_name: this.extractValue(analysisText, /food[_\s]*name[:\s]*["']?([^"',\n]+)["']?/i),
        calories: this.extractNumber(analysisText, /calories?[:\s]*(\d+)/i),
        protein: this.extractNumber(analysisText, /protein[:\s]*(\d+(?:\.\d+)?)/i),
        carbs: this.extractNumber(analysisText, /carb(?:ohydrates?)?[:\s]*(\d+(?:\.\d+)?)/i),
        fat: this.extractNumber(analysisText, /fat[:\s]*(\d+(?:\.\d+)?)/i),
        ingredients: this.extractIngredients(analysisText),
        vitamins: this.extractValue(analysisText, /vitamins?[:\s]*([^,\n]+)/i),
        health_tips: this.extractValue(analysisText, /health[_\s]*tips?[:\s]*([^,\n]+)/i),
        raw_analysis: analysisText
      };
      
      // Set defaults if values are missing
      if (!result.food_name) {
        result.food_name = 'Analyzed Meal';
      }
      if (!result.calories) result.calories = 0;
      if (!result.protein) result.protein = 0;
      if (!result.carbs) result.carbs = 0;
      if (!result.fat) result.fat = 0;
      if (!result.ingredients) result.ingredients = [];
      
      return result;
      
    } catch (error) {
      console.error('Error parsing analysis result:', error);
      
      // Return a fallback result
      return {
        food_name: 'Analyzed Meal',
        calories: 0,
        protein: 0,
        carbs: 0,
        fat: 0,
        ingredients: [],
        vitamins: '',
        health_tips: '',
        raw_analysis: analysisText
      };
    }
  }
  
  /**
   * Extract a string value using regex
   */
  static extractValue(text, regex) {
    const match = text.match(regex);
    return match ? match[1].trim() : null;
  }
  
  /**
   * Extract a number value using regex
   */
  static extractNumber(text, regex) {
    const match = text.match(regex);
    return match ? parseFloat(match[1]) : null;
  }
  
  /**
   * Extract ingredients list from text
   */
  static extractIngredients(text) {
    // Look for ingredients in various formats
    const patterns = [
      /ingredients?[:\s]*\[([^\]]+)\]/i,
      /ingredients?[:\s]*([^,\n]+(?:,\s*[^,\n]+)*)/i,
      /main[_\s]*ingredients?[:\s]*([^,\n]+(?:,\s*[^,\n]+)*)/i
    ];
    
    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        const ingredientsText = match[1];
        // Split by comma and clean up
        return ingredientsText
          .split(',')
          .map(ingredient => ingredient.trim())
          .filter(ingredient => ingredient.length > 0);
      }
    }
    
    return [];
  }
  
  /**
   * Check if the API is available
   */
  static async checkApiHealth() {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout
      
      const response = await fetch(`${API_BASE_URL}/health`, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      clearTimeout(timeoutId);
      return response.ok;
    } catch (error) {
      if (error.name === 'AbortError') {
        console.warn('API health check timed out');
      } else {
        console.error('API health check failed:', error);
      }
      return false;
    }
  }
}

export default MealAnalysisService;
