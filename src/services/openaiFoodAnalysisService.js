/**
 * OpenAI Food Analysis Service
 * Handles food image analysis using OpenAI Vision API
 */

const OPENAI_API_KEY = process.env.EXPO_PUBLIC_OPENAI_API_KEY;
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';

class OpenAIFoodAnalysisService {
  /**
   * Analyze a food image and return nutrition data
   * @param {string} imageUri - URI of the image to analyze
   * @returns {Promise<Object>} Analysis results with nutrition data
   */
  static async analyzeFoodImage(imageUri) {
    try {
      console.log('🍽️ Starting OpenAI food analysis for:', imageUri);
      
      // Convert image to base64
      const base64Image = await this.convertImageToBase64(imageUri);
      
      // Create the request payload
      const payload = {
        model: "gpt-4o",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: `Analyze this food image and provide detailed nutrition information for the ENTIRE meal shown in the image. Do NOT provide nutrition per 100g or per serving - provide the total nutrition for everything visible in the image. Please respond with a JSON object containing:
                {
                  "food_name": "Name of the food/dish",
                  "calories": number (total calories for entire meal),
                  "protein": number (total protein in grams for entire meal),
                  "carbs": number (total carbs in grams for entire meal),
                  "fat": number (total fat in grams for entire meal),
                  "fiber": number (total fiber in grams for entire meal),
                  "sugar": number (total sugar in grams for entire meal),
                  "sodium": number (total sodium in mg for entire meal),
                  "ingredients": ["list", "of", "main", "ingredients"],
                  "serving_size": "description of what is shown (e.g., 'entire plate', 'full meal', 'complete dish')",
                  "health_notes": "brief health notes or tips",
                  "confidence": number (0-100, how confident you are in the analysis)
                }
                
                IMPORTANT: The nutrition values (calories, protein, carbs, fat, etc.) must represent the TOTAL for the entire meal shown in the image, not per 100g or per serving. Estimate the total nutrition based on the visible portion size. Be as accurate as possible with the nutrition values. If you can't identify specific foods, make reasonable estimates based on what you can see.`
              },
              {
                type: "image_url",
                image_url: {
                  url: `data:image/jpeg;base64,${base64Image}`
                }
              }
            ]
          }
        ],
        max_tokens: 1000,
        temperature: 0.3
      };

      // Make the API request
      const response = await fetch(OPENAI_API_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${OPENAI_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`OpenAI API error: ${errorData.error?.message || 'Unknown error'}`);
      }

      const data = await response.json();
      const analysisText = data.choices[0]?.message?.content;

      if (!analysisText) {
        throw new Error('No analysis result received from OpenAI');
      }

      // Parse the JSON response
      const analysisResult = this.parseAnalysisResult(analysisText);
      
      console.log('✅ OpenAI food analysis completed successfully');
      return analysisResult;
      
    } catch (error) {
      console.error('❌ OpenAI food analysis failed:', error);
      throw new Error(`Food analysis failed: ${error.message}`);
    }
  }

  /**
   * Generate a step-by-step recipe (and variants) from a food image
   * @param {string} imageUri - URI of the image to analyze
   * @param {'balanced'|'high_protein'|'high_calorie'} variant - Desired recipe style
   * @returns {Promise<Object>} Recipe result with ingredients, steps, and optional macros
   */
  static async generateRecipeFromImage(imageUri, variant = 'balanced') {
    try {
      console.log('🍽️ Starting OpenAI recipe generation for:', { imageUri, variant });

      const base64Image = await this.convertImageToBase64(imageUri);

      // Map variant to human-friendly instructions
      let variantInstructions = 'Create a realistic, balanced version of this recipe.';
      if (variant === 'high_protein') {
        variantInstructions = 'Modify the recipe to create a HIGH PROTEIN version that significantly increases protein while keeping calories reasonable.';
      } else if (variant === 'high_calorie') {
        variantInstructions = 'Modify the recipe to create a HIGH CALORIE, high-energy version suitable for bulking.';
      }

      const payload = {
        model: 'gpt-4o',
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: `You are helping a fitness and nutrition app user.

Look at this food image and:
1) Identify the most likely dish.
2) Infer a realistic ingredient list with approximate quantities.
3) Generate clear, numbered step-by-step cooking instructions.
4) Estimate rough macros for one serving (calories, protein, carbs, fat).
5) Apply this style: ${variantInstructions}

Very important:
- Respond with ONLY a single JSON object, no commentary.
- Use this exact structure:
{
  "dish_name": "string",
  "style": "${variant}",
  "description": "short one-line description of the dish and this variant",
  "ingredients": [
    "quantity + ingredient, e.g. '150g chicken breast'",
    "..."
  ],
  "steps": [
    "Step 1...",
    "Step 2...",
    "..."
  ],
  "macros_per_serving": {
    "calories": number,
    "protein": number,
    "carbs": number,
    "fat": number
  },
  "servings": number,
  "notes": "any helpful cooking tips or substitutions"
}
`
              },
              {
                type: 'image_url',
                image_url: {
                  url: `data:image/jpeg;base64,${base64Image}`,
                },
              },
            ],
          },
        ],
        max_tokens: 1200,
        temperature: 0.7,
      };

      const response = await fetch(OPENAI_API_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${OPENAI_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`OpenAI API error (recipe): ${errorData.error?.message || 'Unknown error'}`);
      }

      const data = await response.json();
      const content = data.choices[0]?.message?.content;

      if (!content) {
        throw new Error('No recipe result received from OpenAI');
      }

      const recipe = this.parseRecipeResult(content, variant);
      console.log('✅ OpenAI recipe generation completed');
      return recipe;
    } catch (error) {
      console.error('❌ OpenAI recipe generation failed:', error);
      throw new Error(`Recipe generation failed: ${error.message}`);
    }
  }

  /**
   * Convert image URI to base64 string
   * @param {string} imageUri - URI of the image
   * @returns {Promise<string>} Base64 encoded image
   */
  static async convertImageToBase64(imageUri) {
    try {
      const response = await fetch(imageUri);
      const blob = await response.blob();
      
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64 = reader.result.split(',')[1]; // Remove data:image/jpeg;base64, prefix
          resolve(base64);
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    } catch (error) {
      throw new Error(`Failed to convert image to base64: ${error.message}`);
    }
  }

  /**
   * Parse the analysis result from OpenAI
   * @param {string} analysisText - Raw analysis text from OpenAI
   * @returns {Object} Parsed nutrition data
   */
  static parseAnalysisResult(analysisText) {
    try {
      // Try to extract JSON from the response
      const jsonMatch = analysisText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const jsonStr = jsonMatch[0];
        const parsed = JSON.parse(jsonStr);
        
        // Ensure all required fields have defaults
        return {
          food_name: parsed.food_name || 'Analyzed Food',
          calories: parsed.calories || 0,
          protein: parsed.protein || 0,
          carbs: parsed.carbs || 0,
          fat: parsed.fat || 0,
          fiber: parsed.fiber || 0,
          sugar: parsed.sugar || 0,
          sodium: parsed.sodium || 0,
          ingredients: parsed.ingredients || [],
          serving_size: parsed.serving_size || null,
          health_notes: parsed.health_notes || '',
          confidence: parsed.confidence || 0,
          raw_analysis: analysisText
        };
      }
      
      // Fallback parsing if JSON extraction fails
      return this.fallbackParse(analysisText);
      
    } catch (error) {
      console.error('Error parsing analysis result:', error);
      return this.fallbackParse(analysisText);
    }
  }

  /**
   * Parse a recipe-style response from OpenAI into a stable object
   * @param {string} text - Raw response from OpenAI
   * @param {'balanced'|'high_protein'|'high_calorie'} fallbackVariant
   * @returns {Object} Parsed recipe
   */
  static parseRecipeResult(text, fallbackVariant = 'balanced') {
    try {
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const jsonStr = jsonMatch[0];
        const parsed = JSON.parse(jsonStr);

        return {
          dish_name: parsed.dish_name || 'Generated Recipe',
          style: parsed.style || fallbackVariant,
          description: parsed.description || '',
          ingredients: Array.isArray(parsed.ingredients) ? parsed.ingredients : [],
          steps: Array.isArray(parsed.steps) ? parsed.steps : [],
          macros_per_serving: {
            calories: parsed.macros_per_serving?.calories || 0,
            protein: parsed.macros_per_serving?.protein || 0,
            carbs: parsed.macros_per_serving?.carbs || 0,
            fat: parsed.macros_per_serving?.fat || 0,
          },
          servings: parsed.servings || 1,
          notes: parsed.notes || '',
          raw: text,
        };
      }
    } catch (error) {
      console.error('Error parsing recipe result:', error);
    }

    // Fallback minimal structure if parsing fails
    return {
      dish_name: 'Generated Recipe',
      style: fallbackVariant,
      description: '',
      ingredients: [],
      steps: [],
      macros_per_serving: { calories: 0, protein: 0, carbs: 0, fat: 0 },
      servings: 1,
      notes: '',
      raw: text,
    };
  }

  /**
   * Fallback parsing method using regex patterns
   * @param {string} text - Analysis text
   * @returns {Object} Parsed nutrition data
   */
  static fallbackParse(text) {
    return {
      food_name: this.extractValue(text, /food[_\s]*name[:\s]*["']?([^"',\n]+)["']?/i) || 'Analyzed Food',
      calories: this.extractNumber(text, /calories?[:\s]*(\d+)/i) || 0,
      protein: this.extractNumber(text, /protein[:\s]*(\d+(?:\.\d+)?)/i) || 0,
      carbs: this.extractNumber(text, /carb(?:ohydrates?)?[:\s]*(\d+(?:\.\d+)?)/i) || 0,
      fat: this.extractNumber(text, /fat[:\s]*(\d+(?:\.\d+)?)/i) || 0,
      fiber: this.extractNumber(text, /fiber[:\s]*(\d+(?:\.\d+)?)/i) || 0,
      sugar: this.extractNumber(text, /sugar[:\s]*(\d+(?:\.\d+)?)/i) || 0,
      sodium: this.extractNumber(text, /sodium[:\s]*(\d+(?:\.\d+)?)/i) || 0,
      ingredients: this.extractIngredients(text),
      serving_size: this.extractValue(text, /serving[_\s]*size[:\s]*["']?([^"',\n]+)["']?/i) || null,
      health_notes: this.extractValue(text, /health[_\s]*notes?[:\s]*([^,\n]+)/i) || '',
      confidence: this.extractNumber(text, /confidence[:\s]*(\d+)/i) || 0,
      raw_analysis: text
    };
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
    const patterns = [
      /ingredients?[:\s]*\[([^\]]+)\]/i,
      /ingredients?[:\s]*["']?([^"',\n]+(?:,\s*[^"',\n]+)*)["']?/i,
      /main[_\s]*ingredients?[:\s]*["']?([^"',\n]+(?:,\s*[^"',\n]+)*)["']?/i
    ];
    
    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        const ingredientsText = match[1];
        return ingredientsText
          .split(',')
          .map(ingredient => ingredient.trim().replace(/['"]/g, ''))
          .filter(ingredient => ingredient.length > 0);
      }
    }
    
    return [];
  }

  /**
   * Generate micronutrients (fiber, sugar, sodium) based on macronutrients
   * @param {number} calories - Total calories
   * @param {number} protein - Protein in grams
   * @param {number} carbs - Carbs in grams
   * @param {number} fat - Fat in grams
   * @returns {Promise<Object>} Generated micronutrients {fiber, sugar, sodium}
   */
  static async generateMicronutrientsFromMacros(calories, protein, carbs, fat) {
    try {
      console.log('🤖 Generating micronutrients from macros:', { calories, protein, carbs, fat });
      
      const payload = {
        model: "gpt-4o",
        messages: [
          {
            role: "user",
            content: `Based on the following macronutrient values, estimate realistic micronutrient values (fiber, sugar, and sodium) for a typical daily diet. Please respond with ONLY a JSON object in this exact format:
            {
              "fiber": number (grams, typically 25-35g for a balanced diet),
              "sugar": number (grams, typically 30-50g for a balanced diet),
              "sodium": number (milligrams, typically 1500-2300mg for a balanced diet)
            }
            
            Macronutrients:
            - Calories: ${calories} kcal
            - Protein: ${protein} g
            - Carbohydrates: ${carbs} g
            - Fat: ${fat} g
            
            Guidelines:
            - Fiber: Generally 14g per 1000 calories is a good baseline, but adjust based on carb content (higher carbs = potentially higher fiber)
            - Sugar: Typically 10-15% of total carbs, but can vary. For a balanced diet, aim for 30-50g total sugar
            - Sodium: Standard recommendation is 1500-2300mg per day. Adjust slightly based on total calories (higher calories may need slightly more sodium)
            
            Provide realistic, healthy values that align with these macronutrients.`
          }
        ],
        max_tokens: 300,
        temperature: 0.3
      };

      const response = await fetch(OPENAI_API_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${OPENAI_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`OpenAI API error: ${errorData.error?.message || 'Unknown error'}`);
      }

      const data = await response.json();
      const resultText = data.choices[0]?.message?.content;

      if (!resultText) {
        throw new Error('No result received from OpenAI');
      }

      // Parse the JSON response
      const jsonMatch = resultText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        
        // Ensure values are reasonable
        const micronutrients = {
          fiber: Math.max(0, Math.round(parsed.fiber || this.calculateDefaultFiber(calories, carbs))),
          sugar: Math.max(0, Math.round(parsed.sugar || this.calculateDefaultSugar(carbs))),
          sodium: Math.max(0, Math.round(parsed.sodium || this.calculateDefaultSodium(calories)))
        };
        
        console.log('✅ Generated micronutrients:', micronutrients);
        return micronutrients;
      }
      
      // Fallback to calculated defaults if parsing fails
      return {
        fiber: this.calculateDefaultFiber(calories, carbs),
        sugar: this.calculateDefaultSugar(carbs),
        sodium: this.calculateDefaultSodium(calories)
      };
      
    } catch (error) {
      console.error('❌ Failed to generate micronutrients with AI, using defaults:', error);
      // Return calculated defaults if AI fails
      return {
        fiber: this.calculateDefaultFiber(calories, carbs),
        sugar: this.calculateDefaultSugar(carbs),
        sodium: this.calculateDefaultSodium(calories)
      };
    }
  }

  /**
   * Calculate default fiber based on calories and carbs
   */
  static calculateDefaultFiber(calories, carbs) {
    // General guideline: 14g fiber per 1000 calories
    const fiberFromCalories = (calories / 1000) * 14;
    // Also consider carbs: higher carbs often means more fiber
    const fiberFromCarbs = carbs * 0.1; // Roughly 10% of carbs as fiber
    return Math.round((fiberFromCalories + fiberFromCarbs) / 2);
  }

  /**
   * Calculate default sugar based on carbs
   */
  static calculateDefaultSugar(carbs) {
    // Typically 10-15% of total carbs is sugar
    return Math.round(carbs * 0.12); // Use 12% as middle ground
  }

  /**
   * Calculate default sodium based on calories
   */
  static calculateDefaultSodium(calories) {
    // Standard recommendation: 1500-2300mg per day
    // Scale slightly with calories (more calories = slightly more sodium needed)
    const baseSodium = 2000; // Middle of recommended range
    const calorieFactor = calories / 2000; // Normalize to 2000 calorie diet
    return Math.round(baseSodium * Math.min(calorieFactor, 1.2)); // Cap at 20% increase
  }

  /**
   * Check if the service is available (always true for OpenAI API)
   */
  static async checkApiHealth() {
    return true; // OpenAI API is generally available
  }
}

export default OpenAIFoodAnalysisService;
