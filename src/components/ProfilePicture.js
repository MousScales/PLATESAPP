import React from 'react';
import { View, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RESPONSIVE } from '../utils/responsive';

const ProfilePicture = ({ 
  user, 
  size = 'md', 
  style = {}, 
  showBorder = false,
  borderColor = '#E5E5EA',
  borderWidth = 1
}) => {
  const getProfilePictureUri = () => {
    if (!user) return null;
    
    // Check for uploaded image first, then profile picture
    if (user.uploadedImage && user.uploadedImage !== 'default') {
      // Only return valid URLs (http/https), filter out local URIs
      if (user.uploadedImage.startsWith('http://') || user.uploadedImage.startsWith('https://')) {
        return user.uploadedImage;
      }
    }
    
    if (user.profilePicture && user.profilePicture !== 'default') {
      // Only return valid URLs (http/https), filter out local URIs
      if (user.profilePicture.startsWith('http://') || user.profilePicture.startsWith('https://')) {
        return user.profilePicture;
      }
    }
    
    return null;
  };

  const getSizeStyles = () => {
    const sizes = {
      xs: RESPONSIVE.width(24),
      sm: RESPONSIVE.width(32),
      md: RESPONSIVE.width(48),
      lg: RESPONSIVE.width(64),
      xl: RESPONSIVE.width(80),
      xxl: RESPONSIVE.width(120)
    };
    
    const sizeValue = sizes[size] || sizes.md;
    
    return {
      width: sizeValue,
      height: sizeValue,
      borderRadius: sizeValue / 2,
    };
  };

  const profilePictureUri = getProfilePictureUri();
  const sizeStyles = getSizeStyles();

  if (profilePictureUri) {
    return (
      <View style={[
        styles.container,
        sizeStyles,
        showBorder && {
          borderWidth,
          borderColor,
        },
        style
      ]}>
        <Image 
          source={{ uri: profilePictureUri }} 
          style={[styles.image, sizeStyles]}
          resizeMode="cover"
        />
      </View>
    );
  }

  // Default placeholder
  return (
    <View style={[
      styles.container,
      styles.placeholder,
      sizeStyles,
      showBorder && {
        borderWidth,
        borderColor,
      },
      style
    ]}>
      <Ionicons 
        name="person" 
        size={sizeStyles.width * 0.5} 
        color="#8E8E93" 
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  image: {
    backgroundColor: 'transparent',
  },
  placeholder: {
    backgroundColor: 'transparent',
  },
});

export default ProfilePicture;
