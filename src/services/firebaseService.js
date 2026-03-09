import { 
  collection, 
  doc, 
  addDoc, 
  updateDoc, 
  setDoc,
  deleteDoc, 
  getDoc, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  limit,
  startAfter,
  onSnapshot,
  serverTimestamp 
} from 'firebase/firestore';
import { db } from '../config/firebase';

// Helper function to remove undefined values from objects (Firebase doesn't allow undefined)
const removeUndefinedValues = (obj) => {
  if (obj === null || obj === undefined) {
    return null;
  }
  
  if (Array.isArray(obj)) {
    return obj.map(item => removeUndefinedValues(item));
  }
  
  if (typeof obj === 'object') {
    const cleaned = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        if (obj[key] !== undefined) {
          cleaned[key] = removeUndefinedValues(obj[key]);
        }
        // Skip undefined values
      }
    }
    return cleaned;
  }
  
  return obj;
};

// Collection names
const COLLECTIONS = {
  USERS: 'users',
  WORKOUTS: 'workouts',
  EXERCISES: 'exercises',
  FOODS: 'foods',
  SAVED_FOODS: 'savedFoods',
  LOGGED_FOODS: 'loggedFoods',
  FOOD_POSTS: 'foodPosts',
  WORKOUT_POSTS: 'workoutPosts',
  BODY_ANALYSIS: 'bodyAnalysis',
  ROUTINES: 'routines',
  PROGRESS: 'progress',
  WEIGHT_HISTORY: 'weightHistory',
  CUSTOM_EXERCISES: 'customExercises',
  ACTIVE_WORKOUTS: 'activeWorkouts',
  USER_SETTINGS: 'userSettings',
  POST_LIKES: 'postLikes',
  FOLLOWS: 'follows',
  COMMENTS: 'comments',
  COMMENT_LIKES: 'commentLikes',
  WATER_INTAKE: 'waterIntake',
  STEPS: 'steps'
};

// User Management
export const userService = {
  // Create or update user profile
  async createOrUpdateUser(userId, userData) {
    try {
      const userRef = doc(db, COLLECTIONS.USERS, userId);
      
      // First check if user exists
      const userSnap = await getDoc(userRef);
      
      if (userSnap.exists()) {
        // User exists, update
        await updateDoc(userRef, {
          ...userData,
          updatedAt: serverTimestamp()
        });
        console.log('✅ Updated existing user:', userId);
      } else {
        // User doesn't exist, create new
        await setDoc(userRef, {
          ...userData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        console.log('✅ Created new user:', userId);
      }
      
      return { success: true, id: userId };
    } catch (error) {
      console.error('Error creating/updating user:', error);
      return { success: false, error: error.message };
    }
  },

  // Get user profile
  async getUser(userId) {
    try {
      const userRef = doc(db, COLLECTIONS.USERS, userId);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        return { success: true, data: userSnap.data() };
      } else {
        return { success: false, error: 'User not found' };
      }
    } catch (error) {
      console.error('Error getting user:', error);
      return { success: false, error: error.message };
    }
  },

  // Get all users (for search/follow functionality)
  // Loads all users using pagination to ensure complete search results
  // Gets all users with ALL their data (profile picture, uploadedImage, username, bio, etc.)
  async getAllUsers(limitCount = null) {
    try {
      const users = [];
      const userIds = new Set(); // Track loaded user IDs to avoid duplicates
      const batchSize = 500; // Firestore limit per query
      
      // Strategy: Get all users by iterating through all documents
      // We'll use a simple approach that gets all users regardless of fields
      let lastDoc = null;
      let hasMore = true;
      let attempts = 0;
      const maxAttempts = 100; // Safety limit
      
      while (hasMore && attempts < maxAttempts) {
        attempts++;
        let querySnapshot;
        
        try {
          // Try to get users with pagination
          let q;
          if (lastDoc) {
            // For pagination without orderBy, we need to use the document snapshot
            q = query(
              collection(db, COLLECTIONS.USERS),
              startAfter(lastDoc),
              limit(batchSize)
            );
          } else {
            q = query(
              collection(db, COLLECTIONS.USERS),
              limit(batchSize)
            );
          }
          
          querySnapshot = await getDocs(q);
        } catch (error) {
          console.error('Error fetching users batch:', error);
          hasMore = false;
          break;
        }
        
        if (querySnapshot.empty) {
          hasMore = false;
        } else {
          // Process each document and include ALL its data
          querySnapshot.forEach((docSnapshot) => {
            const docId = docSnapshot.id;
            
            // Skip if we've already loaded this user
            if (!userIds.has(docId)) {
              // Get ALL data from the document
              const userData = docSnapshot.data();
              
              // Create user object with ID and ALL fields from Firestore
              // This includes: username, uploadedImage, profilePicture, bio, email, etc.
              const user = {
                id: docId,
                ...userData // Spread all fields from Firestore document
              };
              
              users.push(user);
              userIds.add(docId);
            }
          });
          
          // Check if we've reached the limit (if specified)
          if (limitCount && users.length >= limitCount) {
            hasMore = false;
            // Trim to exact limit if needed
            if (users.length > limitCount) {
              users.splice(limitCount);
            }
          } else {
            // Get the last document for pagination
            const docs = querySnapshot.docs;
            if (docs.length > 0) {
              lastDoc = docs[docs.length - 1];
              // If we got fewer than batchSize, we've reached the end
              hasMore = docs.length === batchSize;
            } else {
              hasMore = false;
            }
          }
        }
      }
      
      console.log(`✅ Loaded ${users.length} users from Firebase (all users with complete data)`);
      console.log(`📋 Sample user data structure:`, users.length > 0 ? {
        id: users[0].id,
        username: users[0].username,
        hasUploadedImage: !!users[0].uploadedImage,
        hasProfilePicture: !!users[0].profilePicture,
        fields: Object.keys(users[0])
      } : 'No users loaded');
      
      return { success: true, data: users };
    } catch (error) {
      console.error('Error getting all users:', error);
      return { success: false, error: error.message, data: [] };
    }
  },

  // Check if username is available (unique)
  async checkUsernameAvailable(username, currentUserId = null) {
    try {
      if (!username || username.trim() === '') {
        return { success: false, available: false, error: 'Username is required' };
      }

      const normalizedUsername = username.trim().toLowerCase();
      
      // Query users collection for matching username (case-insensitive)
      const q = query(
        collection(db, COLLECTIONS.USERS),
        where('username', '==', normalizedUsername)
      );
      const querySnapshot = await getDocs(q);
      
      // Check if any user (other than current user) has this username
      let isTaken = false;
      querySnapshot.forEach((doc) => {
        if (!currentUserId || doc.id !== currentUserId) {
          isTaken = true;
        }
      });
      
      return { 
        success: true, 
        available: !isTaken,
        error: isTaken ? 'Username is already taken' : null
      };
    } catch (error) {
      console.error('Error checking username availability:', error);
      return { success: false, available: false, error: error.message };
    }
  },

  // Follow a user
  async followUser(currentUserId, targetUserId) {
    try {
      const followRef = doc(db, COLLECTIONS.FOLLOWS, `${currentUserId}_${targetUserId}`);
      const followSnap = await getDoc(followRef);
      
      if (followSnap.exists()) {
        return { success: false, error: 'Already following this user' };
      }

      await setDoc(followRef, {
        followerId: currentUserId,
        followingId: targetUserId,
        createdAt: serverTimestamp()
      });

      // Update follower count for target user
      const targetUserRef = doc(db, COLLECTIONS.USERS, targetUserId);
      const targetUserSnap = await getDoc(targetUserRef);
      if (targetUserSnap.exists()) {
        const currentFollowers = targetUserSnap.data().followers || 0;
        await updateDoc(targetUserRef, {
          followers: currentFollowers + 1
        });
      }

      // Update following count for current user
      const currentUserRef = doc(db, COLLECTIONS.USERS, currentUserId);
      const currentUserSnap = await getDoc(currentUserRef);
      if (currentUserSnap.exists()) {
        const currentFollowing = currentUserSnap.data().following || 0;
        await updateDoc(currentUserRef, {
          following: currentFollowing + 1
        });
      }

      // Send push notification to the user being followed
      try {
        // Get follower's username
        const followerRef = doc(db, COLLECTIONS.USERS, currentUserId);
        const followerSnap = await getDoc(followerRef);
        const followerUsername = followerSnap.exists() ? (followerSnap.data().username || 'Someone') : 'Someone';
        
        // Import and send notification
        const notificationService = require('./notificationService').default;
        await notificationService.sendFollowNotification(targetUserId, followerUsername);
      } catch (notifError) {
        console.error('❌ Error sending follow notification:', notifError);
        // Don't fail the follow operation if notification fails
      }

      return { success: true };
    } catch (error) {
      console.error('Error following user:', error);
      return { success: false, error: error.message };
    }
  },

  // Unfollow a user
  async unfollowUser(currentUserId, targetUserId) {
    try {
      const followRef = doc(db, COLLECTIONS.FOLLOWS, `${currentUserId}_${targetUserId}`);
      const followSnap = await getDoc(followRef);
      
      if (!followSnap.exists()) {
        return { success: false, error: 'Not following this user' };
      }

      await deleteDoc(followRef);

      // Update follower count for target user
      const targetUserRef = doc(db, COLLECTIONS.USERS, targetUserId);
      const targetUserSnap = await getDoc(targetUserRef);
      if (targetUserSnap.exists()) {
        const currentFollowers = targetUserSnap.data().followers || 0;
        await updateDoc(targetUserRef, {
          followers: Math.max(0, currentFollowers - 1)
        });
      }

      // Update following count for current user
      const currentUserRef = doc(db, COLLECTIONS.USERS, currentUserId);
      const currentUserSnap = await getDoc(currentUserRef);
      if (currentUserSnap.exists()) {
        const currentFollowing = currentUserSnap.data().following || 0;
        await updateDoc(currentUserRef, {
          following: Math.max(0, currentFollowing - 1)
        });
      }

      return { success: true };
    } catch (error) {
      console.error('Error unfollowing user:', error);
      return { success: false, error: error.message };
    }
  },

  // Check if user is following another user
  async isFollowing(currentUserId, targetUserId) {
    try {
      const followRef = doc(db, COLLECTIONS.FOLLOWS, `${currentUserId}_${targetUserId}`);
      const followSnap = await getDoc(followRef);
      return { success: true, isFollowing: followSnap.exists() };
    } catch (error) {
      console.error('Error checking follow status:', error);
      return { success: false, isFollowing: false, error: error.message };
    }
  },

  // Get followers list
  async getFollowers(userId) {
    try {
      const q = query(
        collection(db, COLLECTIONS.FOLLOWS),
        where('followingId', '==', userId)
      );
      const querySnapshot = await getDocs(q);
      const followerIds = [];
      querySnapshot.forEach((doc) => {
        followerIds.push(doc.data().followerId);
      });

      // Get user data for each follower
      const followers = [];
      for (const followerId of followerIds) {
        const userRef = doc(db, COLLECTIONS.USERS, followerId);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          followers.push({ id: userSnap.id, ...userSnap.data() });
        }
      }

      return { success: true, data: followers };
    } catch (error) {
      console.error('Error getting followers:', error);
      return { success: false, error: error.message, data: [] };
    }
  },

  // Get following list
  async getFollowing(userId) {
    try {
      const q = query(
        collection(db, COLLECTIONS.FOLLOWS),
        where('followerId', '==', userId)
      );
      const querySnapshot = await getDocs(q);
      const followingIds = [];
      querySnapshot.forEach((doc) => {
        followingIds.push(doc.data().followingId);
      });

      // Get user data for each following
      const following = [];
      for (const followingId of followingIds) {
        const userRef = doc(db, COLLECTIONS.USERS, followingId);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          following.push({ id: userSnap.id, ...userSnap.data() });
        }
      }

      return { success: true, data: following };
    } catch (error) {
      console.error('Error getting following:', error);
      return { success: false, error: error.message, data: [] };
    }
  },


};

