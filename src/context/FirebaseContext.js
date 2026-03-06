import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  onAuthStateChanged, 
  signInAnonymously, 
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  OAuthProvider,
  signInWithCredential
} from 'firebase/auth';
import { auth } from '../config/firebase';
import firebaseService from '../services/firebaseService';
import AsyncStorage from '@react-native-async-storage/async-storage';

const FirebaseContext = createContext();

export const useFirebase = () => {
  const context = useContext(FirebaseContext);
  if (!context) {
    throw new Error('useFirebase must be used within a FirebaseProvider');
  }
  return context;
};

export const FirebaseProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    console.log('🔐 Setting up Firebase auth listener...');
    
    // Try to restore from saved state immediately (for offline scenarios)
    const restoreFromSavedState = async () => {
      try {
        const savedAuth = await AsyncStorage.getItem('@authState');
        if (savedAuth) {
          const authData = JSON.parse(savedAuth);
          console.log('📱 Restoring user from saved state on mount:', authData.email);
          
          const mockUser = {
            uid: authData.uid,
            email: authData.email,
            displayName: authData.displayName,
            photoURL: authData.photoURL
          };
          
          setUser(mockUser);
          setIsAuthenticated(true);
          console.log('✅ User restored from saved state (initial load)');
        }
      } catch (error) {
        console.error('Error restoring from saved state on mount:', error);
      }
    };
    
    restoreFromSavedState();
    
    // Set a timeout to prevent infinite loading
    const loadingTimeout = setTimeout(() => {
      console.log('⏰ Auth loading timeout - setting loading to false');
      setLoading(false);
    }, 10000); // 10 seconds timeout
    
    // Listen to Firebase auth state changes
    // Firebase automatically handles persistence, so we just need to listen
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        clearTimeout(loadingTimeout); // Clear timeout once we get auth state
        
        console.log('🔄 Firebase auth state changed:', firebaseUser ? `User logged in: ${firebaseUser.uid}` : 'User logged out');
        console.log('📧 User email:', firebaseUser?.email);
        console.log('👤 User display name:', firebaseUser?.displayName);
        
        if (firebaseUser) {
          // User is signed in - Firebase handles persistence automatically
          console.log('✅ User authenticated');
          setUser(firebaseUser);
          setIsAuthenticated(true);
          
          // Also save to AsyncStorage as backup
          await saveAuthState(firebaseUser);
          
          // Initialize push notifications for user
          try {
            const notificationService = require('../services/notificationService').default;
            await notificationService.initializeForUser(firebaseUser.uid);
          } catch (error) {
            console.warn('Could not initialize notifications:', error);
          }
        } else {
          // Firebase reports user as null - could be offline or actually logged out
          // Check if we have saved auth state before clearing
          const savedAuth = await AsyncStorage.getItem('@authState');
          
          if (savedAuth) {
            // We have saved auth state - user might just be offline
            // Don't clear auth state, restore from saved state instead
            try {
              const authData = JSON.parse(savedAuth);
              console.log('📱 Firebase reported null but saved auth state exists - user may be offline');
              console.log('🔄 Restoring user from saved state:', authData.email);
              
              const mockUser = {
                uid: authData.uid,
                email: authData.email,
                displayName: authData.displayName,
                photoURL: authData.photoURL
              };
              
              setUser(mockUser);
              setIsAuthenticated(true);
              console.log('✅ User restored from saved state (offline mode)');
            } catch (error) {
              console.error('Error restoring from saved state:', error);
              // If restore fails, clear everything
              setUser(null);
              setIsAuthenticated(false);
              await clearAuthState();
            }
          } else {
            // No saved auth state - user is actually logged out
            console.log('✅ User signed out (no saved auth state)');
            setUser(null);
            setIsAuthenticated(false);
            await clearAuthState();
            
            // Remove notification listeners
            try {
              const notificationService = require('../services/notificationService').default;
              notificationService.removeNotificationListeners();
            } catch (error) {
              console.warn('Could not remove notification listeners:', error);
            }
          }
        }
      } catch (error) {
        console.error('❌ Error in auth state change:', error);
        // On error, try to restore from saved state if available
        try {
          const savedAuth = await AsyncStorage.getItem('@authState');
          if (savedAuth) {
            const authData = JSON.parse(savedAuth);
            console.log('🔄 Error occurred, restoring from saved state:', authData.email);
            const mockUser = {
              uid: authData.uid,
              email: authData.email,
              displayName: authData.displayName,
              photoURL: authData.photoURL
            };
            setUser(mockUser);
            setIsAuthenticated(true);
          }
        } catch (restoreError) {
          console.error('Error restoring from saved state after error:', restoreError);
        }
      } finally {
        setLoading(false);
        console.log('🏁 Auth loading complete');
      }
    });

    return () => {
      console.log('🔌 Cleaning up Firebase auth listener');
      clearTimeout(loadingTimeout);
      unsubscribe();
    };
  }, []);

  const saveAuthState = async (user) => {
    try {
      const authData = {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
        lastSignIn: new Date().toISOString()
      };
      await AsyncStorage.setItem('@authState', JSON.stringify(authData));
      console.log('✅ Auth state saved to AsyncStorage');
    } catch (error) {
      console.error('Error saving auth state:', error);
    }
  };

  const clearAuthState = async () => {
    try {
      await AsyncStorage.removeItem('@authState');
      console.log('✅ Auth state cleared from AsyncStorage');
    } catch (error) {
      console.error('Error clearing auth state:', error);
    }
  };

  // Manual function to restore user from saved state
  const restoreUserFromSavedState = async () => {
    try {
      const savedAuth = await AsyncStorage.getItem('@authState');
      if (savedAuth) {
        const authData = JSON.parse(savedAuth);
        console.log('🔄 Manually restoring user from saved state:', authData.email);
        
        const mockUser = {
          uid: authData.uid,
          email: authData.email,
          displayName: authData.displayName,
          photoURL: authData.photoURL
        };
        
        setUser(mockUser);
        setIsAuthenticated(true);
        return { success: true, user: mockUser };
      }
      return { success: false, error: 'No saved auth state found' };
    } catch (error) {
      console.error('Error restoring user from saved state:', error);
      return { success: false, error: error.message };
    }
  };

  // Sign in with email and password
  const signInWithEmail = async (email, password) => {
    try {
      setLoading(true);
      console.log('Attempting to sign in with:', email);
      const result = await signInWithEmailAndPassword(auth, email, password);
      console.log('Sign in successful:', result.user.uid);
      return { success: true, user: result.user };
    } catch (error) {
      console.error('Error signing in with email:', error);
      console.error('Error code:', error.code);
      console.error('Error message:', error.message);
      
      let errorMessage = 'Sign in failed. Please try again.';
      
      if (error.code === 'auth/user-not-found') {
        errorMessage = 'No account found with this email. Try creating an account first.';
      } else if (error.code === 'auth/wrong-password') {
        errorMessage = 'Incorrect password.';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Invalid email address.';
      } else if (error.code === 'auth/invalid-credential') {
        errorMessage = 'Invalid credentials. Please check your email and password, or create a new account.';
      } else if (error.code === 'auth/too-many-requests') {
        errorMessage = 'Too many failed attempts. Please try again later.';
      } else if (error.code === 'auth/network-request-failed') {
        errorMessage = 'Network error. Please check your internet connection.';
      }
      
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  // Create user with email and password
  const createUserWithEmail = async (email, password) => {
    try {
      setLoading(true);
      console.log('Attempting to create user with:', email);
      const result = await createUserWithEmailAndPassword(auth, email, password);
      console.log('User created successfully:', result.user.uid);
      
      // Initialize user profile after account creation
      await initializeUserProfile({
        email: result.user.email,
        displayName: result.user.displayName || 'New User',
        photoURL: result.user.photoURL || null,
      });
      
      return { success: true, user: result.user };
    } catch (error) {
      console.error('Error creating user with email:', error);
      console.error('Error code:', error.code);
      console.error('Error message:', error.message);
      
      let errorMessage = 'Account creation failed. Please try again.';
      
      if (error.code === 'auth/email-already-in-use') {
        errorMessage = 'An account with this email already exists. Try signing in instead.';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Invalid email address.';
      } else if (error.code === 'auth/weak-password') {
        errorMessage = 'Password should be at least 6 characters.';
      } else if (error.code === 'auth/operation-not-allowed') {
        errorMessage = 'Email/password authentication is not enabled. Please contact support.';
      } else if (error.code === 'auth/network-request-failed') {
        errorMessage = 'Network error. Please check your internet connection.';
      }
      
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  // Sign in anonymously (useful for demo/testing)
  const signInAnonymouslyUser = async () => {
    try {
      setLoading(true);
      const result = await signInAnonymously(auth);
      return { success: true, user: result.user };
    } catch (error) {
      console.error('Error signing in anonymously:', error);
      return { success: false, error: error.message };
    } finally {
      setLoading(false);
    }
  };

  // Sign in with Apple
  const signInWithApple = async (appleCredential) => {
    try {
      setLoading(true);
      console.log('🍎 Attempting Apple Sign-In with Firebase...');
      
      // Create Apple OAuth provider
      const provider = new OAuthProvider('apple.com');
      
      // Create Firebase credential from Apple credential
      // Note: For Apple Sign-In, we don't need rawNonce if we're not using it
      const credential = provider.credential({
        idToken: appleCredential.identityToken,
        // rawNonce is optional for Apple Sign-In
      });
      
      // Sign in to Firebase with Apple credential
      const result = await signInWithCredential(auth, credential);
      console.log('✅ Apple Sign-In successful:', result.user.uid);
      
      // Initialize user profile with Apple data
      await initializeUserProfile({
        email: result.user.email || appleCredential.email,
        displayName: result.user.displayName || 
          (appleCredential.fullName ? 
            `${appleCredential.fullName.givenName || ''} ${appleCredential.fullName.familyName || ''}`.trim() : 
            'Apple User'),
        photoURL: result.user.photoURL,
        appleUserId: appleCredential.user,
      });
      
      return { success: true, user: result.user };
    } catch (error) {
      console.error('❌ Error signing in with Apple:', error);
      console.error('Error code:', error.code);
      console.error('Error message:', error.message);
      
      // If Apple Sign-In fails due to configuration issues, fall back to anonymous sign-in
      if (error.code === 'auth/invalid-credential' && error.message.includes('audience')) {
        console.log('🔄 Apple Sign-In configuration issue, falling back to anonymous sign-in...');
        console.log('⚠️ Note: Firebase project needs to be configured with Apple Sign-In bundle ID: com.digaifounder.plates');
        
        try {
          const anonymousResult = await signInAnonymously(auth);
          console.log('✅ Anonymous sign-in successful as fallback:', anonymousResult.user.uid);
          
          // Initialize user profile with Apple data (even though we're using anonymous auth)
          await initializeUserProfile({
            email: appleCredential.email,
            displayName: appleCredential.fullName ? 
              `${appleCredential.fullName.givenName || ''} ${appleCredential.fullName.familyName || ''}`.trim() : 
              'Apple User',
            photoURL: null,
            appleUserId: appleCredential.user,
          });
          
          return { 
            success: true, 
            user: anonymousResult.user,
            warning: 'Apple Sign-In configuration needed. Using anonymous authentication for now.'
          };
        } catch (anonymousError) {
          console.error('❌ Anonymous fallback also failed:', anonymousError);
          return { success: false, error: 'Apple Sign-In configuration issue. Please contact support.' };
        }
      }
      
      let errorMessage = 'Apple Sign-In failed. Please try again.';
      
      if (error.code === 'auth/account-exists-with-different-credential') {
        errorMessage = 'An account already exists with this email. Please sign in with your existing method.';
      } else if (error.code === 'auth/invalid-credential') {
        errorMessage = 'Invalid Apple credentials. Please try again.';
      } else if (error.code === 'auth/operation-not-allowed') {
        errorMessage = 'Apple Sign-In is not enabled. Please contact support.';
      } else if (error.code === 'auth/network-request-failed') {
        errorMessage = 'Network error. Please check your internet connection.';
      } else if (error.code === 'auth/invalid-id-token') {
        errorMessage = 'Invalid Apple ID token. Please try again.';
      }
      
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  // Sign out
  const signOutUser = async () => {
    try {
      await signOut(auth);
      // clearAuthState will be called automatically by onAuthStateChanged
      return { success: true };
    } catch (error) {
      console.error('Error signing out:', error);
      return { success: false, error: error.message };
    }
  };

  // Initialize user profile if it doesn't exist
  const initializeUserProfile = async (userData = {}) => {
    if (!user) return { success: false, error: 'No user authenticated' };

    try {
      const result = await firebaseService.userService.getUser(user.uid);
      
      if (!result.success) {
        // User doesn't exist, create profile
        const createResult = await firebaseService.userService.createOrUpdateUser(user.uid, {
          email: user.email || null,
          displayName: user.displayName || 'Anonymous User',
          photoURL: user.photoURL || null,
          ...userData
        });
        return createResult;
      }
      
      return { success: true, data: result.data };
    } catch (error) {
      console.error('Error initializing user profile:', error);
      return { success: false, error: error.message };
    }
  };

  // Check if user is already logged in (for debugging)
  const checkAuthState = () => {
    console.log('Current auth state:');
    console.log('- User:', user);
    console.log('- Is authenticated:', isAuthenticated);
    console.log('- Loading:', loading);
    console.log('- Auth current user:', auth.currentUser);
  };

  const value = {
    user,
    loading,
    isAuthenticated,
    signInWithEmail,
    createUserWithEmail,
    signInAnonymouslyUser,
    signInWithApple,
    signOutUser,
    initializeUserProfile,
    checkAuthState,
    restoreUserFromSavedState,
    ...firebaseService
  };

  return (
    <FirebaseContext.Provider value={value}>
      {children}
    </FirebaseContext.Provider>
  );
};
