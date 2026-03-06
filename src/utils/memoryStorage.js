// Simple in-memory storage for development
// This will persist during the app session but not between app restarts

let memoryStore = {};

export const MemoryStorage = {
  // Save auth state to memory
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
        memoryStore.authState = authData;
        console.log('Auth state saved to memory');
      } else {
        delete memoryStore.authState;
        console.log('Auth state cleared from memory');
      }
    } catch (error) {
      console.error('Error saving auth state:', error);
    }
  },

  // Load auth state from memory
  async loadAuthState() {
    try {
      const savedAuth = memoryStore.authState;
      if (savedAuth) {
        console.log('Auth state loaded from memory:', savedAuth.email);
        return savedAuth;
      }
      return null;
    } catch (error) {
      console.error('Error loading auth state:', error);
      return null;
    }
  },

  // Clear auth state from memory
  async clearAuthState() {
    try {
      delete memoryStore.authState;
      console.log('Auth state cleared from memory');
    } catch (error) {
      console.error('Error clearing auth state:', error);
    }
  },

  // Check if auth state exists
  async hasAuthState() {
    try {
      return memoryStore.authState !== undefined;
    } catch (error) {
      console.error('Error checking auth state:', error);
      return false;
    }
  }
};

export default MemoryStorage;
