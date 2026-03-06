// Food Database API Service
// This service provides access to a comprehensive food database with nutritional information

// Edamam Food Database API (Recommended - 100k calls/month free)
const EDAMAM_API = 'https://api.edamam.com/api/food-database/v2';
const EDAMAM_APP_ID = 'YOUR_EDAMAM_APP_ID'; // Get from https://developer.edamam.com/food-database-api
const EDAMAM_APP_KEY = 'YOUR_EDAMAM_APP_KEY';

// USDA FoodData Central API (Official - Completely free)
const USDA_API = 'https://api.nal.usda.gov/fdc/v1';
const USDA_API_KEY = 'FCAWW4LC8yBwxtEsHwtipt7gAUFad23G5IQ5h474';

// Open Food Facts API (Open source - Completely free)
const OPENFOODFACTS_API = 'https://world.openfoodfacts.org/api/v0';

// Mock food database for demonstration
// In production, this would be replaced with real API calls
const MOCK_FOOD_DATABASE = [
  {
    id: '1',
    name: 'Banana',
    brand: 'Fresh Produce',
    category: 'Fruits',
    calories: 89,
    protein: 1.1,
    carbs: 22.8,
    fat: 0.3,
    fiber: 2.6,
    sugar: 12.2,
    serving: '1 medium (118g)',
    image: 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=200',
    barcode: null,
    ingredients: ['Banana'],
    nutritionFacts: {
      calories: 89,
      totalFat: 0.3,
      saturatedFat: 0.1,
      transFat: 0,
      cholesterol: 0,
      sodium: 1,
      totalCarbohydrates: 22.8,
      dietaryFiber: 2.6,
      totalSugars: 12.2,
      protein: 1.1,
      vitaminC: 8.7,
      potassium: 358
    }
  },
  {
    id: '2',
    name: 'Chicken Breast',
    brand: 'Fresh Poultry',
    category: 'Meat & Poultry',
    calories: 165,
    protein: 31,
    carbs: 0,
    fat: 3.6,
    fiber: 0,
    sugar: 0,
    serving: '100g',
    image: 'https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=200',
    barcode: null,
    ingredients: ['Chicken Breast'],
    nutritionFacts: {
      calories: 165,
      totalFat: 3.6,
      saturatedFat: 1,
      transFat: 0,
      cholesterol: 85,
      sodium: 74,
      totalCarbohydrates: 0,
      dietaryFiber: 0,
      totalSugars: 0,
      protein: 31,
      iron: 1,
      potassium: 256
    }
  },
  {
    id: '3',
    name: 'Brown Rice',
    brand: 'Whole Grain',
    category: 'Grains',
    calories: 111,
    protein: 2.6,
    carbs: 23,
    fat: 0.9,
    fiber: 1.8,
    sugar: 0.4,
    serving: '100g cooked',
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=200',
    barcode: null,
    ingredients: ['Brown Rice'],
    nutritionFacts: {
      calories: 111,
      totalFat: 0.9,
      saturatedFat: 0.2,
      transFat: 0,
      cholesterol: 0,
      sodium: 5,
      totalCarbohydrates: 23,
      dietaryFiber: 1.8,
      totalSugars: 0.4,
      protein: 2.6,
      iron: 0.4,
      magnesium: 43
    }
  },
  {
    id: '4',
    name: 'Greek Yogurt',
    brand: 'Dairy Fresh',
    category: 'Dairy',
    calories: 59,
    protein: 10,
    carbs: 3.6,
    fat: 0.4,
    fiber: 0,
    sugar: 3.6,
    serving: '100g',
    image: 'https://images.unsplash.com/photo-1571212515410-3b4a9b0b0b0b?w=200',
    barcode: null,
    ingredients: ['Milk', 'Live Cultures'],
    nutritionFacts: {
      calories: 59,
      totalFat: 0.4,
      saturatedFat: 0.1,
      transFat: 0,
      cholesterol: 5,
      sodium: 36,
      totalCarbohydrates: 3.6,
      dietaryFiber: 0,
      totalSugars: 3.6,
      protein: 10,
      calcium: 110,
      vitaminB12: 0.5
    }
  },
  {
    id: '5',
    name: 'Almonds',
    brand: 'Nature\'s Best',
    category: 'Nuts & Seeds',
    calories: 579,
    protein: 21.2,
    carbs: 21.6,
    fat: 49.9,
    fiber: 12.5,
    sugar: 4.4,
    serving: '100g',
    image: 'https://images.unsplash.com/photo-1553909489-cd47e0ef937f?w=200',
    barcode: null,
    ingredients: ['Almonds'],
    nutritionFacts: {
      calories: 579,
      totalFat: 49.9,
      saturatedFat: 3.8,
      transFat: 0,
      cholesterol: 0,
      sodium: 1,
      totalCarbohydrates: 21.6,
      dietaryFiber: 12.5,
      totalSugars: 4.4,
      protein: 21.2,
      vitaminE: 25.6,
      magnesium: 270
    }
  },
  {
    id: '6',
    name: 'Salmon Fillet',
    brand: 'Ocean Fresh',
    category: 'Seafood',
    calories: 208,
    protein: 25.4,
    carbs: 0,
    fat: 12.4,
    fiber: 0,
    sugar: 0,
    serving: '100g',
    image: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=200',
    barcode: null,
    ingredients: ['Salmon'],
    nutritionFacts: {
      calories: 208,
      totalFat: 12.4,
      saturatedFat: 2.5,
      transFat: 0,
      cholesterol: 55,
      sodium: 44,
      totalCarbohydrates: 0,
      dietaryFiber: 0,
      totalSugars: 0,
      protein: 25.4,
      omega3: 1.8,
      vitaminD: 11
    }
  },
  {
    id: '7',
    name: 'Sweet Potato',
    brand: 'Farm Fresh',
    category: 'Vegetables',
    calories: 86,
    protein: 1.6,
    carbs: 20.1,
    fat: 0.1,
    fiber: 3,
    sugar: 4.2,
    serving: '100g',
    image: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=200',
    barcode: null,
    ingredients: ['Sweet Potato'],
    nutritionFacts: {
      calories: 86,
      totalFat: 0.1,
      saturatedFat: 0,
      transFat: 0,
      cholesterol: 0,
      sodium: 4,
      totalCarbohydrates: 20.1,
      dietaryFiber: 3,
      totalSugars: 4.2,
      protein: 1.6,
      vitaminA: 14187,
      potassium: 337
    }
  },
  {
    id: '8',
    name: 'Quinoa',
    brand: 'Ancient Grains',
    category: 'Grains',
    calories: 120,
    protein: 4.4,
    carbs: 22,
    fat: 1.9,
    fiber: 2.8,
    sugar: 0.9,
    serving: '100g cooked',
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=200',
    barcode: null,
    ingredients: ['Quinoa'],
    nutritionFacts: {
      calories: 120,
      totalFat: 1.9,
      saturatedFat: 0.2,
      transFat: 0,
      cholesterol: 0,
      sodium: 7,
      totalCarbohydrates: 22,
      dietaryFiber: 2.8,
      totalSugars: 0.9,
      protein: 4.4,
      iron: 1.5,
      magnesium: 64
    }
  },
  {
    id: '9',
    name: 'Avocado',
    brand: 'Fresh Produce',
    category: 'Fruits',
    calories: 160,
    protein: 2,
    carbs: 8.5,
    fat: 14.7,
    fiber: 6.7,
    sugar: 0.7,
    serving: '100g',
    image: 'https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?w=200',
    barcode: null,
    ingredients: ['Avocado'],
    nutritionFacts: {
      calories: 160,
      totalFat: 14.7,
      saturatedFat: 2.1,
      transFat: 0,
      cholesterol: 0,
      sodium: 7,
      totalCarbohydrates: 8.5,
      dietaryFiber: 6.7,
      totalSugars: 0.7,
      protein: 2,
      vitaminK: 21,
      folate: 81
    }
  },
  {
    id: '10',
    name: 'Eggs',
    brand: 'Farm Fresh',
    category: 'Dairy',
    calories: 155,
    protein: 13,
    carbs: 1.1,
    fat: 11,
    fiber: 0,
    sugar: 1.1,
    serving: '100g (2 large eggs)',
    image: 'https://images.unsplash.com/photo-1518569656558-1f25e69d93d5?w=200',
    barcode: null,
    ingredients: ['Eggs'],
    nutritionFacts: {
      calories: 155,
      totalFat: 11,
      saturatedFat: 3.3,
      transFat: 0,
      cholesterol: 372,
      sodium: 124,
      totalCarbohydrates: 1.1,
      dietaryFiber: 0,
      totalSugars: 1.1,
      protein: 13,
      vitaminB12: 0.9,
      selenium: 30.7
    }
  }
];

