/**
 * Food Label Service
 * Handles nutrition label scanning and parsing using external APIs
 */

class FoodLabelService {
  // Using OCR.space API for text extraction (free tier available)
  static OCR_API_URL = 'https://api.ocr.space/parse/image';
  static OCR_API_KEY = 'K81688988988957'; // Free API key from ocr.space
  
  // Using Edamam Nutrition API for nutrition analysis
  static NUTRITION_API_URL = 'https://api.edamam.com/api/nutrition-details';
  static NUTRITION_APP_ID = 'your-app-id'; // Get from Edamam
  static NUTRITION_APP_KEY = 'your-app-key'; // Get from Edamam
  
  // Use real APIs instead of mock data
  static FALLBACK_MODE = false;

  /**
   * Analyze a nutrition label image
   * @param {string} imageUri - URI of the nutrition label image
   * @returns {Promise<Object>} Parsed nutrition data
   */
  static async analyzeNutritionLabel(imageUri) {
    try {
      console.log('🏷️ Analyzing nutrition label:', imageUri);
      
      // Step 1: Extract text using OCR
      const ocrText = await this.extractTextWithOCR(imageUri);
      console.log('📝 Extracted text:', ocrText);
      
      // Step 2: Parse nutrition data from text
      const nutritionData = this.parseNutritionText(ocrText);
      
      // Step 3: Try to enhance with nutrition API if available
      const enhancedData = await this.enhanceWithNutritionAPI(nutritionData);
      
      return {
        success: true,
        data: enhancedData,
        method: 'ocr_analysis',
        ocrText: ocrText,
        message: 'Nutrition label analyzed using OCR'
      };
      
    } catch (error) {
      console.error('❌ Nutrition label analysis failed:', error);
      throw new Error(`Nutrition label analysis failed: ${error.message}`);
    }
  }

  /**
   * Extract text from image using OCR.space API
   */
  static async extractTextWithOCR(imageUri) {
    try {
      // Convert image to base64
      const base64Image = await this.imageToBase64(imageUri);
      
      const formData = new FormData();
      formData.append('apikey', this.OCR_API_KEY);
      formData.append('language', 'eng');
      formData.append('isOverlayRequired', 'false');
      formData.append('base64Image', `data:image/jpeg;base64,${base64Image}`);
      
      const response = await fetch(this.OCR_API_URL, {
        method: 'POST',
        body: formData,
      });
      
      const result = await response.json();
      
      if (result.IsErroredOnProcessing) {
        throw new Error(result.ErrorMessage || 'OCR processing failed');
      }
      
      if (!result.ParsedResults || result.ParsedResults.length === 0) {
        throw new Error('No text found in image');
      }
      
      return result.ParsedResults[0].ParsedText;
      
    } catch (error) {
      console.error('OCR extraction failed:', error);
      throw new Error(`OCR extraction failed: ${error.message}`);
    }
  }

  /**
   * Convert image URI to base64
   */
  static async imageToBase64(imageUri) {
    try {
      const response = await fetch(imageUri);
      const blob = await response.blob();
      
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const base64 = reader.result.split(',')[1];
          resolve(base64);
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    } catch (error) {
      console.error('Base64 conversion failed:', error);
      throw new Error(`Image conversion failed: ${error.message}`);
    }
  }

