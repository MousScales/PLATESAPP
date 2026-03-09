import * as SecureStore from 'expo-secure-store';

const AUTH_STORAGE_KEY = 'plates_auth_state';

export const ExpoStorage = {
  // Save auth state to SecureStore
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
        await SecureStore.setItemAsync(AUTH_STORAGE_KEY, JSON.stringify(authData));
        console.log('Auth state saved to SecureStore');
      } else {
        await SecureStore.deleteItemAsync(AUTH_STORAGE_KEY);
        console.log('Auth state cleared from SecureStore');
      }
    } catch (error) {
      console.error('Error saving auth state:', error);
    }
  },

  // Load auth state from SecureStore
  async loadAuthState() {
    try {
      const savedAuth = await SecureStore.getItemAsync(AUTH_STORAGE_KEY);
      if (savedAuth) {
        const authData = JSON.parse(savedAuth);
        console.log('Auth state loaded from SecureStore:', authData.email);
        return authData;
      }
      return null;
    } catch (error) {
      console.error('Error loading auth state:', error);
      return null;
    }
  },

  // Clear auth state from SecureStore
  async clearAuthState() {
    try {
      await SecureStore.deleteItemAsync(AUTH_STORAGE_KEY);
      console.log('Auth state cleared from SecureStore');
    } catch (error) {
      console.error('Error clearing auth state:', error);
    }
  },

  // Check if auth state exists
  async hasAuthState() {
    try {
      const savedAuth = await SecureStore.getItemAsync(AUTH_STORAGE_KEY);
      return savedAuth !== null;
    } catch (error) {
      console.error('Error checking auth state:', error);
      return false;
    }
  }
};

export default ExpoStorage;
