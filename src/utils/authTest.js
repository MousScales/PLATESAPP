import { auth } from '../config/firebase';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';

// Test authentication functions
export const testAuth = async () => {
  const testEmail = 'test@example.com';
  const testPassword = 'testpassword123';
  
  console.log('=== Testing Firebase Authentication ===');
  console.log('Auth instance:', auth);
  console.log('Auth domain:', auth.config.authDomain);
  console.log('API key:', auth.config.apiKey);
  
  try {
    // Test creating a user
    console.log('1. Testing user creation...');
    const createResult = await createUserWithEmailAndPassword(auth, testEmail, testPassword);
    console.log('✅ User created successfully:', createResult.user.uid);
    
    // Test signing in
    console.log('2. Testing sign in...');
    const signInResult = await signInWithEmailAndPassword(auth, testEmail, testPassword);
    console.log('✅ Sign in successful:', signInResult.user.uid);
    
    return { success: true, message: 'Authentication test passed' };
  } catch (error) {
    console.error('❌ Authentication test failed:', error);
    console.error('Error code:', error.code);
    console.error('Error message:', error.message);
    return { success: false, error: error.message, code: error.code };
  }
};

// Test Firebase project configuration
export const testFirebaseConfig = () => {
  console.log('=== Firebase Configuration Test ===');
  console.log('Project ID:', auth.app.options.projectId);
  console.log('Auth Domain:', auth.config.authDomain);
  console.log('API Key:', auth.config.apiKey);
  console.log('App ID:', auth.app.options.appId);
  
  return {
    projectId: auth.app.options.projectId,
    authDomain: auth.config.authDomain,
    apiKey: auth.config.apiKey,
    appId: auth.app.options.appId
  };
};
