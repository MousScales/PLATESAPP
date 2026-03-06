// Google Places API Service
// Get your API key from: https://console.cloud.google.com/apis/credentials
// Enable "Places API" and "Places API (New)" in Google Cloud Console

// Google Places API Key
const GOOGLE_PLACES_API_KEY = 'AIzaSyAg6Af6Fe2bSkYpRk_B6Kj01XihTTJ3Gow';

const GOOGLE_PLACES_API_BASE_URL = 'https://maps.googleapis.com/maps/api/place';

class GooglePlacesService {
  /**
   * Search for nearby gyms using Google Places API
   * @param {number} latitude - User's latitude
   * @param {number} longitude - User's longitude
   * @param {number} radius - Search radius in meters (default: 5000 = 5km)
   * @param {string} keyword - Optional search keyword
   * @returns {Promise<Array>} Array of gym places
   */
  static async searchNearbyGyms(latitude, longitude, radius = 5000, keyword = 'gym') {
    try {
      // Use Nearby Search API
      const url = `${GOOGLE_PLACES_API_BASE_URL}/nearbysearch/json?` +
        `location=${latitude},${longitude}` +
        `&radius=${radius}` +
        `&keyword=${encodeURIComponent(keyword)}` +
        `&type=gym` +
        `&key=${GOOGLE_PLACES_API_KEY}`;

      const response = await fetch(url);
      const data = await response.json();

      if (data.status === 'OK' && data.results) {
        return data.results.map(place => ({
          id: place.place_id,
          name: place.name,
          address: place.vicinity || place.formatted_address || 'Address not available',
          rating: place.rating || 0,
          userRatingsTotal: place.user_ratings_total || 0,
          distance: this.calculateDistance(latitude, longitude, place.geometry.location.lat, place.geometry.location.lng),
          location: {
            latitude: place.geometry.location.lat,
            longitude: place.geometry.location.lng,
          },
          placeId: place.place_id,
          photos: place.photos ? place.photos.map(photo => ({
            photoReference: photo.photo_reference,
            width: photo.width,
            height: photo.height,
          })) : [],
          openingHours: place.opening_hours,
          priceLevel: place.price_level,
        }));
      } else if (data.status === 'ZERO_RESULTS') {
        return [];
      } else {
        console.error('Google Places API error:', data.status, data.error_message);
        return [];
      }
    } catch (error) {
      console.error('Error searching for gyms:', error);
      return [];
    }
  }