// Workout Management
export const workoutService = {
  // Add a new workout
  async addWorkout(userId, workoutData) {
    try {
      const cleanWorkoutData = removeUndefinedValues(workoutData);
      const workoutRef = await addDoc(collection(db, COLLECTIONS.WORKOUTS), {
        ...cleanWorkoutData,
        userId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      return { success: true, id: workoutRef.id };
    } catch (error) {
      console.error('Error adding workout:', error);
      return { success: false, error: error.message };
    }
  },

  // Get user's workouts
  async getUserWorkouts(userId, limitCount = 50) {
    try {
      const q = query(
        collection(db, COLLECTIONS.WORKOUTS),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc'),
        limit(limitCount)
      );
      const querySnapshot = await getDocs(q);
      const workouts = [];
      querySnapshot.forEach((doc) => {
        workouts.push({ id: doc.id, ...doc.data() });
      });
      return { success: true, data: workouts };
    } catch (error) {
      console.error('Error getting workouts:', error);
      return { success: false, error: error.message };
    }
  },

  // Update workout
  async updateWorkout(workoutId, updateData) {
    try {
      const workoutRef = doc(db, COLLECTIONS.WORKOUTS, workoutId);
      await updateDoc(workoutRef, {
        ...updateData,
        updatedAt: serverTimestamp()
      });
      return { success: true };
    } catch (error) {
      console.error('Error updating workout:', error);
      return { success: false, error: error.message };
    }
  },

  // Delete workout
  async deleteWorkout(workoutId) {
    try {
      await deleteDoc(doc(db, COLLECTIONS.WORKOUTS, workoutId));
      return { success: true };
    } catch (error) {
      console.error('Error deleting workout:', error);
      return { success: false, error: error.message };
    }
  },

  // Get all workout posts (for feed)
  async getWorkoutPosts(limitCount = 50) {
    try {
      const q = query(
        collection(db, COLLECTIONS.WORKOUT_POSTS),
        orderBy('createdAt', 'desc'),
        limit(limitCount)
      );
      const querySnapshot = await getDocs(q);
      const posts = [];
      querySnapshot.forEach((doc) => {
        const postData = doc.data();
        // Use Firestore document ID and ensure likes field exists
        posts.push({ 
          ...postData, 
          id: doc.id,
          likes: postData.likes !== undefined ? postData.likes : 0
        });
      });
      return { success: true, data: posts };
    } catch (error) {
      console.error('Error getting workout posts:', error);
      return { success: false, error: error.message };
    }
  },

  // Get user's workout posts
  async getUserWorkoutPosts(userId, limitCount = 50) {
    try {
      const q = query(
        collection(db, COLLECTIONS.WORKOUT_POSTS),
        where('user.id', '==', userId),
        orderBy('createdAt', 'desc'),
        limit(limitCount)
      );
      const querySnapshot = await getDocs(q);
      const posts = [];
      querySnapshot.forEach((doc) => {
        const postData = doc.data();
        // Use Firestore document ID and ensure likes field exists
        posts.push({ 
          ...postData, 
          id: doc.id,
          likes: postData.likes !== undefined ? postData.likes : 0
        });
      });
      console.log('🔍 getUserWorkoutPosts - Post IDs:', posts.map(p => ({ id: p.id, type: typeof p.id })));
      return { success: true, data: posts };
    } catch (error) {
      console.error('Error getting user workout posts:', error);
      return { success: false, error: error.message };
    }
  },

  // Create workout post
  async createWorkoutPost(postData) {
    // Remove undefined values from postData to prevent Firebase errors
    const cleanPostData = removeUndefinedValues(postData);
    try {
      // Ensure likes and comments fields are initialized
      const postDataWithLikes = {
        ...cleanPostData,
        likes: cleanPostData.likes !== undefined ? cleanPostData.likes : 0,
        comments: cleanPostData.comments !== undefined ? cleanPostData.comments : 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      
      // Remove custom id field if it exists (Firestore will generate its own)
      delete postDataWithLikes.id;
      
      const postRef = await addDoc(collection(db, COLLECTIONS.WORKOUT_POSTS), postDataWithLikes);
      console.log(`✅ Created workout post with Firestore ID: ${postRef.id}, likes: ${postDataWithLikes.likes}`);
      return { success: true, id: postRef.id };
    } catch (error) {
      console.error('Error creating workout post:', error);
      return { success: false, error: error.message };
    }
  },

  // Delete workout post
  async deleteWorkoutPost(postId) {
    try {
      if (!postId) {
        console.error('No post ID provided for deletion');
        return { success: false, error: 'No post ID provided' };
      }
      
      console.log('🗑️ Deleting workout post from Firebase:', postId);
      const postRef = doc(db, COLLECTIONS.WORKOUT_POSTS, postId);
      await deleteDoc(postRef);
      console.log('✅ Workout post deleted successfully from Firebase:', postId);
      return { success: true };
    } catch (error) {
      console.error('❌ Error deleting workout post:', error);
      return { success: false, error: error.message };
    }
  },

  // Get active workout
  async getActiveWorkout(userId) {
    try {
      const q = query(
        collection(db, COLLECTIONS.ACTIVE_WORKOUTS),
        where('userId', '==', userId),
        limit(1)
      );
      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        const doc = querySnapshot.docs[0];
        return { success: true, data: { id: doc.id, ...doc.data() } };
      }
      return { success: true, data: null };
    } catch (error) {
      console.error('Error getting active workout:', error);
      return { success: false, error: error.message };
    }
  },

  // Save active workout
  async saveActiveWorkout(userId, workoutData) {
    try {
      const q = query(
        collection(db, COLLECTIONS.ACTIVE_WORKOUTS),
        where('userId', '==', userId),
        limit(1)
      );
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        // Update existing
        const docRef = querySnapshot.docs[0].ref;
        await updateDoc(docRef, {
          ...workoutData,
          updatedAt: serverTimestamp()
        });
        return { success: true, id: querySnapshot.docs[0].id };
      } else {
        // Create new
        const docRef = await addDoc(collection(db, COLLECTIONS.ACTIVE_WORKOUTS), {
          ...workoutData,
          userId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        return { success: true, id: docRef.id };
      }
    } catch (error) {
      console.error('Error saving active workout:', error);
      return { success: false, error: error.message };
    }
  },

  // Clear active workout
  async clearActiveWorkout(userId) {
    try {
      const q = query(
        collection(db, COLLECTIONS.ACTIVE_WORKOUTS),
        where('userId', '==', userId)
      );
      const querySnapshot = await getDocs(q);
      
      const deletePromises = querySnapshot.docs.map(doc => deleteDoc(doc.ref));
      await Promise.all(deletePromises);
      
      return { success: true };
    } catch (error) {
      console.error('Error clearing active workout:', error);
      return { success: false, error: error.message };
    }
  }
};

// Exercise Management
export const exerciseService = {
  // Add a new exercise
  async addExercise(userId, exerciseData) {
    try {
      const exerciseRef = await addDoc(collection(db, COLLECTIONS.EXERCISES), {
        ...exerciseData,
        userId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      return { success: true, id: exerciseRef.id };
    } catch (error) {
      console.error('Error adding exercise:', error);
      return { success: false, error: error.message };
    }
  },

  // Get user's exercises
  async getUserExercises(userId) {
    try {
      const q = query(
        collection(db, COLLECTIONS.EXERCISES),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc')
      );
      const querySnapshot = await getDocs(q);
      const exercises = [];
      querySnapshot.forEach((doc) => {
        exercises.push({ id: doc.id, ...doc.data() });
      });
      return { success: true, data: exercises };
    } catch (error) {
      console.error('Error getting exercises:', error);
      return { success: false, error: error.message };
    }
  },

  // Get custom exercises for a user
  async getCustomExercises(userId) {
    try {
      const q = query(
        collection(db, COLLECTIONS.CUSTOM_EXERCISES),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc')
      );
      const querySnapshot = await getDocs(q);
      const exercises = [];
      querySnapshot.forEach((doc) => {
        exercises.push({ id: doc.id, ...doc.data() });
      });
      return { success: true, data: exercises };
    } catch (error) {
      console.error('Error getting custom exercises:', error);
      return { success: false, error: error.message, data: [] };
    }
  },

  // Save custom exercises
  async saveCustomExercises(userId, exercises) {
    try {
      // First, delete existing custom exercises for this user
      const q = query(
        collection(db, COLLECTIONS.CUSTOM_EXERCISES),
        where('userId', '==', userId)
      );
      const querySnapshot = await getDocs(q);
      const deletePromises = querySnapshot.docs.map(doc => deleteDoc(doc.ref));
      await Promise.all(deletePromises);

      // Then add new custom exercises
      const addPromises = exercises.map(exercise => 
        addDoc(collection(db, COLLECTIONS.CUSTOM_EXERCISES), {
          ...exercise,
          userId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        })
      );
      await Promise.all(addPromises);

      return { success: true };
    } catch (error) {
      console.error('Error saving custom exercises:', error);
      return { success: false, error: error.message };
    }
  }
};

// Food Management
export const foodService = {
  // Add food to database
  async addFood(foodData) {
    try {
      const foodRef = await addDoc(collection(db, COLLECTIONS.FOODS), {
        ...foodData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      return { success: true, id: foodRef.id };
    } catch (error) {
      console.error('Error adding food:', error);
      return { success: false, error: error.message };
    }
  },

  // Search foods
  async searchFoods(searchTerm) {
    try {
      const q = query(
        collection(db, COLLECTIONS.FOODS),
        where('name', '>=', searchTerm),
        where('name', '<=', searchTerm + '\uf8ff'),
        limit(20)
      );
      const querySnapshot = await getDocs(q);
      const foods = [];
      querySnapshot.forEach((doc) => {
        foods.push({ id: doc.id, ...doc.data() });
      });
      return { success: true, data: foods };
    } catch (error) {
      console.error('Error searching foods:', error);
      return { success: false, error: error.message };
    }
  },

  // Save food for user
  async saveFoodForUser(userId, foodData) {
    try {
      const savedFoodRef = await addDoc(collection(db, COLLECTIONS.SAVED_FOODS), {
        ...foodData,
        userId,
        createdAt: serverTimestamp()
      });
      return { success: true, id: savedFoodRef.id };
    } catch (error) {
      console.error('Error saving food for user:', error);
      return { success: false, error: error.message };
    }
  },

  // Get user's saved foods
  async getUserSavedFoods(userId) {
    try {
      const q = query(
        collection(db, COLLECTIONS.SAVED_FOODS),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc')
      );
      const querySnapshot = await getDocs(q);
      const savedFoods = [];
      querySnapshot.forEach((doc) => {
        savedFoods.push({ id: doc.id, ...doc.data() });
      });
      return { success: true, data: savedFoods };
    } catch (error) {
      console.error('Error getting saved foods:', error);
      return { success: false, error: error.message };
    }
  },

  // Update saved food
  async updateSavedFood(foodId, foodData) {
    try {
      const foodRef = doc(db, COLLECTIONS.SAVED_FOODS, foodId);
      await updateDoc(foodRef, {
        ...foodData,
        updatedAt: serverTimestamp()
      });
      return { success: true };
    } catch (error) {
      console.error('Error updating saved food:', error);
      return { success: false, error: error.message };
    }
  },

  // Delete saved food
  async deleteSavedFood(foodId) {
    try {
      const foodRef = doc(db, COLLECTIONS.SAVED_FOODS, foodId);
      await deleteDoc(foodRef);
      return { success: true };
    } catch (error) {
      console.error('Error deleting saved food:', error);
      return { success: false, error: error.message };
    }
  },

  // Log food for user
  async logFood(userId, foodData) {
    try {
      // 1. Save to LOGGED_FOODS collection (as before)
      const foodRef = await addDoc(collection(db, COLLECTIONS.LOGGED_FOODS), {
        ...foodData,
        userId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      
      // 2. Update daily summary in user's collection
      const dateString = foodData.date; // Should be YYYY-MM-DD format
      if (dateString) {
        await this.updateDailySummary(userId, dateString);
      }
      
      return { success: true, id: foodRef.id };
    } catch (error) {
      console.error('Error logging food:', error);
      return { success: false, error: error.message };
    }
  },

  // Update daily summary for ring logic
  async updateDailySummary(userId, dateString) {
    try {
      // Get all foods for this date
      const result = await this.getUserLoggedFoods(userId, dateString);
      
      if (!result.success || !result.data) return;
      
      const foods = result.data;
      const hasFood = foods.length > 0;
      
      // Calculate totals
      const totals = foods.reduce((acc, food) => ({
        calories: acc.calories + (food.calories || 0),
        protein: acc.protein + (food.protein || 0),
        carbs: acc.carbs + (food.carbs || 0),
        fat: acc.fat + (food.fat || 0),
      }), { calories: 0, protein: 0, carbs: 0, fat: 0 });
      
      // Get user goals to check completion
      const userRef = doc(db, COLLECTIONS.USERS, userId);
      const userSnap = await getDoc(userRef);
      
      let goalsCompleted = false;
      if (userSnap.exists()) {
        const userData = userSnap.data();
        const calorieGoal = userData.calorieGoal || 0;
        const proteinGoal = userData.proteinGoal || 0;
        const carbsGoal = userData.carbsGoal || 0;
        const fatGoal = userData.fatGoal || 0;
        
        // Check if goals met (within 10% tolerance)
        const calorieMet = totals.calories >= (calorieGoal * 0.9);
        const proteinMet = totals.protein >= (proteinGoal * 0.9);
        const carbsMet = totals.carbs >= (carbsGoal * 0.9);
        const fatMet = totals.fat >= (fatGoal * 0.9);
        
        goalsCompleted = calorieMet && proteinMet && carbsMet && fatMet;
      }
      
      // Save to user's dailyLogs subcollection
      const dailyLogRef = doc(db, COLLECTIONS.USERS, userId, 'dailyLogs', dateString);
      await setDoc(dailyLogRef, {
        hasFood,
        goalsCompleted,
        totalCalories: totals.calories,
        totalProtein: totals.protein,
        totalCarbs: totals.carbs,
        totalFat: totals.fat,
        foodCount: foods.length,
        lastUpdated: serverTimestamp()
      });
      
      console.log(`✅ Updated daily summary for ${dateString}: hasFood=${hasFood}, goalsCompleted=${goalsCompleted}`);
    } catch (error) {
      console.error('Error updating daily summary:', error);
    }
  },

  // Get daily summary for a specific date
  async getDailySummary(userId, dateString) {
    try {
      const dailyLogRef = doc(db, COLLECTIONS.USERS, userId, 'dailyLogs', dateString);
      const dailyLogSnap = await getDoc(dailyLogRef);
      
      if (dailyLogSnap.exists()) {
        return dailyLogSnap.data();
      }
      
      return null;
    } catch (error) {
      console.error('Error getting daily summary:', error);
      return null;
    }
  },

  // Get daily summaries for a date range
  async getDailySummaries(userId, startDate, endDate) {
    try {
      const dailyLogsRef = collection(db, COLLECTIONS.USERS, userId, 'dailyLogs');
      const q = query(
        dailyLogsRef,
        where('__name__', '>=', startDate),
        where('__name__', '<=', endDate)
      );
      
      const querySnapshot = await getDocs(q);
      const summaries = {};
      
      querySnapshot.forEach((doc) => {
        summaries[doc.id] = doc.data();
      });
      
      return summaries;
    } catch (error) {
      console.error('Error getting daily summaries:', error);
      return {};
    }
  },

  // Get user's logged foods
  async getUserLoggedFoods(userId, date = null) {
    try {
      let loggedFoods = [];
      
      if (date) {
        // Try with orderBy first (requires Firestore index)
        try {
          const q = query(
            collection(db, COLLECTIONS.LOGGED_FOODS),
            where('userId', '==', userId),
            where('date', '==', date),
            orderBy('createdAt', 'desc')
          );
          const querySnapshot = await getDocs(q);
          querySnapshot.forEach((doc) => {
            const foodData = doc.data();
            loggedFoods.push({ ...foodData, id: doc.id });
          });
        } catch (orderByError) {
          // If orderBy fails (missing index), fetch without orderBy and sort in memory
          console.log('OrderBy failed, fetching without orderBy:', orderByError.message);
          const q = query(
            collection(db, COLLECTIONS.LOGGED_FOODS),
            where('userId', '==', userId),
            where('date', '==', date)
          );
          const querySnapshot = await getDocs(q);
          querySnapshot.forEach((doc) => {
            const foodData = doc.data();
            loggedFoods.push({ ...foodData, id: doc.id });
          });
          // Sort by createdAt in memory (newest first)
          loggedFoods.sort((a, b) => {
            const aTime = a.createdAt?.seconds || (a.createdAt ? new Date(a.createdAt).getTime() / 1000 : 0);
            const bTime = b.createdAt?.seconds || (b.createdAt ? new Date(b.createdAt).getTime() / 1000 : 0);
            return bTime - aTime; // Descending order (newest first)
          });
        }
      } else {
        // Get all foods for user (try with orderBy first)
        try {
          const q = query(
            collection(db, COLLECTIONS.LOGGED_FOODS),
            where('userId', '==', userId),
            orderBy('createdAt', 'desc')
          );
          const querySnapshot = await getDocs(q);
          querySnapshot.forEach((doc) => {
            const foodData = doc.data();
            loggedFoods.push({ ...foodData, id: doc.id });
          });
        } catch (orderByError) {
          // If orderBy fails, fetch without orderBy and sort in memory
          console.log('OrderBy failed, fetching without orderBy:', orderByError.message);
          const q = query(
            collection(db, COLLECTIONS.LOGGED_FOODS),
            where('userId', '==', userId)
          );
          const querySnapshot = await getDocs(q);
          querySnapshot.forEach((doc) => {
            const foodData = doc.data();
            loggedFoods.push({ ...foodData, id: doc.id });
          });
          // Sort by createdAt in memory (newest first)
          loggedFoods.sort((a, b) => {
            const aTime = a.createdAt?.seconds || (a.createdAt ? new Date(a.createdAt).getTime() / 1000 : 0);
            const bTime = b.createdAt?.seconds || (b.createdAt ? new Date(b.createdAt).getTime() / 1000 : 0);
            return bTime - aTime; // Descending order (newest first)
          });
        }
      }
      
      return { success: true, data: loggedFoods };
    } catch (error) {
      console.error('Error getting logged foods:', error);
      return { success: false, error: error.message, data: [] };
    }
  },

  // Update logged food
  async updateLoggedFood(foodId, foodData) {
    try {
      const foodRef = doc(db, COLLECTIONS.LOGGED_FOODS, foodId);
      
      // Get the food document to get userId and date
      const foodSnap = await getDoc(foodRef);
      const existingFood = foodSnap.data();
      
      await updateDoc(foodRef, {
        ...foodData,
        updatedAt: serverTimestamp()
      });
      
      // Update daily summary
      if (existingFood?.userId && existingFood?.date) {
        await this.updateDailySummary(existingFood.userId, existingFood.date);
      }
      
      return { success: true };
    } catch (error) {
      console.error('Error updating logged food:', error);
      return { success: false, error: error.message };
    }
  },

  // Delete logged food
  async deleteLoggedFood(foodId) {
    try {
      const foodRef = doc(db, COLLECTIONS.LOGGED_FOODS, foodId);
      
      // Get the food document before deleting to get userId and date
      const foodSnap = await getDoc(foodRef);
      const foodData = foodSnap.data();
      
      await deleteDoc(foodRef);
      
      // Update daily summary after deletion
      if (foodData?.userId && foodData?.date) {
        await this.updateDailySummary(foodData.userId, foodData.date);
      }
      
      return { success: true };
    } catch (error) {
      console.error('Error deleting logged food:', error);
      return { success: false, error: error.message };
    }
  },

  // Create food post
  async createFoodPost(userId, postData) {
    try {
      // Remove undefined values from postData to prevent Firebase errors
      const cleanPostData = removeUndefinedValues(postData);
      
      const postRef = await addDoc(collection(db, COLLECTIONS.FOOD_POSTS), {
        ...cleanPostData,
        userId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      return { success: true, id: postRef.id };
    } catch (error) {
      console.error('Error creating food post:', error);
      return { success: false, error: error.message };
    }
  },

  // Get food posts
  async getFoodPosts(limitCount = 50) {
    try {
      const q = query(
        collection(db, COLLECTIONS.FOOD_POSTS),
        orderBy('createdAt', 'desc'),
        limit(limitCount)
      );
      const querySnapshot = await getDocs(q);
      const posts = [];
      querySnapshot.forEach((doc) => {
        const postData = doc.data();
        // Use Firestore document ID and ensure likes field exists
        posts.push({ 
          id: doc.id, 
          ...postData,
          likes: postData.likes !== undefined ? postData.likes : 0
        });
      });
      return { success: true, data: posts };
    } catch (error) {
      console.error('Error getting food posts:', error);
      return { success: false, error: error.message };
    }
  },

  // Get user's food posts
  async getUserFoodPosts(userId, limitCount = 50) {
    try {
      const q = query(
        collection(db, COLLECTIONS.FOOD_POSTS),
        where('user.id', '==', userId),
        orderBy('createdAt', 'desc'),
        limit(limitCount)
      );
      const querySnapshot = await getDocs(q);
      const posts = [];
      querySnapshot.forEach((doc) => {
        const postData = doc.data();
        // Ensure we use the document ID, not any id field in the data (put id last so it overrides)
        posts.push({ ...postData, id: doc.id });
      });
      console.log('🔍 getUserFoodPosts - Post IDs:', posts.map(p => ({ id: p.id, type: typeof p.id })));
      return { success: true, data: posts };
    } catch (error) {
      console.error('Error getting user food posts:', error);
      return { success: false, error: error.message };
    }
  },

  // Delete food post
  async deleteFoodPost(postId) {
    try {
      if (!postId) {
        console.error('No post ID provided for deletion');
        return { success: false, error: 'No post ID provided' };
      }
      
      console.log('🗑️ Deleting food post from Firebase:', postId);
      const postRef = doc(db, COLLECTIONS.FOOD_POSTS, postId);
      await deleteDoc(postRef);
      console.log('✅ Food post deleted successfully from Firebase:', postId);
      return { success: true };
    } catch (error) {
      console.error('❌ Error deleting food post:', error);
      return { success: false, error: error.message };
    }
  },

  // Log food (for manual logging)
  async logFood(userId, foodData) {
    try {
      const foodRef = await addDoc(collection(db, COLLECTIONS.LOGGED_FOODS), {
        ...foodData,
        userId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      return { success: true, id: foodRef.id };
    } catch (error) {
      console.error('Error logging food:', error);
      return { success: false, error: error.message };
    }
  }
};

// Weight Tracking Management
export const weightService = {
  // Add weight entry
  async addWeightEntry(userId, weightData) {
    try {
      const weightRef = await addDoc(collection(db, COLLECTIONS.WEIGHT_HISTORY), {
        ...weightData,
        userId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      return { success: true, id: weightRef.id };
    } catch (error) {
      console.error('Error adding weight entry:', error);
      return { success: false, error: error.message };
    }
  },

  // Get user's weight history
  async getUserWeightHistory(userId, limitCount = 100) {
    try {
      const q = query(
        collection(db, COLLECTIONS.WEIGHT_HISTORY),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc'),
        limit(limitCount)
      );
      const querySnapshot = await getDocs(q);
      const weightHistory = [];
      querySnapshot.forEach((doc) => {
        weightHistory.push({ id: doc.id, ...doc.data() });
      });
      return { success: true, data: weightHistory };
    } catch (error) {
      console.error('Error getting weight history:', error);
      return { success: false, error: error.message };
    }
  },

  // Update current weight in user profile
  async updateCurrentWeight(userId, weight) {
    try {
      const userRef = doc(db, COLLECTIONS.USERS, userId);
      await updateDoc(userRef, {
        currentWeight: weight,
        updatedAt: serverTimestamp()
      });
      return { success: true };
    } catch (error) {
      console.error('Error updating current weight:', error);
      return { success: false, error: error.message };
    }
  }
};

// Water Intake Management
export const waterService = {
  // Save or update water intake for a specific date
  async saveWaterIntake(userId, date, waterData) {
    try {
      // Create a document ID based on userId and date to ensure one entry per user per date
      const docId = `${userId}_${date}`;
      const waterRef = doc(db, COLLECTIONS.WATER_INTAKE, docId);
      
      // Check if document exists
      const waterSnap = await getDoc(waterRef);
      
      const waterIntakeData = {
        userId,
        date,
        glasses: waterData.glasses || 0,
        servingSize: waterData.servingSize || 8,
        totalOunces: (waterData.glasses || 0) * (waterData.servingSize || 8),
        updatedAt: serverTimestamp()
      };
      
      if (waterSnap.exists()) {
        // Update existing document
        await updateDoc(waterRef, removeUndefinedValues(waterIntakeData));
        console.log('✅ Updated water intake for date:', date);
      } else {
        // Create new document
        await setDoc(waterRef, {
          ...removeUndefinedValues(waterIntakeData),
          createdAt: serverTimestamp()
        });
        console.log('✅ Created water intake for date:', date);
      }
      
      return { success: true, id: docId };
    } catch (error) {
      console.error('Error saving water intake:', error);
      return { success: false, error: error.message };
    }
  },

  // Get water intake for a specific date
  async getWaterIntake(userId, date) {
    try {
      const docId = `${userId}_${date}`;
      const waterRef = doc(db, COLLECTIONS.WATER_INTAKE, docId);
      const waterSnap = await getDoc(waterRef);
      
      if (waterSnap.exists()) {
        const data = waterSnap.data();
        return { 
          success: true, 
          data: {
            glasses: data.glasses || 0,
            servingSize: data.servingSize || 8,
            totalOunces: data.totalOunces || 0
          }
        };
      } else {
        return { success: true, data: { glasses: 0, servingSize: 8, totalOunces: 0 } };
      }
    } catch (error) {
      console.error('Error getting water intake:', error);
      return { success: false, error: error.message };
    }
  },

  // Get water intake history for a date range
  async getWaterIntakeHistory(userId, startDate, endDate) {
    try {
      const q = query(
        collection(db, COLLECTIONS.WATER_INTAKE),
        where('userId', '==', userId),
        where('date', '>=', startDate),
        where('date', '<=', endDate),
        orderBy('date', 'desc')
      );
      const querySnapshot = await getDocs(q);
      const waterHistory = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        waterHistory.push({
          id: doc.id,
          date: data.date,
          glasses: data.glasses || 0,
          servingSize: data.servingSize || 8,
          totalOunces: data.totalOunces || 0
        });
      });
      return { success: true, data: waterHistory };
    } catch (error) {
      console.error('Error getting water intake history:', error);
      return { success: false, error: error.message };
    }
  },

  // Save water serving size preference (user preference)
  async saveWaterServingSize(userId, servingSize) {
    try {
      const userRef = doc(db, COLLECTIONS.USERS, userId);
      const userSnap = await getDoc(userRef);
      
      if (userSnap.exists()) {
        await updateDoc(userRef, {
          waterServingSize: servingSize,
          updatedAt: serverTimestamp()
        });
        console.log('✅ Saved water serving size:', servingSize);
      } else {
        await setDoc(userRef, {
          waterServingSize: servingSize,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        console.log('✅ Created user doc with water serving size:', servingSize);
      }
      
      return { success: true };
    } catch (error) {
      console.error('Error saving water serving size:', error);
      return { success: false, error: error.message };
    }
  },

  // Get water serving size preference (user preference)
  async getWaterServingSize(userId) {
    try {
      const userRef = doc(db, COLLECTIONS.USERS, userId);
      const userSnap = await getDoc(userRef);
      
      if (userSnap.exists()) {
        const data = userSnap.data();
        return {
          success: true,
          servingSize: data.waterServingSize || 8
        };
      } else {
        return {
          success: true,
          servingSize: 8 // Default
        };
      }
    } catch (error) {
      console.error('Error getting water serving size:', error);
      return { success: false, error: error.message, servingSize: 8 };
    }
  }
};

// Steps Management
export const stepsService = {
  // Save or update steps for a specific date
  async saveSteps(userId, date, stepsData) {
    try {
      // Create a document ID based on userId and date to ensure one entry per user per date
      const docId = `${userId}_${date}`;
      const stepsRef = doc(db, COLLECTIONS.STEPS, docId);
      
      // Check if document exists
      const stepsSnap = await getDoc(stepsRef);
      
      const stepsEntryData = {
        userId,
        date,
        steps: stepsData.steps || 0,
        goal: stepsData.goal || 10000,
        updatedAt: serverTimestamp()
      };
      
      if (stepsSnap.exists()) {
        // Update existing document
        await updateDoc(stepsRef, removeUndefinedValues(stepsEntryData));
        console.log('✅ Updated steps for date:', date);
      } else {
        // Create new document
        await setDoc(stepsRef, {
          ...removeUndefinedValues(stepsEntryData),
          createdAt: serverTimestamp()
        });
        console.log('✅ Created steps entry for date:', date);
      }
      
      return { success: true, id: docId };
    } catch (error) {
      console.error('Error saving steps:', error);
      return { success: false, error: error.message };
    }
  },

  // Get steps for a specific date
  async getSteps(userId, date) {
    try {
      const docId = `${userId}_${date}`;
      const stepsRef = doc(db, COLLECTIONS.STEPS, docId);
      const stepsSnap = await getDoc(stepsRef);
      
      if (stepsSnap.exists()) {
        const data = stepsSnap.data();
        return {
          success: true,
          steps: data.steps || 0,
          goal: data.goal || 10000,
          date: data.date
        };
      } else {
        // No steps entry for this date - try to get the user's default goal
        const goalResult = await this.getStepsGoal(userId);
        return {
          success: true,
          steps: 0,
          goal: goalResult.success ? goalResult.goal : 10000,
          date: date
        };
      }
    } catch (error) {
      console.error('Error getting steps:', error);
      return { success: false, error: error.message };
    }
  },

  // Save step goal (user preference)
  async saveStepsGoal(userId, goal) {
    try {
      const userRef = doc(db, COLLECTIONS.USERS, userId);
      const userSnap = await getDoc(userRef);
      
      if (userSnap.exists()) {
        await updateDoc(userRef, {
          stepsGoal: goal,
          updatedAt: serverTimestamp()
        });
        console.log('✅ Saved step goal:', goal);
      } else {
        await setDoc(userRef, {
          stepsGoal: goal,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        console.log('✅ Created user doc with step goal:', goal);
      }
      
      return { success: true };
    } catch (error) {
      console.error('Error saving step goal:', error);
      return { success: false, error: error.message };
    }
  },

  // Get step goal (user preference)
  async getStepsGoal(userId) {
    try {
      const userRef = doc(db, COLLECTIONS.USERS, userId);
      const userSnap = await getDoc(userRef);
      
      if (userSnap.exists()) {
        const data = userSnap.data();
        return {
          success: true,
          goal: data.stepsGoal || 10000
        };
      } else {
        return {
          success: true,
          goal: 10000 // Default
        };
      }
    } catch (error) {
      console.error('Error getting step goal:', error);
      return { success: false, error: error.message, goal: 10000 };
    }
  }
};

// Body Analysis Management
export const bodyAnalysisService = {
  // Add body analysis entry
  async addBodyAnalysis(userId, analysisData) {
    try {
      const analysisRef = await addDoc(collection(db, COLLECTIONS.BODY_ANALYSIS), {
        ...analysisData,
        userId,
        createdAt: serverTimestamp()
      });
      return { success: true, id: analysisRef.id };
    } catch (error) {
      console.error('Error adding body analysis:', error);
      return { success: false, error: error.message };
    }
  },

  // Get user's body analysis history
  async getUserBodyAnalysis(userId) {
    try {
      const q = query(
        collection(db, COLLECTIONS.BODY_ANALYSIS),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc')
      );
      const querySnapshot = await getDocs(q);
      const analyses = [];
      querySnapshot.forEach((doc) => {
        analyses.push({ id: doc.id, ...doc.data() });
      });
      return { success: true, data: analyses };
    } catch (error) {
      console.error('Error getting body analysis:', error);
      return { success: false, error: error.message };
    }
  }
};

// Routine Management
export const routineService = {
  // Add a new routine
  async addRoutine(userId, routineData) {
    try {
      const routineRef = await addDoc(collection(db, COLLECTIONS.ROUTINES), {
        ...routineData,
        userId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      return { success: true, id: routineRef.id };
    } catch (error) {
      console.error('Error adding routine:', error);
      return { success: false, error: error.message };
    }
  },

  // Get user's routines
  async getUserRoutines(userId) {
    try {
      const q = query(
        collection(db, COLLECTIONS.ROUTINES),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc')
      );
      const querySnapshot = await getDocs(q);
      const routines = [];
      querySnapshot.forEach((doc) => {
        routines.push({ id: doc.id, ...doc.data() });
      });
      return { success: true, data: routines };
    } catch (error) {
      console.error('Error getting routines:', error);
      return { success: false, error: error.message };
    }
  },

  // Update a routine
  async updateRoutine(routineId, routineData) {
    try {
      const routineRef = doc(db, COLLECTIONS.ROUTINES, routineId);
      await updateDoc(routineRef, {
        ...routineData,
        updatedAt: serverTimestamp()
      });
      return { success: true, id: routineId };
    } catch (error) {
      console.error('Error updating routine:', error);
      return { success: false, error: error.message };
    }
  },

  // Delete a routine
  async deleteRoutine(routineId) {
    try {
      const routineRef = doc(db, COLLECTIONS.ROUTINES, routineId);
      await deleteDoc(routineRef);
      return { success: true, id: routineId };
    } catch (error) {
      console.error('Error deleting routine:', error);
      return { success: false, error: error.message };
    }
  }
};

// Progress Tracking
export const progressService = {
  // Add progress entry
  async addProgress(userId, progressData) {
    try {
      const progressRef = await addDoc(collection(db, COLLECTIONS.PROGRESS), {
        ...progressData,
        userId,
        createdAt: serverTimestamp()
      });
      return { success: true, id: progressRef.id };
    } catch (error) {
      console.error('Error adding progress:', error);
      return { success: false, error: error.message };
    }
  },

  // Get user's progress
  async getUserProgress(userId) {
    try {
      const q = query(
        collection(db, COLLECTIONS.PROGRESS),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc')
      );
      const querySnapshot = await getDocs(q);
      const progress = [];
      querySnapshot.forEach((doc) => {
        progress.push({ id: doc.id, ...doc.data() });
      });
      return { success: true, data: progress };
    } catch (error) {
      console.error('Error getting progress:', error);
      return { success: false, error: error.message };
    }
  }
};

// Post Likes Management
export const likesService = {
  // Like a post (food or workout)
  async likePost(userId, postId, postType = 'food') {
    try {
      const collectionName = postType === 'food' ? COLLECTIONS.FOOD_POSTS : COLLECTIONS.WORKOUT_POSTS;
      const likeRef = doc(db, COLLECTIONS.POST_LIKES, `${userId}_${postId}`);
      const likeSnap = await getDoc(likeRef);
      
      if (likeSnap.exists()) {
        return { success: false, error: 'Already liked this post' };
      }

      await setDoc(likeRef, {
        userId,
        postId,
        postType,
        createdAt: serverTimestamp()
      });

      // Update like count in post
      const postRef = doc(db, collectionName, postId);
      const postSnap = await getDoc(postRef);
      let postOwnerId = null;
      
      if (postSnap.exists()) {
        const postData = postSnap.data();
        postOwnerId = postData.userId;
        const currentLikes = typeof postData.likes === 'number' ? postData.likes : 0;
        const newLikes = currentLikes + 1;
        await updateDoc(postRef, {
          likes: newLikes
        });
        console.log(`✅ Updated like count for post ${postId} in ${collectionName}: ${currentLikes} -> ${newLikes}`);
        
        // Send push notification to post owner (if not liking your own post)
        if (postOwnerId && postOwnerId !== userId) {
          try {
            // Get liker's username
            const likerRef = doc(db, COLLECTIONS.USERS, userId);
            const likerSnap = await getDoc(likerRef);
            const likerUsername = likerSnap.exists() ? (likerSnap.data().username || 'Someone') : 'Someone';
            
            // Import and send notification
            const notificationService = require('./notificationService').default;
            await notificationService.sendLikeNotification(postOwnerId, likerUsername);
          } catch (notifError) {
            console.error('❌ Error sending like notification:', notifError);
            // Don't fail the like operation if notification fails
          }
        }
        
        return { success: true, newLikes };
      } else {
        console.log(`🔍 Post ${postId} not found by Firestore ID, searching by custom id field...`);
        // Try to find post by custom id field
        const postsQuery = query(
          collection(db, collectionName),
          where('id', '==', postId),
          limit(1)
        );
        const postsSnapshot = await getDocs(postsQuery);
        if (!postsSnapshot.empty) {
          const foundPost = postsSnapshot.docs[0];
          const postData = foundPost.data();
          postOwnerId = postData.userId;
          const currentLikes = typeof postData.likes === 'number' ? postData.likes : 0;
          const newLikes = currentLikes + 1;
          await updateDoc(foundPost.ref, {
            likes: newLikes
          });
          console.log(`✅ Updated like count for post (found by custom id) ${postId}: ${currentLikes} -> ${newLikes}`);
          
          // Send push notification to post owner (if not liking your own post)
          if (postOwnerId && postOwnerId !== userId) {
            try {
              // Get liker's username
              const likerRef = doc(db, COLLECTIONS.USERS, userId);
              const likerSnap = await getDoc(likerRef);
              const likerUsername = likerSnap.exists() ? (likerSnap.data().username || 'Someone') : 'Someone';
              
              // Import and send notification
              const notificationService = require('./notificationService').default;
              await notificationService.sendLikeNotification(postOwnerId, likerUsername);
            } catch (notifError) {
              console.error('❌ Error sending like notification:', notifError);
              // Don't fail the like operation if notification fails
            }
          }
          
          return { success: true, newLikes };
        }
        console.error(`❌ Post ${postId} not found in ${collectionName} by custom ID either`);
        return { success: false, error: `Post ${postId} not found` };
      }
    } catch (error) {
      console.error('Error liking post:', error);
      return { success: false, error: error.message };
    }
  },

  // Unlike a post
  async unlikePost(userId, postId, postType = 'food') {
    try {
      const collectionName = postType === 'food' ? COLLECTIONS.FOOD_POSTS : COLLECTIONS.WORKOUT_POSTS;
      const likeRef = doc(db, COLLECTIONS.POST_LIKES, `${userId}_${postId}`);
      const likeSnap = await getDoc(likeRef);
      
      if (!likeSnap.exists()) {
        return { success: false, error: 'Not liked this post' };
      }

      await deleteDoc(likeRef);

      // Update like count in post
      const postRef = doc(db, collectionName, postId);
      const postSnap = await getDoc(postRef);
      if (postSnap.exists()) {
        const postData = postSnap.data();
        const currentLikes = typeof postData.likes === 'number' ? postData.likes : 0;
        const newLikes = Math.max(0, currentLikes - 1);
        await updateDoc(postRef, {
          likes: newLikes
        });
        console.log(`✅ Updated like count for post ${postId} in ${collectionName}: ${currentLikes} -> ${newLikes}`);
        return { success: true, newLikes };
      } else {
        console.log(`🔍 Post ${postId} not found by Firestore ID, searching by custom id field...`);
        // Try to find post by custom id field
        const postsQuery = query(
          collection(db, collectionName),
          where('id', '==', postId),
          limit(1)
        );
        const postsSnapshot = await getDocs(postsQuery);
        if (!postsSnapshot.empty) {
          const foundPost = postsSnapshot.docs[0];
          const postData = foundPost.data();
          const currentLikes = typeof postData.likes === 'number' ? postData.likes : 0;
          const newLikes = Math.max(0, currentLikes - 1);
          await updateDoc(foundPost.ref, {
            likes: newLikes
          });
          console.log(`✅ Updated like count for post (found by custom id) ${postId}: ${currentLikes} -> ${newLikes}`);
          return { success: true, newLikes };
        }
        console.error(`❌ Post ${postId} not found in ${collectionName} by custom ID either`);
        return { success: false, error: `Post ${postId} not found` };
      }

      return { success: true };
    } catch (error) {
      console.error('Error unliking post:', error);
      return { success: false, error: error.message };
    }
  },

  // Get all liked posts for a user
  async getUserLikedPosts(userId) {
    try {
      const q = query(
        collection(db, COLLECTIONS.POST_LIKES),
        where('userId', '==', userId)
      );
      const querySnapshot = await getDocs(q);
      const likedPostIds = new Set();
      querySnapshot.forEach((doc) => {
        likedPostIds.add(doc.data().postId);
      });
      return { success: true, data: Array.from(likedPostIds) };
    } catch (error) {
      console.error('Error getting user liked posts:', error);
      return { success: false, error: error.message, data: [] };
    }
  },

  // Check if user liked a specific post
  async isPostLiked(userId, postId) {
    try {
      const likeRef = doc(db, COLLECTIONS.POST_LIKES, `${userId}_${postId}`);
      const likeSnap = await getDoc(likeRef);
      return { success: true, isLiked: likeSnap.exists() };
    } catch (error) {
      console.error('Error checking like status:', error);
      return { success: false, isLiked: false, error: error.message };
    }
  }
};

// Comments Management
export const commentsService = {
  // Add a comment to a post
  async addComment(userId, postId, postType, commentText, userData) {
    try {
      if (!commentText || !commentText.trim()) {
        return { success: false, error: 'Comment text is required' };
      }

      const commentData = {
        userId,
        postId,
        postType,
        text: commentText.trim(),
        likes: 0, // Initialize likes count
        user: {
          id: userData.id || userId,
          username: userData.username || 'User',
          profilePicture: userData.profilePicture || 'default',
          uploadedImage: userData.uploadedImage || null
        },
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      const commentRef = await addDoc(collection(db, COLLECTIONS.COMMENTS), commentData);
      
      // Update comment count in post (try Firestore ID first, then custom ID)
      const collectionName = postType === 'food' ? COLLECTIONS.FOOD_POSTS : COLLECTIONS.WORKOUT_POSTS;
      let postRef = doc(db, collectionName, postId);
      let postSnap = await getDoc(postRef);
      
      if (!postSnap.exists()) {
        // Try to find by custom id field
        const postsQuery = query(
          collection(db, collectionName),
          where('id', '==', postId),
          limit(1)
        );
        const postsSnapshot = await getDocs(postsQuery);
        if (!postsSnapshot.empty) {
          postRef = postsSnapshot.docs[0].ref;
          postSnap = await getDoc(postRef);
        }
      }
      
      if (postSnap.exists()) {
        const currentComments = postSnap.data().comments || 0;
        await updateDoc(postRef, {
          comments: currentComments + 1
        });
      }

      return { success: true, id: commentRef.id };
    } catch (error) {
      console.error('Error adding comment:', error);
      return { success: false, error: error.message };
    }
  },

  // Get comments for a post
  async getPostComments(postId, limitCount = 50) {
    try {
      // Try with orderBy first (requires Firestore index)
      try {
        const q = query(
          collection(db, COLLECTIONS.COMMENTS),
          where('postId', '==', postId),
          orderBy('createdAt', 'desc'),
          limit(limitCount)
        );
        const querySnapshot = await getDocs(q);
        const comments = [];
        querySnapshot.forEach((doc) => {
          const commentData = doc.data();
          comments.push({ 
            id: doc.id, 
            ...commentData,
            likes: typeof commentData.likes === 'number' ? commentData.likes : 0
          });
        });
        return { success: true, data: comments };
      } catch (orderByError) {
        // If orderBy fails (missing index), fetch without orderBy and sort in memory
        console.log('OrderBy failed, fetching without orderBy:', orderByError.message);
        const q = query(
          collection(db, COLLECTIONS.COMMENTS),
          where('postId', '==', postId),
          limit(limitCount * 2) // Get more to account for sorting
        );
        const querySnapshot = await getDocs(q);
        const comments = [];
        querySnapshot.forEach((doc) => {
          const commentData = doc.data();
          comments.push({ 
            id: doc.id, 
            ...commentData,
            likes: typeof commentData.likes === 'number' ? commentData.likes : 0
          });
        });
        // Sort by createdAt in memory
        comments.sort((a, b) => {
          const aTime = a.createdAt?.seconds || (a.createdAt ? new Date(a.createdAt).getTime() / 1000 : 0);
          const bTime = b.createdAt?.seconds || (b.createdAt ? new Date(b.createdAt).getTime() / 1000 : 0);
          return bTime - aTime; // Descending order (newest first)
        });
        return { success: true, data: comments.slice(0, limitCount) };
      }
    } catch (error) {
      console.error('Error getting comments:', error);
      return { success: false, error: error.message, data: [] };
    }
  },

  // Delete a comment
  async deleteComment(commentId, postId, postType) {
    try {
      const commentRef = doc(db, COLLECTIONS.COMMENTS, commentId);
      await deleteDoc(commentRef);

      // Update comment count in post
      const collectionName = postType === 'food' ? COLLECTIONS.FOOD_POSTS : COLLECTIONS.WORKOUT_POSTS;
      const postRef = doc(db, collectionName, postId);
      const postSnap = await getDoc(postRef);
      if (postSnap.exists()) {
        const currentComments = postSnap.data().comments || 0;
        await updateDoc(postRef, {
          comments: Math.max(0, currentComments - 1)
        });
      }

      return { success: true };
    } catch (error) {
      console.error('Error deleting comment:', error);
      return { success: false, error: error.message };
    }
  }
};

// Comment Likes Management
export const commentLikesService = {
  // Like a comment
  async likeComment(userId, commentId) {
    try {
      const likeRef = doc(db, COLLECTIONS.COMMENT_LIKES, `${userId}_${commentId}`);
      const likeSnap = await getDoc(likeRef);
      
      if (likeSnap.exists()) {
        return { success: false, error: 'Already liked this comment' };
      }

      await setDoc(likeRef, {
        userId,
        commentId,
        createdAt: serverTimestamp()
      });

      // Update like count in comment
      const commentRef = doc(db, COLLECTIONS.COMMENTS, commentId);
      const commentSnap = await getDoc(commentRef);
      if (commentSnap.exists()) {
        const commentData = commentSnap.data();
        const currentLikes = typeof commentData.likes === 'number' ? commentData.likes : 0;
        const newLikes = currentLikes + 1;
        await updateDoc(commentRef, {
          likes: newLikes
        });
        return { success: true, newLikes };
      }

      return { success: true };
    } catch (error) {
      console.error('Error liking comment:', error);
      return { success: false, error: error.message };
    }
  },

  // Unlike a comment
  async unlikeComment(userId, commentId) {
    try {
      const likeRef = doc(db, COLLECTIONS.COMMENT_LIKES, `${userId}_${commentId}`);
      const likeSnap = await getDoc(likeRef);
      
      if (!likeSnap.exists()) {
        return { success: false, error: 'Not liked this comment' };
      }

      await deleteDoc(likeRef);

      // Update like count in comment
      const commentRef = doc(db, COLLECTIONS.COMMENTS, commentId);
      const commentSnap = await getDoc(commentRef);
      if (commentSnap.exists()) {
        const commentData = commentSnap.data();
        const currentLikes = typeof commentData.likes === 'number' ? commentData.likes : 0;
        const newLikes = Math.max(0, currentLikes - 1);
        await updateDoc(commentRef, {
          likes: newLikes
        });
        return { success: true, newLikes };
      }

      return { success: true };
    } catch (error) {
      console.error('Error unliking comment:', error);
      return { success: false, error: error.message };
    }
  },

  // Get all liked comments for a user
  async getUserLikedComments(userId) {
    try {
      const q = query(
        collection(db, COLLECTIONS.COMMENT_LIKES),
        where('userId', '==', userId)
      );
      const querySnapshot = await getDocs(q);
      const likedCommentIds = new Set();
      querySnapshot.forEach((doc) => {
        likedCommentIds.add(doc.data().commentId);
      });
      return { success: true, data: Array.from(likedCommentIds) };
    } catch (error) {
      console.error('Error getting user liked comments:', error);
      return { success: false, error: error.message, data: [] };
    }
  }
};

// Real-time listeners
export const realtimeService = {
  // Listen to user's workouts in real-time
  listenToUserWorkouts(userId, callback) {
    const q = query(
      collection(db, COLLECTIONS.WORKOUTS),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );
    
    return onSnapshot(q, (querySnapshot) => {
      const workouts = [];
      querySnapshot.forEach((doc) => {
        workouts.push({ id: doc.id, ...doc.data() });
      });
      callback(workouts);
    });
  },

  // Listen to user's progress in real-time
  listenToUserProgress(userId, callback) {
    const q = query(
      collection(db, COLLECTIONS.PROGRESS),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );
    
    return onSnapshot(q, (querySnapshot) => {
      const progress = [];
      querySnapshot.forEach((doc) => {
        progress.push({ id: doc.id, ...doc.data() });
      });
      callback(progress);
    });
  },

  // Listen to user's logged foods in real-time
  listenToUserLoggedFoods(userId, date, callback) {
    try {
      let q;
      if (date) {
        // Try with orderBy first
        try {
          q = query(
            collection(db, COLLECTIONS.LOGGED_FOODS),
            where('userId', '==', userId),
            where('date', '==', date),
            orderBy('createdAt', 'desc')
          );
        } catch (orderByError) {
          // If orderBy fails, use without orderBy
          q = query(
            collection(db, COLLECTIONS.LOGGED_FOODS),
            where('userId', '==', userId),
            where('date', '==', date)
          );
        }
      } else {
        // Try with orderBy first
        try {
          q = query(
            collection(db, COLLECTIONS.LOGGED_FOODS),
            where('userId', '==', userId),
            orderBy('createdAt', 'desc')
          );
        } catch (orderByError) {
          // If orderBy fails, use without orderBy
          q = query(
            collection(db, COLLECTIONS.LOGGED_FOODS),
            where('userId', '==', userId)
          );
        }
      }
      
      return onSnapshot(q, (querySnapshot) => {
        const foods = [];
        querySnapshot.forEach((doc) => {
          const foodData = doc.data();
          foods.push({ ...foodData, id: doc.id });
        });
        
        // Sort by createdAt if orderBy wasn't used
        if (!date || !querySnapshot.metadata.hasPendingWrites) {
          foods.sort((a, b) => {
            const aTime = a.createdAt?.seconds || (a.createdAt ? new Date(a.createdAt).getTime() / 1000 : 0);
            const bTime = b.createdAt?.seconds || (b.createdAt ? new Date(b.createdAt).getTime() / 1000 : 0);
            return bTime - aTime; // Descending order (newest first)
          });
        }
        
        callback(foods);
      }, (error) => {
        console.error('Error in logged foods listener:', error);
        callback([]);
      });
    } catch (error) {
      console.error('Error setting up logged foods listener:', error);
      return () => {}; // Return empty unsubscribe function
    }
  }
};

export default {
  userService,
  workoutService,
  exerciseService,
  foodService,
  weightService,
  waterService,
  bodyAnalysisService,
  routineService,
  progressService,
  realtimeService,
  likesService,
  commentsService,
  commentLikesService
};
