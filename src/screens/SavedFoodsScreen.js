import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, ImageBackground, Image, Dimensions, Animated, RefreshControl, Alert, PanResponder } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

// Macro icons
const calIcon = require('../../assets/cal.png');
import firebaseService from '../services/firebaseService';
import { useFirebase } from '../context/FirebaseContext';
import FoodDetailPopup from '../components/FoodDetailPopup';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AnimatedButton from '../components/AnimatedButton';
import AnimatedFoodItem from '../components/AnimatedFoodItem';

const { width, height } = Dimensions.get('window');

export default function SavedFoodsScreen({ navigation }) {
  const { user } = useFirebase();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('Saved foods');
  const [savedFoods, setSavedFoods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showFoodDetail, setShowFoodDetail] = useState(false);
  const [selectedFood, setSelectedFood] = useState(null);
  const [swipeAnimations, setSwipeAnimations] = useState({});
  const [swipedItemId, setSwipedItemId] = useState(null);
  
  // Animation values
  const slideAnim = useRef(new Animated.Value(height)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const tabs = ['Saved foods'];

  const filteredFoods = savedFoods.filter(food =>
    food.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const loadSavedFoods = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const result = await firebaseService.foodService.getUserSavedFoods(user.uid);
      
      if (result.success) {
        setSavedFoods(result.data);
        console.log('Loaded saved foods:', result.data);
      } else {
        console.error('Error loading saved foods:', result.error);
        setSavedFoods([]);
      }
    } catch (error) {
      console.error('Error loading saved foods:', error);
      setSavedFoods([]);
    } finally {
      setLoading(false);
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

  // Load saved foods when component mounts or user changes
  useEffect(() => {
    loadSavedFoods();
  }, [user]);

  const handleFoodPress = (food) => {
    // Show FoodDetail popup
    setSelectedFood(food);
    setShowFoodDetail(true);
  };

  const handleCloseFoodDetail = () => {
    setShowFoodDetail(false);
    setSelectedFood(null);
  };

  const handleEditFood = (food) => {
    // For saved foods, we can edit directly in the FoodDetailPopup
    // This function is called when the edit button is pressed in the popup
    console.log('Edit food:', food);
  };


  const handleBookmark = () => {
    // Refresh the saved foods list when bookmark status changes
    loadSavedFoods();
  };


  const handleDeleteFood = async (foodOrId) => {
    try {
      console.log('🗑️ handleDeleteFood called with:', foodOrId);
      // Handle both food object and foodId string
      const foodId = typeof foodOrId === 'string' ? foodOrId : foodOrId.id;
      console.log('🗑️ Extracted foodId:', foodId);
      
      const result = await firebaseService.foodService.deleteSavedFood(foodId);
      console.log('🗑️ Delete result:', result);
      if (result.success) {
        // Remove from local state
        setSavedFoods(prev => prev.filter(food => food.id !== foodId));
        
        console.log('🗑️ Food removed from Firebase successfully');
        
        // Remove animation
        setSwipeAnimations(prev => {
          const newAnimations = { ...prev };
          delete newAnimations[foodId];
          return newAnimations;
        });
        setSwipedItemId(null);
        
        // Close the popup
        setShowFoodDetail(false);
        setSelectedFood(null);
        
        Alert.alert('Success', 'Food removed from saved foods');
      } else {
        Alert.alert('Error', 'Failed to delete food');
      }
    } catch (error) {
      console.error('Error deleting food:', error);
      Alert.alert('Error', 'Failed to delete food');
    }
  };

  const handleSaveEditFood = async (updatedFood) => {
    try {
      console.log('💾 SavedFoodsScreen - Received updated food:', updatedFood);
      console.log('💾 SavedFoodsScreen - Ingredients:', updatedFood.ingredients);
      
      // Update the saved food in Firebase
      const result = await firebaseService.foodService.updateSavedFood(updatedFood.id, updatedFood);
      console.log('💾 SavedFoodsScreen - Firebase update result:', result);
      
      if (result.success) {
        // Refresh the saved foods list
        loadSavedFoods();
        console.log('💾 SavedFoodsScreen - Successfully updated and refreshed list');
      }
    } catch (error) {
      console.error('Error updating saved food:', error);
    }
  };

  const handleAddToLoggedFoods = async (food) => {
    try {
      if (!user?.uid) {
        Alert.alert('Error', 'User not authenticated');
        return;
      }
      
      const newFood = {
        ...food,
        timestamp: new Date().toISOString(),
        date: new Date().toISOString().split('T')[0],
      };
      
      const result = await firebaseService.foodService.logFood(user.uid, newFood);
      
      if (result.success) {
        // Show success message
        Alert.alert('Success', 'Food added to your logged foods!');
      } else {
        throw new Error(result.error || 'Failed to log food');
      }
    } catch (error) {
      console.error('Error adding food to logged foods:', error);
      Alert.alert('Error', 'Failed to add food to logged foods');
    }
  };

  const handleRefresh = () => {
    loadSavedFoods();
  };

  const createSwipePanResponder = (foodId, animatedValue) => {
    
    return PanResponder.create({
      onMoveShouldSetPanResponder: (evt, gestureState) => {
        return Math.abs(gestureState.dx) > 5 && Math.abs(gestureState.dy) < 100;
      },
      onPanResponderGrant: () => {
        setSwipedItemId(foodId);
        animatedValue.setOffset(animatedValue._value);
        animatedValue.setValue(0);
      },
      onPanResponderMove: (evt, gestureState) => {
        if (gestureState.dx < 0) {
          // Smooth movement with slight resistance
          const resistance = 0.8;
          const maxSwipe = -120;
          const value = Math.max(gestureState.dx * resistance, maxSwipe);
          animatedValue.setValue(value);
        }
      },
      onPanResponderRelease: (evt, gestureState) => {
        animatedValue.flattenOffset();
        
        if (gestureState.dx < -80) {
          // Swipe left threshold reached - show delete confirmation
          // Animate to show more of the delete background
          Animated.spring(animatedValue, {
            toValue: -100,
            useNativeDriver: true,
            tension: 100,
            friction: 8,
          }).start(() => {
            Alert.alert(
              'Delete Food',
              'Are you sure you want to remove this food from your saved foods?',
              [
                {
                  text: 'Cancel',
                  style: 'cancel',
                  onPress: () => {
                    Animated.spring(animatedValue, {
                      toValue: 0,
                      useNativeDriver: true,
                      tension: 120,
                      friction: 8,
                    }).start(() => {
                      setSwipedItemId(null);
                    });
                  }
                },
                {
                  text: 'Delete',
                  style: 'destructive',
                  onPress: () => handleDeleteFood(foodId)
                }
              ]
            );
          });
        } else {
          // Snap back to original position with smooth animation
          Animated.spring(animatedValue, {
            toValue: 0,
            useNativeDriver: true,
            tension: 120,
            friction: 8,
          }).start(() => {
            setSwipedItemId(null);
          });
        }
      },
    });
  };

  return (
    <TouchableOpacity 
      style={styles.popupContainer}
      activeOpacity={1}
      onPress={() => {
        // Don't close if there's an active swipe
        if (!swipedItemId) {
          navigation.goBack();
        }
      }}
    >
      <Animated.View 
        style={[
          styles.popup, 
          { 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity 
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <Ionicons name="chevron-back" size={24} color="#000000" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Log Food</Text>
            <View style={styles.placeholder} />
          </View>

          {/* Tab Navigation */}
          <View style={styles.tabContainer}>
            <View style={styles.tabWrapper}>
              {tabs.map((tab) => (
                <TouchableOpacity
                  key={tab}
                  style={[
                    styles.tab,
                    activeTab === tab && styles.activeTab
                  ]}
                  onPress={() => setActiveTab(tab)}
                >
                  <Text style={[
                    styles.tabText,
                    activeTab === tab && styles.activeTabText
                  ]}>
                    {tab}
                  </Text>
                  {activeTab === tab && <View style={styles.tabUnderline} />}
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Search Bar */}
          <View style={styles.searchContainer}>
            <View style={styles.searchBar}>
              <Ionicons name="search" size={20} color="#9CA3AF" style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search"
                placeholderTextColor="#9CA3AF"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>
          </View>

          {/* Food List */}
          <ScrollView 
            style={styles.foodList}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.foodListContent}
            refreshControl={
              <RefreshControl
                refreshing={loading}
                onRefresh={handleRefresh}
                tintColor="#FF6B35"
              />
            }
          >
            {loading ? (
              <View style={styles.loadingState}>
                <Text style={styles.loadingText}>Loading saved foods...</Text>
              </View>
            ) : filteredFoods.length > 0 ? (
              filteredFoods.map((food, index) => {
                const translateX = swipeAnimations[food.id] || new Animated.Value(0);
                const panResponder = createSwipePanResponder(food.id, translateX);
                
                return (
                  <AnimatedFoodItem 
                    key={food.id} 
                    index={index}
                    style={styles.foodCardContainer}
                  >
                    <Animated.View
                      style={[
                        styles.foodCard,
                        {
                          transform: [{ translateX }]
                        }
                      ]}
                      {...panResponder.panHandlers}
                    >
                      <AnimatedButton 
                        style={styles.foodCardContent}
                        onPress={() => handleFoodPress(food)}
                      >
                        <View style={styles.foodInfo}>
                          <Text style={styles.foodName}>{food.name}</Text>
                          <View style={styles.caloriesContainer}>
                            <Image source={calIcon} style={{ width: 16, height: 16 }} resizeMode="contain" />
                            <Text style={styles.caloriesText}>{food.calories} cal</Text>
                          </View>
                        </View>
                        <AnimatedButton 
                          style={styles.addButton}
                          onPress={() => handleAddToLoggedFoods(food)}
                        >
                          <Ionicons name="add" size={20} color="#FFFFFF" />
                        </AnimatedButton>
                      </AnimatedButton>
                    </Animated.View>
                    
                    {/* Delete background */}
                    <TouchableOpacity 
                      style={[
                        styles.deleteBackground,
                        swipedItemId === food.id && styles.deleteBackgroundActive
                      ]}
                      onPress={() => {
                        if (swipedItemId === food.id) {
                          console.log('🗑️ Delete background pressed!');
                          handleDeleteFood(food.id);
                        }
                      }}
                      activeOpacity={swipedItemId === food.id ? 0.8 : 1}
                      disabled={swipedItemId !== food.id}
                    >
                      <Ionicons name="trash" size={24} color="#FFFFFF" />
                    </TouchableOpacity>
                  </AnimatedFoodItem>
                );
              })
            ) : (
              <View style={styles.emptyState}>
                <View style={styles.emptyIconContainer}>
                  <Ionicons name="bookmark-outline" size={48} color="#9CA3AF" />
                </View>
                <Text style={styles.emptyTitle}>No saved foods yet</Text>
                <Text style={styles.emptySubtitle}>Save foods from the database to see them here</Text>
              </View>
            )}
          </ScrollView>
        </View>

        {/* Food Detail Popup */}
        <FoodDetailPopup
          visible={showFoodDetail}
          food={selectedFood}
          onClose={handleCloseFoodDetail}
          onEdit={handleEditFood}
          onDelete={handleDeleteFood}
          onBookmark={handleBookmark}
          isLogged={false}
        />
      </Animated.View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  popupContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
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
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F2F2F7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    color: '#000000',
    fontSize: 20,
    fontWeight: '700',
  },
  placeholder: {
    width: 40,
  },
  tabContainer: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  tabWrapper: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
  },
  tab: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    position: 'relative',
  },
  activeTab: {
    // Active tab styling handled by text color
  },
  tabText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#6B7280',
  },
  activeTabText: {
    color: '#FF6B35',
    fontWeight: '600',
  },
  tabUnderline: {
    position: 'absolute',
    bottom: 0,
    left: 16,
    right: 16,
    height: 2,
    backgroundColor: '#FF6B35',
    borderRadius: 1,
  },
  searchContainer: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F2F2F7',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#000000',
  },
  foodList: {
    flex: 1,
    paddingHorizontal: 20,
  },
  foodListContent: {
    paddingBottom: 20,
  },
  foodCardContainer: {
    position: 'relative',
    marginBottom: 12,
    overflow: 'hidden',
  },
  foodCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    zIndex: 2,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  foodCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  deleteBackground: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 100,
    backgroundColor: '#FF3B30',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
    shadowColor: '#FF3B30',
    shadowOffset: { width: -2, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  deleteBackgroundActive: {
    backgroundColor: '#FF3B30',
    shadowOpacity: 0.5,
  },
  foodInfo: {
    flex: 1,
  },
  foodName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
    marginBottom: 8,
  },
  caloriesContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  caloriesText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 6,
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FF6B35',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#F2F2F7',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  loadingState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    color: '#6B7280',
    fontSize: 16,
    textAlign: 'center',
  },
});
