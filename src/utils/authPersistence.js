// Auth Persistence Utility
// This utility handles saving and loading user authentication state

import AsyncStorage from '@react-native-async-storage/async-storage';

const AUTH_STATE_KEY = '@authState';

export const AuthPersistence = {
  // Save auth state to AsyncStorage
  async saveAuthState(user) {
    try {
      if (user) {
        const authData = {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL,
          emailVerified: user.emailVerified,
          lastSignInTime: user.metadata?.lastSignInTime,
          creationTime: user.metadata?.creationTime,
          timestamp: Date.now()
        };
        await AsyncStorage.setItem(AUTH_STATE_KEY, JSON.stringify(authData));
        console.log('✅ Auth state saved to AsyncStorage');
      } else {
        await AsyncStorage.removeItem(AUTH_STATE_KEY);
        console.log('✅ Auth state cleared from AsyncStorage');
      }
    } catch (error) {
      console.error('Error saving auth state:', error);
    }
  },

  // Load auth state from AsyncStorage
  async loadAuthState() {
    try {
      const authData = await AsyncStorage.getItem(AUTH_STATE_KEY);
      if (authData) {
        const parsedData = JSON.parse(authData);
        console.log('✅ Auth state loaded from AsyncStorage:', parsedData.email);
        return parsedData;
      }
      return null;
    } catch (error) {
      console.error('Error loading auth state:', error);
      return null;
    }
  },

  // Clear auth state from AsyncStorage
  async clearAuthState() {
    try {
      await AsyncStorage.removeItem(AUTH_STATE_KEY);
      console.log('✅ Auth state cleared from AsyncStorage');
    } catch (error) {
      console.error('Error clearing auth state:', error);
    }
  },

  // Check if auth state exists
  async hasAuthState() {
    try {
      const authData = await AsyncStorage.getItem(AUTH_STATE_KEY);
      return authData !== null;
    } catch (error) {
      console.error('Error checking auth state:', error);
      return false;
    }
  }
};

export default AuthPersistence;
