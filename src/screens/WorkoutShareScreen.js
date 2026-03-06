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
import { userDataService } from '../services/userDataService';
import ImageUploadService from '../services/imageUploadService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import firebaseService from '../services/firebaseService';
import { getWorkoutImageSource } from '../utils/workoutImageMap';

const { width, height } = Dimensions.get('window');

export default function WorkoutShareScreen({ navigation, route }) {
  const { user, isAuthenticated } = useFirebase();
  const { workoutData } = route.params || {};
  
  const [caption, setCaption] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [profileData, setProfileData] = useState({
    username: 'User',
    profilePicture: 'default'
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadProfileData();
  }, [user]);

  const loadProfileData = async () => {
    try {
      if (!user?.uid) {
        console.log('No user UID available for profile data');
        return;
      }

      // Load profile data from Firebase
      const userData = await userDataService.getUserProfile(user.uid);
      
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
      } else {
        // Fallback to Firebase auth user data
        setProfileData({
          username: user?.displayName || user?.email?.split('@')[0] || 'User',
          profilePicture: 'default',
          uploadedImage: null,
          bio: '',
          socialLinks: null,
          fullName: user?.displayName || '',
          isPublic: true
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
        fullName: user?.displayName || '',
        isPublic: true
      });
    }
  };


  const requestCameraPermission = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      
      if (status === 'granted') {
        return true;
      } else if (status === 'denied') {
        Alert.alert(
          'Camera Permission Denied',
          'Please enable camera permissions in your device settings to take photos.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Settings', onPress: () => console.log('Open settings') }
          ]
        );
        return false;
      } else {
        Alert.alert('Permission Required', 'Camera permission is required to take photos.');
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
      // First check current permission status
      const currentStatus = await ImagePicker.getMediaLibraryPermissionsAsync();
      
      // If already granted, return true
      if (currentStatus.granted) {
        return true;
      }
      
      // Request permission
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (status === 'granted') {
        return true;
      } else if (status === 'denied') {
        Alert.alert(
          'Photo Library Permission Denied',
          'Please enable photo library permissions in your device settings to select images.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Settings', onPress: () => console.log('Open settings') }
          ]
        );
        return false;
      } else {
        // Handle undetermined status
        Alert.alert(
          'Permission Required', 
          'Photo library permission is required to select images. Please grant permission when prompted.',
          [{ text: 'OK' }]
        );
        return false;
      }
    } catch (error) {
      console.error('Error requesting media library permission:', error);
      Alert.alert('Permission Error', 'Failed to request photo library permissions. Please try again.');
      return false;
    }
  };


  const handleImagePicker = () => {
    // Check if ImagePicker is available
    if (!ImagePicker) {
      Alert.alert('Error', 'Image picker is not available. Please update your app.');
      return;
    }

    Alert.alert(
      'Select Image',
      'Choose how you want to add an image',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Camera', onPress: openCamera },
        { text: 'Photo Library', onPress: openImageLibrary },
        { text: 'Skip Image', onPress: () => console.log('Skipping image selection') }
      ]
    );
  };

  const openCamera = async () => {
    try {
      // Request permission first
      const hasPermission = await requestCameraPermission();
      if (!hasPermission) {
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: 'Images',
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
        exif: false,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const selectedAsset = result.assets[0];
        setSelectedImage(selectedAsset);
        Alert.alert('Success', 'Photo captured successfully!');
      }
    } catch (error) {
      console.error('Camera error:', error);
      Alert.alert(
        'Camera Error', 
        `Failed to open camera: ${error.message || 'Unknown error'}. Please try again.`,
        [{ text: 'OK' }]
      );
    }
  };

  const openImageLibrary = async () => {
    console.log('=== Starting image library process (WorkoutShare) ===');
    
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
        setSelectedImage(selectedAsset);
        Alert.alert('Success', 'Photo selected successfully!');
      }
    } catch (error) {
      console.error('=== Image library error (WorkoutShare) ===');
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

  const formatTime = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = Math.floor(minutes % 60);
    const secs = Math.floor((minutes % 1) * 60);
    
    if (hours > 0) {
      return `${hours}h ${mins}m ${secs}s`;
    }
    if (mins > 0) {
      return `${mins}m ${secs}s`;
    }
    return `${secs}s`;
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
      // Upload image to Firebase Storage if it's a local URI
      let imageUrl = null;
      if (selectedImage && selectedImage.uri) {
        const imageUri = selectedImage.uri;
        if (imageUri.startsWith('file://') || imageUri.startsWith('content://')) {
          console.log('📤 Uploading workout post image to Firebase Storage...');
          const postId = Date.now().toString();
          const uploadResult = await ImageUploadService.uploadImage(imageUri, user.uid, 'workout', postId);
          if (uploadResult.success) {
            imageUrl = uploadResult.url;
            console.log('✅ Workout post image uploaded:', imageUrl);
          } else {
            console.error('❌ Failed to upload workout post image:', uploadResult.error);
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
        userId: user.uid, // Add userId for querying consistency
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
        workout: {
          name: workoutData.routineName,
          duration: workoutData.duration, // Store duration in minutes (same format as other screens)
          exercises: workoutData.exercises || [],
          totalVolume: workoutData.totalVolume || 0,
          difficulty: 'Intermediate' // Could be calculated based on weight/volume
        },
        image: imageUrl,
        caption: caption.trim(),
        likes: 0,
        isLiked: false,
        reports: 0,
        timestamp: formatTimestamp(new Date()),
        createdAt: new Date().toISOString(),
        location: ''
      };

      console.log('📱 Workout post data:', postData);

      // Save post to Firebase
      const result = await firebaseService.workoutService.createWorkoutPost(postData);
      
      if (!result.success) {
        throw new Error(result.error || 'Failed to save post to Firebase');
      }
      
      console.log('✅ Workout post saved to Firebase:', result.id);

      Alert.alert(
        'Post Created!',
        'Your workout post has been shared to the gym feed!',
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

  const handleSkip = () => {
    Alert.alert(
      'Skip Post',
      'Are you sure you want to skip creating a post?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Skip', 
          style: 'destructive',
          onPress: () => navigation.navigate('MainTabs')
        }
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
        <TouchableOpacity onPress={handleSkip}>
          <Text style={styles.skipButton}>Skip Post</Text>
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
            <Text style={styles.routineName}>{workoutData?.routineName || 'Workout'}</Text>
            <Text style={styles.userInfoSeparator}> • </Text>
            <Text style={styles.workoutDuration}>{formatTime(workoutData?.duration || 0)}</Text>
          </View>
        </View>

        <View style={styles.separator} />

        {/* Workout Image Preview */}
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
              <Ionicons name="add" size={48} color="#FFFFFF" />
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
            placeholder="Write a caption for your workout..."
            placeholderTextColor="#6B7280"
            multiline
            maxLength={500}
          />
          <Text style={styles.characterCount}>{caption.length}/500</Text>
        </View>

        <View style={styles.separator} />

        {/* My Workout */}
        {workoutData && workoutData.exercises && workoutData.exercises.length > 0 && (
          <View style={styles.workoutPreview}>
            <Text style={styles.workoutPreviewTitle}>My Workout</Text>
            {workoutData.exercises.map((exercise, exerciseIndex) => (
              <View key={exerciseIndex} style={{ width: '100%' }}>
                <View style={styles.exerciseCard}>
                  {/* Exercise Header */}
                  <View style={styles.exerciseHeader}>
                    <View style={styles.exerciseImageContainer}>
                      {exercise.imageFilename ? (
                        (() => {
                          const imageSource = getWorkoutImageSource(exercise.imageFilename);
                          return imageSource ? (
                            <Image source={imageSource} style={styles.exerciseImage} resizeMode="cover" />
                          ) : (
                            <View style={styles.exerciseIcon}>
                              <View style={styles.exerciseIconPlaceholder} />
                            </View>
                          );
                        })()
                      ) : exercise.photo ? (
                        <Image source={{ uri: exercise.photo }} style={styles.exerciseImage} resizeMode="cover" />
                      ) : (
                        <View style={styles.exerciseIcon}>
                          <View style={styles.exerciseIconPlaceholder} />
                        </View>
                      )}
                    </View>
                    <View style={styles.exerciseTitleContainer}>
                      <Text style={styles.exerciseTitle}>{exercise.name}</Text>
                    </View>
                  </View>
                </View>

                {/* Sets Table */}
                <View style={styles.setsTable}>
                  <View style={styles.setsHeader}>
                    <Text style={styles.setsHeaderText}>SET</Text>
                    <Text style={styles.setsHeaderText}>LBS</Text>
                    {exercise.unilateral ? (
                      <>
                        <Text style={styles.setsHeaderText}>LEFT</Text>
                        <Text style={styles.setsHeaderText}>RIGHT</Text>
                      </>
                    ) : (
                      <Text style={styles.setsHeaderText}>REPS</Text>
                    )}
                    <Text style={styles.setsHeaderText}>✓</Text>
                  </View>
                  
                  {exercise.sets?.map((set, setIndex) => {
                    const getNormalSetNumber = (sets, currentIndex) => {
                      const normalSets = sets.filter(s => s.type === 'normal');
                      const normalSetIndex = sets.slice(0, currentIndex + 1).filter(s => s.type === 'normal').length;
                      return normalSetIndex;
                    };
                    
                    return (
                      <View 
                        key={setIndex} 
                        style={[
                          styles.setRow, 
                          setIndex % 2 === 1 && styles.setRowAlternate,
                          set.completed && styles.setRowCompleted
                        ]}
                      >
                        <View style={styles.setNumberContainer}>
                          <View style={[styles.setTypeIndicator, styles[`${set.type}SetIndicator`]]}>
                            <Text style={[
                              styles.setTypeText,
                              styles[`${set.type}SetText`]
                            ]}>
                              {set.type === 'warmup' ? 'W' : 
                               set.type === 'normal' ? getNormalSetNumber(exercise.sets, setIndex) : 
                               set.type === 'failure' ? 'F' : 
                               set.type === 'dropset' ? 'D' : setIndex + 1}
                            </Text>
                          </View>
                        </View>
                        <View style={styles.weightInputContainer}>
                          <Text style={styles.setInput}>
                            {set.weight ? parseFloat(set.weight).toFixed(1) : '-'}
                          </Text>
                        </View>
                        {exercise.unilateral ? (
                          <>
                            <View style={styles.repInputContainer}>
                              <Text style={styles.setInput}>{set.leftReps || '-'}</Text>
                            </View>
                            <View style={styles.repInputContainer}>
                              <Text style={styles.setInput}>{set.rightReps || '-'}</Text>
                            </View>
                          </>
                        ) : (
                          <View style={styles.repInputContainer}>
                            <Text style={styles.setInput}>{set.reps || '-'}</Text>
                          </View>
                        )}
                        <View style={styles.checkmarkContainer}>
                          <View style={[styles.checkbox, set.completed && styles.checkboxChecked]}>
                            <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                          </View>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#2C2C2E',
  },
  skipButton: {
    fontSize: 16,
    color: '#EF4444',
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  postButton: {
    backgroundColor: '#8E8E93',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  postButtonDisabled: {
    backgroundColor: '#374151',
  },
  postButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  postButtonTextDisabled: {
    color: '#9CA3AF',
  },
  content: {
    flex: 1,
    paddingHorizontal: 0,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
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
    color: '#FFFFFF',
  },
  userInfoSeparator: {
    fontSize: 14,
    color: '#6B7280',
    marginHorizontal: 4,
  },
  routineName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#9CA3AF',
  },
  workoutDuration: {
    fontSize: 14,
    fontWeight: '400',
    color: '#6B7280',
  },
  separator: {
    height: 1,
    backgroundColor: '#2C2C2E',
    marginVertical: 16,
  },
  imagePreview: {
    marginBottom: 20,
    paddingHorizontal: 16,
  },
  imagePickerButton: {
    width: '100%',
    aspectRatio: 3 / 4,
    backgroundColor: '#1C1C1E',
    borderRadius: 0,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2C2C2E',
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
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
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
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  captionInput: {
    backgroundColor: 'transparent',
    borderRadius: 0,
    padding: 0,
    color: '#FFFFFF',
    fontSize: 16,
    textAlignVertical: 'top',
  },
  characterCount: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'right',
    marginTop: 8,
  },
  workoutPreview: {
    paddingHorizontal: 0,
    paddingVertical: 16,
  },
  workoutPreviewTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  exerciseCard: {
    backgroundColor: 'transparent',
    paddingHorizontal: 0,
    paddingVertical: 8,
    marginHorizontal: 0,
    width: '100%',
    alignSelf: 'stretch',
  },
  exerciseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 16,
  },
  exerciseImageContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
    overflow: 'hidden',
  },
  exerciseImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  exerciseIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
  },
  exerciseIconPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
  },
  exerciseTitleContainer: {
    flex: 1,
  },
  exerciseTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  setsTable: {
    marginBottom: 16,
    width: '100%',
    marginHorizontal: 0,
    alignSelf: 'stretch',
    position: 'relative',
    left: 0,
    right: 0,
  },
  setsHeader: {
    flexDirection: 'row',
    marginBottom: 0,
    marginHorizontal: 0,
    paddingHorizontal: 0,
    paddingVertical: 8,
    backgroundColor: '#000000',
    width: '100%',
  },
  setsHeaderText: {
    flex: 1,
    fontSize: 10,
    fontWeight: '600',
    color: '#9CA3AF',
    textAlign: 'center',
    paddingHorizontal: 0,
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 0,
    marginHorizontal: 0,
    backgroundColor: '#000000',
    width: '100%',
  },
  setRowAlternate: {
    backgroundColor: '#1C1C1E',
  },
  setRowCompleted: {
    backgroundColor: 'rgba(34, 197, 94, 0.15)',
  },
  setNumberContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 0,
  },
  setTypeIndicator: {
    width: 36,
    height: 36,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  warmupSetIndicator: {
    backgroundColor: 'transparent',
  },
  normalSetIndicator: {
    backgroundColor: 'transparent',
  },
  failureSetIndicator: {
    backgroundColor: 'transparent',
  },
  dropsetSetIndicator: {
    backgroundColor: 'transparent',
  },
  setTypeText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  warmupSetText: {
    color: '#F59E0B',
  },
  normalSetText: {
    color: '#FFFFFF',
  },
  failureSetText: {
    color: '#EF4444',
  },
  dropsetSetText: {
    color: '#3B82F6',
  },
  weightInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 0,
  },
  repInputContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 0,
  },
  setInput: {
    width: '100%',
    backgroundColor: 'transparent',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 2,
    fontSize: 16,
    color: '#FFFFFF',
    textAlign: 'center',
    borderWidth: 0,
    minHeight: 32,
    textAlignVertical: 'center',
    fontWeight: '600',
  },
  checkmarkContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 32,
    paddingHorizontal: 0,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    backgroundColor: '#6B7280',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0,
  },
  checkboxChecked: {
    backgroundColor: '#22C55E',
  },
});
