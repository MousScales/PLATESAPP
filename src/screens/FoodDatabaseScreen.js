import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Image, ImageBackground, Dimensions, Animated, ActivityIndicator, RefreshControl, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import FoodDetailPopup from '../components/FoodDetailPopup';

// Macro icons
const proteinIcon = require('../../assets/protein.png');
const carbsIcon = require('../../assets/carbs.png');
const calIcon = require('../../assets/cal.png');
import foodDatabaseService from '../services/foodDatabaseService';
import { useFirebase } from '../context/FirebaseContext';
import firebaseService from '../services/firebaseService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AnimatedButton from '../components/AnimatedButton';
import AnimatedFoodItem from '../components/AnimatedFoodItem';

const { width, height } = Dimensions.get('window');

export default function FoodDatabaseScreen({ navigation }) {
  const { user } = useFirebase();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFood, setSelectedFood] = useState(null);
  const [showFoodDetail, setShowFoodDetail] = useState(false);
  const [foodDatabase, setFoodDatabase] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMoreData, setHasMoreData] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  
  // Animation values
  const slideAnim = useRef(new Animated.Value(height)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;


  // Load initial data
  useEffect(() => {
    loadInitialData();
  }, []);

  // Search foods when query changes
  useEffect(() => {
    if (searchQuery.trim() === '') {
      loadInitialData();
    } else {
      searchFoods(1, false);
    }
  }, [searchQuery]);

  // Load more foods when scrolling
  const loadMoreFoods = () => {
    console.log('loadMoreFoods called - loadingMore:', loadingMore, 'hasMoreData:', hasMoreData, 'selectedCategory:', selectedCategory);
    
    if (loadingMore || !hasMoreData) {
      console.log('loadMoreFoods blocked - loadingMore:', loadingMore, 'hasMoreData:', hasMoreData);
      return;
    }
    
    const nextPage = currentPage + 1;
    console.log('Loading more foods - nextPage:', nextPage, 'isSearching:', isSearching);
    setCurrentPage(nextPage);
    
    if (isSearching) {
      searchFoods(nextPage, true);
    } else {
      loadFoodsByCategory(selectedCategory, nextPage, true);
    }
  };

  const loadInitialData = async () => {
    console.log('FoodDatabaseScreen: Loading initial data');
    setLoading(true);
    try {
      const [result, categoriesData] = await Promise.all([
        foodDatabaseService.getPopularFoods(20, 1),
        foodDatabaseService.getCategories()
      ]);
      console.log('FoodDatabaseScreen: Initial foods loaded:', result.foods.length, 'hasMore:', result.hasMore);
      console.log('FoodDatabaseScreen: Categories received:', categoriesData);
      setFoodDatabase(result.foods);
      // Remove any duplicates from categories
      const uniqueCategories = [...new Set(categoriesData)];
      console.log('FoodDatabaseScreen: Unique categories:', uniqueCategories);
      setCategories(uniqueCategories);
      setCurrentPage(1);
      setHasMoreData(result.hasMore);
    } catch (error) {
      console.error('Error loading initial data:', error);
    } finally {
      setLoading(false);
    }
  };

  const searchFoods = async (page = 1, append = false) => {
    if (searchQuery.trim() === '') return;
    
    console.log('FoodDatabaseScreen: Searching for:', searchQuery, 'page:', page);
    
    if (page === 1) {
      setLoading(true);
      setIsSearching(true);
    } else {
      setLoadingMore(true);
    }
    
    try {
      const result = await foodDatabaseService.searchFoods(searchQuery, 20, page);
      console.log('FoodDatabaseScreen: Received foods:', result.foods.length, 'hasMore:', result.hasMore);
      
      if (append) {
        setFoodDatabase(prev => [...prev, ...result.foods]);
      } else {
        setFoodDatabase(result.foods);
        setCurrentPage(1);
      }
      
      setHasMoreData(result.hasMore);
    } catch (error) {
      console.error('Error searching foods:', error);
    } finally {
      setLoading(false);
      setLoadingMore(false);
      setIsSearching(false);
    }
  };

  const loadFoodsByCategory = async (category, page = 1, append = false) => {
    console.log('loadFoodsByCategory called - category:', category, 'page:', page, 'append:', append);
    setSelectedCategory(category);
    
    if (page === 1) {
      setLoading(true);
    } else {
      setLoadingMore(true);
    }
    
    try {
      let result;
      if (category === 'All') {
        console.log('Loading popular foods for page:', page);
        result = await foodDatabaseService.getPopularFoods(20, page);
      } else {
        console.log('Loading category foods for:', category, 'page:', page);
        result = await foodDatabaseService.getFoodsByCategory(category, 20, page);
      }
      
      console.log('Received foods:', result.foods.length, 'hasMore:', result.hasMore, 'for page:', page);
      
      if (append) {
        setFoodDatabase(prev => {
          const newFoods = [...prev, ...result.foods];
          console.log('Appending foods - total now:', newFoods.length);
          return newFoods;
        });
      } else {
        setFoodDatabase(result.foods);
        setCurrentPage(1);
      }
      
      console.log('Setting hasMoreData to:', result.hasMore);
      setHasMoreData(result.hasMore);
    } catch (error) {
      console.error('Error loading foods by category:', error);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    setCurrentPage(1);
    setHasMoreData(true);
    await loadInitialData();
    setRefreshing(false);
  };

  const handleFoodPress = (food) => {
    setSelectedFood(food);
    setShowFoodDetail(true);
  };

  const handleCloseFoodDetail = () => {
    setShowFoodDetail(false);
    setSelectedFood(null);
  };

  const handleAddToLoggedFoods = async (food) => {
    console.log('🍽️ handleAddToLoggedFoods called with food:', food.name);
    try {
      if (!user?.uid) {
        console.error('❌ User not authenticated');
        Alert.alert('Error', 'User not authenticated');
        return;
      }
      
      console.log('✅ User authenticated:', user.uid);
      
      // Get current date in local timezone (not UTC)
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const localDate = `${year}-${month}-${day}`;
      
      const newFood = {
        ...food,
        timestamp: now.toISOString(),
        date: localDate, // Use local date, not UTC date
      };
      
      console.log('📤 Logging food for date:', localDate);
      const result = await firebaseService.foodService.logFood(user.uid, newFood);
      console.log('📋 Result:', result);
      
      if (result.success) {
        console.log('✅ Food logged successfully');
        // Close the popup if it's open
        setShowFoodDetail(false);
        setSelectedFood(null);
        
        // Show success alert
        Alert.alert('Success', 'Food logged successfully!', [
          {
            text: 'OK',
            onPress: () => {
              // Navigate back to HomeScreen to show the added food
              navigation.goBack();
            }
          }
        ]);
      } else {
        throw new Error(result.error || 'Failed to log food');
      }
    } catch (error) {
      console.error('❌ Error adding food to logged foods:', error);
      Alert.alert('Error', 'Failed to add food to logged foods: ' + error.message);
    }
  };

  // Animation effects
  useEffect(() => {
    // Start with popup off-screen
    slideAnim.setValue(height);
    
    // Slide up and fade in animation
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      })
    ]).start();
  }, []);

  const handleEditFood = (food) => {
    setShowFoodDetail(false);
    navigation.navigate('EditFood', { foodItem: food });
  };

  const handleDeleteFood = (food) => {
    // Handle food deletion logic here
    console.log('Delete food:', food);
    setShowFoodDetail(false);
    setSelectedFood(null);
  };

  const getCategoryColor = (category) => {
    const colors = {
      'All': '#6B7280',
      'Fruits': '#F97316',
      'Vegetables': '#10B981',
      'Meat & Poultry': '#EF4444',
      'Seafood': '#0EA5E9',
      'Dairy': '#06B6D4',
      'Grains': '#F59E0B',
      'Nuts & Seeds': '#8B5CF6',
    };
    return colors[category] || '#6B7280';
  };

  const getCategoryIcon = (category) => {
    const icons = {
      'All': 'grid',
      'Fruits': 'leaf',
      'Vegetables': 'nutrition',
      'Meat & Poultry': 'restaurant',
      'Seafood': 'fish',
      'Dairy': 'cafe',
      'Grains': 'pizza',
      'Nuts & Seeds': 'ellipse',
    };
    return icons[category] || 'grid';
  };

  return (
    <View style={styles.popupContainer}>
      <TouchableOpacity 
        style={StyleSheet.absoluteFill}
        activeOpacity={1}
        onPress={() => navigation.goBack()}
      />
      <Animated.View 
        style={[
          styles.popup, 
          { 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        <ImageBackground 
          source={require('../../wallpaper.png')}
          style={styles.popup}
          resizeMode="cover"
        >
          <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
              <TouchableOpacity 
                style={styles.backButton}
                onPress={() => navigation.goBack()}
              >
                <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>Food Database</Text>
              <View style={styles.placeholder} />
            </View>


            {/* Search Bar */}
            <View style={styles.searchContainer}>
              <View style={styles.searchBar}>
                <Ionicons name="search" size={20} color="#6B7280" style={styles.searchIcon} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search food database..."
                  placeholderTextColor="#9CA3AF"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity 
                    onPress={() => setSearchQuery('')}
                    style={styles.clearButton}
                  >
                    <Ionicons name="close-circle" size={20} color="#6B7280" />
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Category Filter */}
            <View style={styles.filterContainer}>
              <Text style={styles.filterTitle}>Categories</Text>
              <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false}
                style={styles.categoryContainer}
                contentContainerStyle={styles.categoryContent}
              >
                {categories.map((category, index) => (
                  <TouchableOpacity
                    key={`${category}-${index}`}
                    style={[
                      styles.categoryButton,
                      selectedCategory === category && styles.categoryButtonActive
                    ]}
                    onPress={() => loadFoodsByCategory(category)}
                  >
                    <Ionicons 
                      name={getCategoryIcon(category)} 
                      size={16} 
                      color={selectedCategory === category ? "#FFFFFF" : "#9CA3AF"} 
                      style={styles.categoryIcon}
                    />
                    <Text style={[
                      styles.categoryButtonText,
                      selectedCategory === category && styles.categoryButtonTextActive
                    ]}>
                      {category}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Food List */}
            <ScrollView 
              style={styles.foodList}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.foodListContent}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={handleRefresh}
                  tintColor="#FFFFFF"
                />
              }
              onEndReached={loadMoreFoods}
              onEndReachedThreshold={0.5}
            >
              {loading ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="large" color="#FFFFFF" />
                  <Text style={styles.loadingText}>Loading foods...</Text>
                </View>
              ) : foodDatabase.length > 0 ? (
                foodDatabase.map((food, index) => (
                  <AnimatedFoodItem key={food.id} index={index} style={styles.foodCardWrapper}>
                    <View style={styles.foodCard}>
                      <TouchableOpacity 
                        style={styles.foodCardContent}
                        onPress={() => {
                          console.log('📱 Card pressed for:', food.name);
                          handleFoodPress(food);
                        }}
                        activeOpacity={0.9}
                      >
                        {/* Food Image */}
                        <View style={styles.foodImageContainer}>
                          {food.image ? (
                            <Image 
                              source={{ uri: food.image }} 
                              style={styles.foodImage}
                              resizeMode="cover"
                            />
                          ) : (
                            <View style={styles.placeholderImage}>
                              <Ionicons name="image-outline" size={32} color="#9CA3AF" />
                            </View>
                          )}
                        </View>

                        {/* Food Info */}
                        <View style={styles.foodInfo}>
                          {/* Name and Category */}
                          <View style={styles.foodHeader}>
                            <Text style={styles.foodName} numberOfLines={2}>{food.name}</Text>
                            {food.category && (
                              <View style={[styles.categoryBadge, { backgroundColor: getCategoryColor(food.category) }]}>
                                <Text style={styles.categoryText}>{food.category}</Text>
                              </View>
                            )}
                          </View>

                          {/* Serving Size */}
                          {food.serving && (
                            <Text style={styles.foodServing} numberOfLines={1}>{food.serving}</Text>
                          )}

                          {/* Macros */}
                          <View style={styles.macrosRow}>
                            <View style={styles.macroItem}>
                              <Image source={calIcon} style={{ width: 16, height: 16 }} resizeMode="contain" />
                              <Text style={styles.macroValue}>{food.calories}</Text>
                            </View>
                            <View style={styles.macroItem}>
                              <Image source={proteinIcon} style={{ width: 16, height: 16 }} resizeMode="contain" />
                              <Text style={styles.macroValue}>{food.protein}g</Text>
                            </View>
                            <View style={styles.macroItem}>
                              <Image source={carbsIcon} style={{ width: 16, height: 16 }} resizeMode="contain" />
                              <Text style={styles.macroValue}>{food.carbs}g</Text>
                            </View>
                            <View style={styles.macroItem}>
                              <Ionicons name="water" size={16} color="#2196F3" />
                              <Text style={styles.macroValue}>{food.fat}g</Text>
                            </View>
                          </View>
                        </View>

                        {/* Add Button */}
                        <TouchableOpacity 
                          style={styles.addButton}
                          onPress={(e) => {
                            console.log('🔘 Plus button pressed for:', food.name);
                            if (e && typeof e.stopPropagation === 'function') {
                              e.stopPropagation();
                            }
                            handleAddToLoggedFoods(food);
                          }}
                          onPressIn={(e) => {
                            if (e && typeof e.stopPropagation === 'function') {
                              e.stopPropagation();
                            }
                          }}
                        >
                          <Ionicons name="add" size={24} color="#FFFFFF" />
                        </TouchableOpacity>
                      </TouchableOpacity>
                    </View>
                  </AnimatedFoodItem>
                ))
              ) : (
                <View style={styles.emptyState}>
                  <View style={styles.emptyIconContainer}>
                    <Ionicons name="search" size={48} color="#9CA3AF" />
                  </View>
                  <Text style={styles.emptyTitle}>No foods found</Text>
                  <Text style={styles.emptySubtitle}>
                    {searchQuery ? 'Try a different search term' : 'No foods available'}
                  </Text>
                </View>
              )}
              
              {/* Load More Indicator */}
              {loadingMore && (
                <View style={styles.loadingMoreContainer}>
                  <ActivityIndicator size="small" color="#FFFFFF" />
                  <Text style={styles.loadingMoreText}>Loading more foods...</Text>
                </View>
              )}
              
              {/* Load More Button (for testing) */}
              {hasMoreData && !loadingMore && (
                <TouchableOpacity 
                  style={styles.loadMoreButton}
                  onPress={loadMoreFoods}
                >
                  <Text style={styles.loadMoreButtonText}>Load More Foods</Text>
                </TouchableOpacity>
              )}
              
              {/* End of List Indicator */}
              {!hasMoreData && foodDatabase.length > 0 && (
                <View style={styles.endOfListContainer}>
                  <Text style={styles.endOfListText}>No more foods to load</Text>
                </View>
              )}
            </ScrollView>
          </View>
        </ImageBackground>
      </Animated.View>
      
      {/* Food Detail Popup */}
      <FoodDetailPopup
        visible={showFoodDetail}
        food={selectedFood}
        onClose={handleCloseFoodDetail}
        onEdit={handleEditFood}
        onDelete={handleDeleteFood}
        onBookmark={handleAddToLoggedFoods}
        isLogged={false}
        showLogButton={true}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  popupContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  popup: {
    width: '100%',
    height: height * 0.90,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 20,
  },
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255, 255, 255, 0.2)',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
  },
  placeholder: {
    width: 40,
  },
  searchContainer: {
    paddingHorizontal: 20,
    marginTop: 20,
    marginBottom: 20,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F2F2F7',
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: '#E5E5E7',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#000000',
  },
  clearButton: {
    marginLeft: 8,
  },
  foodList: {
    flex: 1,
    paddingHorizontal: 20,
  },
  foodListContent: {
    paddingBottom: 20,
  },
  foodCardWrapper: {
    marginBottom: 12,
  },
  foodCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    marginBottom: 0,
    borderWidth: 0.5,
    borderColor: '#E5E5E7',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  foodCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  foodImageContainer: {
    width: 80,
    height: 80,
    borderRadius: 12,
    overflow: 'hidden',
    marginRight: 12,
    backgroundColor: '#F2F2F7',
  },
  foodImage: {
    width: '100%',
    height: '100%',
  },
  placeholderImage: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F2F2F7',
  },
  foodInfo: {
    flex: 1,
    marginRight: 8,
  },
  foodHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 4,
    gap: 8,
  },
  foodName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
    flex: 1,
    lineHeight: 20,
  },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  categoryText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  foodServing: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
    marginBottom: 6,
  },
  macrosRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  macroItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  macroValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#000000',
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FF6B35',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#FF6B35',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingVertical: 60,
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    marginTop: 8,
    textAlign: 'center',
  },
  filterContainer: {
    marginBottom: 20,
  },
  filterTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
    marginBottom: 12,
    paddingHorizontal: 20,
  },
  categoryContainer: {
    marginBottom: 0,
  },
  categoryContent: {
    paddingHorizontal: 20,
    gap: 12,
  },
  categoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 25,
    backgroundColor: '#F2F2F7',
    borderWidth: 0.5,
    borderColor: '#E5E5E7',
    gap: 8,
  },
  categoryButtonActive: {
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderColor: '#007AFF',
  },
  categoryIcon: {
    marginRight: 4,
  },
  categoryButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#8E8E93',
  },
  categoryButtonTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    fontSize: 16,
    color: '#8E8E93',
    marginTop: 12,
  },
  foodBrand: {
    fontSize: 12,
    color: '#8E8E93',
    marginTop: 2,
  },
  loadingMoreContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
    gap: 8,
  },
  loadingMoreText: {
    fontSize: 14,
    color: '#8E8E93',
  },
  endOfListContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  endOfListText: {
    fontSize: 12,
    color: '#8E8E93',
    fontStyle: 'italic',
  },
  loadMoreButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    alignSelf: 'center',
    marginVertical: 20,
  },
  loadMoreButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

