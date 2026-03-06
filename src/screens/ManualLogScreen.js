import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Dimensions, Animated, Alert, Image, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

// Macro icons
const proteinIcon = require('../../assets/protein.png');
const carbsIcon = require('../../assets/carbs.png');
const calIcon = require('../../assets/cal.png');
// Micronutrient icons
const fiberIcon = require('../../assets/fiber.png');
const sugarIcon = require('../../assets/sugar.png');
const sodiumIcon = require('../../assets/sodium.avif');
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import firebaseService from '../services/firebaseService';
import ImageUploadService from '../services/imageUploadService';
import { useFirebase } from '../context/FirebaseContext';

const { width, height } = Dimensions.get('window');

export default function ManualLogScreen({ navigation, route }) {
  const { user } = useFirebase();
  // Get selected date from params, or use today as default
  const selectedDate = route?.params?.selectedDate || (() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  })();
  
  const [foodName, setFoodName] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [fiber, setFiber] = useState('');
  const [sugar, setSugar] = useState('');
  const [sodium, setSodium] = useState('');
  const [serving, setServing] = useState('');
  const [ingredients, setIngredients] = useState('');
  const [ingredientsList, setIngredientsList] = useState([]);
  const [newIngredient, setNewIngredient] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [activeTab, setActiveTab] = useState('Manual log');
  
  // Load saved image from AsyncStorage on mount
  useEffect(() => {
    const loadSavedImage = async () => {
      try {
        const savedImage = await AsyncStorage.getItem('manualLog_tempImage');
        if (savedImage && !route?.params?.scannedFood?.image && !route?.params?.imageUri) {
          setSelectedImage(savedImage);
        }
      } catch (error) {
        console.error('Error loading saved image:', error);
      }
    };
    loadSavedImage();
  }, []);

  // Handle scanned food data and analysis results
  useEffect(() => {
    if (route?.params?.scannedFood) {
      const food = route.params.scannedFood;
      setFoodName(food.name || '');
      setCalories(food.calories?.toString() || '');
      setProtein(food.protein?.toString() || '');
      setCarbs(food.carbs?.toString() || '');
      setFat(food.fat?.toString() || '');
      setFiber(food.fiber?.toString() || '');
      setSugar(food.sugar?.toString() || '');
      setSodium(food.sodium?.toString() || '');
      setServing(food.serving || '');
      // Handle ingredients as array
      if (Array.isArray(food.ingredients)) {
        setIngredientsList(food.ingredients);
      } else if (food.ingredients) {
        setIngredientsList(food.ingredients.split(',').map(i => i.trim()).filter(i => i));
      }
      setIngredients(food.ingredients?.join(', ') || '');
      
      // Set image from scanned food if available
      if (food.image) {
        setSelectedImage(food.image);
      }
    }
    
    // Handle AI analysis results
    if (route?.params?.analysisResult) {
      const analysis = route.params.analysisResult;
      setFoodName(analysis.food_name || '');
      setCalories(analysis.calories?.toString() || '');
      setProtein(analysis.protein?.toString() || '');
      setCarbs(analysis.carbs?.toString() || '');
      setFat(analysis.fat?.toString() || '');
      setFiber(analysis.fiber?.toString() || '');
      setSugar(analysis.sugar?.toString() || '');
      setSodium(analysis.sodium?.toString() || '');
      // Handle ingredients as array
      if (Array.isArray(analysis.ingredients)) {
        setIngredientsList(analysis.ingredients);
      } else if (analysis.ingredients) {
        setIngredientsList(analysis.ingredients.split(',').map(i => i.trim()).filter(i => i));
      }
      setIngredients(analysis.ingredients?.join(', ') || '');
      setServing(analysis.serving_size || analysis.serving || '');
    }
    
    // Handle image from camera or other sources
    if (route?.params?.imageUri) {
      setSelectedImage(route.params.imageUri);
    }
  }, [route?.params?.scannedFood, route?.params?.analysisResult, route?.params?.imageUri]);

  // Save image to AsyncStorage whenever it changes (if it's a local URI)
  useEffect(() => {
    const saveImageToStorage = async () => {
      if (selectedImage && (selectedImage.startsWith('file://') || selectedImage.startsWith('content://'))) {
        try {
          await AsyncStorage.setItem('manualLog_tempImage', selectedImage);
        } catch (error) {
          console.error('Error saving image to storage:', error);
        }
      } else if (!selectedImage) {
        // Clear storage when image is removed
        try {
          await AsyncStorage.removeItem('manualLog_tempImage');
        } catch (error) {
          console.error('Error clearing image from storage:', error);
        }
      }
    };
    saveImageToStorage();
  }, [selectedImage]);
  
  // Animation values
  const slideAnim = useRef(new Animated.Value(height)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const tabs = ['Manual log'];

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

  const handleSave = async () => {
    // Validate inputs
    if (!foodName.trim()) {
      Alert.alert('Error', 'Please enter a food name');
      return;
    }
    
    if (!calories || !protein || !carbs || !fat) {
      Alert.alert('Error', 'Please enter all macro values');
      return;
    }

    // Validate numeric inputs
    const caloriesNum = parseFloat(calories);
    const proteinNum = parseFloat(protein);
    const carbsNum = parseFloat(carbs);
    const fatNum = parseFloat(fat);
    const fiberNum = parseFloat(fiber) || 0;
    const sugarNum = parseFloat(sugar) || 0;
    const sodiumNum = parseFloat(sodium) || 0;

    if (isNaN(caloriesNum) || isNaN(proteinNum) || isNaN(carbsNum) || isNaN(fatNum)) {
      Alert.alert('Error', 'Please enter valid numbers for macros');
      return;
    }

    // Check if user is authenticated
    if (!user?.uid) {
      Alert.alert('Error', 'Please log in to save foods');
      return;
    }

    try {
      // Upload image to Firebase Storage if it's a local URI
      let imageUrl = selectedImage || route?.params?.scannedFood?.image || route?.params?.imageUri || null;
      
      // Only upload if it's a local URI (file:// or content://)
      // If it's already a Firebase Storage URL (http:// or https://), use it as-is
      if (imageUrl && (imageUrl.startsWith('file://') || imageUrl.startsWith('content://'))) {
        console.log('📤 Uploading food image to Firebase Storage...');
        const foodId = Date.now().toString();
        const uploadResult = await ImageUploadService.uploadImage(imageUrl, user.uid, 'food', foodId);
        if (uploadResult.success && uploadResult.url) {
          imageUrl = uploadResult.url;
          console.log('✅ Food image uploaded:', imageUrl);
        } else {
          console.error('❌ Failed to upload food image:', uploadResult.error);
          // Set to null if upload fails - don't save local URI that won't work after refresh
          imageUrl = null;
          Alert.alert(
            'Image Upload Failed',
            'The image could not be uploaded. The food will be saved without an image.',
            [{ text: 'OK' }]
          );
        }
      } else if (imageUrl && (imageUrl.startsWith('http://') || imageUrl.startsWith('https://'))) {
        // Already a Firebase Storage URL, use it as-is
        console.log('✅ Using existing Firebase Storage URL:', imageUrl);
      }

      // Use ingredientsList directly (it's already an array)
      const ingredientsArray = ingredientsList.filter(ing => ing && ing.trim() !== '');

      // Create food item (don't include id - Firebase will generate it)
      const foodItem = {
        name: foodName.trim(),
        calories: caloriesNum,
        protein: proteinNum,
        carbs: carbsNum,
        fat: fatNum,
        fiber: fiberNum,
        sugar: sugarNum,
        sodium: sodiumNum,
        serving: serving || '1 serving',
        ingredients: ingredientsArray, // Save as array
        timestamp: new Date().toISOString(),
        date: selectedDate, // Use the selected date from params
        barcode: route?.params?.barcode || null,
        image: imageUrl,
        scanType: route?.params?.scanType || 'manual'
      };

      // Save food to Firebase
      console.log('📤 Saving food to Firebase:', foodItem);
      console.log('🖼️ Image URL being saved:', imageUrl || 'No image');
      const result = await firebaseService.foodService.logFood(user.uid, foodItem);
      
      if (!result.success) {
        throw new Error(result.error || 'Failed to save food to Firebase');
      }
      
      console.log('Food saved successfully to Firebase:', result.id);

      // Clear temporary image from AsyncStorage after successful save
      try {
        await AsyncStorage.removeItem('manualLog_tempImage');
      } catch (error) {
        console.error('Error clearing temp image:', error);
      }

      Alert.alert('Success', 'Food logged successfully!', [
        { text: 'OK', onPress: () => {
          // Go back to main screen
          navigation.goBack();
          // Also go back from scanner if we came from there
          if (route?.params?.scannedFood) {
            setTimeout(() => {
              navigation.goBack();
            }, 100);
          }
        }}
      ]);
    } catch (error) {
      console.error('Error saving food:', error);
      Alert.alert('Error', 'Failed to save food. Please try again.');
    }
  };

  const handleClear = () => {
    setFoodName('');
    setCalories('');
    setProtein('');
    setCarbs('');
    setFat('');
    setFiber('');
    setSugar('');
    setSodium('');
    setServing('');
    setIngredients('');
    setIngredientsList([]);
    setNewIngredient('');
    setSelectedImage(null);
  };

  const addIngredient = () => {
    if (newIngredient.trim()) {
      setIngredientsList([...ingredientsList, newIngredient.trim()]);
      setNewIngredient('');
    }
  };

  const removeIngredient = (index) => {
    const newList = ingredientsList.filter((_, i) => i !== index);
    setIngredientsList(newList);
  };

  const handleImageSelection = () => {
    Alert.alert(
      'Add Food Image',
      'Choose how you want to add an image',
      [
        { text: 'Camera', onPress: openCamera },
        { text: 'Photo Library', onPress: openImageLibrary },
        { text: 'Remove Image', onPress: removeImage, style: 'destructive' },
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  const openCamera = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Camera permission is needed to take photos.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [3, 4],
        quality: 0.8,
      });

      if (!result.canceled) {
        setSelectedImage(result.assets[0].uri);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to open camera');
    }
  };

  const openImageLibrary = async () => {
    console.log('=== Starting image library process (ManualLog) ===');
    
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
      } else {
        console.log('Image picker was cancelled or no assets selected');
      }
    } catch (error) {
      console.error('=== Image library error (ManualLog) ===');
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
    // Clear from AsyncStorage
    try {
      await AsyncStorage.removeItem('manualLog_tempImage');
    } catch (error) {
      console.error('Error clearing image from storage:', error);
    }
  };

  return (
    <View style={styles.popupContainer}>
      <TouchableOpacity 
        style={styles.backgroundOverlay}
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

          <ScrollView 
            style={styles.scrollView}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            {/* Food Info */}
            <View style={styles.foodInfo}>
              <View style={styles.foodHeader}>
                <View style={styles.foodHeaderLeft}>
                  <Ionicons name="restaurant-outline" size={20} color="#000000" />
                  <View style={styles.timePill}>
                    <Text style={styles.timeText}>
                      {route?.params?.scannedFood ? 'Scanned Food' : 
                       route?.params?.analysisResult ? 'AI Analyzed' : 
                       route?.params?.barcode ? 'Barcode Scanned' : 'New Entry'}
                    </Text>
                  </View>
                  {route?.params?.scannedFood && (
                    <View style={styles.barcodeIndicator}>
                      <Ionicons name="barcode" size={16} color="#10B981" />
                    </View>
                  )}
                </View>
              </View>
              
              <View style={styles.foodNameContainer}>
                <TextInput
                  style={styles.foodNameInput}
                  placeholder="Enter food name"
                  placeholderTextColor="#9CA3AF"
                  value={foodName}
                  onChangeText={setFoodName}
                />
                <TouchableOpacity style={styles.quantityButton}>
                  <Text style={styles.quantityText}>1</Text>
                  <Ionicons name="create-outline" size={16} color="#000000" />
                </TouchableOpacity>
              </View>
              
              {/* Barcode Display Section */}
              {route?.params?.barcode && (
                <View style={styles.barcodeSection}>
                  <View style={styles.barcodeInfo}>
                    <Ionicons name="barcode" size={16} color="#10B981" />
                    <Text style={styles.barcodeLabel}>Barcode:</Text>
                    <Text style={styles.barcodeValue}>{route.params.barcode}</Text>
                  </View>
                </View>
              )}
              
              {/* Food Image Section */}
              <View style={styles.imageSection}>
                {selectedImage ? (
                  <View style={styles.imageContainer}>
                    <Image source={{ uri: selectedImage }} style={styles.foodImage} />
                    <TouchableOpacity 
                      style={styles.removeImageButton}
                      onPress={removeImage}
                    >
                      <Ionicons name="close-circle" size={24} color="#EF4444" />
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={styles.changeImageButton}
                      onPress={handleImageSelection}
                    >
                      <Ionicons name="camera" size={16} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity 
                    style={styles.addImageButton}
                    onPress={handleImageSelection}
                  >
                    <Ionicons name="camera" size={24} color="#6B7280" />
                    <Text style={styles.addImageText}>Add Photo</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Calories Card */}
            <View style={styles.caloriesCard}>
              <View style={styles.caloriesHeader}>
                <Image source={calIcon} style={{ width: 24, height: 24 }} resizeMode="contain" />
                <Text style={styles.caloriesLabel}>Calories</Text>
              </View>
              <TextInput
                style={styles.caloriesInput}
                value={calories}
                onChangeText={setCalories}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor="#9CA3AF"
              />
            </View>

            {/* Macronutrients */}
            <View style={styles.macrosContainer}>
              <View style={styles.macroCard}>
                <View style={styles.macroIcon}>
                  <Image source={proteinIcon} style={{ width: 20, height: 20 }} resizeMode="contain" />
                </View>
                <Text style={styles.macroLabel}>Protein</Text>
                <TextInput
                  style={styles.macroInput}
                  value={protein}
                  onChangeText={setProtein}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor="#9CA3AF"
                />
              </View>
              
              <View style={styles.macroCard}>
                <View style={styles.macroIcon}>
                  <Image source={carbsIcon} style={{ width: 20, height: 20 }} resizeMode="contain" />
                </View>
                <Text style={styles.macroLabel}>Carbs</Text>
                <TextInput
                  style={styles.macroInput}
                  value={carbs}
                  onChangeText={setCarbs}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor="#9CA3AF"
                />
              </View>
              
              <View style={styles.macroCard}>
                <View style={styles.macroIcon}>
                  <Ionicons name="water" size={20} color="#2196F3" />
                </View>
                <Text style={styles.macroLabel}>Fats</Text>
                <TextInput
                  style={styles.macroInput}
                  value={fat}
                  onChangeText={setFat}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor="#9CA3AF"
                />
              </View>
            </View>

            {/* Micronutrients */}
            <View style={styles.micronutrientsSection}>
              <Text style={styles.micronutrientsLabel}>Micronutrients (Optional)</Text>
              <View style={styles.micronutrientsRow}>
                <View style={styles.micronutrientField}>
                  <View style={styles.micronutrientIconWrapper}>
                    <Image source={fiberIcon} style={styles.micronutrientFieldIcon} resizeMode="contain" />
                  </View>
                  <Text style={styles.micronutrientFieldLabel}>Fiber (g)</Text>
                  <TextInput
                    style={styles.micronutrientInput}
                    value={fiber}
                    onChangeText={setFiber}
                    keyboardType="numeric"
                    placeholder="0"
                    placeholderTextColor="#9CA3AF"
                  />
                </View>
                <View style={styles.micronutrientField}>
                  <View style={styles.micronutrientIconWrapper}>
                    <Image source={sugarIcon} style={styles.micronutrientFieldIcon} resizeMode="contain" />
                  </View>
                  <Text style={styles.micronutrientFieldLabel}>Sugar (g)</Text>
                  <TextInput
                    style={styles.micronutrientInput}
                    value={sugar}
                    onChangeText={setSugar}
                    keyboardType="numeric"
                    placeholder="0"
                    placeholderTextColor="#9CA3AF"
                  />
                </View>
                <View style={styles.micronutrientField}>
                  <View style={styles.micronutrientIconWrapper}>
                    <Image source={sodiumIcon} style={styles.micronutrientFieldIcon} resizeMode="contain" />
                  </View>
                  <Text style={styles.micronutrientFieldLabel}>Sodium (mg)</Text>
                  <TextInput
                    style={styles.micronutrientInput}
                    value={sodium}
                    onChangeText={setSodium}
                    keyboardType="numeric"
                    placeholder="0"
                    placeholderTextColor="#9CA3AF"
                  />
                </View>
              </View>
            </View>

            {/* Serving Size */}
            <View style={styles.servingSection}>
              <Text style={styles.servingLabel}>Serving Size</Text>
              <TextInput
                style={styles.servingInput}
                placeholder="e.g., 1 cup, 100g, 1 piece"
                placeholderTextColor="#9CA3AF"
                value={serving}
                onChangeText={setServing}
              />
            </View>

            {/* Ingredients */}
            <View style={styles.ingredientsSection}>
              <View style={styles.ingredientsHeader}>
                <Text style={styles.ingredientsLabel}>Ingredients</Text>
              </View>
              
              {/* Ingredient Input */}
              <View style={styles.ingredientInputRow}>
                <TextInput
                  style={styles.ingredientTextInput}
                  placeholder="Add ingredient..."
                  placeholderTextColor="#9CA3AF"
                  value={newIngredient}
                  onChangeText={setNewIngredient}
                  onSubmitEditing={addIngredient}
                  returnKeyType="done"
                />
                <TouchableOpacity 
                  style={styles.addIngredientButton}
                  onPress={addIngredient}
                >
                  <Text style={styles.addIngredientButtonText}>+ Add</Text>
                </TouchableOpacity>
              </View>

              {/* Ingredients List */}
              {ingredientsList.map((ingredient, index) => (
                <View key={index} style={styles.ingredientItem}>
                  <Text style={styles.bulletPoint}>•</Text>
                  <View style={styles.ingredientContent}>
                    <Text style={styles.ingredientName}>{ingredient}</Text>
                  </View>
                  <TouchableOpacity 
                    style={styles.removeIngredientButton}
                    onPress={() => removeIngredient(index)}
                  >
                    <Ionicons name="close" size={16} color="#EF4444" />
                  </TouchableOpacity>
                </View>
              ))}
            </View>

            {/* Bottom Actions */}
            <View style={styles.bottomActions}>
              <TouchableOpacity 
                style={styles.cancelButton}
                onPress={() => navigation.goBack()}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.saveButton}
                onPress={handleSave}
              >
                <Ionicons name="checkmark" size={20} color="#FFFFFF" />
                <Text style={styles.saveButtonText}>Save Food</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  popupContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  backgroundOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1,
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
    zIndex: 2,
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
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  foodInfo: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  foodHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  foodHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timePill: {
    backgroundColor: '#F2F2F7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginLeft: 12,
  },
  timeText: {
    color: '#6B7280',
    fontSize: 12,
    fontWeight: '500',
  },
  barcodeIndicator: {
    backgroundColor: '#10B981',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginLeft: 8,
  },
  barcodeSection: {
    marginTop: 12,
    marginBottom: 8,
  },
  barcodeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F2F2F7',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  barcodeLabel: {
    color: '#6B7280',
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 6,
  },
  barcodeValue: {
    color: '#000000',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 6,
    fontFamily: 'monospace',
  },
  foodNameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  foodNameInput: {
    flex: 1,
    fontSize: 20,
    fontWeight: '600',
    color: '#000000',
    marginRight: 12,
  },
  quantityButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F2F2F7',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  quantityText: {
    color: '#000000',
    fontSize: 16,
    fontWeight: '600',
    marginRight: 4,
  },
  imageSection: {
    marginTop: 16,
  },
  imageContainer: {
    position: 'relative',
    alignSelf: 'center',
  },
  foodImage: {
    width: 120,
    height: 120,
    borderRadius: 12,
    backgroundColor: '#F2F2F7',
  },
  removeImageButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  changeImageButton: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: '#10B981',
    borderRadius: 16,
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addImageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F2F2F7',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignSelf: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  addImageText: {
    color: '#6B7280',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
  },
  caloriesCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  caloriesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  caloriesLabel: {
    color: '#000000',
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 12,
  },
  caloriesInput: {
    color: '#000000',
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'right',
    minWidth: 80,
  },
  macrosContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  macroCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  macroIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F2F2F7',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  macroLabel: {
    color: '#6B7280',
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 8,
  },
  macroInput: {
    color: '#000000',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    minWidth: 40,
  },
  servingSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  servingLabel: {
    color: '#000000',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  servingInput: {
    color: '#000000',
    fontSize: 16,
    backgroundColor: '#F2F2F7',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  ingredientsSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  ingredientsHeader: {
    marginBottom: 12,
  },
  ingredientsLabel: {
    color: '#000000',
    fontSize: 16,
    fontWeight: '600',
  },
  ingredientInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  ingredientTextInput: {
    flex: 1,
    color: '#000000',
    fontSize: 16,
    backgroundColor: '#F2F2F7',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  addIngredientButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#F2F2F7',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  addIngredientButtonText: {
    color: '#000000',
    fontSize: 15,
    fontWeight: '500',
  },
  ingredientItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 0.5,
    borderColor: '#E5E5E7',
  },
  bulletPoint: {
    color: '#000000',
    fontSize: 18,
    marginRight: 12,
  },
  ingredientContent: {
    flex: 1,
  },
  ingredientName: {
    color: '#000000',
    fontSize: 15,
    fontWeight: '500',
  },
  removeIngredientButton: {
    padding: 6,
    marginLeft: 8,
    backgroundColor: 'rgba(255, 59, 48, 0.1)',
    borderRadius: 8,
  },
  bottomActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: 40,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#F2F2F7',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cancelButtonText: {
    color: '#EF4444',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    flex: 1,
    backgroundColor: '#FF6B35',
    borderRadius: 12,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  micronutrientsSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  micronutrientsLabel: {
    color: '#000000',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  micronutrientsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  micronutrientField: {
    flex: 1,
    alignItems: 'center',
  },
  micronutrientFieldLabel: {
    color: '#6B7280',
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 8,
  },
  micronutrientInput: {
    color: '#000000',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    backgroundColor: '#F2F2F7',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    minWidth: 60,
  },
  micronutrientIconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F2F2F7',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    borderWidth: 0.5,
    borderColor: '#E5E7EB',
  },
  micronutrientFieldIcon: {
    width: 18,
    height: 18,
  },
});