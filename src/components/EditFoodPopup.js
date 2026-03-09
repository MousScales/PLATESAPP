import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, ImageBackground, Dimensions, Animated, Alert, Image, Modal, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

// Macro icons
const proteinIcon = require('../../assets/protein.png');
const calIcon = require('../../assets/cal.png');
import AsyncStorage from '@react-native-async-storage/async-storage';
import firebaseService from '../services/firebaseService';
import ImageUploadService from '../services/imageUploadService';
import { useFirebase } from '../context/FirebaseContext';
import * as ImagePicker from 'expo-image-picker';
import IngredientMacroPopup from './IngredientMacroPopup';

const { width, height } = Dimensions.get('window');

export default function EditFoodPopup({ visible, foodItem, onClose, onSave }) {
  const { user } = useFirebase();
  
  // Animation values
  const slideAnim = useRef(new Animated.Value(height)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // State for editable fields
  const [calories, setCalories] = useState(foodItem?.calories?.toString() || '');
  const [protein, setProtein] = useState(foodItem?.protein?.toString() || '');
  const [carbs, setCarbs] = useState(foodItem?.carbs?.toString() || '');
  const [fat, setFat] = useState(foodItem?.fat?.toString() || '');
  const [serving, setServing] = useState(foodItem?.serving || '');
  const [servingQuantity, setServingQuantity] = useState('1');
  const [ingredientsList, setIngredientsList] = useState([]);
  const [selectedImage, setSelectedImage] = useState(foodItem?.image || null);
  const [showIngredientsModal, setShowIngredientsModal] = useState(false);
  const [showServingModal, setShowServingModal] = useState(false);
  const [showIngredientPopup, setShowIngredientPopup] = useState(false);
  const [editingIngredientIndex, setEditingIngredientIndex] = useState(null);

  // Helper function to safely get ingredients array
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

  // Load saved image from AsyncStorage on mount
  useEffect(() => {
    const loadSavedImage = async () => {
      try {
        const savedImage = await AsyncStorage.getItem('editFoodPopup_tempImage');
        if (savedImage && !foodItem?.image) {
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
          await AsyncStorage.setItem('editFoodPopup_tempImage', selectedImage);
        } catch (error) {
          console.error('Error saving image to storage:', error);
        }
      } else if (!selectedImage) {
        // Clear storage when image is removed
        try {
          await AsyncStorage.removeItem('editFoodPopup_tempImage');
        } catch (error) {
          console.error('Error clearing image from storage:', error);
        }
      }
    };
    if (visible) {
      saveImageToStorage();
    }
  }, [selectedImage, visible]);

  // Update state when foodItem changes
  useEffect(() => {
    if (foodItem) {
      setCalories(foodItem.calories?.toString() || '');
      setProtein(foodItem.protein?.toString() || '');
      setCarbs(foodItem.carbs?.toString() || '');
      setFat(foodItem.fat?.toString() || '');
      setServing(foodItem.serving || '');
      setServingQuantity(foodItem.servingQuantity?.toString() || '1');
      setIngredientsList(safeGetIngredientsArray(foodItem));
      setSelectedImage(foodItem.image || null);
    }
  }, [foodItem]);

  // Animation effects
  useEffect(() => {
    if (visible) {
      // Start with popup off-screen
      slideAnim.setValue(height);
      fadeAnim.setValue(0);
      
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
    }
  }, [visible]);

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
  };

  const handleSave = async () => {
    // Validate inputs
    if (!calories || !protein || !carbs || !fat) {
      Alert.alert('Error', 'Please enter all macro values');
      return;
    }

    // Validate numeric inputs
    const caloriesNum = parseFloat(calories);
    const proteinNum = parseFloat(protein);
    const carbsNum = parseFloat(carbs);
    const fatNum = parseFloat(fat);

    if (isNaN(caloriesNum) || isNaN(proteinNum) || isNaN(carbsNum) || isNaN(fatNum)) {
      Alert.alert('Error', 'Please enter valid numbers for macros');
      return;
    }

    // Process ingredients (convert to objects if needed)
    const processedIngredients = ingredientsList.map(ing => {
      if (typeof ing === 'string') {
        return { name: ing.trim(), calories: 0, protein: 0, carbs: 0, fat: 0 };
      }
      return ing;
    }).filter(ing => ing.name && ing.name.trim() !== '');
    console.log('🔧 EditFoodPopup - Processed ingredients:', processedIngredients);

    // Update the food object with new values
    const updatedFood = {
      ...foodItem,
      calories: caloriesNum,
      protein: proteinNum,
      carbs: carbsNum,
      fat: fatNum,
      serving: serving,
      ingredients: processedIngredients,
      image: selectedImage,
      servingQuantity: parseFloat(servingQuantity) || 1
    };

    console.log('🔧 EditFoodPopup - Updated food:', updatedFood);

    // Call the onSave callback with updated food
    if (onSave) {
      console.log('🔧 EditFoodPopup - Calling onSave callback');
      onSave(updatedFood);
    }

    // Clear temporary image from AsyncStorage after successful save
    try {
      await AsyncStorage.removeItem('editFoodPopup_tempImage');
    } catch (error) {
      console.error('Error clearing temp image:', error);
    }

    // Close the popup
    onClose();
  };

  const handleBookmark = async () => {
    try {
      if (!foodItem) {
        Alert.alert('Error', 'No food item to save');
        return;
      }

      if (!user) {
        Alert.alert('Error', 'Please log in to save foods');
        return;
      }

      const userId = user.uid;
      
      // Upload image to Firebase Storage if it's a local URI
      let imageUrl = selectedImage || foodItem.image || null;
      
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
      
      // Prepare food data for saving
      const foodData = {
        name: foodItem.name,
        calories: parseFloat(calories) || foodItem.calories,
        protein: parseFloat(protein) || foodItem.protein,
        carbs: parseFloat(carbs) || foodItem.carbs,
        fat: parseFloat(fat) || foodItem.fat,
        serving: serving || foodItem.serving,
        brand: foodItem.brand || '',
        barcode: foodItem.barcode || null,
        image: imageUrl,
        ingredients: ingredientsList.filter(ing => ing.trim() !== ''),
        scanType: foodItem.scanType || 'manual'
      };

      // Save to Firebase
      const result = await firebaseService.foodService.saveFoodForUser(userId, foodData);
      
      if (result.success) {
          // Clear temporary image from AsyncStorage after successful save
          try {
            await AsyncStorage.removeItem('editFoodPopup_tempImage');
          } catch (error) {
            console.error('Error clearing temp image:', error);
          }
        Alert.alert('Success', 'Food saved to your saved foods list!');
      } else {
        Alert.alert('Error', `Failed to save food: ${result.error || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Error saving food:', error);
      Alert.alert('Error', 'Failed to save food. Please try again.');
    }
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
    console.log('=== Starting image library process (EditFoodPopup) ===');
    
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
      console.error('=== Image library error (EditFoodPopup) ===');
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
      await AsyncStorage.removeItem('editFoodPopup_tempImage');
    } catch (error) {
      console.error('Error clearing image from storage:', error);
    }
  };

  if (!visible || !foodItem) return null;

  return (
    <>
    <Modal
      visible={visible}
      transparent={true}
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <TouchableOpacity 
          style={styles.backdrop}
          activeOpacity={1}
          onPress={onClose}
        />
        <Animated.View 
          style={[
            styles.popup,
            {
              transform: [{ translateY: slideAnim }],
              opacity: fadeAnim
            }
          ]}
        >
          <ImageBackground
            source={require('../../assets/din.jpg')}
            style={styles.backgroundImage}
            imageStyle={styles.backgroundImageStyle}
          >
            <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
              {/* Header */}
              <View style={styles.header}>
                <TouchableOpacity 
                  style={styles.backButton}
                  onPress={onClose}
                >
                  <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Edit Food</Text>
                <View style={styles.headerButtons}>
                  <TouchableOpacity 
                    style={styles.bookmarkButton}
                    onPress={handleBookmark}
                  >
                    <Ionicons name="bookmark-outline" size={24} color="#10B981" />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Food Info Card */}
              <View style={styles.foodInfoCard}>
                <View style={styles.foodHeader}>
                  <Text style={styles.foodName}>{foodItem?.name || 'Unknown Food'}</Text>
                  <View style={styles.servingRow}>
                    <Text style={styles.foodServing}>
                      {servingQuantity} x {serving || '1 serving'}
                    </Text>
                  </View>
                </View>

                {/* Form */}
                <ScrollView 
                  style={styles.formContainer}
                  showsVerticalScrollIndicator={false}
                >
                  <View style={styles.formContent}>
                    {/* Macros Section */}
                    <View style={styles.macrosSection}>
                      <Text style={styles.sectionTitle}>Macros</Text>
                      
                      {/* Calories */}
                      <View style={styles.inputGroup}>
                        <Text style={styles.inputLabel}>Calories</Text>
                        <View style={styles.inputContainer}>
                          <Image source={calIcon} style={{ width: 20, height: 20 }} resizeMode="contain" />
                          <TextInput
                            style={styles.textInput}
                            placeholder="0"
                            placeholderTextColor="#9CA3AF"
                            value={calories}
                            onChangeText={setCalories}
                            keyboardType="numeric"
                          />
                        </View>
                      </View>

                      {/* Protein */}
                      <View style={styles.inputGroup}>
                        <Text style={styles.inputLabel}>Protein (g)</Text>
                        <View style={styles.inputContainer}>
                          <Image source={proteinIcon} style={{ width: 20, height: 20 }} resizeMode="contain" />
                          <TextInput
                            style={styles.textInput}
                            placeholder="0"
                            placeholderTextColor="#9CA3AF"
                            value={protein}
                            onChangeText={setProtein}
                            keyboardType="numeric"
                          />
                        </View>
                      </View>

                      {/* Carbs */}
                      <View style={styles.inputGroup}>
                        <Text style={styles.inputLabel}>Carbohydrates (g)</Text>
                        <View style={styles.inputContainer}>
                          <Ionicons name="leaf" size={20} color="#F59E0B" style={styles.inputIcon} />
                          <TextInput
                            style={styles.textInput}
                            placeholder="0"
                            placeholderTextColor="#9CA3AF"
                            value={carbs}
                            onChangeText={setCarbs}
                            keyboardType="numeric"
                          />
                        </View>
                      </View>

                      {/* Fat */}
                      <View style={styles.inputGroup}>
                        <Text style={styles.inputLabel}>Fat (g)</Text>
                        <View style={styles.inputContainer}>
                          <Ionicons name="water" size={20} color="#8B5CF6" style={styles.inputIcon} />
                          <TextInput
                            style={styles.textInput}
                            placeholder="0"
                            placeholderTextColor="#9CA3AF"
                            value={fat}
                            onChangeText={setFat}
                            keyboardType="numeric"
                          />
                        </View>
                      </View>
                    </View>

                    {/* Food Image Section */}
                    <View style={styles.imageSection}>
                      <Text style={styles.sectionTitle}>Food Image</Text>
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
                          <Ionicons name="camera" size={24} color="#9CA3AF" />
                          <Text style={styles.addImageText}>Add Photo</Text>
                        </TouchableOpacity>
                      )}
                    </View>

                    {/* Ingredients Section */}
                    <View style={styles.ingredientsSection}>
                      <View style={styles.ingredientsHeader}>
                        <Text style={styles.sectionTitle}>Ingredients</Text>
                        <TouchableOpacity 
                          style={styles.addIngredientsButton}
                          onPress={() => {
                            setEditingIngredientIndex(null);
                            setShowIngredientPopup(true);
                          }}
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
                            onPress={() => {
                              setEditingIngredientIndex(index);
                              setShowIngredientPopup(true);
                            }}
                          >
                            <Text style={styles.bulletPoint}>•</Text>
                            <View style={styles.ingredientContent}>
                              <Text style={styles.ingredientName}>{typeof ing === 'string' ? ing : ing.name}</Text>
                            </View>
                            <TouchableOpacity 
                              style={styles.removeIngredientButton}
                              onPress={(e) => {
                                e.stopPropagation();
                                const newIngredients = ingredientsList.filter((_, i) => i !== index);
                                setIngredientsList(newIngredients);
                              }}
                            >
                              <Ionicons name="close" size={16} color="#EF4444" />
                            </TouchableOpacity>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                </ScrollView>
              </View>

              {/* Bottom Actions */}
              <View style={styles.bottomActions}>
                <TouchableOpacity 
                  style={styles.cancelButton}
                  onPress={onClose}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                
                <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
                  <Ionicons name="checkmark" size={20} color="#FFFFFF" />
                  <Text style={styles.saveButtonText}>Save</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </ImageBackground>
        </Animated.View>
      </View>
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
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  backdrop: {
    flex: 1,
  },
  popup: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#1F2937',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: height * 0.9,
    minHeight: height * 0.6,
  },
  backgroundImage: {
    flex: 1,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  backgroundImageStyle: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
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
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bookmarkButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  foodInfoCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 16,
    marginHorizontal: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  foodHeader: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  foodName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  servingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  foodServing: {
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '500',
  },
  formContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  formContent: {
    paddingBottom: 20,
  },
  macrosSection: {
    marginTop: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  inputIcon: {
    marginRight: 12,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: '#1F2937',
  },
  ingredientsInput: {
    height: 80,
    textAlignVertical: 'top',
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
    backgroundColor: '#4B5563',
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
  },
  changeImageButton: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: '#6B7280',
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
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignSelf: 'center',
  },
  addImageText: {
    color: '#9CA3AF',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
  },
  ingredientsSection: {
    marginTop: 16,
    paddingHorizontal: 20,
  },
  ingredientsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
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
  },
  cancelButton: {
    flex: 1,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#6B7280',
    paddingVertical: 16,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  cancelButtonText: {
    color: '#6B7280',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    flex: 1,
    backgroundColor: '#8E8E93',
    paddingVertical: 16,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    marginLeft: 6,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