  /**
   * Search for nearby grocery stores using Google Places API
   * @param {number} latitude - User's latitude
   * @param {number} longitude - User's longitude
   * @param {number} radius - Search radius in meters (default: 5000 = 5km)
   * @param {string} keyword - Optional search keyword
   * @returns {Promise<Array>} Array of grocery store places
   */
  static async searchNearbyGroceryStores(latitude, longitude, radius = 5000, keyword = 'grocery') {
    try {
      // Comprehensive list of grocery-related place types
      const placeTypes = [
        'supermarket',
        'grocery_store',
        'convenience_store',
        'food',
        'store',
        'shopping_mall', // Some grocery stores are in malls
        'meal_takeaway', // Some convenience stores
        'meal_delivery' // Some grocery delivery services
      ];
      
      // Comprehensive keyword terms for grocery stores - all types
      const groceryKeywords = [
        // Common Store Types
        'grocery store',
        'supermarket',
        'hypermarket',
        'convenience store',
        'mini-mart',
        'corner store',
        'food store',
        'market',
        'food market',
        // Size-Based
        'mega-market',
        'small grocer',
        'neighborhood grocery',
        'large-format store',
        'wholesale store',
        // Product-Focused
        'organic market',
        'natural foods store',
        'health food store',
        'fresh food market',
        'produce market',
        'specialty grocery',
        'ethnic grocery',
        // Price / Model
        'discount grocery',
        'budget supermarket',
        'value store',
        'wholesale club',
        'cash-and-carry',
        'cash and carry',
        'dollar food store',
        // Specialty / Cultural
        'international market',
        'ethnic market',
        'Asian market',
        'Latin market',
        'Halal grocery',
        'Kosher market',
        // Traditional / Old-Style
        'general store',
        'provision store',
        'greengrocer',
        'food merchant',
        'market hall',
        // Modern Variants
        'online grocery',
        'grocery delivery service',
        'dark store',
        'express market'
      ];
      
      const allResults = [];
      const seenPlaceIds = new Set();

      // Search each place type
      for (const type of placeTypes) {
        try {
          // Use comprehensive keywords
          const keywordString = groceryKeywords.join(' ');
          const url = `${GOOGLE_PLACES_API_BASE_URL}/nearbysearch/json?` +
            `location=${latitude},${longitude}` +
            `&radius=${radius}` +
            `&keyword=${encodeURIComponent(keywordString)}` +
            `&type=${type}` +
            `&key=${GOOGLE_PLACES_API_KEY}`;

          const response = await fetch(url);
          const data = await response.json();

          if (data.status === 'OK' && data.results) {
            data.results.forEach(place => {
              // Skip duplicates
              if (!seenPlaceIds.has(place.place_id)) {
                seenPlaceIds.add(place.place_id);
                
                // Filter to only include grocery-related places
                const types = place.types || [];
                const name = (place.name || '').toLowerCase();
                const groceryKeywords = [
                  'grocery', 'supermarket', 'hypermarket', 'convenience', 'food', 'store', 'market',
                  'mega', 'grocer', 'neighborhood', 'wholesale', 'organic', 'natural', 'health',
                  'fresh', 'produce', 'specialty', 'ethnic', 'discount', 'budget', 'value',
                  'club', 'cash', 'carry', 'dollar', 'international', 'asian', 'latin',
                  'halal', 'kosher', 'general', 'provision', 'greengrocer', 'merchant',
                  'hall', 'online', 'delivery', 'dark', 'express'
                ];
                
                const isGroceryRelated = types.some(t => 
                  groceryKeywords.some(keyword => t.toLowerCase().includes(keyword))
                ) || groceryKeywords.some(keyword => name.includes(keyword));
                
                if (isGroceryRelated) {
                  allResults.push({
                    id: place.place_id,
                    name: place.name,
                    address: place.vicinity || place.formatted_address || 'Address not available',
                    rating: place.rating || 0,
                    userRatingsTotal: place.user_ratings_total || 0,
                    distance: this.calculateDistance(latitude, longitude, place.geometry.location.lat, place.geometry.location.lng),
                    location: {
                      latitude: place.geometry.location.lat,
                      longitude: place.geometry.location.lng,
                    },
                    placeId: place.place_id,
                    photos: place.photos ? place.photos.map(photo => ({
                      photoReference: photo.photo_reference,
                      width: photo.width,
                      height: photo.height,
                    })) : [],
                    openingHours: place.opening_hours,
                    priceLevel: place.price_level,
                  });
                }
              }
            });
          }
        } catch (error) {
          console.error(`Error searching for type ${type}:`, error);
          // Continue with other types
        }
      }

      // Sort by distance
      allResults.sort((a, b) => a.distance - b.distance);
      return allResults;
    } catch (error) {
      console.error('Error searching for grocery stores:', error);
      return [];
    }
  }