  /**
   * Enhance nutrition data with external nutrition API
   */
  static async enhanceWithNutritionAPI(nutritionData) {
    try {
      // Check if nutrition API is configured
      if (!this.NUTRITION_APP_ID || this.NUTRITION_APP_ID === 'your-app-id') {
        console.log('Nutrition API not configured, using parsed data only');
        return nutritionData;
      }

      // Use the food name to get more detailed nutrition info
      const foodName = nutritionData.food_name;
      if (!foodName || foodName === 'Nutrition Label') {
        return nutritionData;
      }

      // Call Edamam Nutrition API
      const response = await fetch(`${this.NUTRITION_API_URL}?app_id=${this.NUTRITION_APP_ID}&app_key=${this.NUTRITION_APP_KEY}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: foodName,
          ingr: [foodName]
        }),
      });

      if (response.ok) {
        const apiData = await response.json();
        
        // Enhance with API data if available
        if (apiData.calories) {
          nutritionData.calories = Math.round(apiData.calories);
        }
        if (apiData.totalNutrients?.PROCNT?.quantity) {
          nutritionData.protein = Math.round(apiData.totalNutrients.PROCNT.quantity * 10) / 10;
        }
        if (apiData.totalNutrients?.CHOCDF?.quantity) {
          nutritionData.carbs = Math.round(apiData.totalNutrients.CHOCDF.quantity * 10) / 10;
        }
        if (apiData.totalNutrients?.FAT?.quantity) {
          nutritionData.fat = Math.round(apiData.totalNutrients.FAT.quantity * 10) / 10;
        }
        
        console.log('Enhanced with nutrition API data');
      }
      
      return nutritionData;
      
    } catch (error) {
      console.warn('Nutrition API enhancement failed:', error);
      return nutritionData;
    }
  }


  /**
   * Parse nutrition text from OCR results
   * @param {string} ocrText - Text extracted from nutrition label
   * @returns {Object} Parsed nutrition data
   */
  static parseNutritionText(ocrText) {
    const nutritionData = {
      food_name: 'Nutrition Label',
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      fiber: 0,
      sugar: 0,
      sodium: 0,
      serving: '1 serving',
      ingredients: [],
      vitamins: [],
      health_tips: '',
      scanType: 'nutrition_label'
    };

    // Extract calories
    const caloriesMatch = ocrText.match(/(\d+)\s*calories?/i);
    if (caloriesMatch) {
      nutritionData.calories = parseInt(caloriesMatch[1]);
    }

    // Extract protein
    const proteinMatch = ocrText.match(/protein[:\s]*(\d+(?:\.\d+)?)\s*g/i);
    if (proteinMatch) {
      nutritionData.protein = parseFloat(proteinMatch[1]);
    }

    // Extract carbs
    const carbsMatch = ocrText.match(/carbohydrates?[:\s]*(\d+(?:\.\d+)?)\s*g/i);
    if (carbsMatch) {
      nutritionData.carbs = parseFloat(carbsMatch[1]);
    }

    // Extract fat
    const fatMatch = ocrText.match(/fat[:\s]*(\d+(?:\.\d+)?)\s*g/i);
    if (fatMatch) {
      nutritionData.fat = parseFloat(fatMatch[1]);
    }

    // Extract fiber
    const fiberMatch = ocrText.match(/fiber[:\s]*(\d+(?:\.\d+)?)\s*g/i);
    if (fiberMatch) {
      nutritionData.fiber = parseFloat(fiberMatch[1]);
    }

    // Extract sugar
    const sugarMatch = ocrText.match(/sugars?[:\s]*(\d+(?:\.\d+)?)\s*g/i);
    if (sugarMatch) {
      nutritionData.sugar = parseFloat(sugarMatch[1]);
    }

    // Extract sodium
    const sodiumMatch = ocrText.match(/sodium[:\s]*(\d+(?:\.\d+)?)\s*mg/i);
    if (sodiumMatch) {
      nutritionData.sodium = parseFloat(sodiumMatch[1]);
    }

    // Extract serving size
    const servingMatch = ocrText.match(/serving size[:\s]*([^,\n]+)/i);
    if (servingMatch) {
      nutritionData.serving = servingMatch[1].trim();
    }

    // Extract ingredients (look for ingredients list)
    const ingredientsMatch = ocrText.match(/ingredients?[:\s]*([^,\n]+(?:,\s*[^,\n]+)*)/i);
    if (ingredientsMatch) {
      nutritionData.ingredients = ingredientsMatch[1]
        .split(',')
        .map(ingredient => ingredient.trim())
        .filter(ingredient => ingredient.length > 0);
    }

    return nutritionData;
  }

  /**
   * Check if the service is available
   */
  static async checkServiceHealth() {
    try {
      // Test OCR API
      const testResponse = await fetch(`${this.OCR_API_URL}?apikey=${this.OCR_API_KEY}`, {
        method: 'GET',
      });
      
      return testResponse.ok;
    } catch (error) {
      console.error('Service health check failed:', error);
      return false;
    }
  }

  /**
   * Get service status
   */
  static getServiceStatus() {
    return {
      available: true,
      mode: 'ocr_api',
      ocrConfigured: !!(this.OCR_API_KEY && this.OCR_API_KEY !== 'your-ocr-api-key'),
      nutritionConfigured: !!(this.NUTRITION_APP_ID && this.NUTRITION_APP_ID !== 'your-app-id'),
      message: 'Using OCR.space API for text extraction'
    };
  }
}

export default FoodLabelService;
