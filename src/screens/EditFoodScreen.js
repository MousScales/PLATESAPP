import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, ImageBackground, Dimensions, Animated, Alert, Image, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

// Macro icons
const proteinIcon = require('../../assets/protein.png');
const calIcon = require('../../assets/cal.png');
import AsyncStorage from '@react-native-async-storage/async-storage';
import firebaseService from '../services/firebaseService';
import { useFirebase } from '../context/FirebaseContext';
import * as ImagePicker from 'expo-image-picker';
import ImageUploadService from '../services/imageUploadService';

const { width, height } = Dimensions.get('window');

export default function EditFoodScreen({ navigation, route }) {
  const { foodItem } = route.params || {};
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
  const [ingredients, setIngredients] = useState(foodItem?.ingredients?.join(', ') || '');
  const [selectedImage, setSelectedImage] = useState(foodItem?.image || null);
  const [showIngredientsModal, setShowIngredientsModal] = useState(false);
  const [showServingModal, setShowServingModal] = useState(false);

  // Load saved image from AsyncStorage on mount
  useEffect(() => {
    const loadSavedImage = async () => {
      try {
        const savedImage = await AsyncStorage.getItem('editFoodScreen_tempImage');
        if (savedImage && !foodItem?.image) {
          setSelectedImage(savedImage);
        }
      } catch (error) {
        console.error('Error loading saved image:', error);
      }
    };
    loadSavedImage();
  }, []);

  // Save image to AsyncStorage whenever it changes (if it's a local URI)
  useEffect(() => {
    const saveImageToStorage = async () => {
      if (selectedImage && (selectedImage.startsWith('file://') || selectedImage.startsWith('content://'))) {
        try {
          await AsyncStorage.setItem('editFoodScreen_tempImage', selectedImage);
        } catch (error) {
          console.error('Error saving image to storage:', error);
        }
      } else if (!selectedImage) {
        // Clear storage when image is removed
        try {
          await AsyncStorage.removeItem('editFoodScreen_tempImage');
        } catch (error) {
          console.error('Error clearing image from storage:', error);
        }
      }
    };
    saveImageToStorage();
  }, [selectedImage]);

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

  // Debug modal state
  useEffect(() => {
    console.log('📱 Modal state changed:', showServingModal);
  }, [showServingModal]);

  const handleSave = () => {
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

    // Create updated food object
    const updatedFood = {
      ...foodItem,
      calories: caloriesNum,
      protein: proteinNum,
      carbs: carbsNum,
      fat: fatNum,
      serving: serving.trim() || foodItem?.serving || '1 serving',
    };

    // Here you would typically update your data store
    console.log('Updating food:', updatedFood);
    
    Alert.alert(
      'Success!', 
      'Food updated successfully',
      [
        {
          text: 'OK',
          onPress: () => navigation.goBack(),
        }
      ]
    );
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Food',
      'Are you sure you want to delete this food item?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            // Here you would typically delete from your data store
            console.log('Deleting food:', foodItem);
            navigation.goBack();
          },
        },
      ]
    );
  };

  const handleReset = () => {
    setCalories(foodItem?.calories?.toString() || '');
    setProtein(foodItem?.protein?.toString() || '');
    setCarbs(foodItem?.carbs?.toString() || '');
    setFat(foodItem?.fat?.toString() || '');
    setServing(foodItem?.serving || '');
  };

  const handleBookmark = async () => {
    console.log('🔖 Bookmark button clicked');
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
      console.log('🔖 User ID:', userId);
      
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
        ingredients: ingredients ? ingredients.split(',').map(i => i.trim()).filter(i => i) : [],
        scanType: foodItem.scanType || 'manual'
      };

      // Save to Firebase
      console.log('🔖 Saving food data:', foodData);
      const result = await firebaseService.foodService.saveFoodForUser(userId, foodData);
      console.log('🔖 Save result:', result);
      
      if (result.success) {
        // Clear temporary image from AsyncStorage after successful save
        try {
          await AsyncStorage.removeItem('editFoodScreen_tempImage');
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
    console.log('=== Starting image library process (EditFood) ===');
    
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
      console.error('=== Image library error (EditFood) ===');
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
      await AsyncStorage.removeItem('editFoodScreen_tempImage');
    } catch (error) {
      console.error('Error clearing image from storage:', error);
    }
  };

  return (
    <TouchableOpacity 
      style={styles.popupContainer}
      activeOpacity={1}
      onPress={() => navigation.goBack()}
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
        <ImageBackground 
          source={require('../../wallpaper.png')} 
          style={styles.background}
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
              <Text style={styles.headerTitle}>Edit Food</Text>
              <View style={styles.headerButtons}>
                <TouchableOpacity 
                  style={styles.bookmarkButton}
                  onPress={handleBookmark}
                >
                  <Ionicons name="bookmark-outline" size={24} color="#10B981" />
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.deleteButton}
                  onPress={handleDelete}
                >
                  <Ionicons name="trash" size={24} color="#EF4444" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Food Info Card */}
            <View style={styles.foodInfoCard}>
              <Text style={styles.foodName}>{foodItem?.name || 'Unknown Food'}</Text>
              <View style={styles.servingRow}>
                <Text style={styles.foodServing}>
                  {servingQuantity} x {serving || '1 serving'}
                </Text>
                <TouchableOpacity 
                  style={styles.editServingButton}
                  onPress={() => {
                    console.log('✏️ Pencil button clicked');
                    setShowServingModal(true);
                  }}
                >
                  <Ionicons name="create-outline" size={16} color="#6B7280" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Form */}
            <ScrollView 
              style={styles.formContainer}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.formContent}
            >
              {/* Serving Size */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Serving Size</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="scale" size={20} color="#6B7280" style={styles.inputIcon} />
                  <TextInput
                    style={styles.textInput}
                    placeholder="e.g., 1 cup, 100g, 1 piece"
                    placeholderTextColor="#9CA3AF"
                    value={serving}
                    onChangeText={setServing}
                  />
                </View>
              </View>

              {/* Macros Section */}
              <View style={styles.macrosSection}>
                <Text style={styles.sectionTitle}>Edit Macronutrients</Text>
                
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
                <Text style={styles.sectionTitle}>Ingredients</Text>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Ingredients List</Text>
                  <View style={styles.inputContainer}>
                    <Ionicons name="list" size={20} color="#6B7280" style={styles.inputIcon} />
                    <TextInput
                      style={[styles.textInput, styles.ingredientsInput]}
                      placeholder="Enter ingredients separated by commas"
                      placeholderTextColor="#9CA3AF"
                      value={ingredients}
                      onChangeText={setIngredients}
                      multiline={true}
                      numberOfLines={3}
                    />
                  </View>
                </View>
              </View>

              {/* Action Buttons */}
              <View style={styles.actionButtons}>
                <TouchableOpacity 
                  style={styles.resetButton}
                  onPress={handleReset}
                >
                  <Ionicons name="refresh" size={20} color="#6B7280" />
                  <Text style={styles.resetButtonText}>Reset</Text>
                </TouchableOpacity>
                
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
                  <Text style={styles.saveButtonText}>Save</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </ImageBackground>
      </Animated.View>

      {/* Serving Quantity Modal */}
      {showServingModal && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Edit Serving Quantity</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Enter quantity"
              placeholderTextColor="#9CA3AF"
              value={servingQuantity}
              onChangeText={setServingQuantity}
              keyboardType="numeric"
              autoFocus={true}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.modalCancelButton}
                onPress={() => {
                  console.log('❌ Modal cancel clicked');
                  setShowServingModal(false);
                }}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.modalSaveButton}
                onPress={() => {
                  console.log('✅ Modal save clicked, quantity:', servingQuantity);
                  setShowServingModal(false);
                }}
              >
                <Text style={styles.modalSaveText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  popupContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  popup: {
    width: '100%',
    height: height * 0.90,
    backgroundColor: '#000000',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 20,
  },
  background: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  container: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  bookmarkButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  deleteButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  foodInfoCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  foodName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
  },
  foodServing: {
    fontSize: 14,
    color: '#6B7280',
  },
  formContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  formContent: {
    paddingBottom: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 8,
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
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
    elevation: 4,
  },
  inputIcon: {
    marginRight: 12,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: '#1F2937',
  },
  macrosSection: {
    marginTop: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 20,
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 30,
    paddingHorizontal: 10,
  },
  resetButton: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingVertical: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  resetButtonText: {
    color: '#6B7280',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  cancelButtonText: {
    color: '#EF4444',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    flex: 1,
    backgroundColor: '#8E8E93',
    paddingVertical: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
    shadowColor: '#8E8E93',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  servingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  editServingButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(107, 114, 128, 0.1)',
  },
  ingredientsSection: {
    marginTop: 20,
  },
  ingredientsInput: {
    height: 80,
    textAlignVertical: 'top',
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  modalContent: {
    backgroundColor: '#1F2937',
    borderRadius: 16,
    padding: 24,
    width: width * 0.8,
    maxWidth: 400,
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
    textAlign: 'center',
  },
  modalInput: {
    backgroundColor: '#374151',
    borderRadius: 8,
    padding: 12,
    color: '#FFFFFF',
    fontSize: 16,
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalCancelButton: {
    flex: 1,
    backgroundColor: '#374151',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalCancelText: {
    color: '#9CA3AF',
    fontSize: 16,
    fontWeight: '600',
  },
  modalSaveButton: {
    flex: 1,
    backgroundColor: '#10B981',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalSaveText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  // Image styles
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
});

