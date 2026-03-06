import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  TextInput, 
  Alert,
  Image,
  Modal,
  Dimensions,
  Linking
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useFirebase } from '../context/FirebaseContext';
import { userDataService } from '../services/userDataService';
import ImageUploadService from '../services/imageUploadService';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');

export default function EditProfileScreen({ navigation, route }) {
  const { activeSide = 'gym' } = route.params || {};
  const { user, isAuthenticated } = useFirebase();
  const [username, setUsername] = useState('');
  const [profilePicture, setProfilePicture] = useState(null);
  const [uploadedImage, setUploadedImage] = useState(null);
  const [bio, setBio] = useState('');
  const [isPublic, setIsPublic] = useState(true);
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
      
      // Load user data from Firebase
      const userData = await userDataService.getUserData(user.uid);
      
      if (userData && Object.keys(userData).length > 0) {
        setUsername(userData.username || user?.displayName || user?.email?.split('@')[0] || 'User');
        setProfilePicture(userData.uploadedImage ? 'uploaded' : 'default');
        setUploadedImage(userData.uploadedImage || null);
        setBio(userData.bio || '');
        setIsPublic(userData.isPublic !== undefined ? userData.isPublic : true);
        console.log('📱 Loaded profile data from Firebase:', userData);
      } else {
        // Initialize with default user data
        setUsername(user?.displayName || user?.email?.split('@')[0] || 'User');
        setProfilePicture('default');
        setUploadedImage(null);
        setBio('');
        setIsPublic(true);
        console.log('📱 Using default profile data');
      }
    } catch (error) {
      console.error('Error loading profile data:', error);
      // Fallback to default values
      setUsername(user?.displayName || user?.email?.split('@')[0] || 'User');
      setProfilePicture('default');
      setUploadedImage(null);
      setBio('');
      setIsPublic(true);
    }
  };

  const handleSaveProfile = async () => {
    if (!username.trim()) {
      Alert.alert('Error', 'Please enter a username');
      return;
    }

    if (!user?.uid) {
      Alert.alert('Error', 'User not authenticated');
      return;
    }

    setLoading(true);
    try {
      // Upload image to Firebase Storage if it's a local URI
      let imageUrl = uploadedImage;
      if (uploadedImage && (uploadedImage.startsWith('file://') || uploadedImage.startsWith('content://'))) {
        console.log('📤 Uploading profile image to Firebase Storage...');
        const uploadResult = await ImageUploadService.uploadImage(uploadedImage, user.uid, 'profile');
        if (uploadResult.success && uploadResult.url) {
          imageUrl = uploadResult.url;
          console.log('✅ Profile image uploaded:', imageUrl);
        } else {
          console.error('❌ Failed to upload profile image:', uploadResult.error);
          // Don't save local URI - set to null so it doesn't get saved
          imageUrl = null;
          Alert.alert(
            'Image Upload Failed', 
            `Failed to upload profile image: ${uploadResult.error || 'Unknown error'}. Profile will be saved without image.`,
            [{ text: 'OK' }]
          );
        }
      }

      // Save profile data to Firebase
      const profileData = {
        username: username.trim(),
        profilePicture: profilePicture,
        uploadedImage: imageUrl,
        bio: bio.trim(),
        isPublic: isPublic,
        lastUpdated: new Date().toISOString()
      };

      const result = await userDataService.updateUserProfile(user.uid, profileData);
      
      if (!result.success) {
        throw new Error(result.error || 'Failed to save profile');
      }
      
      console.log('✅ Profile saved to Firebase:', profileData);
      
      Alert.alert(
        'Success', 
        'Profile updated successfully!',
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack()
          }
        ]
      );
    } catch (error) {
      console.error('Error saving profile:', error);
      Alert.alert('Error', 'Failed to save profile');
    } finally {
      setLoading(false);
    }
  };


  const requestCameraPermission = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Camera permission is needed to take photos');
      return false;
    }
    return true;
  };

  const requestLibraryPermission = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Photo library permission is needed to select photos');
      return false;
    }
    return true;
  };

  const openCamera = async () => {
    try {
      const hasPermission = await requestCameraPermission();
      if (!hasPermission) return;

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: 'Images',
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        exif: false,
      });

      if (!result.canceled && result.assets[0]) {
        setUploadedImage(result.assets[0].uri);
        setProfilePicture(null); // Clear emoji selection when uploading image
      }
    } catch (error) {
      console.error('Camera error:', error);
      Alert.alert('Error', 'Failed to take photo. Please try again.');
    }
  };

  const openImageLibrary = async () => {
    console.log('=== Starting image library process (EditProfile) ===');
    
    try {
      // Check if ImagePicker is available
      if (!ImagePicker || !ImagePicker.launchImageLibraryAsync) {
        console.error('ImagePicker not available');
        Alert.alert('Error', 'Image picker is not available on this device.');
        return;
      }

      console.log('ImagePicker is available, launching library...');
      
      // Enable editing with zoom and crop
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'Images',
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        exif: false,
      });

      console.log('Image picker completed, result:', result);

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const selectedAsset = result.assets[0];
        console.log('Successfully selected asset:', selectedAsset);
        
        setUploadedImage(selectedAsset.uri);
        setProfilePicture(null); // Clear emoji selection when uploading image
      } else {
        console.log('Image picker was cancelled or no assets selected');
      }
    } catch (error) {
      console.error('=== Image library error (EditProfile) ===');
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

  const handleImagePicker = () => {
    const options = [
      { text: 'Camera', onPress: openCamera },
      { text: 'Photo Library', onPress: openImageLibrary }
    ];

    // Add remove option if there's an uploaded image
    if (uploadedImage) {
      options.push({ text: 'Remove Photo', onPress: removeProfilePicture, style: 'destructive' });
    }

    options.push({ text: 'Cancel', style: 'cancel' });

    Alert.alert(
      'Choose Profile Picture',
      'How would you like to set your profile picture?',
      options
    );
  };

  const removeProfilePicture = () => {
    Alert.alert(
      'Remove Profile Picture',
      'Are you sure you want to remove your profile picture?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Remove', 
          style: 'destructive',
          onPress: () => {
            setUploadedImage(null);
            setProfilePicture('default');
          }
        }
      ]
    );
  };



  const renderProfilePicture = () => {
    // Show uploaded image if available
    if (uploadedImage) {
      return (
        <View style={styles.profileImageContainer}>
          <View style={styles.profileImage}>
            <Image source={{ uri: uploadedImage }} style={styles.uploadedImage} />
            <TouchableOpacity 
              style={styles.removeImageButton}
              onPress={removeProfilePicture}
            >
              <Ionicons name="close" size={16} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
          <Text style={styles.profileImageName}>Custom Photo</Text>
        </View>
      );
    }

    // Show default blank profile picture
    return (
      <View style={styles.profileImageContainer}>
        <View style={styles.profileImage}>
          <Image source={require('../../assets/blankpfp.png')} style={styles.profileImage} />
        </View>
        <Text style={styles.profileImageName}>Default</Text>
      </View>
    );
  };

  if (!isAuthenticated) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Edit Profile</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Please sign in to edit your profile</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, activeSide === 'food' ? styles.lightContainer : styles.darkContainer]}>
      {activeSide === 'food' && (
        <Image 
          source={require('../../wallpaper.png')} 
          style={styles.backgroundImage}
          resizeMode="cover"
        />
      )}
      <View style={[styles.header, activeSide === 'food' ? styles.lightHeader : styles.darkHeader]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={activeSide === 'food' ? "#000000" : "#FFFFFF"} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, activeSide === 'food' ? styles.lightHeaderTitle : styles.darkHeaderTitle]}>Edit Profile</Text>
        <TouchableOpacity 
          onPress={handleSaveProfile}
          disabled={loading}
          style={[styles.saveButton, activeSide === 'food' ? styles.lightSaveButton : styles.darkSaveButton, loading && styles.saveButtonDisabled]}
        >
          <Text style={[styles.saveButtonText, activeSide === 'food' ? styles.lightSaveButtonText : styles.darkSaveButtonText, loading && styles.saveButtonTextDisabled]}>
            {loading ? 'Saving...' : 'Save'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={[styles.content, activeSide === 'food' ? styles.lightContent : styles.darkContent]} showsVerticalScrollIndicator={false}>
        {/* Profile Picture Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, activeSide === 'food' ? styles.lightSectionTitle : styles.darkSectionTitle]}>Profile Picture</Text>
          <TouchableOpacity 
            style={[styles.profilePictureButton, activeSide === 'food' ? styles.lightProfilePictureButton : styles.darkProfilePictureButton]}
            onPress={handleImagePicker}
          >
            {renderProfilePicture()}
            <View style={styles.editIcon}>
              <Ionicons name="camera" size={16} color="#FFFFFF" />
            </View>
          </TouchableOpacity>
        </View>

        {/* Basic Information Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, activeSide === 'food' ? styles.lightSectionTitle : styles.darkSectionTitle]}>Basic Information</Text>
          <View style={[styles.settingsGroup, activeSide === 'food' ? styles.lightSettingsGroup : styles.darkSettingsGroup]}>
            <TouchableOpacity 
              style={[styles.settingItem, activeSide === 'food' ? styles.lightSettingItem : styles.darkSettingItem]}
              onPress={() => navigation.navigate('UsernameEdit', {
                currentUsername: username,
                onSave: setUsername
              })}
            >
              <View style={styles.settingLeft}>
                <Ionicons name="person" size={20} color="#8E8E93" style={styles.settingIcon} />
                <View style={styles.settingContent}>
                  <Text style={[styles.settingLabel, activeSide === 'food' ? styles.lightSettingLabel : styles.darkSettingLabel]}>Username</Text>
                  <Text style={[styles.settingValue, activeSide === 'food' ? styles.lightSettingValue : styles.darkSettingValue]}>{username || 'Tap to set username'}</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#8E8E93" />
            </TouchableOpacity>
            
            <View style={styles.settingSeparator} />
            
            <TouchableOpacity 
              style={[styles.settingItem, activeSide === 'food' ? styles.lightSettingItem : styles.darkSettingItem]}
              onPress={() => navigation.navigate('BioEdit', {
                currentBio: bio,
                onSave: setBio
              })}
            >
              <View style={styles.settingLeft}>
                <Ionicons name="document-text" size={20} color="#8E8E93" style={styles.settingIcon} />
                <View style={styles.settingContent}>
                  <Text style={[styles.settingLabel, activeSide === 'food' ? styles.lightSettingLabel : styles.darkSettingLabel]}>Bio</Text>
                  <Text style={[styles.settingValue, activeSide === 'food' ? styles.lightSettingValue : styles.darkSettingValue]}>{bio || 'Tap to add bio'}</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#8E8E93" />
            </TouchableOpacity>
          </View>
        </View>


        {/* Privacy Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, activeSide === 'food' ? styles.lightSectionTitle : styles.darkSectionTitle]}>Privacy</Text>
          <View style={[styles.settingsGroup, activeSide === 'food' ? styles.lightSettingsGroup : styles.darkSettingsGroup]}>
            <View style={[styles.settingItem, activeSide === 'food' ? styles.lightSettingItem : styles.darkSettingItem]}>
              <View style={styles.settingLeft}>
                <Ionicons 
                  name={isPublic ? "globe" : "lock-closed"} 
                  size={20} 
                  color="#8E8E93" 
                  style={styles.settingIcon} 
                />
                <View style={styles.settingContent}>
                  <Text style={[styles.settingLabel, activeSide === 'food' ? styles.lightSettingLabel : styles.darkSettingLabel]}>
                    {isPublic ? 'Public Account' : 'Private Account'}
                  </Text>
                  <Text style={[styles.settingValue, activeSide === 'food' ? styles.lightSettingValue : styles.darkSettingValue]}>
                    {isPublic 
                      ? 'Posts visible to everyone'
                      : 'Posts only visible to you'
                    }
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                style={[styles.toggleButton, isPublic && styles.toggleButtonActive]}
                onPress={() => setIsPublic(!isPublic)}
              >
                <View style={[styles.toggleSlider, isPublic && styles.toggleSliderActive]} />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Account Info Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, activeSide === 'food' ? styles.lightSectionTitle : styles.darkSectionTitle]}>Account</Text>
          <View style={[styles.settingsGroup, activeSide === 'food' ? styles.lightSettingsGroup : styles.darkSettingsGroup]}>
            <View style={[styles.settingItem, activeSide === 'food' ? styles.lightSettingItem : styles.darkSettingItem]}>
              <View style={styles.settingLeft}>
                <Ionicons name="mail" size={20} color="#8E8E93" style={styles.settingIcon} />
                <View style={styles.settingContent}>
                  <Text style={[styles.settingLabel, activeSide === 'food' ? styles.lightSettingLabel : styles.darkSettingLabel]}>Email</Text>
                  <Text style={[styles.settingValue, activeSide === 'food' ? styles.lightSettingValue : styles.darkSettingValue]}>{user?.email || 'Not available'}</Text>
                </View>
              </View>
            </View>
            
            <View style={styles.settingSeparator} />
            
            <View style={[styles.settingItem, activeSide === 'food' ? styles.lightSettingItem : styles.darkSettingItem]}>
              <View style={styles.settingLeft}>
                <Ionicons name="calendar" size={20} color="#8E8E93" style={styles.settingIcon} />
                <View style={styles.settingContent}>
                  <Text style={[styles.settingLabel, activeSide === 'food' ? styles.lightSettingLabel : styles.darkSettingLabel]}>Member Since</Text>
                  <Text style={[styles.settingValue, activeSide === 'food' ? styles.lightSettingValue : styles.darkSettingValue]}>
                    {user?.metadata?.creationTime ? 
                      new Date(user.metadata.creationTime).toLocaleDateString() : 
                      'Unknown'
                    }
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>


    </View>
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
    paddingVertical: 16,
    paddingHorizontal: 20,
    paddingTop: 60,
    borderBottomWidth: 0.5,
    borderBottomColor: '#1C1C1E',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  saveButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#007AFF',
    borderRadius: 8,
  },
  saveButtonDisabled: {
    backgroundColor: '#6B7280',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  saveButtonTextDisabled: {
    color: '#9CA3AF',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  section: {
    marginTop: 32,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#8E8E93',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  settingsGroup: {
    backgroundColor: '#1C1C1E',
    borderRadius: 10,
    overflow: 'hidden',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 44,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingIcon: {
    marginRight: 12,
    width: 20,
  },
  settingContent: {
    flex: 1,
  },
  settingLabel: {
    fontSize: 17,
    fontWeight: '400',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  settingValue: {
    fontSize: 15,
    color: '#8E8E93',
    fontWeight: '400',
  },
  settingSeparator: {
    height: 0.5,
    backgroundColor: '#2C2C2E',
    marginLeft: 48,
  },
  profilePictureButton: {
    alignItems: 'center',
    position: 'relative',
  },
  profileImageContainer: {
    alignItems: 'center',
  },
  profileImage: {
    width: 100,
    height: 100,
    marginBottom: 8,
  },
  uploadedImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  profileImageName: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  removeImageButton: {
    position: 'absolute',
    top: -5,
    right: -5,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FF3B30',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  editIcon: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#8E8E93',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#000000',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  errorText: {
    fontSize: 16,
    color: '#9CA3AF',
    textAlign: 'center',
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imagePickerContainer: {
    backgroundColor: '#1F2937',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 12,
    paddingBottom: 40,
    paddingHorizontal: 20,
  },
  imagePickerHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#6B7280',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  imagePickerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 24,
  },
  imagePickerCloseText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  toggleButton: {
    width: 51,
    height: 31,
    borderRadius: 15.5,
    backgroundColor: '#3A3A3C',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  toggleButtonActive: {
    backgroundColor: '#34C759',
  },
  toggleSlider: {
    width: 27,
    height: 27,
    borderRadius: 13.5,
    backgroundColor: '#FFFFFF',
    alignSelf: 'flex-start',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  toggleSliderActive: {
    alignSelf: 'flex-end',
  },
  // Light Theme Styles
  lightContainer: {
    backgroundColor: '#F2F2F7',
  },
  lightHeader: {
    backgroundColor: '#FFFFFF',
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  lightHeaderTitle: {
    color: '#000000',
  },
  lightSaveButton: {
    backgroundColor: '#007AFF',
  },
  lightSaveButtonText: {
    color: '#FFFFFF',
  },
  backgroundImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.1,
  },
  lightContent: {
    backgroundColor: 'transparent',
  },
  darkContent: {
    backgroundColor: '#000000',
  },
  lightSectionTitle: {
    color: '#8E8E93',
  },
  darkSectionTitle: {
    color: '#8E8E93',
  },
  lightSettingLabel: {
    color: '#000000',
  },
  darkSettingLabel: {
    color: '#FFFFFF',
  },
  lightSettingValue: {
    color: '#8E8E93',
  },
  darkSettingValue: {
    color: '#8E8E93',
  },
  lightSettingItem: {
    backgroundColor: '#FFFFFF',
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  darkSettingItem: {
    backgroundColor: 'transparent',
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  lightProfilePictureButton: {
    backgroundColor: '#FFFFFF',
    borderColor: 'rgba(0, 0, 0, 0.1)',
  },
  darkProfilePictureButton: {
    backgroundColor: 'transparent',
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  lightSettingsGroup: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    marginHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  darkSettingsGroup: {
    backgroundColor: 'transparent',
  },
});