class FoodDatabaseService {
  // Search for foods by query using USDA API
  async searchFoods(query, limit = 20, page = 1) {
    try {
      console.log('Searching for foods with query:', query, 'page:', page);
      
      // Check if we have USDA API key configured
      if (USDA_API_KEY === 'YOUR_USDA_API_KEY') {
        console.log('USDA API key not configured, using mock data');
        return this.getMockFoods(query, limit, page);
      }
      
      if (!query || query.trim() === '') {
        console.log('Empty query, returning mock foods');
        return this.getMockFoods('', limit, page);
      }
      
      console.log('Using USDA API with key:', USDA_API_KEY);
      // Use USDA API
      const results = await this.searchUSDAFoods(query, limit, page);
      console.log('USDA API returned', results.foods.length, 'foods, hasMore:', results.hasMore);
      return results;
    } catch (error) {
      console.error('Error searching foods:', error);
      console.log('Falling back to mock data');
      // Fallback to mock data
      return this.getMockFoods(query, limit, page);
    }
  }

  // Search using Edamam API
  async searchEdamamFoods(query, limit = 20) {
    try {
      const response = await fetch(
        `${EDAMAM_API}/parser?app_id=${EDAMAM_APP_ID}&app_key=${EDAMAM_APP_KEY}&ingr=${encodeURIComponent(query)}&limit=${limit}`
      );
      
      if (!response.ok) {
        throw new Error(`Edamam API error: ${response.status}`);
      }
      
      const data = await response.json();
      
      // Transform Edamam data to our format
      return data.hints.map((hint, index) => ({
        id: `edamam_${hint.food.foodId || index}`,
        name: hint.food.label,
        brand: hint.food.brand || 'Generic',
        category: this.categorizeFood(hint.food.label),
        calories: Math.round(hint.food.nutrients.ENERC_KCAL || 0),
        protein: Math.round((hint.food.nutrients.PROCNT || 0) * 10) / 10,
        carbs: Math.round((hint.food.nutrients.CHOCDF || 0) * 10) / 10,
        fat: Math.round((hint.food.nutrients.FAT || 0) * 10) / 10,
        fiber: Math.round((hint.food.nutrients.FIBTG || 0) * 10) / 10,
        sugar: Math.round((hint.food.nutrients.SUGAR || 0) * 10) / 10,
        serving: '100g',
        image: hint.food.image || null,
        barcode: null,
        ingredients: hint.food.foodContentsLabel ? [hint.food.foodContentsLabel] : [hint.food.label],
        nutritionFacts: this.buildEdamamNutritionFacts(hint.food.nutrients)
      }));
    } catch (error) {
      console.error('Error searching Edamam foods:', error);
      throw error;
    }
  }

