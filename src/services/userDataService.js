import AsyncStorage from '@react-native-async-storage/async-storage';
import { userService } from './firebaseService';

// User Data Service - Centralized access to user information
export const userDataService = {
  // Get all user data (goals + profile) from Firebase
  async getUserData(userId) {
    try {
      if (!userId) {
        console.log('No userId provided to getUserData');
        return {};
      }

      const result = await userService.getUser(userId);
      if (result.success) {
        return result.data || {};
      } else {
        console.log('User not found in Firebase:', result.error);
        return {};
      }
    } catch (error) {
      console.error('Error getting user data from Firebase:', error);
      return {};
    }
  },

  // Get user profile information from Firebase
  async getUserProfile(userId) {
    try {
      if (!userId) {
        console.log('No userId provided to getUserProfile');
        return {};
      }

      const result = await userService.getUser(userId);
      if (result.success) {
        return result.data || {};
      } else {
        console.log('User not found in Firebase:', result.error);
        return {};
      }
    } catch (error) {
      console.error('Error getting user profile from Firebase:', error);
      return {};
    }
  },

  // Get user goals/fitness data from Firebase
  async getUserGoals(userId) {
    try {
      if (!userId) {
        console.log('No userId provided to getUserGoals');
        return {};
      }

      const result = await userService.getUser(userId);
      if (result.success) {
        return result.data || {};
      } else {
        console.log('User not found in Firebase:', result.error);
        return {};
      }
    } catch (error) {
      console.error('Error getting user goals from Firebase:', error);
      return {};
    }
  },

  // Update user profile in Firebase
  async updateUserProfile(userId, profileData) {
    try {
      if (!userId) {
        return { success: false, error: 'No userId provided' };
      }

      const result = await userService.createOrUpdateUser(userId, profileData);
      return result;
    } catch (error) {
      console.error('Error updating user profile in Firebase:', error);
      return { success: false, error: error.message };
    }
  },

  // Update user goals in Firebase
  async updateUserGoals(userId, goalsData) {
    try {
      if (!userId) {
        return { success: false, error: 'No userId provided' };
      }

      const result = await userService.createOrUpdateUser(userId, goalsData);
      return result;
    } catch (error) {
      console.error('Error updating user goals in Firebase:', error);
      return { success: false, error: error.message };
    }
  },

  // Get user's full name
  async getFullName(userId) {
    try {
      const userData = await this.getUserData(userId);
      return userData.fullName || `${userData.firstName || ''} ${userData.lastName || ''}`.trim();
    } catch (error) {
      console.error('Error getting full name:', error);
      return '';
    }
  },

  // Get user's username
  async getUsername(userId) {
    try {
      const userData = await this.getUserData(userId);
      return userData.username || '';
    } catch (error) {
      console.error('Error getting username:', error);
      return '';
    }
  },

  // Get user's profile picture
  async getProfilePicture(userId) {
    try {
      const userData = await this.getUserData(userId);
      return userData.uploadedImage || userData.profilePicture || null;
    } catch (error) {
      console.error('Error getting profile picture:', error);
      return null;
    }
  },

  // Get user's age (calculated from date of birth)
  async getAge(userId) {
    try {
      const userData = await this.getUserData(userId);
      if (userData.dateOfBirth) {
        const birthDate = new Date(userData.dateOfBirth);
        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
          age--;
        }
        return age;
      }
      return userData.age || 0;
    } catch (error) {
      console.error('Error calculating age:', error);
      return 0;
    }
  },

  // Check if user has completed onboarding (check Firebase for onboardingCompleted field)
  async hasCompletedOnboarding(userId) {
    try {
      if (!userId) {
        return false;
      }

      const userData = await this.getUserData(userId);
      return userData.onboardingCompleted === true;
    } catch (error) {
      console.error('Error checking onboarding status:', error);
      return false;
    }
  },

  // Clear all user data (for logout or new user sign-in)
  async clearUserData() {
    try {
      // Clear all AsyncStorage data to prevent old data from showing
      await Promise.all([
        AsyncStorage.removeItem('userGoals'),
        AsyncStorage.removeItem('userProfile'),
        AsyncStorage.removeItem('onboardingCompleted'),
        AsyncStorage.removeItem('onboardingProgress'),
        AsyncStorage.removeItem('onboardingGoalsProgress'),
        AsyncStorage.removeItem('resumeOnboarding'),
        AsyncStorage.removeItem('resumeOnboardingGoals'),
        AsyncStorage.removeItem('startOnboarding'),
        AsyncStorage.removeItem('onboardingUserData'),
        AsyncStorage.removeItem('@authState'), // Clear saved auth state
      ]);
      console.log('✅ Cleared all AsyncStorage user data');
      return { success: true };
    } catch (error) {
      console.error('Error clearing user data:', error);
      return { success: false, error: error.message };
    }
  }
};

export default userDataService;
