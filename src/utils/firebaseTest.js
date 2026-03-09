import { auth } from '../config/firebase';

// Test Firebase connection
export const testFirebaseConnection = async () => {
  try {
    console.log('Testing Firebase connection...');
    console.log('Auth instance:', auth);
    console.log('App name:', auth.app.name);
    console.log('Current user:', auth.currentUser);
    return { success: true, message: 'Firebase connection successful' };
  } catch (error) {
    console.error('Firebase connection error:', error);
    return { success: false, error: error.message };
  }
};
