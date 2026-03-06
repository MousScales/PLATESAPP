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
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const UsernameEditScreen = ({ navigation, route }) => {
  const { currentUsername, onSave } = route.params || {};
  const [username, setUsername] = useState(currentUsername || '');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    if (!username.trim()) {
      Alert.alert('Required Field', 'Please enter a username.');
      return;
    }
    
    if (username.length < 3) {
      Alert.alert('Invalid Username', 'Username must be at least 3 characters long.');
      return;
    }
    
    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      Alert.alert('Invalid Username', 'Username can only contain letters, numbers, and underscores.');
      return;
    }
    
    setLoading(true);
    try {
      if (onSave) {
        await onSave(username.trim());
      }
      navigation.goBack();
    } catch (error) {
      console.error('Error saving username:', error);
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
          <Text style={styles.headerTitle}>Username</Text>
          <TouchableOpacity onPress={handleSave} disabled={!username.trim() || loading}>
            <Text style={[
              styles.saveButton,
              (!username.trim() || loading) && styles.saveButtonDisabled
            ]}>
              {loading ? 'Saving...' : 'Save'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Content */}
        <View style={styles.content}>
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Username</Text>
            <TextInput
              style={styles.textInput}
              value={username}
              onChangeText={setUsername}
              placeholder="Enter username"
              placeholderTextColor="#8E8E93"
              autoFocus={true}
              maxLength={30}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Text style={styles.helperText}>
              This is how your name will appear in the app
            </Text>
            <Text style={styles.characterCount}>
              {username.length}/30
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
    marginBottom: 16,
  },
  characterCount: {
    fontSize: 13,
    color: '#8E8E93',
    textAlign: 'right',
  },
});

export default UsernameEditScreen;