  // Fallback to mock data
  getMockFoods(query, limit = 20, page = 1) {
    let filteredFoods;
    
    if (!query || query.trim() === '') {
      filteredFoods = MOCK_FOOD_DATABASE;
    } else {
      const searchTerm = query.toLowerCase();
      filteredFoods = MOCK_FOOD_DATABASE.filter(food => 
        food.name.toLowerCase().includes(searchTerm) ||
        food.brand.toLowerCase().includes(searchTerm) ||
        food.category.toLowerCase().includes(searchTerm) ||
        food.ingredients.some(ingredient => 
          ingredient.toLowerCase().includes(searchTerm)
        )
      );
    }
    
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const foods = filteredFoods.slice(startIndex, endIndex);
    const hasMore = endIndex < filteredFoods.length;
    return { foods, hasMore };
  }

  // Build nutrition facts from Edamam data
  buildEdamamNutritionFacts(nutrients) {
    return {
      calories: Math.round(nutrients.ENERC_KCAL || 0),
      totalFat: Math.round((nutrients.FAT || 0) * 10) / 10,
      saturatedFat: Math.round((nutrients.FASAT || 0) * 10) / 10,
      transFat: Math.round((nutrients.FATRN || 0) * 10) / 10,
      cholesterol: Math.round((nutrients.CHOLE || 0) * 10) / 10,
      sodium: Math.round((nutrients.NA || 0) * 10) / 10,
      totalCarbohydrates: Math.round((nutrients.CHOCDF || 0) * 10) / 10,
      dietaryFiber: Math.round((nutrients.FIBTG || 0) * 10) / 10,
      totalSugars: Math.round((nutrients.SUGAR || 0) * 10) / 10,
      protein: Math.round((nutrients.PROCNT || 0) * 10) / 10,
      vitaminC: Math.round((nutrients.VITC || 0) * 10) / 10,
      calcium: Math.round((nutrients.CA || 0) * 10) / 10,
      iron: Math.round((nutrients.FE || 0) * 10) / 10,
      potassium: Math.round((nutrients.K || 0) * 10) / 10
    };
  }

