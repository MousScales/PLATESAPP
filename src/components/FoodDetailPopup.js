import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Modal, 
  Animated, 
  Easing,
  Dimensions,
  ScrollView,
  TextInput,
  Alert,
  Image,
  ImageBackground,
  Linking
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ImageUploadService from '../services/imageUploadService';

// Macro icons
const proteinIcon = require('../../assets/protein.png');
const carbsIcon = require('../../assets/carbs.png');
const calIcon = require('../../assets/cal.png');
// Micronutrient icons
const fiberIcon = require('../../assets/fiber.png');
const sugarIcon = require('../../assets/sugar.png');
const sodiumIcon = require('../../assets/sodium.avif');
import * as ImagePicker from 'expo-image-picker';
import firebaseService from '../services/firebaseService';
import { useFirebase } from '../context/FirebaseContext';
import AnimatedButton from './AnimatedButton';
import IngredientMacroPopup from './IngredientMacroPopup';

const { width, height } = Dimensions.get('window');

export default function FoodDetailPopup({ visible, food, onClose, onEdit, onDelete, onBookmark, onShare, isLogged = false, showLogButton = false }) {
  const { user } = useFirebase();
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedCalories, setEditedCalories] = useState('');
  const [editedProtein, setEditedProtein] = useState('');
  const [editedCarbs, setEditedCarbs] = useState('');
  const [editedFat, setEditedFat] = useState('');
  const [editedFiber, setEditedFiber] = useState('');
  const [editedSugar, setEditedSugar] = useState('');
  const [editedSodium, setEditedSodium] = useState('');
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [ingredientsList, setIngredientsList] = useState([]);
  const [showIngredientPopup, setShowIngredientPopup] = useState(false);
  const [editingIngredientIndex, setEditingIngredientIndex] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [servingSize, setServingSize] = useState(''); // No default serving size
  const [originalServingSize, setOriginalServingSize] = useState('');
  const slideAnim = useRef(new Animated.Value(height)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Load saved image from AsyncStorage on mount
  useEffect(() => {
    const loadSavedImage = async () => {
      try {
        const savedImage = await AsyncStorage.getItem('foodDetailPopup_tempImage');
        if (savedImage && !food?.image) {
          setSelectedImage(savedImage);
        }
      } catch (error) {
        console.error('Error loading saved image:', error);
      }
    };
    if (visible) {
      loadSavedImage();
    }
  }, [visible]);

  // Save image to AsyncStorage whenever it changes (if it's a local URI)
  useEffect(() => {
    const saveImageToStorage = async () => {
      if (selectedImage && (selectedImage.startsWith('file://') || selectedImage.startsWith('content://'))) {
        try {
          await AsyncStorage.setItem('foodDetailPopup_tempImage', selectedImage);
        } catch (error) {
          console.error('Error saving image to storage:', error);
        }
      } else if (!selectedImage) {
        // Clear storage when image is removed
        try {
          await AsyncStorage.removeItem('foodDetailPopup_tempImage');
        } catch (error) {
          console.error('Error clearing image from storage:', error);
        }
      }
    };
    if (visible) {
      saveImageToStorage();
    }
  }, [selectedImage, visible]);

  useEffect(() => {
    if (visible) {
      setShowModal(true);
      // Initialize edited values when food changes
      if (food) {
        setEditedCalories(food.calories?.toString() || '');
        setEditedProtein(food.protein?.toString() || '');
        setEditedCarbs(food.carbs?.toString() || '');
        setEditedFat(food.fat?.toString() || '');
        setEditedFiber(food.fiber?.toString() || '0');
        setEditedSugar(food.sugar?.toString() || '0');
        setEditedSodium(food.sodium?.toString() || '0');
        setIngredientsList(safeGetIngredientsArray(food));
        setSelectedImage(food.image || null);
        // Always start with unfilled bookmark - user can choose to fill it
        setIsBookmarked(false);
        // Initialize serving size from food data
        // For image scans, barcode, and food label, default to "1" (entire image/serving)
        let foodServingSize = food.servingSize || food.serving || '';
        const isImageOrBarcodeScan = food.scanType && (
          food.scanType === 'food_analysis' || 
          food.scanType === 'barcode' || 
          food.scanType === 'food-label' || 
          food.scanType === 'library_upload' ||
          food.scanType === 'nutrition_label_barcode' ||
          food.scanType === 'nutrition_label'
        );
        if (isImageOrBarcodeScan && (!foodServingSize || foodServingSize === '')) {
          // For image/barcode/food label scans, default to "1" (entire image/serving)
          foodServingSize = '1';
        }
        setServingSize(foodServingSize);
        setOriginalServingSize(foodServingSize);
      }
      // Start with popup off-screen
      slideAnim.setValue(height);
      fadeAnim.setValue(0);
      
      // Slide up and fade in animation with spring effect
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        })
      ]).start();
    } else {
      // Slide down and fade out animation with spring effect
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: height,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 250,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        })
      ]).start(() => {
        setShowModal(false);
        setIsEditing(false);
      });
    }
  }, [visible, food]);

  const handleClose = () => {
    onClose();
  };

  const handleEdit = () => {
    onEdit(food);
  };

  const handleDelete = () => {
    console.log('🗑️ FoodDetailPopup handleDelete called with food:', food);
    console.log('🗑️ FoodDetailPopup onDelete function:', onDelete);
    if (onDelete) {
      onDelete(food);
    } else {
      console.log('🗑️ No onDelete function provided');
    }
  };

  const handleFixIssue = () => {
    setIsEditing(true);
  };

  const handlePostFood = () => {
    if (onShare) {
      onShare(food);
    } else {
      Alert.alert(
        'Post Food',
        'Would you like to share this food with the community?',
        [
          {
            text: 'Cancel',
            style: 'cancel',
          },
          {
            text: 'Post',
            onPress: () => {
              // Navigate to posting screen or show posting modal
              Alert.alert('Success', 'Your food has been posted to the community feed!');
            },
          },
        ]
      );
    }
  };

  const handleSaveChanges = () => {
    // Validate inputs
    if (!editedCalories || !editedProtein || !editedCarbs || !editedFat) {
      Alert.alert('Error', 'Please enter all macro values');
      return;
    }

    // Validate numeric inputs
    const caloriesNum = parseFloat(editedCalories);
    const proteinNum = parseFloat(editedProtein);
    const carbsNum = parseFloat(editedCarbs);
    const fatNum = parseFloat(editedFat);
    const fiberNum = parseFloat(editedFiber) || 0;
    const sugarNum = parseFloat(editedSugar) || 0;
    const sodiumNum = parseFloat(editedSodium) || 0;

    if (isNaN(caloriesNum) || isNaN(proteinNum) || isNaN(carbsNum) || isNaN(fatNum)) {
      Alert.alert('Error', 'Please enter valid numbers for macros');
      return;
    }

    // Update the food object with new values
    food.calories = caloriesNum;
    food.protein = proteinNum;
    food.carbs = carbsNum;
    food.fat = fatNum;
    food.fiber = fiberNum;
    food.sugar = sugarNum;
    food.sodium = sodiumNum;
    food.ingredients = ingredientsList.filter(ing => ing.trim() !== '');

    // Exit editing mode
    setIsEditing(false);
    
    // Show success message
    Alert.alert('Success', 'Macros and ingredients updated successfully!');
  };

  const handleCancelEdit = () => {
    // Reset to original values
    setEditedCalories(food.calories?.toString() || '');
    setEditedProtein(food.protein?.toString() || '');
    setEditedCarbs(food.carbs?.toString() || '');
    setEditedFat(food.fat?.toString() || '');
    setEditedFiber(food.fiber?.toString() || '0');
    setEditedSugar(food.sugar?.toString() || '0');
    setEditedSodium(food.sodium?.toString() || '0');
    setIngredientsList(safeGetIngredientsArray(food));
    setServingSize('');
    setIsEditing(false);
  };


  const handleServingSizeChange = (text) => {
    console.log('handleServingSizeChange called with:', text);
    
    // Allow empty input - don't force a default value
    if (text === '' || text === null || text === undefined) {
      setServingSize('');
      return;
    }
    
    const newSize = parseFloat(text);
    if (isNaN(newSize) || newSize <= 0) {
      setServingSize(text); // Keep the text as is for partial input
      return;
    }
    
    console.log('newSize:', newSize);
    setServingSize(newSize);
  };

  const handleRefreshMacros = () => {
    const newSize = parseFloat(servingSize);
    if (isNaN(newSize) || newSize <= 0) {
      Alert.alert('Invalid Input', 'Please enter a valid serving size');
      return;
    }
    
    // Auto-adjust macros based on new serving size (assuming original is per 100g)
    const multiplier = newSize / 100; // Convert to multiplier based on 100g
    console.log('Refreshing macros with multiplier:', multiplier);
    
    const newCalories = (food.calories * multiplier).toFixed(0);
    const newProtein = (food.protein * multiplier).toFixed(1);
    const newCarbs = (food.carbs * multiplier).toFixed(1);
    const newFat = (food.fat * multiplier).toFixed(1);
    
    // Update both the food object and edited values
    food.calories = parseFloat(newCalories);
    food.protein = parseFloat(newProtein);
    food.carbs = parseFloat(newCarbs);
    food.fat = parseFloat(newFat);
    
    setEditedCalories(newCalories);
    setEditedProtein(newProtein);
    setEditedCarbs(newCarbs);
    setEditedFat(newFat);
    
    console.log('Macros refreshed:', { newCalories, newProtein, newCarbs, newFat });
  };

  const handleLogFood = () => {
    // This is for the "Log" button - logs the food to today's diary
    if (onBookmark) {
      onBookmark(food);
    }
  };

  const handleBookmark = async () => {
    try {
      if (!user) {
        Alert.alert('Error', 'Please log in to save foods');
        return;
      }

      const userId = user.uid;
      
      if (isBookmarked) {
        // Unsave the food - remove from saved foods
        if (food.id) {
          const result = await firebaseService.foodService.deleteSavedFood(food.id);
          if (result.success) {
            setIsBookmarked(false);
            Alert.alert('Success', 'Food removed from your saved foods list!');
            // Call the onBookmark callback to refresh the saved foods list
            if (onBookmark) {
              onBookmark();
            }
          } else {
            Alert.alert('Error', `Failed to remove food: ${result.error || 'Unknown error'}`);
          }
        } else {
          // If no ID, just toggle the state
          setIsBookmarked(false);
        }
      } else {
        // Upload image to Firebase Storage if it's a local URI
        let imageUrl = selectedImage || food.image || null;
        
        // Only upload if it's a local URI (file:// or content://)
        // If it's already a Firebase Storage URL (http:// or https://), use it as-is
        if (imageUrl && (imageUrl.startsWith('file://') || imageUrl.startsWith('content://'))) {
          console.log('📤 Uploading food image to Firebase Storage...');
          const foodId = Date.now().toString();
          const uploadResult = await ImageUploadService.uploadImage(imageUrl, userId, 'food', foodId);
          if (uploadResult.success && uploadResult.url) {
            imageUrl = uploadResult.url;
            console.log('✅ Food image uploaded:', imageUrl);
          } else {
            console.error('❌ Failed to upload food image:', uploadResult.error);
            // Set to null if upload fails - don't save local URI that won't work after refresh
            imageUrl = null;
          }
        } else if (imageUrl && (imageUrl.startsWith('http://') || imageUrl.startsWith('https://'))) {
          // Already a Firebase Storage URL, use it as-is
          console.log('✅ Using existing Firebase Storage URL:', imageUrl);
        }
        
        // Save the food
        const foodData = {
          name: food.name || 'Unknown Food',
          calories: food.calories || 0,
          protein: food.protein || 0,
          carbs: food.carbs || 0,
          fat: food.fat || 0,
          fiber: food.fiber || 0,
          sugar: food.sugar || 0,
          sodium: food.sodium || 0,
          serving: food.serving || '1 serving',
          brand: food.brand || '',
          barcode: food.barcode || null,
          image: imageUrl,
          ingredients: ingredientsList,
          scanType: food.scanType || 'manual'
        };

        // Save to Firebase
        const result = await firebaseService.foodService.saveFoodForUser(userId, foodData);
        
        if (result.success) {
          setIsBookmarked(true);
          // Update the food object with the new ID for future unsaving
          food.id = result.id;
          // Clear temporary image from AsyncStorage after successful save
          try {
            await AsyncStorage.removeItem('foodDetailPopup_tempImage');
          } catch (error) {
            console.error('Error clearing temp image:', error);
          }
          Alert.alert('Success', 'Food saved to your saved foods list!');
          // Call the onBookmark callback to refresh the saved foods list
          if (onBookmark) {
            onBookmark();
          }
        } else {
          Alert.alert('Error', `Failed to save food: ${result.error || 'Unknown error'}`);
        }
      }
    } catch (error) {
      console.error('Error with bookmark:', error);
      Alert.alert('Error', 'Failed to update bookmark. Please try again.');
    }
  };

  const getCurrentTime = () => {
    const now = new Date();
    return now.toLocaleTimeString('en-US', { 
      hour: 'numeric', 
      minute: '2-digit',
      hour12: true 
    });
  };

  const safeGetIngredients = (foodItem) => {
    if (!foodItem || !foodItem.ingredients) return '';
    if (Array.isArray(foodItem.ingredients)) {
      return foodItem.ingredients.join(', ');
    }
    if (typeof foodItem.ingredients === 'string') {
      return foodItem.ingredients;
    }
    return '';
  };

  const safeGetIngredientsArray = (foodItem) => {
    if (!foodItem || !foodItem.ingredients) return [];
    if (Array.isArray(foodItem.ingredients)) {
      // Check if it's an array of objects (with macros) or strings
      return foodItem.ingredients.map(ing => {
        if (typeof ing === 'string') {
          // Convert string to object
          return { name: ing, calories: 0, protein: 0, carbs: 0, fat: 0 };
        }
        return ing;
      });
    }
    if (typeof foodItem.ingredients === 'string') {
      return foodItem.ingredients.split(',').map(i => ({
        name: i.trim(),
        calories: 0,
        protein: 0,
        carbs: 0,
        fat: 0
      })).filter(i => i.name);
    }
    return [];
  };

  // Image handling functions
  const handleImageSelection = () => {
    Alert.alert(
      'Select Image',
      'Choose an option',
      [
        { text: 'Camera', onPress: openCamera },
        { text: 'Photo Library', onPress: openImageLibrary },
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  const openCamera = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Camera permission is needed to take photos');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setSelectedImage(result.assets[0].uri);
        // Update the food object with new image
        if (food) {
          food.image = result.assets[0].uri;
        }
      }
    } catch (error) {
      console.error('Error taking photo:', error);
      Alert.alert('Error', 'Failed to take photo');
    }
  };

  const openImageLibrary = async () => {
    console.log('=== Starting image library process (FoodDetailPopup) ===');
    
    try {
      // Check if ImagePicker is available
      if (!ImagePicker || !ImagePicker.launchImageLibraryAsync) {
        console.error('ImagePicker not available');
        Alert.alert('Error', 'Image picker is not available on this device.');
        return;
      }

      console.log('ImagePicker is available, launching library...');
      
      // Use minimal configuration for stability
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'Images',
        allowsEditing: false,
        quality: 0.8,
        exif: false,
      });

      console.log('Image picker completed, result:', result);

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const selectedAsset = result.assets[0];
        console.log('Successfully selected asset:', selectedAsset);
        
        setSelectedImage(selectedAsset.uri);
        // Update the food object with new image
        if (food) {
          food.image = selectedAsset.uri;
        }
      } else {
        console.log('Image picker was cancelled or no assets selected');
      }
    } catch (error) {
      console.error('=== Image library error (FoodDetailPopup) ===');
      console.error('Error message:', error.message);
      console.error('Error code:', error.code);
      console.error('Error stack:', error.stack);
      
      Alert.alert(
        'Error', 
        'Unable to open photo library. Please check your device permissions and try again.',
        [
          { text: 'OK' },
          { text: 'Settings', onPress: () => {
            Linking.openSettings();
          }}
        ]
      );
    }
  };

  const removeImage = async () => {
    setSelectedImage(null);
    // Update the food object to remove image
    if (food) {
      food.image = null;
    }
    // Clear from AsyncStorage
    try {
      await AsyncStorage.removeItem('foodDetailPopup_tempImage');
    } catch (error) {
      console.error('Error clearing image from storage:', error);
    }
  };


  const addIngredient = () => {
    setEditingIngredientIndex(null);
    setShowIngredientPopup(true);
  };

  const handleEditIngredient = (index) => {
    setEditingIngredientIndex(index);
    setShowIngredientPopup(true);
  };

  const handleSaveIngredient = (ingredientName) => {
    const newIngredients = [...ingredientsList];
    if (editingIngredientIndex !== null) {
      // Editing existing ingredient
      newIngredients[editingIngredientIndex] = ingredientName;
    } else {
      // Adding new ingredient
      newIngredients.push(ingredientName);
    }
    setIngredientsList(newIngredients);
    
    // Update the food object with new ingredients
    if (food) {
      food.ingredients = newIngredients;
    }
  };

  const removeIngredient = (index) => {
    const newIngredients = ingredientsList.filter((_, i) => i !== index);
    setIngredientsList(newIngredients);
    
    // Update the food object with new ingredients
    if (food) {
      food.ingredients = newIngredients;
    }
  };

  if (!showModal || !food) return null;

  return (
    <>
    <Modal
      visible={showModal}
      transparent={true}
      animationType="none"
      onRequestClose={handleClose}
    >
      <Animated.View 
        style={[
          styles.overlay,
          { opacity: fadeAnim }
        ]}
      >
        <TouchableOpacity 
          style={styles.backdrop}
          activeOpacity={1}
          onPress={handleClose}
        />
        
        <Animated.View 
          style={[
            styles.popup,
            { 
              transform: [{ translateY: slideAnim }]
            }
          ]}
        >
          <ImageBackground 
            source={require('../../wallpaper.png')}
            style={styles.popup}
            resizeMode="cover"
          >
            {/* Sticky Header */}
            <View style={styles.header}>
            <AnimatedButton 
              style={styles.backButton}
              onPress={handleClose}
            >
              <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
            </AnimatedButton>
            <Text style={styles.headerTitle}>Nutrition</Text>
            <AnimatedButton style={styles.doneButton} onPress={handleClose}>
              <Text style={styles.doneButtonText}>Done</Text>
            </AnimatedButton>
          </View>

          {/* Scrollable Content */}
          <ScrollView 
            style={styles.scrollView}
            showsVerticalScrollIndicator={false}
            bounces={true}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Food Info */}
            <View style={styles.foodInfo}>
              <View style={styles.foodHeader}>
              <View style={styles.foodHeaderLeft}>
                <TouchableOpacity 
                  style={styles.bookmarkButton}
                  onPress={handleBookmark}
                >
                  <Ionicons 
                    name={isBookmarked ? "bookmark" : "bookmark-outline"} 
                    size={20} 
                    color={isBookmarked ? "#FFFFFF" : "#9CA3AF"} 
                  />
                </TouchableOpacity>
                <View style={styles.timePill}>
                  <Text style={styles.timeText}>{getCurrentTime()}</Text>
                </View>
              </View>
              </View>
              
              <View style={styles.foodNameContainer}>
                <Text style={styles.foodName}>{food.name}</Text>
              </View>
            </View>

            {/* Serving Size Input */}
            <View style={styles.servingSizeContainer}>
              <View style={styles.servingSizeHeader}>
                <Text style={styles.servingSizeLabel}>Serving Size</Text>
                <TouchableOpacity 
                  style={styles.refreshButton}
                  onPress={handleRefreshMacros}
                >
                  <Ionicons name="refresh" size={16} color="#007AFF" />
                  <Text style={styles.refreshButtonText}>Refresh</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.servingSizeInputContainer}>
                <TextInput
                  style={styles.servingSizeInput}
                  value={servingSize === '' ? '' : servingSize.toString()}
                  onChangeText={handleServingSizeChange}
                  keyboardType="numeric"
                  selectTextOnFocus
                  editable={true}
                  placeholder="Enter serving size"
                  placeholderTextColor="#9CA3AF"
                />
                {/* Only show "g" if it's not an image scan, barcode, or food label */}
                {food.scanType && (
                  food.scanType === 'food_analysis' || 
                  food.scanType === 'barcode' || 
                  food.scanType === 'food-label' || 
                  food.scanType === 'library_upload' ||
                  food.scanType === 'nutrition_label_barcode' ||
                  food.scanType === 'nutrition_label'
                ) ? (
                  null
                ) : (
                  <Text style={styles.servingSizeUnit}>g</Text>
                )}
              </View>
            </View>

            {/* Calories Card */}
            <View style={styles.caloriesCard}>
              <View style={styles.caloriesHeader}>
                <Image source={calIcon} style={{ width: 24, height: 24 }} resizeMode="contain" />
                <Text style={styles.caloriesLabel}>Calories</Text>
              </View>
              {isEditing ? (
                <TextInput
                  style={styles.caloriesInput}
                  value={editedCalories}
                  onChangeText={setEditedCalories}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor="#9CA3AF"
                />
              ) : (
                <Text style={styles.caloriesValue}>{food.calories}</Text>
              )}
            </View>

            {/* Macronutrients */}
            <View style={styles.macrosContainer}>
              <View style={styles.macroCard}>
                <View style={styles.macroIcon}>
                  <Image source={proteinIcon} style={{ width: 20, height: 20 }} resizeMode="contain" />
                </View>
                <Text style={styles.macroLabel}>Protein</Text>
                {isEditing ? (
                  <TextInput
                    style={styles.macroInput}
                    value={editedProtein}
                    onChangeText={setEditedProtein}
                    keyboardType="numeric"
                    placeholder="0"
                    placeholderTextColor="#9CA3AF"
                  />
                ) : (
                  <Text style={styles.macroValue}>{food.protein}g</Text>
                )}
              </View>
              
              <View style={styles.macroCard}>
                <View style={styles.macroIcon}>
                  <Image source={carbsIcon} style={{ width: 20, height: 20 }} resizeMode="contain" />
                </View>
                <Text style={styles.macroLabel}>Carbs</Text>
                {isEditing ? (
                  <TextInput
                    style={styles.macroInput}
                    value={editedCarbs}
                    onChangeText={setEditedCarbs}
                    keyboardType="numeric"
                    placeholder="0"
                    placeholderTextColor="#9CA3AF"
                  />
                ) : (
                  <Text style={styles.macroValue}>{food.carbs}g</Text>
                )}
              </View>
              
              <View style={styles.macroCard}>
                <View style={styles.macroIcon}>
                  <Ionicons name="water" size={20} color="#2196F3" />
                </View>
                <Text style={styles.macroLabel}>Fats</Text>
                {isEditing ? (
                  <TextInput
                    style={styles.macroInput}
                    value={editedFat}
                    onChangeText={setEditedFat}
                    keyboardType="numeric"
                    placeholder="0"
                    placeholderTextColor="#9CA3AF"
                  />
                ) : (
                  <Text style={styles.macroValue}>{food.fat}g</Text>
                )}
              </View>
            </View>

            {/* Micronutrients Section */}
            <View style={styles.micronutrientsSection}>
              <Text style={styles.micronutrientsSectionTitle}>Micronutrients</Text>
              <View style={styles.micronutrientsContainer}>
                {/* Fiber */}
                <View style={styles.micronutrientCard}>
                  <View style={styles.micronutrientIconContainer}>
                    <Image source={fiberIcon} style={styles.micronutrientCardIcon} resizeMode="contain" />
                  </View>
                  <Text style={styles.micronutrientLabel}>Fiber</Text>
                  {isEditing ? (
                    <View style={styles.micronutrientInputContainer}>
                      <TextInput
                        style={styles.micronutrientInput}
                        value={editedFiber}
                        onChangeText={setEditedFiber}
                        keyboardType="numeric"
                        placeholder="0"
                        placeholderTextColor="#9CA3AF"
                      />
                      <Text style={styles.micronutrientUnit}>g</Text>
                    </View>
                  ) : (
                    <Text style={styles.micronutrientValue}>{food.fiber || 0}g</Text>
                  )}
                </View>

                {/* Sugar */}
                <View style={styles.micronutrientCard}>
                  <View style={styles.micronutrientIconContainer}>
                    <Image source={sugarIcon} style={styles.micronutrientCardIcon} resizeMode="contain" />
                  </View>
                  <Text style={styles.micronutrientLabel}>Sugar</Text>
                  {isEditing ? (
                    <View style={styles.micronutrientInputContainer}>
                      <TextInput
                        style={styles.micronutrientInput}
                        value={editedSugar}
                        onChangeText={setEditedSugar}
                        keyboardType="numeric"
                        placeholder="0"
                        placeholderTextColor="#9CA3AF"
                      />
                      <Text style={styles.micronutrientUnit}>g</Text>
                    </View>
                  ) : (
                    <Text style={styles.micronutrientValue}>{food.sugar || 0}g</Text>
                  )}
                </View>

                {/* Sodium */}
                <View style={styles.micronutrientCard}>
                  <View style={styles.micronutrientIconContainer}>
                    <Image source={sodiumIcon} style={styles.micronutrientCardIcon} resizeMode="contain" />
                  </View>
                  <Text style={styles.micronutrientLabel}>Sodium</Text>
                  {isEditing ? (
                    <View style={styles.micronutrientInputContainer}>
                      <TextInput
                        style={styles.micronutrientInput}
                        value={editedSodium}
                        onChangeText={setEditedSodium}
                        keyboardType="numeric"
                        placeholder="0"
                        placeholderTextColor="#9CA3AF"
                      />
                      <Text style={styles.micronutrientUnit}>mg</Text>
                    </View>
                  ) : (
                    <Text style={styles.micronutrientValue}>{food.sodium || 0}mg</Text>
                  )}
                </View>
              </View>
            </View>

            {/* Image Section */}
            <View style={styles.imageSection}>
              <Text style={styles.imageSectionTitle}>Food Image</Text>
              <View style={styles.imageContainer}>
                {selectedImage ? (
                  <View style={styles.imageWrapper}>
                    <Image source={{ uri: selectedImage }} style={styles.foodImage} />
                    <TouchableOpacity 
                      style={styles.removeImageButton}
                      onPress={removeImage}
                    >
                      <Ionicons name="close" size={16} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity 
                    style={styles.addImageButton}
                    onPress={handleImageSelection}
                  >
                    <Ionicons name="camera" size={24} color="#9CA3AF" />
                    <Text style={styles.addImageText}>Add Photo</Text>
                  </TouchableOpacity>
                )}
                {selectedImage && (
                  <TouchableOpacity 
                    style={styles.changeImageButton}
                    onPress={handleImageSelection}
                  >
                    <Ionicons name="camera" size={16} color="#FFFFFF" />
                    <Text style={styles.changeImageText}>Change</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Ingredients Section */}
            <View style={styles.ingredientsSection}>
              <View style={styles.ingredientsHeader}>
                <Text style={styles.ingredientsTitle}>Ingredients</Text>
                <TouchableOpacity 
                  style={styles.addIngredientsButton}
                  onPress={addIngredient}
                >
                  <Text style={styles.addIngredientsText}>+ Add</Text>
                </TouchableOpacity>
              </View>
              
              {ingredientsList.map((ingredient, index) => {
                const ing = typeof ingredient === 'string' 
                  ? { name: ingredient, calories: 0, protein: 0, carbs: 0, fat: 0 }
                  : ingredient;
                return (
                  <TouchableOpacity
                    key={index}
                    style={styles.ingredientItem}
                    onPress={() => handleEditIngredient(index)}
                  >
                    <Text style={styles.bulletPoint}>•</Text>
                    <View style={styles.ingredientContent}>
                      <Text style={styles.ingredientName}>{typeof ing === 'string' ? ing : ing.name}</Text>
                    </View>
                    <TouchableOpacity 
                      style={styles.removeIngredientButton}
                      onPress={(e) => {
                        e.stopPropagation();
                        removeIngredient(index);
                      }}
                    >
                      <Ionicons name="close" size={16} color="#EF4444" />
                    </TouchableOpacity>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Bottom Actions */}
            <View style={styles.bottomActions}>
              {isEditing ? (
                <>
                  <AnimatedButton style={styles.cancelButton} onPress={handleCancelEdit}>
                    <Text style={styles.cancelButtonText}>Cancel</Text>
                  </AnimatedButton>
                  
                  <AnimatedButton style={styles.saveButton} onPress={handleSaveChanges}>
                    <Ionicons name="checkmark" size={20} color="#FFFFFF" />
                    <Text style={styles.saveButtonText}>Save</Text>
                  </AnimatedButton>
                </>
              ) : (
                <>
                  {isLogged && (
                    <AnimatedButton style={styles.postButton} onPress={handlePostFood}>
                      <Ionicons name="share-outline" size={20} color="#FFFFFF" />
                    </AnimatedButton>
                  )}
                  
                  <AnimatedButton 
                    style={[styles.saveToLibraryButton, showLogButton && styles.logButton]} 
                    onPress={showLogButton ? handleLogFood : handleBookmark}
                  >
                    {showLogButton ? (
                      <>
                        <Ionicons name="add-circle-outline" size={20} color="#FFFFFF" />
                        <Text style={styles.logButtonText}>Log</Text>
                      </>
                    ) : (
                      <Ionicons name={isBookmarked ? "bookmark" : "bookmark-outline"} size={20} color="#FFFFFF" />
                    )}
                  </AnimatedButton>
                  
                  <AnimatedButton style={styles.fixIssueButton} onPress={handleFixIssue}>
                    <Ionicons name="sparkles-outline" size={20} color="#000000" />
                    <Text style={styles.fixIssueText}>Fix Issue</Text>
                  </AnimatedButton>
                  
                  {onDelete && (
                    <AnimatedButton 
                      style={styles.deleteButton} 
                      onPress={() => {
                        console.log('🗑️ Delete button pressed!');
                        handleDelete();
                      }}
                    >
                      <Ionicons name="trash" size={20} color="#FFFFFF" />
                    </AnimatedButton>
                  )}
                </>
              )}
            </View>

          </ScrollView>
          </ImageBackground>
        </Animated.View>
      </Animated.View>
    </Modal>
    
    {/* Ingredient Macro Popup - Rendered outside main modal to ensure it appears on top */}
    <IngredientMacroPopup
      visible={showIngredientPopup}
      onClose={() => {
        setShowIngredientPopup(false);
        setEditingIngredientIndex(null);
      }}
      onSave={handleSaveIngredient}
      ingredient={editingIngredientIndex !== null ? ingredientsList[editingIngredientIndex] : null}
    />
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  backdrop: {
    flex: 1,
  },
  popup: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: height * 0.9,
    minHeight: height * 0.6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 20,
    borderWidth: 0.5,
    borderColor: '#E5E5E7',
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255, 255, 255, 0.2)',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    zIndex: 10,
  },
  headerSpacer: {
    width: 36,
    height: 36,
  },
  bottomActions: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 16,
  },
  fixIssueButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    paddingVertical: 18,
    borderRadius: 28,
    flex: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  fixIssueText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
    marginLeft: 8,
  },
  postButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF6B35',
    borderWidth: 0.5,
    borderColor: '#FF6B35',
    paddingVertical: 18,
    borderRadius: 28,
    width: 56,
    height: 56,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    marginRight: 8,
  },
  postButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
    marginLeft: 8,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF3B30',
    paddingVertical: 18,
    borderRadius: 28,
    flex: 1,
  },
  deleteButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
    marginLeft: 8,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    paddingVertical: 18,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#34C759',
    paddingVertical: 18,
    borderRadius: 28,
    flex: 1,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
    marginLeft: 8,
  },
  doneButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 16,
    borderWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: -0.4,
  },
  moreButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  foodInfo: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  foodHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  foodHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bookmarkButton: {
    padding: 6,
    marginRight: 12,
  },
  timePill: {
    backgroundColor: '#E5E5E7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginLeft: 8,
    borderWidth: 0.5,
    borderColor: '#D1D1D6',
  },
  timeText: {
    color: '#000000',
    fontSize: 13,
    fontWeight: '500',
    letterSpacing: -0.2,
  },
  foodNameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  foodName: {
    fontSize: 28,
    fontWeight: '700',
    color: '#000000',
    flex: 1,
    marginRight: 12,
    letterSpacing: -0.6,
  },
  servingSizeContainer: {
    marginHorizontal: 20,
    marginBottom: 20,
  },
  servingSizeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  servingSizeLabel: {
    color: '#000000',
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: -0.4,
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
    borderWidth: 1,
    borderColor: '#000000',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  refreshButtonText: {
    color: '#000000',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
  },
  servingSizeInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F2F2F7',
    borderWidth: 0.5,
    borderColor: '#D1D1D6',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
  },
  servingSizeInput: {
    color: '#000000',
    fontSize: 18,
    fontWeight: '600',
    minWidth: 60,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  servingSizeUnit: {
    color: '#9CA3AF',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 4,
  },
  caloriesCard: {
    backgroundColor: '#F8F9FA',
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 24,
    borderRadius: 20,
    borderWidth: 0.5,
    borderColor: '#E5E5E7',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  caloriesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  caloriesLabel: {
    color: '#000000',
    fontSize: 17,
    fontWeight: '600',
    marginLeft: 8,
    letterSpacing: -0.4,
  },
  caloriesValue: {
    color: '#000000',
    fontSize: 36,
    fontWeight: '700',
    letterSpacing: -1,
  },
  caloriesInput: {
    color: '#000000',
    fontSize: 36,
    fontWeight: '700',
    backgroundColor: '#F2F2F7',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    textAlign: 'center',
    borderWidth: 0.5,
    borderColor: '#D1D1D6',
    letterSpacing: -1,
  },
  macrosContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 20,
    gap: 16,
  },
  macroCard: {
    flex: 1,
    backgroundColor: '#F8F9FA',
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 0.5,
    borderColor: '#E5E5E7',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  macroIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F2F2F7',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 0.5,
    borderColor: '#E5E5E7',
  },
  macroLabel: {
    color: '#8E8E93',
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 6,
    letterSpacing: -0.2,
  },
  macroValue: {
    color: '#000000',
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  macroInput: {
    color: '#000000',
    fontSize: 20,
    fontWeight: '700',
    backgroundColor: '#F2F2F7',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    textAlign: 'center',
    borderWidth: 0.5,
    borderColor: '#D1D1D6',
    minWidth: 60,
    letterSpacing: -0.4,
  },
  imageSection: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  imageSectionTitle: {
    color: '#000000',
    fontSize: 17,
    fontWeight: '600',
    marginBottom: 16,
    letterSpacing: -0.4,
  },
  imageContainer: {
    alignItems: 'center',
  },
  imageWrapper: {
    position: 'relative',
    marginBottom: 16,
  },
  foodImage: {
    width: 120,
    height: 120,
    borderRadius: 16,
    backgroundColor: '#F8F9FA',
    borderWidth: 0.5,
    borderColor: '#E5E5E7',
  },
  removeImageButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FF3B30',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  addImageButton: {
    width: 120,
    height: 120,
    borderRadius: 16,
    backgroundColor: '#F8F9FA',
    borderWidth: 2,
    borderColor: '#D1D1D6',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  addImageText: {
    color: '#8E8E93',
    fontSize: 15,
    marginTop: 8,
  },
  changeImageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#F2F2F7',
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: '#D1D1D6',
  },
  changeImageText: {
    color: '#000000',
    fontSize: 15,
    marginLeft: 6,
    fontWeight: '500',
    letterSpacing: -0.2,
  },
  ingredientsSection: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  ingredientsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  ingredientsTitle: {
    color: '#000000',
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: -0.4,
  },
  addIngredientsButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#F2F2F7',
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: '#D1D1D6',
  },
  addIngredientsText: {
    color: '#000000',
    fontSize: 15,
    fontWeight: '500',
    letterSpacing: -0.2,
  },
  ingredientItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 0.5,
    borderColor: '#E5E5E7',
  },
  bulletPoint: {
    color: '#000000',
    fontSize: 18,
    marginRight: 12,
  },
  ingredientInput: {
    flex: 1,
    color: '#000000',
    fontSize: 15,
    backgroundColor: 'transparent',
    letterSpacing: -0.2,
  },
  ingredientContent: {
    flex: 1,
  },
  ingredientName: {
    color: '#000000',
    fontSize: 15,
    fontWeight: '500',
    letterSpacing: -0.2,
    marginBottom: 4,
  },
  ingredientMacros: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  macroText: {
    fontSize: 12,
    color: '#6B7280',
    marginRight: 8,
  },
  removeIngredientButton: {
    padding: 6,
    marginLeft: 8,
    backgroundColor: 'rgba(255, 59, 48, 0.2)',
    borderRadius: 8,
  },
  ingredientContent: {
    flex: 1,
  },
  ingredientName: {
    color: '#000000',
    fontSize: 15,
    fontWeight: '500',
    letterSpacing: -0.2,
    marginBottom: 4,
  },
  ingredientMacros: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  macroText: {
    fontSize: 12,
    color: '#6B7280',
    marginRight: 8,
  },
  bottomActions: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 12,
    alignItems: 'center',
  },
  fixIssueButton: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F2F2F7',
    borderWidth: 0.5,
    borderColor: '#D1D1D6',
    paddingVertical: 18,
    borderRadius: 28,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  fixIssueText: {
    color: '#000000',
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: -0.4,
  },
  doneText: {
    color: '#000000',
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: -0.4,
  },
  postButton: {
    backgroundColor: '#FF6B35',
    paddingVertical: 18,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    width: 56,
    height: 56,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  saveToLibraryButton: {
    backgroundColor: '#FF6B35',
    paddingVertical: 18,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    width: 56,
    height: 56,
    shadowColor: '#FF6B35',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  logButton: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 20,
    width: 'auto',
    minWidth: 80,
  },
  logButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
  },
  postButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
  },
  deleteButton: {
    backgroundColor: '#FF3B30',
    paddingVertical: 18,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    width: 56,
    height: 56,
    shadowColor: '#FF3B30',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
    flexDirection: 'row',
  },
  deleteButtonText: {
    color: '#000000',
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: -0.4,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#F2F2F7',
    borderWidth: 0.5,
    borderColor: '#D1D1D6',
    paddingVertical: 18,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  cancelButtonText: {
    color: '#000000',
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: -0.4,
  },
  saveButton: {
    flex: 1,
    backgroundColor: '#34C759',
    paddingVertical: 18,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    marginLeft: 8,
    shadowColor: '#34C759',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  saveButtonText: {
    color: '#000000',
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: -0.4,
  },
  micronutrientsSection: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  micronutrientsSectionTitle: {
    color: '#000000',
    fontSize: 17,
    fontWeight: '600',
    marginBottom: 16,
    letterSpacing: -0.4,
  },
  micronutrientsContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  micronutrientCard: {
    flex: 1,
    backgroundColor: '#F8F9FA',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 0.5,
    borderColor: '#E5E5E7',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  micronutrientLabel: {
    color: '#8E8E93',
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 8,
    letterSpacing: -0.2,
  },
  micronutrientValue: {
    color: '#000000',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  micronutrientInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  micronutrientInput: {
    color: '#000000',
    fontSize: 16,
    fontWeight: '700',
    backgroundColor: '#F2F2F7',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    textAlign: 'center',
    borderWidth: 0.5,
    borderColor: '#D1D1D6',
    minWidth: 50,
    letterSpacing: -0.4,
  },
  micronutrientUnit: {
    color: '#8E8E93',
    fontSize: 14,
    fontWeight: '500',
  },
  micronutrientIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F2F2F7',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    borderWidth: 0.5,
    borderColor: '#E5E5E7',
  },
  micronutrientCardIcon: {
    width: 24,
    height: 24,
  },
});
