import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  Alert, 
  Image,
  Dimensions,
  TextInput,
  Switch,
  Linking
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFirebase } from '../context/FirebaseContext';
import { useSubscription } from '../context/SubscriptionContext';
import { useWeightUnit } from '../context/WeightUnitContext';
import { userDataService } from '../services/userDataService';
import ImageUploadService from '../services/imageUploadService';
import revenueCatService from '../services/revenueCatService';

const { width } = Dimensions.get('window');

export default function SettingsScreen({ navigation, route }) {
  const { user, signOutUser } = useFirebase();
  const { subscriptionInfo, checkSubscription } = useSubscription();
  const { weightUnit, updateWeightUnit } = useWeightUnit();
  const activeSide = route?.params?.activeSide || 'gym';
  const isFoodSide = activeSide === 'food';
  const [settings, setSettings] = useState({
    // Settings can be added here as needed
  });
  
  // Profile editing state
  const [username, setUsername] = useState('');
  const [profilePicture, setProfilePicture] = useState(null);
  const [uploadedImage, setUploadedImage] = useState(null);
  const [bio, setBio] = useState('');
  const [profileLoading, setProfileLoading] = useState(false);
  const [productPrice, setProductPrice] = useState(null);

  useEffect(() => {
    loadSettings();
    loadProfileData();
    // Refresh subscription info when screen loads
    if (user?.uid) {
      checkSubscription();
    }
  }, [user]);

  // Fetch product price when subscription info is available
  useEffect(() => {
    const fetchProductPrice = async () => {
      if (subscriptionInfo?.productIdentifier) {
        try {
          const offerings = await revenueCatService.getOfferings();
          if (offerings?.current?.availablePackages) {
            const matchingPackage = offerings.current.availablePackages.find(
              pkg => pkg.storeProduct?.identifier === subscriptionInfo.productIdentifier
            );
            if (matchingPackage?.storeProduct?.priceString) {
              setProductPrice(matchingPackage.storeProduct.priceString);
            }
          }
        } catch (error) {
          console.log('Could not fetch product price:', error);
        }
      }
    };
    fetchProductPrice();
  }, [subscriptionInfo]);

  const loadSettings = async () => {
    try {
      if (!user?.uid) {
        console.log('No user UID available for settings');
        return;
      }
      
      // Load settings from user profile
      const userData = await userDataService.getUserData(user.uid);
      if (userData.settings) {
        setSettings(userData.settings);
        console.log('📱 Loaded settings from Firebase:', userData.settings);
      } else {
        console.log('📱 No settings found in Firebase, using defaults');
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  };

  const saveSettings = async (newSettings) => {
    try {
      if (!user?.uid) {
        Alert.alert('Error', 'User not authenticated');
        return;
      }
      
      // Save settings to user profile
      const result = await userDataService.updateUserProfile(user.uid, { settings: newSettings });
      
      if (result.success) {
        setSettings(newSettings);
        console.log('✅ Settings saved to Firebase:', newSettings);
      } else {
        throw new Error(result.error || 'Failed to save settings');
      }
    } catch (error) {
      console.error('Error saving settings:', error);
      Alert.alert('Error', 'Failed to save settings');
    }
  };

  const handleSettingChange = (key, value) => {
    const newSettings = { ...settings, [key]: value };
    saveSettings(newSettings);
  };

  const loadProfileData = async () => {
    try {
      if (!user?.uid) {
        console.log('No user UID available for profile data');
        return;
      }
      
      const userData = await userDataService.getUserData(user.uid);
      
      if (userData && Object.keys(userData).length > 0) {
        setUsername(userData.username || user?.displayName || user?.email?.split('@')[0] || 'User');
        setProfilePicture(userData.uploadedImage ? 'uploaded' : 'default');
        setUploadedImage(userData.uploadedImage || null);
        setBio(userData.bio || '');
        console.log('📱 Loaded profile data from Firebase:', userData);
      } else {
        setUsername(user?.displayName || user?.email?.split('@')[0] || 'User');
        setProfilePicture('default');
        setUploadedImage(null);
        setBio('');
      }
    } catch (error) {
      console.error('Error loading profile data:', error);
      setUsername(user?.displayName || user?.email?.split('@')[0] || 'User');
      setProfilePicture('default');
      setUploadedImage(null);
      setBio('');
    }
  };

  const handleSaveProfile = async () => {
    if (!user?.uid) {
      Alert.alert('Error', 'User not authenticated');
      return;
    }

    setProfileLoading(true);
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
          imageUrl = null;
          Alert.alert(
            'Image Upload Failed', 
            `Failed to upload profile image: ${uploadResult.error || 'Unknown error'}. Profile will be saved without image.`,
            [{ text: 'OK' }]
          );
        }
      }

      // Save profile data to Firebase (all accounts are public)
      const profileData = {
        username: username.trim(),
        profilePicture: profilePicture,
        uploadedImage: imageUrl,
        bio: bio.trim(),
        isPublic: true, // All accounts are public
        lastUpdated: new Date().toISOString()
      };

      const result = await userDataService.updateUserProfile(user.uid, profileData);
      
      if (!result.success) {
        throw new Error(result.error || 'Failed to save profile');
      }
      
      console.log('✅ Profile saved to Firebase:', profileData);
      Alert.alert('Success', 'Profile updated successfully!');
    } catch (error) {
      console.error('Error saving profile:', error);
      Alert.alert('Error', error.message || 'Failed to save profile');
    } finally {
      setProfileLoading(false);
    }
  };

  const openImageLibrary = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'Images',
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        exif: false,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setUploadedImage(result.assets[0].uri);
        setProfilePicture(null);
      }
    } catch (error) {
      Alert.alert(
        'Error', 
        'Unable to open photo library. Please check your device permissions and try again.',
        [
          { text: 'OK' },
          { text: 'Settings', onPress: () => Linking.openSettings() }
        ]
      );
    }
  };

  const handleImagePicker = () => {
    const options = [
      { text: 'Photo Library', onPress: openImageLibrary }
    ];

    if (uploadedImage) {
      options.push({ text: 'Remove Photo', onPress: () => {
        setUploadedImage(null);
        setProfilePicture('default');
      }, style: 'destructive' });
    }

    options.push({ text: 'Cancel', style: 'cancel' });

    Alert.alert('Choose Profile Picture', 'How would you like to set your profile picture?', options);
  };

  const handleWeightUnitChange = async (newUnit) => {
    try {
      const success = await updateWeightUnit(newUnit);
      if (!success) {
        Alert.alert('Error', 'Failed to change weight unit');
      }
    } catch (error) {
      console.error('Error changing weight unit:', error);
      Alert.alert('Error', 'Failed to change weight unit');
    }
  };

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Sign Out', 
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await signOutUser();
              if (result.success) {
                // Navigate to login screen
                navigation.reset({
                  index: 0,
                  routes: [{ name: 'Login' }],
                });
              } else {
                Alert.alert('Error', result.error || 'Failed to sign out. Please try again.');
              }
            } catch (error) {
              console.error('Error signing out:', error);
              Alert.alert('Error', 'Failed to sign out. Please try again.');
            }
          }
        }
      ]
    );
  };


  const SettingItem = ({ icon, title, subtitle, onPress, rightComponent, isDestructive = false, isGoals = false }) => (
    <TouchableOpacity 
      style={[
        styles.settingItem, 
        isDestructive && styles.destructiveItem,
        isFoodSide && styles.settingItemFood,
        isDestructive && isFoodSide && styles.destructiveItemFood
      ]} 
      onPress={onPress}
    >
      <View style={styles.settingLeft}>
        <View style={[
          isGoals ? styles.goalsIconContainer : styles.iconContainer, 
          isDestructive && styles.destructiveIcon,
          isFoodSide && (isGoals ? styles.goalsIconContainerFood : styles.iconContainerFood),
          isDestructive && isFoodSide && styles.destructiveIconFood
        ]}>
          <Ionicons 
            name={icon} 
            size={24} 
            color={isDestructive ? '#FF3B30' : isGoals ? '#FFC107' : '#007AFF'} 
          />
        </View>
        <View style={styles.settingText}>
          <Text style={[
            styles.settingTitle, 
            isDestructive && styles.destructiveText,
            isFoodSide && styles.settingTitleFood,
            isDestructive && isFoodSide && styles.destructiveTextFood
          ]}>
            {title}
          </Text>
          {subtitle && (
            <Text style={[styles.settingSubtitle, isFoodSide && styles.settingSubtitleFood]}>
              {subtitle}
            </Text>
          )}
        </View>
      </View>
      {rightComponent}
    </TouchableOpacity>
  );

  // Gradient colors based on active side
  const gradientColors = isFoodSide 
    ? ['#F8F9FA', '#E9ECEF', '#DEE2E6'] // Food profile gradient (light gray)
    : ['#1C1C1E', '#2C2C2E', '#3A3A3C']; // Gym profile gradient (dark gray)

  return (
    <View style={[styles.container, isFoodSide && styles.containerFood]}>
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {/* Background Wallpaper */}
      <Image source={require('../../wallpaper.png')} style={[styles.backgroundWallpaper, isFoodSide && styles.backgroundWallpaperFood]} />
      
      {/* Header */}
      <View style={[styles.header, isFoodSide && styles.headerFood]}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color={isFoodSide ? "#000000" : "#FFFFFF"} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, isFoodSide && styles.headerTitleFood]}>Settings</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Goals & Targets Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, isFoodSide && styles.sectionTitleFood]}>Goals & Targets</Text>
          <View style={[styles.goalsContainer, isFoodSide && styles.goalsContainerFood]}>
            <SettingItem
              icon="trophy"
              title="Set Your Goals"
              subtitle="Configure your fitness and nutrition targets"
              onPress={() => navigation.navigate('GoalsSetting')}
              rightComponent={<Ionicons name="chevron-forward" size={20} color={isFoodSide ? "#8E8E93" : "#8E8E93"} />}
              isGoals={true}
            />
          </View>
        </View>

        {/* Profile Section - Direct Edit */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, isFoodSide && styles.sectionTitleFood]}>Profile</Text>
          
          {/* Profile Picture */}
          <View style={[styles.profilePictureSection, isFoodSide && styles.profilePictureSectionFood]}>
            <TouchableOpacity 
              style={styles.profilePictureButton}
              onPress={handleImagePicker}
            >
              {uploadedImage ? (
                <Image source={{ uri: uploadedImage }} style={styles.profileImage} />
              ) : (
                <View style={[styles.profileImagePlaceholder, isFoodSide && styles.profileImagePlaceholderFood]}>
                  <Ionicons name="person" size={40} color={isFoodSide ? "#8E8E93" : "#8E8E93"} />
                </View>
              )}
              <View style={[styles.editImageIcon, isFoodSide && styles.editImageIconFood]}>
                <Ionicons name="camera" size={16} color="#FFFFFF" />
              </View>
            </TouchableOpacity>
          </View>

          {/* Username */}
          <View style={[styles.inputGroup, isFoodSide && styles.inputGroupFood]}>
            <Text style={[styles.inputLabel, isFoodSide && styles.inputLabelFood]}>Username</Text>
            <TextInput
              style={[styles.textInput, isFoodSide && styles.textInputFood]}
              value={username}
              onChangeText={setUsername}
              placeholder="Enter username"
              placeholderTextColor={isFoodSide ? "#8E8E93" : "#8E8E93"}
            />
          </View>

          {/* Bio */}
          <View style={[styles.inputGroup, isFoodSide && styles.inputGroupFood]}>
            <Text style={[styles.inputLabel, isFoodSide && styles.inputLabelFood]}>Bio</Text>
            <TextInput
              style={[styles.textInput, styles.bioInput, isFoodSide && styles.textInputFood]}
              value={bio}
              onChangeText={setBio}
              placeholder="Tell us about yourself"
              placeholderTextColor={isFoodSide ? "#8E8E93" : "#8E8E93"}
              multiline
              numberOfLines={3}
            />
          </View>

          {/* Save Button */}
          <TouchableOpacity
            style={[
              styles.saveProfileButton,
              isFoodSide && styles.saveProfileButtonFood,
              profileLoading && styles.saveProfileButtonDisabled
            ]}
            onPress={handleSaveProfile}
            disabled={profileLoading}
          >
            <Text style={[styles.saveProfileButtonText, isFoodSide && styles.saveProfileButtonTextFood]}>
              {profileLoading ? 'Saving...' : 'Save Profile'}
            </Text>
          </TouchableOpacity>

          {/* Subscription Information */}
          {subscriptionInfo && subscriptionInfo.isActive && (
            <View style={[styles.subscriptionSection, isFoodSide && styles.subscriptionSectionFood]}>
              <View style={[styles.subscriptionCard, isFoodSide && styles.subscriptionCardFood]}>
                <View style={styles.subscriptionHorizontalLayout}>
                  {/* Left side: Plan type and price */}
                  <View style={styles.subscriptionLeft}>
                    <Text style={[styles.subscriptionPlanType, isFoodSide && styles.subscriptionPlanTypeFood]}>
                      {subscriptionInfo.periodType === 'MONTHLY' ? 'Monthly' : subscriptionInfo.periodType === 'ANNUAL' ? 'Yearly' : subscriptionInfo.periodType?.charAt(0).toUpperCase() + subscriptionInfo.periodType?.slice(1) || 'Subscription'}
                    </Text>
                    {productPrice && (
                      <Text style={[styles.subscriptionPrice, isFoodSide && styles.subscriptionPriceFood]}>
                        {productPrice}
                      </Text>
                    )}
                  </View>
                  
                  {/* Right side: Status and expiration */}
                  <View style={styles.subscriptionRight}>
                    <View style={[
                      styles.subscriptionStatusBadge,
                      subscriptionInfo.isCancelled && styles.subscriptionStatusBadgeCancelled
                    ]}>
                      <Text style={styles.subscriptionStatusText}>
                        {subscriptionInfo.isCancelled ? 'Cancelled' : 'Active'}
                      </Text>
                    </View>
                    {subscriptionInfo.expirationDate && (
                      <Text style={[styles.subscriptionExpiration, isFoodSide && styles.subscriptionExpirationFood]}>
                        {subscriptionInfo.isCancelled ? 'Expires' : 'Renews'} {new Date(subscriptionInfo.expirationDate).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </Text>
                    )}
                  </View>
                </View>
              </View>
            </View>
          )}
        </View>

        {/* Preferences Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, isFoodSide && styles.sectionTitleFood]}>Preferences</Text>
          <View style={[styles.settingItem, isFoodSide && styles.settingItemFood]}>
            <View style={styles.settingLeft}>
              <View style={[styles.iconContainer, isFoodSide && styles.iconContainerFood]}>
                <Ionicons name="scale-outline" size={24} color={isFoodSide ? "#000000" : "#007AFF"} />
              </View>
              <View style={styles.settingText}>
                <Text style={[styles.settingTitle, isFoodSide && styles.settingTitleFood]}>Weight Unit</Text>
                <Text style={[styles.settingSubtitle, isFoodSide && styles.settingSubtitleFood]}>
                  Choose your preferred weight measurement
                </Text>
              </View>
            </View>
            <View style={styles.weightUnitSwitcher}>
              <TouchableOpacity
                style={[
                  styles.unitButton,
                  isFoodSide && styles.unitButtonFood,
                  weightUnit === 'lbs' && styles.unitButtonActive,
                  weightUnit === 'lbs' && isFoodSide && styles.unitButtonActiveFood
                ]}
                onPress={() => handleWeightUnitChange('lbs')}
              >
                <Text style={[
                  styles.unitButtonText,
                  isFoodSide && styles.unitButtonTextFood,
                  weightUnit === 'lbs' && styles.unitButtonTextActive,
                  weightUnit === 'lbs' && isFoodSide && styles.unitButtonTextActiveFood
                ]}>
                  lbs
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.unitButton,
                  isFoodSide && styles.unitButtonFood,
                  weightUnit === 'kg' && styles.unitButtonActive,
                  weightUnit === 'kg' && isFoodSide && styles.unitButtonActiveFood
                ]}
                onPress={() => handleWeightUnitChange('kg')}
              >
                <Text style={[
                  styles.unitButtonText,
                  isFoodSide && styles.unitButtonTextFood,
                  weightUnit === 'kg' && styles.unitButtonTextActive,
                  weightUnit === 'kg' && isFoodSide && styles.unitButtonTextActiveFood
                ]}>
                  kg
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Help Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, isFoodSide && styles.sectionTitleFood]}>Help</Text>
          <SettingItem
            icon="help-circle-outline"
            title="Help & Feedback"
            subtitle="Get help or share your feedback"
            onPress={() => Linking.openURL('https://forms.gle/iGA37hNtovgVTVQN9')}
            rightComponent={<Ionicons name="chevron-forward" size={20} color={isFoodSide ? "#8E8E93" : "#8E8E93"} />}
          />
        </View>

        {/* Account Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, isFoodSide && styles.sectionTitleFood]}>Account</Text>
          <SettingItem
            icon="log-out-outline"
            title="Sign Out"
            subtitle="Sign out of your account"
            onPress={handleSignOut}
            isDestructive={true}
            rightComponent={<Ionicons name="chevron-forward" size={20} color={isFoodSide ? "#8E8E93" : "#8E8E93"} />}
          />
        </View>

        <View style={styles.bottomSpacing} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  backgroundWallpaper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: width,
    height: '100%',
    opacity: 0.1,
    resizeMode: 'cover',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  headerRight: {
    width: 40,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  section: {
    marginBottom: 32,
  },
  goalsContainer: {
    backgroundColor: 'rgba(255, 193, 7, 0.05)',
    borderRadius: 16,
    padding: 4,
    borderWidth: 1,
    borderColor: 'rgba(255, 193, 7, 0.2)',
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#8E8E93',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    marginBottom: 8,
  },
  destructiveItem: {
    backgroundColor: 'rgba(255, 59, 48, 0.1)',
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  goalsIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 193, 7, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  destructiveIcon: {
    backgroundColor: 'rgba(255, 59, 48, 0.1)',
  },
  settingText: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  destructiveText: {
    color: '#FF3B30',
  },
  settingSubtitle: {
    fontSize: 14,
    color: '#8E8E93',
  },
  versionText: {
    fontSize: 16,
    color: '#8E8E93',
  },
  bottomSpacing: {
    height: 40,
  },
  // Food Theme Styles
  containerFood: {
    // Background handled by gradient
  },
  backgroundWallpaperFood: {
    opacity: 0.05,
  },
  headerFood: {
    backgroundColor: '#FFFFFF',
  },
  headerTitleFood: {
    color: '#000000',
  },
  sectionTitleFood: {
    color: '#8E8E93',
  },
  settingItemFood: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
  },
  destructiveItemFood: {
    backgroundColor: 'rgba(255, 59, 48, 0.1)',
  },
  iconContainerFood: {
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
  },
  goalsIconContainerFood: {
    backgroundColor: 'rgba(255, 193, 7, 0.2)',
  },
  destructiveIconFood: {
    backgroundColor: 'rgba(255, 59, 48, 0.1)',
  },
  settingTitleFood: {
    color: '#000000',
  },
  destructiveTextFood: {
    color: '#FF3B30',
  },
  settingSubtitleFood: {
    color: '#8E8E93',
  },
  versionTextFood: {
    color: '#8E8E93',
  },
  goalsContainerFood: {
    backgroundColor: 'rgba(255, 193, 7, 0.05)',
    borderColor: 'rgba(255, 193, 7, 0.2)',
  },
  // Profile editing styles
  profilePictureSection: {
    alignItems: 'center',
    marginBottom: 24,
    paddingVertical: 16,
  },
  profilePictureSectionFood: {
    backgroundColor: 'transparent',
  },
  profilePictureButton: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#1C1C1E',
  },
  profileImagePlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#1C1C1E',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileImagePlaceholderFood: {
    backgroundColor: '#F2F2F7',
  },
  editImageIcon: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#000000',
  },
  editImageIconFood: {
    backgroundColor: '#FF6B35',
    borderColor: '#FFFFFF',
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputGroupFood: {
    backgroundColor: 'transparent',
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#8E8E93',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  inputLabelFood: {
    color: '#8E8E93',
  },
  textInput: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  textInputFood: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    color: '#000000',
    borderColor: 'rgba(0, 0, 0, 0.1)',
  },
  bioInput: {
    minHeight: 80,
    textAlignVertical: 'top',
    paddingTop: 12,
  },
  saveProfileButton: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 24,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  saveProfileButtonFood: {
    backgroundColor: '#FF6B35',
  },
  saveProfileButtonDisabled: {
    backgroundColor: '#6B7280',
    opacity: 0.6,
  },
  saveProfileButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  saveProfileButtonTextFood: {
    color: '#FFFFFF',
  },
  // Subscription Section Styles
  subscriptionSection: {
    marginTop: 16,
  },
  subscriptionSectionFood: {
    marginTop: 16,
  },
  subscriptionCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  subscriptionCardFood: {
    backgroundColor: 'rgba(0, 0, 0, 0.03)',
    borderColor: 'rgba(0, 0, 0, 0.08)',
  },
  subscriptionHorizontalLayout: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  subscriptionLeft: {
    flex: 1,
  },
  subscriptionRight: {
    alignItems: 'flex-end',
  },
  subscriptionPlanType: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  subscriptionPlanTypeFood: {
    color: '#000000',
  },
  subscriptionPrice: {
    fontSize: 14,
    color: '#8E8E93',
    fontWeight: '500',
  },
  subscriptionPriceFood: {
    color: '#8E8E93',
  },
  subscriptionStatusBadge: {
    backgroundColor: '#34C759',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: 6,
  },
  subscriptionStatusBadgeCancelled: {
    backgroundColor: '#FF9500',
  },
  subscriptionStatusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  subscriptionExpiration: {
    fontSize: 12,
    color: '#8E8E93',
    fontWeight: '500',
  },
  subscriptionExpirationFood: {
    color: '#8E8E93',
  },
  weightUnitSwitcher: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 10,
    padding: 4,
    gap: 4,
  },
  unitButton: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 8,
    minWidth: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unitButtonFood: {
    backgroundColor: 'transparent',
  },
  unitButtonActive: {
    backgroundColor: '#007AFF',
  },
  unitButtonActiveFood: {
    backgroundColor: '#FF6B35',
  },
  unitButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8E8E93',
  },
  unitButtonTextFood: {
    color: '#8E8E93',
  },
  unitButtonTextActive: {
    color: '#FFFFFF',
  },
  unitButtonTextActiveFood: {
    color: '#FFFFFF',
  },
});