  // USDA API integration
  async searchUSDAFoods(query, limit = 20, page = 1) {
    try {
      const url = `${USDA_API}/foods/search?api_key=${USDA_API_KEY}&query=${encodeURIComponent(query)}&pageSize=${limit}&pageNumber=${page}`;
      console.log('USDA API URL:', url);
      
      const response = await fetch(url);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('USDA API error response:', errorText);
        throw new Error(`USDA API error: ${response.status} - ${errorText}`);
      }
      
      const data = await response.json();
      console.log('USDA API response:', data);
      
      if (!data.foods || data.foods.length === 0) {
        console.log('No foods found in USDA response');
        return { foods: [], hasMore: false };
      }
      
      // Check if there are more pages available
      const hasMore = data.currentPage < data.totalPages;
      console.log('USDA API pagination - currentPage:', data.currentPage, 'totalPages:', data.totalPages, 'hasMore:', hasMore);
      
      // Transform USDA data to our format
      const transformedFoods = data.foods.map(food => ({
        id: food.fdcId.toString(),
        name: food.description,
        brand: food.brandOwner || 'USDA',
        category: this.categorizeFood(food.description),
        calories: this.extractNutrient(food.foodNutrients, 'Energy'),
        protein: this.extractNutrient(food.foodNutrients, 'Protein'),
        carbs: this.extractNutrient(food.foodNutrients, 'Carbohydrate, by difference'),
        fat: this.extractNutrient(food.foodNutrients, 'Total lipid (fat)'),
        fiber: this.extractNutrient(food.foodNutrients, 'Fiber, total dietary'),
        sugar: this.extractNutrient(food.foodNutrients, 'Sugars, total including NLEA'),
        serving: '100g',
        image: null,
        barcode: null,
        ingredients: [food.description],
        nutritionFacts: this.buildNutritionFacts(food.foodNutrients)
      }));
      
      console.log('Transformed foods:', transformedFoods);
      return { foods: transformedFoods, hasMore };
    } catch (error) {
      console.error('Error searching USDA foods:', error);
      throw error;
    }
  }

  // Helper method to extract nutrients from USDA data
  extractNutrient(nutrients, nutrientName) {
    const nutrient = nutrients.find(n => n.nutrientName === nutrientName);
    const value = nutrient ? nutrient.value : 0;
    console.log(`Extracting ${nutrientName}:`, value);
    return Math.round(value * 10) / 10;
  }

  // Helper method to categorize foods
  categorizeFood(description) {
    const desc = description.toLowerCase();
    if (desc.includes('fruit') || desc.includes('apple') || desc.includes('banana')) return 'Fruits';
    if (desc.includes('vegetable') || desc.includes('carrot') || desc.includes('broccoli')) return 'Vegetables';
    if (desc.includes('meat') || desc.includes('chicken') || desc.includes('beef')) return 'Meat & Poultry';
    if (desc.includes('fish') || desc.includes('salmon') || desc.includes('tuna')) return 'Seafood';
    if (desc.includes('milk') || desc.includes('cheese') || desc.includes('yogurt')) return 'Dairy';
    if (desc.includes('rice') || desc.includes('bread') || desc.includes('pasta')) return 'Grains';
    if (desc.includes('nut') || desc.includes('almond') || desc.includes('walnut')) return 'Nuts & Seeds';
    return 'Other';
  }

  // Helper method to build nutrition facts
  buildNutritionFacts(nutrients) {
    return {
      calories: this.extractNutrient(nutrients, 'Energy'),
      totalFat: this.extractNutrient(nutrients, 'Total lipid (fat)'),
      saturatedFat: this.extractNutrient(nutrients, 'Fatty acids, total saturated'),
      transFat: this.extractNutrient(nutrients, 'Fatty acids, total trans'),
      cholesterol: this.extractNutrient(nutrients, 'Cholesterol'),
      sodium: this.extractNutrient(nutrients, 'Sodium, Na'),
      totalCarbohydrates: this.extractNutrient(nutrients, 'Carbohydrate, by difference'),
      dietaryFiber: this.extractNutrient(nutrients, 'Fiber, total dietary'),
      totalSugars: this.extractNutrient(nutrients, 'Sugars, total including NLEA'),
      protein: this.extractNutrient(nutrients, 'Protein'),
      vitaminC: this.extractNutrient(nutrients, 'Vitamin C, total ascorbic acid'),
      calcium: this.extractNutrient(nutrients, 'Calcium, Ca'),
      iron: this.extractNutrient(nutrients, 'Iron, Fe'),
      potassium: this.extractNutrient(nutrients, 'Potassium, K')
    };
  }
  
  // Get food by ID
  async getFoodById(foodId) {
    try {
      await new Promise(resolve => setTimeout(resolve, 200));
      
      const food = MOCK_FOOD_DATABASE.find(f => f.id === foodId);
      return food || null;
    } catch (error) {
      console.error('Error getting food by ID:', error);
      return null;
    }
  }
  
  // Get foods by category using USDA API with pagination
  async getFoodsByCategory(category, limit = 20, page = 1) {
    try {
      console.log('Getting foods for category:', category, 'page:', page);
      
      // Check if we have USDA API key configured
      if (USDA_API_KEY === 'YOUR_USDA_API_KEY') {
        console.log('USDA API key not configured, using mock data for category');
        return this.getMockFoodsByCategory(category, limit, page);
      }
      
      // Use USDA API with category-specific search terms
      const searchTerms = this.getCategorySearchTerms(category);
      const allFoods = [];
      
      // For pagination, use different terms per page
      const termsPerPage = Math.max(1, Math.ceil(searchTerms.length / 3));
      const startIndex = (page - 1) * termsPerPage;
      const endIndex = Math.min(startIndex + termsPerPage, searchTerms.length);
      const pageTerms = searchTerms.slice(startIndex, endIndex);
      
      console.log(`Using search terms for page ${page}:`, pageTerms);
      
      // Search for each term and combine results
      for (const term of pageTerms) {
        try {
          const result = await this.searchUSDAFoods(term, Math.ceil(limit / pageTerms.length), page);
          allFoods.push(...result.foods);
        } catch (error) {
          console.error(`Error searching for ${term}:`, error);
        }
      }
      
      // Remove duplicates and limit results
      const uniqueFoods = this.removeDuplicateFoods(allFoods);
      const foods = uniqueFoods.slice(0, limit);
      
      // For categories, assume there's more if we got exactly the limit or if we have more terms to search
      const hasMore = foods.length >= limit || endIndex < searchTerms.length;
      
      console.log(`Found ${foods.length} foods for category ${category} page ${page}, hasMore: ${hasMore}`);
      return { foods, hasMore };
    } catch (error) {
      console.error('Error getting foods by category:', error);
      // Fallback to mock data
      return this.getMockFoodsByCategory(category, limit, page);
    }
  }

  // Get category-specific search terms for USDA API
  getCategorySearchTerms(category) {
    const searchTerms = {
      'All': ['apple', 'chicken', 'milk', 'bread', 'rice', 'banana', 'beef', 'cheese', 'pasta', 'salmon'],
      'Fruits': ['apple', 'banana', 'orange', 'strawberry', 'grape', 'blueberry', 'pineapple', 'mango', 'peach', 'pear', 'cherry', 'kiwi', 'lemon', 'lime', 'watermelon', 'cantaloupe'],
      'Vegetables': ['carrot', 'broccoli', 'spinach', 'tomato', 'lettuce', 'onion', 'potato', 'sweet potato', 'bell pepper', 'cucumber', 'celery', 'cabbage', 'cauliflower', 'asparagus', 'zucchini', 'eggplant'],
      'Meat & Poultry': ['chicken', 'beef', 'pork', 'turkey', 'lamb', 'duck', 'bacon', 'ham', 'sausage', 'ground beef', 'chicken breast', 'beef steak', 'pork chop', 'turkey breast'],
      'Seafood': ['salmon', 'tuna', 'shrimp', 'cod', 'crab', 'lobster', 'mackerel', 'sardines', 'anchovy', 'halibut', 'tilapia', 'sea bass', 'oyster', 'mussel', 'scallop'],
      'Dairy': ['milk', 'cheese', 'yogurt', 'butter', 'cream', 'sour cream', 'cottage cheese', 'mozzarella', 'cheddar', 'swiss cheese', 'parmesan', 'feta', 'ricotta', 'cream cheese'],
      'Grains': ['rice', 'bread', 'pasta', 'oats', 'quinoa', 'barley', 'wheat', 'corn', 'brown rice', 'white rice', 'whole wheat bread', 'spaghetti', 'macaroni', 'cereal', 'granola'],
      'Nuts & Seeds': ['almond', 'walnut', 'peanut', 'cashew', 'sunflower seed', 'pumpkin seed', 'pistachio', 'pecan', 'hazelnut', 'macadamia', 'pine nut', 'sesame seed', 'chia seed', 'flax seed']
    };
    
    return searchTerms[category] || ['food'];
  }

  // Remove duplicate foods based on name
  removeDuplicateFoods(foods) {
    const seen = new Set();
    return foods.filter(food => {
      const key = food.name.toLowerCase();
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }

  // Fallback to mock data for categories
  getMockFoodsByCategory(category, limit = 20, page = 1) {
    const filteredFoods = MOCK_FOOD_DATABASE.filter(food => 
      food.category.toLowerCase() === category.toLowerCase()
    );
    
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const foods = filteredFoods.slice(startIndex, endIndex);
    const hasMore = endIndex < filteredFoods.length;
    
    console.log(`Mock category ${category} page ${page}: ${foods.length} foods, hasMore: ${hasMore}`);
    return { foods, hasMore };
  }
  
  // Get all categories
  async getCategories() {
    try {
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Return predefined categories instead of extracting from mock data
      const categories = [
        'All',
        'Fruits', 
        'Vegetables', 
        'Meat & Poultry', 
        'Seafood', 
        'Dairy', 
        'Grains', 
        'Nuts & Seeds'
      ];
      
      console.log('Returning categories:', categories);
      return categories;
    } catch (error) {
      console.error('Error getting categories:', error);
      return [];
    }
  }
  
  // Get popular foods using USDA API with pagination
  async getPopularFoods(limit = 10, page = 1) {
    try {
      console.log('Getting popular foods, page:', page);
      
      // Check if we have USDA API key configured
      if (USDA_API_KEY === 'YOUR_USDA_API_KEY') {
        console.log('USDA API key not configured, using mock data for popular foods');
        return this.getMockFoods('', limit, page);
      }
      
      // For pagination, use a general search with different terms per page
      const searchTerms = [
        'apple', 'banana', 'chicken', 'rice', 'milk', 'bread', 
        'egg', 'potato', 'carrot', 'cheese', 'beef', 'fish',
        'pasta', 'yogurt', 'orange', 'lettuce', 'tomato', 'onion'
      ];
      
      // Calculate which terms to search based on page
      const termsPerPage = 3;
      const startIndex = (page - 1) * termsPerPage;
      const endIndex = startIndex + termsPerPage;
      const pageTerms = searchTerms.slice(startIndex, endIndex);
      
      const allFoods = [];
      
      // Search for each term in this page
      for (const term of pageTerms) {
        try {
          const result = await this.searchUSDAFoods(term, Math.ceil(limit / termsPerPage));
          allFoods.push(...result.foods);
        } catch (error) {
          console.error(`Error searching for popular food ${term}:`, error);
        }
      }
      
      // Remove duplicates and limit results
      const uniqueFoods = this.removeDuplicateFoods(allFoods);
      const foods = uniqueFoods.slice(0, limit);
      
      // For popular foods, we assume there's more if we have enough search terms
      const hasMore = page * termsPerPage < searchTerms.length;
      
      console.log(`Found ${foods.length} popular foods for page ${page}, hasMore: ${hasMore}`);
      return { foods, hasMore };
    } catch (error) {
      console.error('Error getting popular foods:', error);
      // Fallback to mock data
      return this.getMockFoods('', limit, page);
    }
  }
}

export default new FoodDatabaseService();
