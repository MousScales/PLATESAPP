/**
 * Advanced Food Label Service
 * Uses OCR and external APIs for more accurate nutrition label parsing
 */

class AdvancedFoodLabelService {
  // OCR API endpoints (you can use Google Vision API, AWS Textract, etc.)
  static OCR_API_URL = 'https://api.ocr.space/parse/image';
  static OCR_API_KEY = 'your-ocr-api-key'; // Get from ocr.space
  
  // Nutrition database APIs
  static NUTRITION_API_URL = 'https://api.edamam.com/api/nutrition-details';
  static NUTRITION_APP_ID = 'your-app-id';
  static NUTRITION_APP_KEY = 'your-app-key';

  /**
   * Analyze nutrition label with OCR
   * @param {string} imageUri - URI of the nutrition label image
   * @returns {Promise<Object>} Parsed nutrition data
   */
  static async analyzeNutritionLabel(imageUri) {
    try {
      console.log('🏷️ Advanced nutrition label analysis:', imageUri);
      
      // Step 1: Extract text using OCR
      const ocrText = await this.extractTextFromImage(imageUri);
      console.log('📝 Extracted text:', ocrText);
      
      // Step 2: Parse nutrition data from text
      const nutritionData = this.parseNutritionText(ocrText);
      
      // Step 3: Enhance with external nutrition database
      const enhancedData = await this.enhanceWithNutritionDatabase(nutritionData);
      
      return {
        success: true,
        data: enhancedData,
        method: 'advanced_ocr',
        ocrText: ocrText,
        message: 'Nutrition label analyzed using OCR and external APIs'
      };
      
    } catch (error) {
      console.error('❌ Advanced analysis failed:', error);
      
      // Fallback to basic analysis
      return await this.fallbackAnalysis(imageUri);
    }
  }

  /**
   * Extract text from image using OCR
   */
  static async extractTextFromImage(imageUri) {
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
        throw new Error(result.ErrorMessage);
      }
      
      return result.ParsedResults[0].ParsedText;
      
    } catch (error) {
      console.error('OCR extraction failed:', error);
      throw error;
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
      throw error;
    }
  }

  /**
   * Parse nutrition text with advanced patterns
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

    // Clean up the text
    const cleanText = ocrText.replace(/\s+/g, ' ').trim();
    
    // Extract food name (usually at the top)
    const nameMatch = cleanText.match(/^([^0-9\n]+?)(?:\n|Nutrition|Serving)/i);
    if (nameMatch) {
      nutritionData.food_name = nameMatch[1].trim();
    }

    // Extract serving size
    const servingMatch = cleanText.match(/serving size[:\s]*([^,\n]+?)(?:\n|Calories)/i);
    if (servingMatch) {
      nutritionData.serving = servingMatch[1].trim();
    }

    // Extract calories with various patterns
    const caloriesPatterns = [
      /calories[:\s]*(\d+)/i,
      /energy[:\s]*(\d+)\s*kcal/i,
      /(\d+)\s*calories/i
    ];
    
    for (const pattern of caloriesPatterns) {
      const match = cleanText.match(pattern);
      if (match) {
        nutritionData.calories = parseInt(match[1]);
        break;
      }
    }

    // Extract macronutrients
    const macroPatterns = {
      protein: [
        /protein[:\s]*(\d+(?:\.\d+)?)\s*g/i,
        /prot[:\s]*(\d+(?:\.\d+)?)\s*g/i
      ],
      carbs: [
        /carbohydrates?[:\s]*(\d+(?:\.\d+)?)\s*g/i,
        /carbs?[:\s]*(\d+(?:\.\d+)?)\s*g/i,
        /total carbohydrate[:\s]*(\d+(?:\.\d+)?)\s*g/i
      ],
      fat: [
        /fat[:\s]*(\d+(?:\.\d+)?)\s*g/i,
        /total fat[:\s]*(\d+(?:\.\d+)?)\s*g/i
      ],
      fiber: [
        /fiber[:\s]*(\d+(?:\.\d+)?)\s*g/i,
        /dietary fiber[:\s]*(\d+(?:\.\d+)?)\s*g/i
      ],
      sugar: [
        /sugars?[:\s]*(\d+(?:\.\d+)?)\s*g/i,
        /total sugars?[:\s]*(\d+(?:\.\d+)?)\s*g/i
      ],
      sodium: [
        /sodium[:\s]*(\d+(?:\.\d+)?)\s*mg/i,
        /na[:\s]*(\d+(?:\.\d+)?)\s*mg/i
      ]
    };

    for (const [nutrient, patterns] of Object.entries(macroPatterns)) {
      for (const pattern of patterns) {
        const match = cleanText.match(pattern);
        if (match) {
          nutritionData[nutrient] = parseFloat(match[1]);
          break;
        }
      }
    }

    // Extract ingredients
    const ingredientsMatch = cleanText.match(/ingredients?[:\s]*([^,\n]+(?:,\s*[^,\n]+)*)/i);
    if (ingredientsMatch) {
      nutritionData.ingredients = ingredientsMatch[1]
        .split(',')
        .map(ingredient => ingredient.trim())
        .filter(ingredient => ingredient.length > 0);
    }

    // Extract vitamins and minerals
    const vitaminPatterns = [
      /vitamin\s+([a-z0-9]+)/gi,
      /([a-z]+)\s*%?\s*dv/gi
    ];
    
    const vitamins = new Set();
    for (const pattern of vitaminPatterns) {
      let match;
      while ((match = pattern.exec(cleanText)) !== null) {
        vitamins.add(match[1].toUpperCase());
      }
    }
    nutritionData.vitamins = Array.from(vitamins);

    return nutritionData;
  }

  /**
   * Enhance nutrition data with external database
   */
  static async enhanceWithNutritionDatabase(nutritionData) {
    try {
      // This would call external nutrition APIs to get more detailed information
      // For now, we'll just return the parsed data
      return nutritionData;
    } catch (error) {
      console.warn('Nutrition database enhancement failed:', error);
      return nutritionData;
    }
  }

  /**
   * Fallback analysis when advanced methods fail
   */
  static async fallbackAnalysis(imageUri) {
    // Import the basic food label service
    const FoodLabelService = await import('./foodLabelService.js');
    return await FoodLabelService.default.analyzeNutritionLabel(imageUri);
  }

  /**
   * Check if advanced service is available
   */
  static async checkServiceHealth() {
    try {
      // Check if OCR API key is configured
      if (!this.OCR_API_KEY || this.OCR_API_KEY === 'your-ocr-api-key') {
        return false;
      }
      
      // Test OCR API
      const testResponse = await fetch(`${this.OCR_API_URL}?apikey=${this.OCR_API_KEY}`, {
        method: 'GET',
      });
      
      return testResponse.ok;
    } catch (error) {
      console.error('Advanced service health check failed:', error);
      return false;
    }
  }

  /**
   * Get service configuration
   */
  static getServiceConfig() {
    return {
      ocrApiConfigured: !!(this.OCR_API_KEY && this.OCR_API_KEY !== 'your-ocr-api-key'),
      nutritionApiConfigured: !!(this.NUTRITION_APP_ID && this.NUTRITION_APP_ID !== 'your-app-id'),
      mode: 'advanced'
    };
  }
}

export default AdvancedFoodLabelService;