  /**
   * Search for gyms by text query
   * @param {string} query - Search query
   * @param {number} latitude - User's latitude (optional, for location bias)
   * @param {number} longitude - User's longitude (optional, for location bias)
   * @returns {Promise<Array>} Array of gym places
   */
  static async searchGymsByText(query, latitude = null, longitude = null) {
    try {
      let url = `${GOOGLE_PLACES_API_BASE_URL}/textsearch/json?` +
        `query=${encodeURIComponent(query + ' gym')}` +
        `&type=gym` +
        `&key=${GOOGLE_PLACES_API_KEY}`;

      // Add location bias if provided
      if (latitude && longitude) {
        url += `&location=${latitude},${longitude}`;
      }

      const response = await fetch(url);
      const data = await response.json();

      if (data.status === 'OK' && data.results) {
        return data.results.map(place => ({
          id: place.place_id,
          name: place.name,
          address: place.formatted_address || place.vicinity || 'Address not available',
          rating: place.rating || 0,
          userRatingsTotal: place.user_ratings_total || 0,
          distance: latitude && longitude 
            ? this.calculateDistance(latitude, longitude, place.geometry.location.lat, place.geometry.location.lng)
            : null,
          location: {
            latitude: place.geometry.location.lat,
            longitude: place.geometry.location.lng,
          },
          placeId: place.place_id,
          photos: place.photos ? place.photos.map(photo => ({
            photoReference: photo.photo_reference,
            width: photo.width,
            height: photo.height,
          })) : [],
          openingHours: place.opening_hours,
          priceLevel: place.price_level,
        }));
      } else if (data.status === 'ZERO_RESULTS') {
        return [];
      } else {
        console.error('Google Places API error:', data.status, data.error_message);
        return [];
      }
    } catch (error) {
      console.error('Error searching for gyms by text:', error);
      return [];
    }
  }

  /**
   * Search for grocery stores by text query
   * @param {string} query - Search query
   * @param {number} latitude - User's latitude (optional, for location bias)
   * @param {number} longitude - User's longitude (optional, for location bias)
   * @returns {Promise<Array>} Array of grocery store places
   */
  static async searchGroceryStoresByText(query, latitude = null, longitude = null) {
    try {
      // Comprehensive grocery-related search terms - all types
      const groceryTerms = [
        // Common Store Types
        'grocery store',
        'supermarket',
        'hypermarket',
        'convenience store',
        'mini-mart',
        'corner store',
        'food store',
        'market',
        'food market',
        // Size-Based
        'mega-market',
        'small grocer',
        'neighborhood grocery',
        'large-format store',
        'wholesale store',
        // Product-Focused
        'organic market',
        'natural foods store',
        'health food store',
        'fresh food market',
        'produce market',
        'specialty grocery',
        'ethnic grocery',
        // Price / Model
        'discount grocery',
        'budget supermarket',
        'value store',
        'wholesale club',
        'cash-and-carry',
        'cash and carry',
        'dollar food store',
        // Specialty / Cultural
        'international market',
        'ethnic market',
        'Asian market',
        'Latin market',
        'Halal grocery',
        'Kosher market',
        // Traditional / Old-Style
        'general store',
        'provision store',
        'greengrocer',
        'food merchant',
        'market hall',
        // Modern Variants
        'online grocery',
        'grocery delivery service',
        'dark store',
        'express market'
      ];
      
      // Build comprehensive search query
      const searchQuery = query 
        ? `${query} ${groceryTerms.join(' ')}`
        : groceryTerms.join(' ');
      
      let url = `${GOOGLE_PLACES_API_BASE_URL}/textsearch/json?` +
        `query=${encodeURIComponent(searchQuery)}` +
        `&key=${GOOGLE_PLACES_API_KEY}`;

      // Add location bias if provided
      if (latitude && longitude) {
        url += `&location=${latitude},${longitude}`;
      }

      const response = await fetch(url);
      const data = await response.json();

      if (data.status === 'OK' && data.results) {
        // Filter results to only include grocery-related places
        const groceryTypeKeywords = [
          // Common terms
          'grocery',
          'supermarket',
          'hypermarket',
          'convenience',
          'food',
          'store',
          'market',
          // Size-based
          'mega',
          'grocer',
          'neighborhood',
          'large-format',
          'wholesale',
          // Product-focused
          'organic',
          'natural',
          'health',
          'fresh',
          'produce',
          'specialty',
          'ethnic',
          // Price/model
          'discount',
          'budget',
          'value',
          'club',
          'cash',
          'carry',
          'dollar',
          // Specialty/cultural
          'international',
          'asian',
          'latin',
          'halal',
          'kosher',
          // Traditional
          'general',
          'provision',
          'greengrocer',
          'merchant',
          'hall',
          // Modern
          'online',
          'delivery',
          'dark',
          'express'
        ];
        
        return data.results
          .filter(place => {
            const types = place.types || [];
            const name = (place.name || '').toLowerCase();
            
            // Check if place types or name contain grocery-related keywords
            const hasGroceryType = types.some(type => 
              groceryTypeKeywords.some(keyword => type.toLowerCase().includes(keyword))
            );
            
            const hasGroceryName = groceryTypeKeywords.some(keyword => 
              name.includes(keyword)
            );
            
            return hasGroceryType || hasGroceryName;
          })
          .map(place => ({
            id: place.place_id,
            name: place.name,
            address: place.formatted_address || place.vicinity || 'Address not available',
            rating: place.rating || 0,
            userRatingsTotal: place.user_ratings_total || 0,
            distance: latitude && longitude 
              ? this.calculateDistance(latitude, longitude, place.geometry.location.lat, place.geometry.location.lng)
              : null,
            location: {
              latitude: place.geometry.location.lat,
              longitude: place.geometry.location.lng,
            },
            placeId: place.place_id,
            photos: place.photos ? place.photos.map(photo => ({
              photoReference: photo.photo_reference,
              width: photo.width,
              height: photo.height,
            })) : [],
            openingHours: place.opening_hours,
            priceLevel: place.price_level,
          }));
      } else if (data.status === 'ZERO_RESULTS') {
        return [];
      } else {
        console.error('Google Places API error:', data.status, data.error_message);
        return [];
      }
    } catch (error) {
      console.error('Error searching for grocery stores by text:', error);
      return [];
    }
  }

