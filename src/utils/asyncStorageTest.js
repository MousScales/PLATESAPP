// Test AsyncStorage functionality
// This utility tests if AsyncStorage is working properly

import AsyncStorage from '@react-native-async-storage/async-storage';

export const testAsyncStorage = async () => {
  try {
    console.log('Testing AsyncStorage...');
    
    // Test write
    await AsyncStorage.setItem('@test_key', 'test_value');
    console.log('✅ AsyncStorage write successful');
    
    // Test read
    const value = await AsyncStorage.getItem('@test_key');
    console.log('✅ AsyncStorage read successful:', value);
    
    // Test remove
    await AsyncStorage.removeItem('@test_key');
    console.log('✅ AsyncStorage remove successful');
    
    return { success: true, message: 'AsyncStorage is working!' };
  } catch (error) {
    console.error('❌ AsyncStorage test failed:', error);
    return { success: false, error: error.message };
  }
};

export default testAsyncStorage;
