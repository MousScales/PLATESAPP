import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const SocialLinkEditScreen = ({ navigation, route }) => {
  const { platform, currentValue, onSave } = route.params || {};
  const [value, setValue] = useState(currentValue || '');
  const [loading, setLoading] = useState(false);

  const getSocialIcon = (platform) => {
    const icons = {
      instagram: 'logo-instagram',
      twitter: 'logo-twitter',
      tiktok: 'logo-tiktok',
      youtube: 'logo-youtube',
      website: 'globe-outline',
    };
    return icons[platform] || 'link-outline';
  };

  const getSocialPlaceholder = (platform) => {
    const placeholders = {
      instagram: 'https://instagram.com/username',
      twitter: 'https://twitter.com/username',
      tiktok: 'https://tiktok.com/@username',
      youtube: 'https://youtube.com/@username',
      website: 'https://yourwebsite.com',
    };
    return placeholders[platform] || 'https://...';
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      if (onSave) {
        await onSave(value.trim());
      }
      navigation.goBack();
    } catch (error) {
      console.error('Error saving social link:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        style={styles.container} 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={handleCancel}>
            <Text style={styles.cancelButton}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {platform ? platform.charAt(0).toUpperCase() + platform.slice(1) : 'Social Link'}
          </Text>
          <TouchableOpacity onPress={handleSave} disabled={loading}>
            <Text style={[
              styles.saveButton,
              loading && styles.saveButtonDisabled
            ]}>
              {loading ? 'Saving...' : 'Save'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Content */}
        <View style={styles.content}>
          <View style={styles.inputContainer}>
            <View style={styles.platformHeader}>
              <Ionicons 
                name={getSocialIcon(platform)} 
                size={24} 
                color="#007AFF" 
              />
              <Text style={styles.platformName}>
                {platform ? platform.charAt(0).toUpperCase() + platform.slice(1) : 'Social Link'}
              </Text>
            </View>
            
            <Text style={styles.inputLabel}>Link</Text>
            <TextInput
              style={styles.textInput}
              value={value}
              onChangeText={setValue}
              placeholder={getSocialPlaceholder(platform)}
              placeholderTextColor="#8E8E93"
              autoFocus={true}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />
            <Text style={styles.helperText}>
              Add your {platform} link to connect with others
            </Text>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: '#1C1C1E',
  },
  cancelButton: {
    fontSize: 17,
    color: '#EF4444',
    fontWeight: '400',
  },
  headerTitle: {
    fontSize: 17,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  saveButton: {
    fontSize: 17,
    color: '#007AFF',
    fontWeight: '600',
  },
  saveButtonDisabled: {
    color: '#8E8E93',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 32,
  },
  inputContainer: {
    flex: 1,
  },
  platformHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  platformName: {
    fontSize: 20,
    color: '#FFFFFF',
    fontWeight: '600',
    marginLeft: 12,
  },
  inputLabel: {
    fontSize: 13,
    color: '#8E8E93',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: '#1C1C1E',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 17,
    color: '#FFFFFF',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#2C2C2E',
  },
  helperText: {
    fontSize: 13,
    color: '#8E8E93',
  },
});

export default SocialLinkEditScreen;


