import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  TextInput, 
  ScrollView, 
  Image, 
  Alert,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  Linking
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFirebase } from '../context/FirebaseContext';
import firebaseService from '../services/firebaseService';
import { userDataService } from '../services/userDataService';
import ImageUploadService from '../services/imageUploadService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';

// Macro icons
const proteinIcon = require('../../assets/protein.png');
const carbsIcon = require('../../assets/carbs.png');
const calIcon = require('../../assets/cal.png');

const { width, height } = Dimensions.get('window');

export default function FoodShareScreen({ navigation, route }) {
  const { user, isAuthenticated } = useFirebase();
  const { foodData } = route.params || {};
  
  // Debug: Log route params (only once)
  console.log('FoodShareScreen - FoodData received:', foodData?.name || 'No food data');
  console.log('FoodShareScreen - Ingredients received:', foodData?.ingredients);
  
  const [caption, setCaption] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [profileData, setProfileData] = useState({
    username: 'User',
    profilePicture: 'default'
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadProfileData();
    // Set existing food image as default if available
    if (foodData && foodData.image) {
      setSelectedImage({ uri: foodData.image });
    }
    // Test image picker availability
    testImagePicker();
  }, []);

  const loadProfileData = async () => {
    try {
      if (!user?.uid) {
        console.log('No user UID available for profile data');
        return;
      }

      // Load profile data from Firebase
      const userData = await userDataService.getUserProfile(user.uid);
      
      console.log('📱 FoodShareScreen - Loaded user profile from Firebase:', userData);
      
      if (userData && Object.keys(userData).length > 0) {
        setProfileData({
          username: userData.username || user?.displayName || user?.email?.split('@')[0] || 'User',
          profilePicture: userData.uploadedImage ? 'uploaded' : 'default',
          uploadedImage: userData.uploadedImage || null,
          bio: userData.bio || '',
          socialLinks: userData.socialLinks || null,
          fullName: userData.fullName || `${userData.firstName || ''} ${userData.lastName || ''}`.trim(),
          isPublic: userData.isPublic !== undefined ? userData.isPublic : true
        });
        console.log('📱 FoodShareScreen - Set profile data:', {
          username: userData.username,
          hasUploadedImage: !!userData.uploadedImage
        });
      } else {
        // Fallback to Firebase auth user data
        console.log('📱 FoodShareScreen - No Firebase user data, using fallback');
        setProfileData({
          username: user?.displayName || user?.email?.split('@')[0] || 'User',
          profilePicture: 'default',
          uploadedImage: null,
          bio: '',
          socialLinks: null,
          fullName: user?.displayName || ''
        });
      }
    } catch (error) {
      console.error('Error loading profile data:', error);
      // Fallback on error
      setProfileData({
        username: user?.displayName || user?.email?.split('@')[0] || 'User',
        profilePicture: 'default',
        uploadedImage: null,
        bio: '',
        socialLinks: null,
        fullName: user?.displayName || ''
      });
    }
  };

  const requestCameraPermission = async () => {
    try {
      // Check current permission status
      const permissionResult = await ImagePicker.getCameraPermissionsAsync();
      
      if (permissionResult.granted) {
        return true;
      }
      
      if (permissionResult.canAskAgain) {
        // Request permission
        const requestResult = await ImagePicker.requestCameraPermissionsAsync();
        return requestResult.granted;
      } else {
        // Permission denied and cannot ask again
        Alert.alert(
          'Camera Permission Required',
          'Please enable camera permissions in your device settings to take photos.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: () => {
              Linking.openSettings();
            }}
          ]
        );
        return false;
      }
    } catch (error) {
      console.error('Error requesting camera permission:', error);
      Alert.alert('Permission Error', 'Failed to request camera permissions. Please try again.');
      return false;
    }
  };

  const requestLibraryPermission = async () => {
    try {
      console.log('Checking media library permissions...');
      
      // Check current permission status
      const permissionResult = await ImagePicker.getMediaLibraryPermissionsAsync();
      console.log('Permission result:', permissionResult);
      
      if (permissionResult.granted) {
        console.log('Permission already granted');
        return true;
      }
      
      if (permissionResult.canAskAgain) {
        console.log('Requesting permission...');
        // Request permission
        const requestResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
        console.log('Request result:', requestResult);
        return requestResult.granted;
      } else {
        console.log('Permission denied and cannot ask again');
        // Permission denied and cannot ask again
        Alert.alert(
          'Photo Library Permission Required',
          'Please enable photo library permissions in your device settings to select images.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: () => {
              Linking.openSettings();
            }}
          ]
        );
        return false;
      }
    } catch (error) {
      console.error('Error requesting photo library permission:', error);
      Alert.alert('Permission Error', 'Failed to request photo library permissions. Please try again.');
      return false;
    }
  };

  const openCamera = async () => {
    try {
      const hasPermission = await requestCameraPermission();
      if (!hasPermission) return;

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
        exif: false,
        base64: false,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const selectedAsset = result.assets[0];
        
        // Validate and set the selected asset
        validateAndSetImage(selectedAsset);
      }
    } catch (error) {
      console.error('Camera error:', error);
      
      // Handle specific error types
      if (error.code === 'E_PERMISSION_DENIED') {
        Alert.alert(
          'Permission Required',
          'Camera permission is required. Please enable it in your device settings.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: () => {
              console.log('Open device settings');
            }}
          ]
        );
      } else if (error.code === 'E_PICKER_CANCELLED') {
        console.log('Camera cancelled by user');
      } else {
        Alert.alert('Camera Error', 'Failed to take photo. Please try again.');
      }
    }
  };

  const openImageLibrary = async () => {
    console.log('=== Starting image library process ===');
    
    try {
      // Check if ImagePicker is available
      if (!ImagePicker || !ImagePicker.launchImageLibraryAsync) {
        console.error('ImagePicker not available');
        Alert.alert('Error', 'Image picker is not available on this device.');
        return;
      }

      console.log('ImagePicker is available, checking permissions...');
      
      // Skip permission check for now and try direct launch
      console.log('Attempting to launch image library directly...');
      
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 0.8,
        exif: false,
      });

      console.log('Image picker completed, result:', result);

      // Handle the result
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const selectedAsset = result.assets[0];
        console.log('Successfully selected asset:', selectedAsset);
        
        // Validate and set the selected asset
        validateAndSetImage(selectedAsset);
      } else {
        console.log('Image picker was cancelled or no assets selected');
      }
    } catch (error) {
      console.error('=== Image library error ===');
      console.error('Error message:', error.message);
      console.error('Error code:', error.code);
      console.error('Error stack:', error.stack);
      
      // Show a simple error message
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

  const removeImage = () => {
    setSelectedImage(null);
  };

  const validateAndSetImage = (asset) => {
    console.log('Validating asset:', asset);
    
    if (asset && asset.uri) {
      // Additional validation for image properties
      if (asset.width && asset.height) {
        console.log(`Image selected: ${asset.width}x${asset.height}, URI: ${asset.uri}`);
        setSelectedImage(asset);
        return true;
      } else {
        console.log('Image selected with URI:', asset.uri);
        setSelectedImage(asset);
        return true;
      }
    } else {
      console.error('Invalid asset received:', asset);
      Alert.alert('Error', 'Invalid image selected. Please try again.');
      return false;
    }
  };

  // Debug function to test image picker availability
  const testImagePicker = () => {
    console.log('Testing ImagePicker availability...');
    console.log('ImagePicker object:', ImagePicker);
    console.log('launchImageLibraryAsync:', ImagePicker.launchImageLibraryAsync);
    console.log('MediaTypeOptions:', ImagePicker.MediaTypeOptions);
  };

  // Alternative library function with minimal configuration
  const openImageLibraryMinimal = async () => {
    console.log('=== Using minimal image library approach ===');
    
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'Images',
        quality: 0.8,
      });

      console.log('Minimal picker result:', result);

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const selectedAsset = result.assets[0];
        console.log('Minimal picker selected asset:', selectedAsset);
        validateAndSetImage(selectedAsset);
      }
    } catch (error) {
      console.error('Minimal picker error:', error);
      Alert.alert('Error', 'Failed to open photo library with minimal approach.');
    }
  };

  const formatTimestamp = (date) => {
    const now = new Date();
    const postDate = new Date(date);
    const diffInSeconds = Math.floor((now - postDate) / 1000);
    
    if (diffInSeconds < 60) {
      return 'Just now';
    } else if (diffInSeconds < 3600) {
      const minutes = Math.floor(diffInSeconds / 60);
      return `${minutes}m ago`;
    } else if (diffInSeconds < 86400) {
      const hours = Math.floor(diffInSeconds / 3600);
      return `${hours}h ago`;
    } else if (diffInSeconds < 604800) {
      const days = Math.floor(diffInSeconds / 86400);
      return `${days}d ago`;
    } else {
      return postDate.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric' 
      });
    }
  };

  const handlePost = async () => {
    if (!caption.trim()) {
      Alert.alert('Error', 'Please write a caption for your post');
      return;
    }

    setLoading(true);
    try {
      console.log('📱 Creating post with profile data:', profileData);
      
      // Upload image to Firebase Storage if it's a local URI
      let imageUrl = null;
      if (selectedImage && selectedImage.uri) {
        const imageUri = selectedImage.uri;
        if (imageUri.startsWith('file://') || imageUri.startsWith('content://')) {
          console.log('📤 Uploading post image to Firebase Storage...');
          const postId = Date.now().toString();
          const uploadResult = await ImageUploadService.uploadImage(imageUri, user.uid, 'post', postId);
          if (uploadResult.success) {
            imageUrl = uploadResult.url;
            console.log('✅ Post image uploaded:', imageUrl);
          } else {
            console.error('❌ Failed to upload post image:', uploadResult.error);
            Alert.alert('Error', 'Failed to upload image. Please try again.');
            setLoading(false);
            return;
          }
        } else {
          // Already a URL
          imageUrl = imageUri;
        }
      }
      
      // Create post data
      const postData = {
        id: Date.now().toString(),
        username: profileData.username, // Add for backward compatibility
        user: {
          id: user.uid,
          username: profileData.username || 'User',
          profilePicture: profileData.profilePicture || 'default',
          uploadedImage: profileData.uploadedImage || null,
          bio: profileData.bio || null,
          socialLinks: profileData.socialLinks || null,
          verified: false,
          isPublic: profileData.isPublic !== undefined ? profileData.isPublic : true
        },
        food: {
          name: foodData.name || foodData.foodName,
          calories: foodData.calories || 0,
          protein: foodData.protein || 0,
          carbs: foodData.carbs || 0,
          fat: foodData.fat || 0,
          servingSize: foodData.servingSize || foodData.serving || '100g',
          ingredients: Array.isArray(foodData.ingredients) 
            ? foodData.ingredients 
            : (foodData.ingredients && typeof foodData.ingredients === 'string' 
              ? foodData.ingredients.split(',').map(ing => ing.trim()).filter(ing => ing.length > 0)
              : [])
        },
        image: imageUrl,
        caption: caption.trim(),
        likes: 0,
        isLiked: false,
        reports: 0,
        createdAt: new Date().toISOString(),
        location: ''
      };

      console.log('📱 Food post data:', postData);
      console.log('📱 Post data user object:', postData.user);

      // Save post to Firebase
      const result = await firebaseService.foodService.createFoodPost(user.uid, postData);
      
      if (!result.success) {
        console.error('❌ Failed to create food post:', result.error);
        throw new Error(result.error || 'Failed to create post');
      }

      console.log('✅ Food post created successfully with ID:', result.id);
      

      Alert.alert(
        'Post Created!',
        'Your food post has been shared to the food feed!',
        [
          {
            text: 'OK',
            onPress: () => navigation.navigate('MainTabs')
          }
        ]
      );
    } catch (error) {
      console.error('Error creating post:', error);
      Alert.alert('Error', 'Failed to create post');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    navigation.goBack();
  };


  const handleImagePicker = async () => {
    Alert.alert(
      'Add Photo',
      'Choose an option',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Camera', onPress: openCamera },
        { text: 'Photo Library', onPress: openImageLibraryMinimal }
      ]
    );
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleCancel}>
          <Text style={styles.backButton}>Go Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Create Post</Text>
        <TouchableOpacity
          onPress={handlePost}
          disabled={loading}
          style={[styles.postButton, loading && styles.postButtonTextDisabled]}
        >
          <Text style={[styles.postButtonText, loading && styles.postButtonTextDisabled]}>
            {loading ? 'Posting...' : 'Post'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* User Info */}
        <View style={styles.userInfo}>
          <View style={styles.profilePicture}>
            {profileData.uploadedImage ? (
              <Image source={{ uri: profileData.uploadedImage }} style={styles.profileImage} />
            ) : (
              <Image source={require('../../assets/blankpfp.png')} style={styles.profileImage} />
            )}
          </View>
          <View style={styles.userInfoText}>
            <Text style={styles.username}>{profileData.username}</Text>
            <Text style={styles.userInfoSeparator}> • </Text>
            <Text style={styles.foodName}>{foodData?.name || foodData?.foodName || 'Food'}</Text>
          </View>
        </View>

        <View style={styles.separator} />

        {/* Food Image Preview */}
        <View style={styles.imagePreview}>
          {selectedImage ? (
            <View style={styles.selectedImageContainer}>
              <Image source={{ uri: selectedImage.uri }} style={styles.selectedImage} />
              <TouchableOpacity style={styles.removeImageButton} onPress={removeImage}>
                <Ionicons name="close-circle" size={24} color="#EF4444" />
              </TouchableOpacity>
              <TouchableOpacity onPress={handleImagePicker} style={styles.changeImageButton}>
                <Text style={styles.changeImageText}>Change Image</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity onPress={handleImagePicker} style={styles.imagePickerButton}>
              <Ionicons name="add" size={48} color="#8E8E93" />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.separator} />

        {/* Caption Input */}
        <View style={styles.inputSection}>
          <Text style={styles.inputLabel}>Caption</Text>
          <TextInput
            style={styles.captionInput}
            value={caption}
            onChangeText={setCaption}
            placeholder="Write a caption for your food..."
            placeholderTextColor="#6B7280"
            multiline
            maxLength={500}
          />
          <Text style={styles.characterCount}>{caption.length}/500</Text>
        </View>

        <View style={styles.separator} />

        {/* My Food */}
        {foodData && (
          <View style={styles.foodPreview}>
            <Text style={styles.foodPreviewTitle}>My Food</Text>
            <View style={styles.foodCard}>
              <Text style={styles.foodCardName}>{foodData.name || foodData.foodName || 'Food'}</Text>
              <View style={styles.macrosRow}>
                <View style={styles.macroItem}>
                  <Image source={calIcon} style={{ width: 16, height: 16 }} resizeMode="contain" />
                  <Text style={styles.macroText}>{foodData.calories || 0} cal</Text>
                </View>
                <View style={styles.macroItem}>
                  <Image source={proteinIcon} style={{ width: 16, height: 16 }} resizeMode="contain" />
                  <Text style={styles.macroText}>{foodData.protein || 0}g</Text>
                </View>
                <View style={styles.macroItem}>
                  <Image source={carbsIcon} style={{ width: 16, height: 16 }} resizeMode="contain" />
                  <Text style={styles.macroText}>{foodData.carbs || 0}g</Text>
                </View>
                <View style={styles.macroItem}>
                  <Ionicons name="water" size={16} color="#2196F3" />
                  <Text style={styles.macroText}>{foodData.fat || 0}g</Text>
                </View>
              </View>
              {foodData.ingredients && (
                (() => {
                  let ingredientsList = [];
                  if (Array.isArray(foodData.ingredients) && foodData.ingredients.length > 0) {
                    ingredientsList = foodData.ingredients;
                  } else if (foodData.ingredients && typeof foodData.ingredients === 'string' && foodData.ingredients.trim()) {
                    ingredientsList = foodData.ingredients.split(',').map(ing => ing.trim()).filter(ing => ing.length > 0);
                  }
                  
                  return ingredientsList.length > 0 ? (
                    <View style={styles.ingredientsContainer}>
                      <Text style={styles.ingredientsTitle}>Ingredients</Text>
                      <View style={styles.ingredientsList}>
                        {ingredientsList.map((ingredient, index) => (
                          <View key={index} style={styles.ingredientItem}>
                            <View style={styles.bulletPoint} />
                            <Text style={styles.ingredientText}>{ingredient}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  ) : null;
                })()
              )}
            </View>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
    backgroundColor: '#FFFFFF',
  },
  backButton: {
    fontSize: 16,
    color: '#007AFF',
    fontWeight: '500',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000000',
  },
  postButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  postButtonDisabled: {
    backgroundColor: '#C7C7CC',
  },
  postButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  postButtonTextDisabled: {
    color: '#8E8E93',
  },
  content: {
    flex: 1,
    paddingHorizontal: 0,
    backgroundColor: '#FFFFFF',
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
  },
  profilePicture: {
    width: 40,
    height: 40,
    marginRight: 12,
    borderRadius: 20,
    overflow: 'hidden',
  },
  profileImage: {
    width: '100%',
    height: '100%',
    borderRadius: 20,
  },
  userInfoText: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  username: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
  },
  userInfoSeparator: {
    fontSize: 14,
    color: '#8E8E93',
    marginHorizontal: 4,
  },
  foodName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#8E8E93',
  },
  separator: {
    height: 1,
    backgroundColor: '#E5E5EA',
    marginVertical: 16,
  },
  imagePreview: {
    marginBottom: 20,
    paddingHorizontal: 16,
  },
  imagePickerButton: {
    width: '100%',
    aspectRatio: 3 / 4,
    backgroundColor: '#F2F2F7',
    borderRadius: 0,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderStyle: 'dashed',
  },
  selectedImageContainer: {
    position: 'relative',
    width: '100%',
    aspectRatio: 3 / 4,
  },
  selectedImage: {
    width: '100%',
    height: '100%',
    borderRadius: 0,
  },
  removeImageButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 12,
    padding: 4,
  },
  changeImageButton: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  changeImageText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
  inputSection: {
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
    marginBottom: 12,
  },
  captionInput: {
    backgroundColor: 'transparent',
    borderRadius: 0,
    padding: 0,
    color: '#000000',
    fontSize: 16,
    textAlignVertical: 'top',
  },
  characterCount: {
    fontSize: 12,
    color: '#8E8E93',
    textAlign: 'right',
    marginTop: 8,
  },
  foodPreview: {
    paddingHorizontal: 0,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
  },
  foodPreviewTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  foodCard: {
    backgroundColor: '#F9F9F9',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderRadius: 12,
    marginHorizontal: 16,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  foodCardName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000000',
    marginBottom: 16,
  },
  macrosRow: {
    flexDirection: 'row',
    gap: 20,
    flexWrap: 'wrap',
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  macroItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  macroText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#000000',
  },
  ingredientsContainer: {
    marginTop: 0,
  },
  ingredientsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
    marginBottom: 12,
  },
  ingredientsList: {
    gap: 8,
  },
  ingredientItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  bulletPoint: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#007AFF',
    marginTop: 6,
  },
  ingredientText: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    flex: 1,
  },
});