  /**
   * Get photo URL for a place photo
   * @param {string} photoReference - Photo reference from Places API
   * @param {number} maxWidth - Maximum width (default: 400)
   * @returns {string} Photo URL
   */
  static getPhotoUrl(photoReference, maxWidth = 400) {
    return `${GOOGLE_PLACES_API_BASE_URL}/photo?` +
      `maxwidth=${maxWidth}` +
      `&photoreference=${photoReference}` +
      `&key=${GOOGLE_PLACES_API_KEY}`;
  }

  /**
   * Calculate distance between two coordinates in miles
   * Uses Haversine formula
   */
  static calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 3959; // Radius of the Earth in miles
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c; // Distance in miles
    return Math.round(distance * 10) / 10; // Round to 1 decimal place
  }

  static deg2rad(deg) {
    return deg * (Math.PI / 180);
  }

  /**
   * Get detailed information about a place including phone number and website
   * @param {string} placeId - Place ID from Google Places API
   * @returns {Promise<Object>} Place details including phone, website, etc.
   */
  static async getPlaceDetails(placeId) {
    try {
      const url = `${GOOGLE_PLACES_API_BASE_URL}/details/json?` +
        `place_id=${placeId}` +
        `&fields=name,formatted_phone_number,website,formatted_address,geometry,rating,user_ratings_total,opening_hours` +
        `&key=${GOOGLE_PLACES_API_KEY}`;

      const response = await fetch(url);
      const data = await response.json();

      if (data.status === 'OK' && data.result) {
        return {
          name: data.result.name,
          phoneNumber: data.result.formatted_phone_number || null,
          website: data.result.website || null,
          address: data.result.formatted_address || null,
          location: data.result.geometry?.location ? {
            latitude: data.result.geometry.location.lat,
            longitude: data.result.geometry.location.lng,
          } : null,
          rating: data.result.rating || 0,
          userRatingsTotal: data.result.user_ratings_total || 0,
          openingHours: data.result.opening_hours || null,
        };
      } else {
        console.error('Google Places API error:', data.status, data.error_message);
        return null;
      }
    } catch (error) {
      console.error('Error getting place details:', error);
      return null;
    }
  }
}

export default GooglePlacesService;

