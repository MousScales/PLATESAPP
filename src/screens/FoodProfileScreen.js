import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator, RefreshControl, Image, Dimensions, Modal, FlatList, Animated, Easing } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

// Macro icons
const proteinIcon = require('../../assets/protein.png');
const carbsIcon = require('../../assets/carbs.png');
const calIcon = require('../../assets/cal.png');
import { useFirebase } from '../context/FirebaseContext';
import { useSubscription } from '../context/SubscriptionContext';
import { userDataService } from '../services/userDataService';
import firebaseService from '../services/firebaseService';
import FoodDetailPopup from '../components/FoodDetailPopup';
import AnimatedButton from '../components/AnimatedButton';
import ProfilePicture from '../components/ProfilePicture';
import { useScreenAnimation } from '../utils/useScreenAnimation';
import { RESPONSIVE, getResponsiveDimensions } from '../utils/responsive';

const { width, height } = Dimensions.get('window');
const dimensions = getResponsiveDimensions();

export default function FoodProfileScreen({ navigation }) {
  const { user, isAuthenticated } = useFirebase();
  const { hasActiveSubscription } = useSubscription();
  const { fadeAnim, slideAnim } = useScreenAnimation();
  const [foodData, setFoodData] = useState({
    totalMeals: 0,
    totalCalories: 0,
    totalProtein: 0,
    totalCarbs: 0,
    totalFat: 0,
    thisWeekCalories: 0,
    thisWeekProtein: 0,
    thisWeekCarbs: 0,
    thisWeekFat: 0,
    thisMonthCalories: 0,
    thisMonthProtein: 0,
    thisMonthCarbs: 0,
    thisMonthFat: 0,
    thisYearCalories: 0,
    thisYearProtein: 0,
    thisYearCarbs: 0,
    thisYearFat: 0,
    averageDailyCalories: 0,
    averageDailyProtein: 0,
    averageDailyCarbs: 0,
    averageDailyFat: 0,
    recentMeals: [],
    topFoods: [],
    macroDistribution: {
      protein: 0,
      carbs: 0,
      fat: 0
    }
  });
  const [timeFilter, setTimeFilter] = useState('week'); // week, month, year
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [profileData, setProfileData] = useState({
    username: 'User',
    profilePicture: 'default',
    bio: '',
    followers: 0,
    following: 0,
    socialLinks: {
      instagram: '',
      twitter: '',
      tiktok: ''
    }
  });
  const [activeTab, setActiveTab] = useState('statistics'); // 'statistics' or 'posts'
  const [userPosts, setUserPosts] = useState([]);
  const [likedPosts, setLikedPosts] = useState(new Set());
  const [likesCount, setLikesCount] = useState({});
  const [reports, setReports] = useState({});
  const [showFoodDetail, setShowFoodDetail] = useState(false);
  const [selectedFood, setSelectedFood] = useState(null);
  const [selectedPostIndex, setSelectedPostIndex] = useState(null);
  const [showFullScreenPost, setShowFullScreenPost] = useState(false);
  const [showPostMenu, setShowPostMenu] = useState(false);
  const [selectedPostForMenu, setSelectedPostForMenu] = useState(null);
  const [recommendedUsers, setRecommendedUsers] = useState([]);
  const [followingUsers, setFollowingUsers] = useState(new Set());
  const [loadingRecommendedUsers, setLoadingRecommendedUsers] = useState(true);
  
  // Prevent duplicate loading
  const isLoadingRef = useRef(false);
  const hasLoadedInitially = useRef(false);

  // Load food data
  useEffect(() => {
    if (isAuthenticated && user && !hasLoadedInitially.current) {
      hasLoadedInitially.current = true;
      loadFoodData();
      loadProfileData();
      loadRecommendedUsers();
      loadUserPosts();
    } else if (!isAuthenticated) {
      setLoading(false);
    }
  }, [isAuthenticated, user]);


  // Refresh data when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      // Only refresh if already loaded initially and not currently loading
      if (isAuthenticated && user && hasLoadedInitially.current && !isLoadingRef.current) {
        loadFoodData(false); // Don't set loading state when refreshing
        loadProfileData();
        loadUserPosts();
      }
    }, [isAuthenticated, user])
  );

  const loadFoodData = async (showLoading = true) => {
    // Prevent duplicate/concurrent loads
    if (isLoadingRef.current) {
      console.log('Already loading food data, skipping...');
      return;
    }
    
    try {
      isLoadingRef.current = true;
      
      if (showLoading) {
        setLoading(true);
      }
      
      if (!user?.uid) {
        console.log('No user UID available for food data');
        setLoading(false);
        isLoadingRef.current = false;
        return;
      }
      
      // Load logged foods from Firebase for this user (all dates)
      const result = await firebaseService.foodService.getUserLoggedFoods(user.uid, null);
      
      if (!result.success || !result.data) {
        console.log('No logged foods found in Firebase');
        setFoodData({
          totalMeals: 0,
          totalCalories: 0,
          totalProtein: 0,
          totalCarbs: 0,
          totalFat: 0,
          thisWeekCalories: 0,
          thisWeekProtein: 0,
          thisWeekCarbs: 0,
          thisWeekFat: 0,
          thisMonthCalories: 0,
          thisMonthProtein: 0,
          thisMonthCarbs: 0,
          thisMonthFat: 0,
          thisYearCalories: 0,
          thisYearProtein: 0,
          thisYearCarbs: 0,
          thisYearFat: 0,
          averageDailyCalories: 0,
          averageDailyProtein: 0,
          averageDailyCarbs: 0,
          averageDailyFat: 0,
          recentMeals: [],
          topFoods: [],
          macroDistribution: { protein: 0, carbs: 0, fat: 0 }
        });
        if (showLoading) {
          setLoading(false);
        }
        return;
      }
      
      const loggedFoods = result.data;
      console.log('📱 Loaded', loggedFoods.length, 'logged foods from Firebase');
      
      // Calculate statistics
      const now = new Date();
      
      // Calculate current week (Monday-Sunday)
      const currentDay = now.getDay(); // 0 = Sunday, 1 = Monday, etc.
      const mondayOffset = currentDay === 0 ? -6 : 1 - currentDay; // Convert to Monday-based week
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() + mondayOffset);
      startOfWeek.setHours(0, 0, 0, 0); // Start of Monday
      
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      endOfWeek.setHours(23, 59, 59, 999); // End of Sunday
      
      const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      const oneYearAgo = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
      
      let totalCalories = 0;
      let totalProtein = 0;
      let totalCarbs = 0;
      let totalFat = 0;
      let thisWeekCalories = 0;
      let thisWeekProtein = 0;
      let thisWeekCarbs = 0;
      let thisWeekFat = 0;
      let thisMonthCalories = 0;
      let thisMonthProtein = 0;
      let thisMonthCarbs = 0;
      let thisMonthFat = 0;
      let thisYearCalories = 0;
      let thisYearProtein = 0;
      let thisYearCarbs = 0;
      let thisYearFat = 0;
      let recentMeals = [];
      let foodFrequency = {};
      
      loggedFoods.forEach(food => {
        const foodDate = new Date(food.timestamp);
        const calories = parseFloat(food.calories) || 0;
        const protein = parseFloat(food.protein) || 0;
        const carbs = parseFloat(food.carbs) || 0;
        const fat = parseFloat(food.fat) || 0;
        
        totalCalories += calories;
        totalProtein += protein;
        totalCarbs += carbs;
        totalFat += fat;
        
        // Check if food is in current week (Monday-Sunday)
        const isInCurrentWeek = foodDate >= startOfWeek && foodDate <= endOfWeek;
        if (isInCurrentWeek) {
          thisWeekCalories += calories;
          thisWeekProtein += protein;
          thisWeekCarbs += carbs;
          thisWeekFat += fat;
        }
        
        // Track food frequency for all time (no limit)
        const foodName = food.name || 'Unknown Food';
        if (!foodFrequency[foodName]) {
          foodFrequency[foodName] = {
            count: 0,
            image: food.image || null, // Store the first image we see for this food
            totalCalories: 0,
            totalProtein: 0,
            totalCarbs: 0,
            totalFat: 0,
            lastTimestamp: food.timestamp,
            lastId: food.id || null
          };
        }
        foodFrequency[foodName].count += 1;
        foodFrequency[foodName].totalCalories += calories;
        foodFrequency[foodName].totalProtein += protein;
        foodFrequency[foodName].totalCarbs += carbs;
        foodFrequency[foodName].totalFat += fat;
        // Update image if we find one and don't have one yet
        if (!foodFrequency[foodName].image && food.image) {
          foodFrequency[foodName].image = food.image;
        }
        // Keep track of most recent entry for detail popup
        if (new Date(food.timestamp) > new Date(foodFrequency[foodName].lastTimestamp)) {
          foodFrequency[foodName].lastTimestamp = food.timestamp;
          foodFrequency[foodName].lastId = food.id || null;
        }
        
        // Add to recent meals (all time, max 10)
        if (recentMeals.length < 10) {
          recentMeals.push({
            name: foodName,
            calories: calories,
            protein: protein,
            carbs: carbs,
            fat: fat,
            timestamp: food.timestamp,
            image: food.image || null,
            id: food.id || null
          });
        }
        if (foodDate >= oneMonthAgo) {
          thisMonthCalories += calories;
          thisMonthProtein += protein;
          thisMonthCarbs += carbs;
          thisMonthFat += fat;
        }
        if (foodDate >= oneYearAgo) {
          thisYearCalories += calories;
          thisYearProtein += protein;
          thisYearCarbs += carbs;
          thisYearFat += fat;
        }
      });
      
      // Sort recent meals by timestamp
      recentMeals.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      
      // Get top 3 most frequent foods
      const topFoods = Object.entries(foodFrequency)
        .sort(([,a], [,b]) => {
          const countA = typeof a === 'object' ? a.count : a;
          const countB = typeof b === 'object' ? b.count : b;
          return countB - countA;
        })
        .slice(0, 3)
        .map(([name, data]) => {
          const count = typeof data === 'object' ? data.count : data;
          const image = typeof data === 'object' ? data.image : null;
          const avgCalories = typeof data === 'object' && data.count > 0 ? Math.round(data.totalCalories / data.count) : 0;
          const avgProtein = typeof data === 'object' && data.count > 0 ? Math.round(data.totalProtein / data.count) : 0;
          const avgCarbs = typeof data === 'object' && data.count > 0 ? Math.round(data.totalCarbs / data.count) : 0;
          const avgFat = typeof data === 'object' && data.count > 0 ? Math.round(data.totalFat / data.count) : 0;
          const lastId = typeof data === 'object' ? data.lastId : null;
          const lastTimestamp = typeof data === 'object' ? data.lastTimestamp : null;
          return { 
            name, 
            count, 
            image, 
            calories: avgCalories,
            protein: avgProtein,
            carbs: avgCarbs,
            fat: avgFat,
            id: lastId,
            timestamp: lastTimestamp
          };
        });
      
      // Calculate macro distribution for current week
      const totalWeekMacros = thisWeekProtein + thisWeekCarbs + thisWeekFat;
      const macroDistribution = totalWeekMacros > 0 ? {
        protein: Math.round((thisWeekProtein / totalWeekMacros) * 100),
        carbs: Math.round((thisWeekCarbs / totalWeekMacros) * 100),
        fat: Math.round((thisWeekFat / totalWeekMacros) * 100)
      } : { protein: 0, carbs: 0, fat: 0 };
      
      // Calculate daily averages for current week (Monday-Sunday = 7 days)
      const daysInWeek = 7;
      const averageDailyCalories = Math.round(thisWeekCalories / daysInWeek);
      const averageDailyProtein = Math.round(thisWeekProtein / daysInWeek);
      const averageDailyCarbs = Math.round(thisWeekCarbs / daysInWeek);
      const averageDailyFat = Math.round(thisWeekFat / daysInWeek);
      
      setFoodData({
        totalMeals: loggedFoods.length,
        totalCalories: Math.round(totalCalories),
        totalProtein: Math.round(totalProtein),
        totalCarbs: Math.round(totalCarbs),
        totalFat: Math.round(totalFat),
        thisWeekCalories: Math.round(thisWeekCalories),
        thisWeekProtein: Math.round(thisWeekProtein),
        thisWeekCarbs: Math.round(thisWeekCarbs),
        thisWeekFat: Math.round(thisWeekFat),
        thisMonthCalories: Math.round(thisMonthCalories),
        thisMonthProtein: Math.round(thisMonthProtein),
        thisMonthCarbs: Math.round(thisMonthCarbs),
        thisMonthFat: Math.round(thisMonthFat),
        thisYearCalories: Math.round(thisYearCalories),
        thisYearProtein: Math.round(thisYearProtein),
        thisYearCarbs: Math.round(thisYearCarbs),
        thisYearFat: Math.round(thisYearFat),
        averageDailyCalories: averageDailyCalories,
        averageDailyProtein: averageDailyProtein,
        averageDailyCarbs: averageDailyCarbs,
        averageDailyFat: averageDailyFat,
        recentMeals,
        topFoods,
        macroDistribution
      });
      
    } catch (error) {
      console.error('Error loading food data:', error);
      if (showLoading) {
        Alert.alert('Error', 'Failed to load food data');
      }
    } finally {
      if (showLoading) {
        setLoading(false);
      }
      isLoadingRef.current = false;
    }
  };

  const loadProfileData = async () => {
    try {
      if (!user?.uid) {
        console.log('No user UID available for profile data');
        return;
      }
      
      // Load profile data from Firebase
      const userData = await userDataService.getUserData(user.uid);
      
      if (userData && Object.keys(userData).length > 0) {
        setProfileData({
          username: userData.username || user?.displayName || user?.email?.split('@')[0] || 'User',
          fullName: userData.fullName || `${userData.firstName || ''} ${userData.lastName || ''}`.trim(),
          firstName: userData.firstName || '',
          lastName: userData.lastName || '',
          dateOfBirth: userData.dateOfBirth || '',
          profilePicture: userData.uploadedImage ? 'uploaded' : 'default',
          uploadedImage: userData.uploadedImage || null,
          bio: userData.bio || '',
          followers: userData.followers || 0,
          following: userData.following || 0,
          socialLinks: userData.socialLinks || {
            instagram: '',
            twitter: '',
            tiktok: ''
          }
        });
        console.log('📱 Loaded profile data from Firebase:', userData);
      } else {
        // Set default profile data
        setProfileData({
          username: user?.displayName || user?.email?.split('@')[0] || 'User',
          fullName: user?.displayName || '',
          firstName: '',
          lastName: '',
          dateOfBirth: '',
          profilePicture: 'default',
          uploadedImage: null,
          bio: '',
          followers: 0,
          following: 0,
          socialLinks: {
            instagram: '',
            twitter: '',
            tiktok: ''
          }
        });
        console.log('📱 Using default profile data');
      }
    } catch (error) {
      console.error('Error loading profile data:', error);
    }
  };

  const loadUserPosts = async () => {
    try {
      if (!user?.uid) {
        console.log('No user UID available for food posts');
        setUserPosts([]);
        return;
      }
      
      const result = await firebaseService.foodService.getUserFoodPosts(user.uid);
      
      if (result.success && result.data) {
        console.log('🔍 Posts loaded from Firebase - IDs:', result.data.map(p => p.id));
        setUserPosts(result.data);
        console.log('📱 Loaded user food posts from Firebase:', result.data.length);
      } else {
        console.log('📱 No user food posts found in Firebase');
        setUserPosts([]);
      }
    } catch (error) {
      console.error('Error loading user posts:', error);
      setUserPosts([]);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadFoodData();
    await loadUserPosts();
    await loadRecommendedUsers();
    setRefreshing(false);
  };

  const handleDeletePost = async (postId) => {
    if (!postId) {
      console.error('No post ID provided for deletion');
      Alert.alert('Error', 'Invalid post ID');
      return;
    }

    Alert.alert(
      'Delete Post',
      'Are you sure you want to delete this post? This action cannot be undone.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              if (!user?.uid) {
                Alert.alert('Error', 'User not authenticated');
                return;
              }
              
              console.log('🗑️ Attempting to delete food post:', postId);
              const result = await firebaseService.foodService.deleteFoodPost(postId);
              
              if (result.success) {
                console.log('✅ Food post deleted from Firebase:', postId);
                
                // Close full-screen modal if it's open
                setShowFullScreenPost(false);
                setSelectedPostIndex(null);
                
                // Reload posts from Firebase (no local caching)
                await loadUserPosts();
                
                Alert.alert('Success', 'Post deleted successfully');
              } else {
                console.error('❌ Delete failed:', result.error);
                throw new Error(result.error || 'Failed to delete post from Firebase');
              }
            } catch (error) {
              console.error('❌ Error deleting post:', error);
              Alert.alert('Error', `Failed to delete post: ${error.message}`);
            }
          },
        },
      ]
    );
  };

  const handleLike = (postId) => {
    setLikedPosts(prev => {
      const newLikedPosts = new Set(prev);
      if (newLikedPosts.has(postId)) {
        newLikedPosts.delete(postId);
        setLikesCount(prev => ({
          ...prev,
          [postId]: Math.max(0, (prev[postId] || 0) - 1)
        }));
      } else {
        newLikedPosts.add(postId);
        setLikesCount(prev => ({
          ...prev,
          [postId]: (prev[postId] || 0) + 1
        }));
      }
      return newLikedPosts;
    });
  };

  const handleReport = (postId, reason) => {
    const totalReports = (reports[postId] || 0) + 1;
    setReports(prev => ({
      ...prev,
      [postId]: totalReports
    }));

    Alert.alert(
      'Post Reported',
      `Thank you for your report. This post has ${totalReports} report(s).`
    );

    // Check if post should be removed (3 or more reports)
    if (totalReports >= 3) {
      // Delete from Firebase
      firebaseService.foodService.deleteFoodPost(postId)
        .then(result => {
          if (result.success) {
            console.log('✅ Food post deleted from Firebase due to 3 reports:', postId);
            // Remove from local state
            setUserPosts(prev => prev.filter(post => post.id !== postId));
            // Reload posts from Firebase
            loadUserPosts();
            Alert.alert(
              'Post Removed', 
              'This post has been removed due to multiple reports.'
            );
          } else {
            console.error('❌ Failed to delete post from Firebase:', result.error);
            // Still remove from local state and reload
            setUserPosts(prev => prev.filter(post => post.id !== postId));
            loadUserPosts();
            Alert.alert(
              'Post Removed', 
              'This post has been removed due to multiple reports.'
            );
          }
        })
        .catch(error => {
          console.error('❌ Error deleting post from Firebase:', error);
          // Still remove from local state and reload
          setUserPosts(prev => prev.filter(post => post.id !== postId));
          loadUserPosts();
          Alert.alert(
            'Post Removed', 
            'This post has been removed due to multiple reports.'
          );
        });
    }
  };

  const handleFoodInfoPress = (post) => {
    // Convert post to food format for FoodDetailPopup
    const foodData = {
      id: post.id,
      name: post.food?.name || post.foodName,
      calories: post.food?.calories || post.calories || 0,
      protein: post.food?.protein || post.protein || 0,
      carbs: post.food?.carbs || post.carbs || 0,
      fat: post.food?.fat || post.fat || 0,
      serving: post.food?.servingSize || '100g',
      ingredients: post.food?.ingredients || [],
      image: post.image,
      timestamp: post.timestamp
    };
    
    console.log('📱 Food data for popup:', foodData);
    console.log('📱 Ingredients:', foodData.ingredients);
    
    setSelectedFood(foodData);
    setShowFoodDetail(true);
  };

  const handleCloseFoodDetail = () => {
    setShowFoodDetail(false);
    setSelectedFood(null);
  };

  const handleTopFoodPress = (food) => {
    // Convert top food to food format for FoodDetailPopup
    const foodData = {
      id: food.id,
      name: food.name,
      calories: food.calories || 0,
      protein: food.protein || 0,
      carbs: food.carbs || 0,
      fat: food.fat || 0,
      serving: '100g',
      ingredients: [],
      image: food.image,
      timestamp: food.timestamp
    };
    
    setSelectedFood(foodData);
    setShowFoodDetail(true);
  };

  const handleRecentMealPress = (meal) => {
    // Convert recent meal to food format for FoodDetailPopup
    const foodData = {
      id: meal.id,
      name: meal.name,
      calories: meal.calories || 0,
      protein: meal.protein || 0,
      carbs: meal.carbs || 0,
      fat: meal.fat || 0,
      serving: '100g',
      ingredients: [],
      image: meal.image,
      timestamp: meal.timestamp
    };
    
    setSelectedFood(foodData);
    setShowFoodDetail(true);
  };

  const handleBookmark = () => {
    // Refresh the posts to update any changes
    loadUserPosts();
  };

  // Load recommended users (exclude current user and already following)
  const loadRecommendedUsers = async () => {
    try {
      setLoadingRecommendedUsers(true);
      if (!user?.uid) {
        setLoadingRecommendedUsers(false);
        return;
      }
      
      // Get all users
      const allUsersResult = await firebaseService.userService.getAllUsers();
      if (!allUsersResult.success || !allUsersResult.data) {
        setLoadingRecommendedUsers(false);
        return;
      }
      
      // Get current user's following list
      const followingResult = await firebaseService.userService.getFollowing(user.uid);
      const followingIds = followingResult.success && followingResult.data 
        ? new Set(followingResult.data.map(u => u.id))
        : new Set();
      
      // Filter out current user and already following, then shuffle and take 10
      const recommended = allUsersResult.data
        .filter(u => u.id !== user.uid && !followingIds.has(u.id))
        .sort(() => 0.5 - Math.random())
        .slice(0, 10);
      
      setRecommendedUsers(recommended);
      setFollowingUsers(followingIds);
    } catch (error) {
      console.error('Error loading recommended users:', error);
    } finally {
      setLoadingRecommendedUsers(false);
    }
  };

  // Handle follow/unfollow
  const handleFollowUser = async (targetUserId) => {
    try {
      if (!user?.uid) return;
      
      const isFollowing = followingUsers.has(targetUserId);
      
      if (isFollowing) {
        // Unfollow
        const result = await firebaseService.userService.unfollowUser(user.uid, targetUserId);
        if (result.success) {
          setFollowingUsers(prev => {
            const newSet = new Set(prev);
            newSet.delete(targetUserId);
            return newSet;
          });
        }
      } else {
        // Follow
        const result = await firebaseService.userService.followUser(user.uid, targetUserId);
        if (result.success) {
          setFollowingUsers(prev => new Set(prev).add(targetUserId));
        }
      }
    } catch (error) {
      console.error('Error following/unfollowing user:', error);
    }
  };

  const formatTime = (timestamp) => {
    const now = new Date();
    const postTime = new Date(timestamp);
    const diffInMinutes = Math.floor((now - postTime) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays}d ago`;
  };

  const getTimeFilterText = () => {
    switch (timeFilter) {
      case 'week': return 'This Week';
      case 'month': return 'This Month';
      case 'year': return 'This Year';
      default: return 'This Week';
    }
  };

  const getTimeFilterValue = () => {
    switch (timeFilter) {
      case 'week': return foodData.thisWeekCalories;
      case 'month': return foodData.thisMonthCalories;
      case 'year': return foodData.thisYearCalories;
      default: return foodData.thisWeekCalories;
    }
  };

  // Get macro distribution based on time filter
  const getMacroDistribution = () => {
    let totalMacros, protein, carbs, fat;
    
    switch (timeFilter) {
      case 'week':
        totalMacros = foodData.thisWeekProtein + foodData.thisWeekCarbs + foodData.thisWeekFat;
        protein = foodData.thisWeekProtein;
        carbs = foodData.thisWeekCarbs;
        fat = foodData.thisWeekFat;
        break;
      case 'month':
        totalMacros = foodData.thisMonthProtein + foodData.thisMonthCarbs + foodData.thisMonthFat;
        protein = foodData.thisMonthProtein;
        carbs = foodData.thisMonthCarbs;
        fat = foodData.thisMonthFat;
        break;
      case 'year':
        totalMacros = foodData.thisYearProtein + foodData.thisYearCarbs + foodData.thisYearFat;
        protein = foodData.thisYearProtein;
        carbs = foodData.thisYearCarbs;
        fat = foodData.thisYearFat;
        break;
      default:
        totalMacros = foodData.thisWeekProtein + foodData.thisWeekCarbs + foodData.thisWeekFat;
        protein = foodData.thisWeekProtein;
        carbs = foodData.thisWeekCarbs;
        fat = foodData.thisWeekFat;
    }
    
    return totalMacros > 0 ? {
      protein: Math.round((protein / totalMacros) * 100),
      carbs: Math.round((carbs / totalMacros) * 100),
      fat: Math.round((fat / totalMacros) * 100)
    } : { protein: 0, carbs: 0, fat: 0 };
  };

  // Get daily averages based on time filter
  const getDailyAverages = () => {
    let days, calories, protein, carbs, fat;
    
    switch (timeFilter) {
      case 'week':
        days = 7; // Monday-Sunday
        calories = foodData.thisWeekCalories;
        protein = foodData.thisWeekProtein;
        carbs = foodData.thisWeekCarbs;
        fat = foodData.thisWeekFat;
        break;
      case 'month':
        days = 30; // Approximate days in a month
        calories = foodData.thisMonthCalories;
        protein = foodData.thisMonthProtein;
        carbs = foodData.thisMonthCarbs;
        fat = foodData.thisMonthFat;
        break;
      case 'year':
        days = 365; // Days in a year
        calories = foodData.thisYearCalories;
        protein = foodData.thisYearProtein;
        carbs = foodData.thisYearCarbs;
        fat = foodData.thisYearFat;
        break;
      default:
        days = 7;
        calories = foodData.thisWeekCalories;
        protein = foodData.thisWeekProtein;
        carbs = foodData.thisWeekCarbs;
        fat = foodData.thisWeekFat;
    }
    
    return {
      calories: Math.round(calories / days),
      protein: Math.round(protein / days),
      carbs: Math.round(carbs / days),
      fat: Math.round(fat / days)
    };
  };

  if (!isAuthenticated) {
    return (
      <View style={styles.container}>
        <View style={styles.emptyContainer}>
          <Ionicons name="lock-closed" size={48} color="#6B7280" />
          <Text style={styles.emptyTitle}>Please Sign In</Text>
          <Text style={styles.emptyDescription}>
            Sign in to view your food profile and nutrition statistics
          </Text>
        </View>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#000000" />
          <Text style={styles.loadingText}>Loading your food profile...</Text>
        </View>
      </View>
    );
  }

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim || 1, transform: [{ translateY: slideAnim || 0 }] }]}>
      {/* Profile Content */}
      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#FFFFFF"
            colors={['#FFFFFF']}
          />
        }
      >
        {/* Profile Info */}
        <View style={styles.profileInfo}>
          <View style={styles.profileImage}>
            {profileData.uploadedImage ? (
              <Image source={{ uri: profileData.uploadedImage }} style={styles.profileUploadedImage} />
            ) : (
              <Image source={require('../../assets/blankpfp.png')} style={styles.profileUploadedImage} />
            )}
          </View>
          <View style={styles.profileDetails}>
            <View style={styles.profileHeaderRow}>
              <Text style={styles.profileUsername}>
                {profileData.username}
              </Text>
              <AnimatedButton 
                style={styles.settingsButton}
                onPress={() => navigation.navigate('Settings', { activeSide: 'food' })}
              >
                <Text style={styles.settingsText}>Settings</Text>
              </AnimatedButton>
            </View>
            <View style={styles.statsRow}>
              <View style={styles.profileStatItem}>
                <Text style={styles.statNumber}>{foodData.totalMeals}</Text>
                <Text style={styles.statLabel}>Meals</Text>
              </View>
              <View style={styles.profileStatItem}>
                <Text style={styles.statNumber}>{foodData.totalCalories.toLocaleString()}</Text>
                <Text style={styles.statLabel}>Total Calories</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Recommended Users Carousel - Only show if subscribed */}
        {hasActiveSubscription === true && (
          <View style={styles.recommendedSection}>
            <Text style={styles.recommendedSectionTitle}>Recommended Users</Text>
            {loadingRecommendedUsers ? (
              <View style={styles.recommendedLoadingContainer}>
                <ActivityIndicator size="small" color="#000000" />
              </View>
            ) : recommendedUsers.length > 0 ? (
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.recommendedCarousel}
            >
              {recommendedUsers.map((recommendedUser) => {
                const isFollowing = followingUsers.has(recommendedUser.id);
                return (
                  <View key={recommendedUser.id} style={styles.recommendedUserItem}>
                    <TouchableOpacity
                      onPress={() => {
                        if (hasActiveSubscription !== true) {
                          navigation.navigate('Subscription');
                          return;
                        }
                        navigation.navigate('UserProfile', {
                          userProfile: {
                            id: recommendedUser.id,
                            username: recommendedUser.username,
                            profilePicture: recommendedUser.profilePicture,
                            uploadedImage: recommendedUser.uploadedImage,
                            bio: recommendedUser.bio,
                            verified: recommendedUser.verified
                          }
                        });
                      }}
                      style={styles.recommendedUserImageContainer}
                    >
                      <ProfilePicture 
                        user={recommendedUser} 
                        size="lg" 
                        style={styles.recommendedUserImage}
                      />
                    </TouchableOpacity>
                    <Text style={styles.recommendedUsername} numberOfLines={1}>
                      {recommendedUser.username || 'User'}
                    </Text>
                    <TouchableOpacity
                      style={[styles.followButton, isFollowing && styles.followingButton]}
                      onPress={() => handleFollowUser(recommendedUser.id)}
                    >
                      <Text style={[styles.followButtonText, isFollowing && styles.followingButtonText]}>
                        {isFollowing ? 'Following' : 'Follow'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </ScrollView>
          ) : null}
          </View>
        )}

        {/* Tab Navigation */}
        <View style={styles.tabContainer}>
          <AnimatedButton 
            style={styles.tabButton}
            onPress={() => setActiveTab('statistics')}
          >
            <Text style={[styles.tabButtonText, activeTab === 'statistics' && styles.tabButtonTextActive]}>
              Statistics
            </Text>
            {activeTab === 'statistics' && <View style={styles.tabUnderline} />}
          </AnimatedButton>
          <AnimatedButton 
            style={styles.tabButton}
            onPress={() => setActiveTab('posts')}
          >
            <Text style={[styles.tabButtonText, activeTab === 'posts' && styles.tabButtonTextActive]}>
              Posts
            </Text>
            {activeTab === 'posts' && <View style={styles.tabUnderline} />}
          </AnimatedButton>
        </View>

        {/* Tab Content */}
        {activeTab === 'statistics' ? (
          <>
            {/* Time Filter */}
        <View style={styles.timeFilterContainer}>
          <Text style={styles.timeFilterTitle}>Calories {getTimeFilterText()}</Text>
          <View style={styles.timeFilterButtons}>
            {['week', 'month', 'year'].map((filter) => (
              <TouchableOpacity
                key={filter}
                style={[styles.timeFilterButton, timeFilter === filter && styles.timeFilterButtonActive]}
                onPress={() => setTimeFilter(filter)}
              >
                <Text style={[styles.timeFilterButtonText, timeFilter === filter && styles.timeFilterButtonTextActive]}>
                  {filter.charAt(0).toUpperCase() + filter.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Main Stats Card */}
        <View style={styles.mainStatsCard}>
          <Text style={styles.mainStatsValue}>{getTimeFilterValue().toLocaleString()}</Text>
          <Text style={styles.mainStatsLabel}>Calories {getTimeFilterText()}</Text>
        </View>

        {/* Daily Averages */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Daily Averages {getTimeFilterText()}</Text>
          <View style={styles.dailyAveragesGrid}>
            {(() => {
              const dailyAvgs = getDailyAverages();
              return (
                <>
                  <View style={styles.dailyAverageItem}>
                    <Image source={calIcon} style={{ width: 24, height: 24 }} resizeMode="contain" />
                    <Text style={styles.dailyAverageValue}>{dailyAvgs.calories}</Text>
                    <Text style={styles.dailyAverageLabel}>Calories</Text>
                  </View>
                  <View style={styles.dailyAverageItem}>
                    <Image source={proteinIcon} style={{ width: 24, height: 24 }} resizeMode="contain" />
                    <Text style={styles.dailyAverageValue}>{dailyAvgs.protein}g</Text>
                    <Text style={styles.dailyAverageLabel}>Protein</Text>
                  </View>
                  <View style={styles.dailyAverageItem}>
                    <Image source={carbsIcon} style={{ width: 24, height: 24 }} resizeMode="contain" />
                    <Text style={styles.dailyAverageValue}>{dailyAvgs.carbs}g</Text>
                    <Text style={styles.dailyAverageLabel}>Carbs</Text>
                  </View>
                  <View style={styles.dailyAverageItem}>
                    <Ionicons name="water" size={24} color="#2196F3" />
                    <Text style={styles.dailyAverageValue}>{dailyAvgs.fat}g</Text>
                    <Text style={styles.dailyAverageLabel}>Fat</Text>
                  </View>
                </>
              );
            })()}
          </View>
        </View>

        {/* Top Foods */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Most Eaten Foods</Text>
          {foodData.topFoods.length > 0 ? (
            foodData.topFoods.map((food, index) => {
              const rank = index + 1;
              const badgeColor = rank === 1 ? '#FFD700' : rank === 2 ? '#C0C0C0' : '#CD7F32'; // Gold, Silver, Bronze
              const badgeTextColor = rank === 1 ? '#000000' : '#FFFFFF';
              
              return (
                <TouchableOpacity 
                  key={index} 
                  style={styles.topFoodItem}
                  onPress={() => handleTopFoodPress(food)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.topFoodRankBadge, { backgroundColor: badgeColor }]}>
                    <Text style={[styles.topFoodRankBadgeText, { color: badgeTextColor }]}>#{rank}</Text>
                  </View>
                  <View style={styles.foodItemImageContainerCompact}>
                    {food.image ? (
                      <Image 
                        source={{ uri: food.image }} 
                        style={styles.foodItemImageCompact}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.foodItemImagePlaceholderCompact}>
                        <Ionicons name="image-outline" size={32} color="#9CA3AF" />
                      </View>
                    )}
                  </View>
                  <View style={styles.topFoodInfo}>
                    <Text style={styles.topFoodName}>{food.name}</Text>
                    <Text style={styles.topFoodCount}>{food.count} times</Text>
                    <View style={styles.topFoodMacrosInline}>
                      <View style={[styles.macroBadge, { backgroundColor: '#F3F4F6' }]}>
                        <Text style={[styles.macroBadgeText, { color: '#000000' }]}>{food.calories} cal</Text>
                      </View>
                      <View style={[styles.macroBadge, { backgroundColor: '#4CAF50' }]}>
                        <Text style={styles.macroBadgeText}>{food.protein}g P</Text>
                      </View>
                      <View style={[styles.macroBadge, { backgroundColor: '#FF9800' }]}>
                        <Text style={styles.macroBadgeText}>{food.carbs}g C</Text>
                      </View>
                      <View style={[styles.macroBadge, { backgroundColor: '#2196F3' }]}>
                        <Text style={styles.macroBadgeText}>{food.fat}g F</Text>
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })
          ) : (
            <Text style={styles.emptyText}>No food data available</Text>
          )}
        </View>

        {/* Recent Meals */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Recent Meals</Text>
          {foodData.recentMeals.length > 0 ? (
            foodData.recentMeals.slice(0, 5).map((meal, index) => (
              <TouchableOpacity 
                key={index} 
                style={styles.recentMealItem}
                onPress={() => handleRecentMealPress(meal)}
                activeOpacity={0.7}
              >
                <View style={styles.foodItemImageContainerCompact}>
                  {meal.image ? (
                    <Image 
                      source={{ uri: meal.image }} 
                      style={styles.foodItemImageCompact}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.foodItemImagePlaceholderCompact}>
                      <Ionicons name="restaurant" size={24} color="#8E8E93" />
                    </View>
                  )}
                </View>
                <View style={styles.recentMealInfo}>
                  <Text style={styles.recentMealName}>{meal.name}</Text>
                  <Text style={styles.recentMealTime}>{formatTime(meal.timestamp)}</Text>
                  <View style={styles.recentMealMacrosInline}>
                    <View style={[styles.macroBadge, { backgroundColor: '#F3F4F6' }]}>
                      <Text style={[styles.macroBadgeText, { color: '#000000' }]}>{Math.round(meal.calories)} cal</Text>
                    </View>
                    <View style={[styles.macroBadge, { backgroundColor: '#4CAF50' }]}>
                      <Text style={styles.macroBadgeText}>{Math.round(meal.protein)}g P</Text>
                    </View>
                    <View style={[styles.macroBadge, { backgroundColor: '#FF9800' }]}>
                      <Text style={styles.macroBadgeText}>{Math.round(meal.carbs)}g C</Text>
                    </View>
                    <View style={[styles.macroBadge, { backgroundColor: '#2196F3' }]}>
                      <Text style={styles.macroBadgeText}>{Math.round(meal.fat)}g F</Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            ))
          ) : (
            <Text style={styles.emptyText}>No recent meals</Text>
          )}
        </View>
          </>
        ) : (
          /* Posts Tab */
          <View style={styles.postsContainer}>
            {/* Posts Profile Info */}
            <View style={styles.postsProfileInfo}>
              <View style={styles.postsProfileHeader}>
                <View style={styles.postsSocialStats}>
                  <TouchableOpacity 
                    style={styles.postsSocialStatItem}
                    onPress={() => navigation.navigate('FollowersList', { 
                      userId: user?.uid, 
                      username: profileData.username,
                      profileType: 'food'
                    })}
                  >
                    <Text style={styles.postsSocialStatNumber}>{profileData.followers || 0}</Text>
                    <Text style={styles.postsSocialStatLabel}>Followers</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.postsSocialStatItem}
                    onPress={() => navigation.navigate('FollowingList', { 
                      userId: user?.uid, 
                      username: profileData.username,
                      profileType: 'food'
                    })}
                  >
                    <Text style={styles.postsSocialStatNumber}>{profileData.following || 0}</Text>
                    <Text style={styles.postsSocialStatLabel}>Following</Text>
                  </TouchableOpacity>
                  <View style={styles.postsSocialStatItem}>
                    <Text style={styles.postsSocialStatNumber}>{userPosts.length}</Text>
                    <Text style={styles.postsSocialStatLabel}>Posts</Text>
                  </View>
                </View>
              </View>
              {/* Social Links */}
              {(profileData.socialLinks?.instagram || 
                profileData.socialLinks?.twitter || 
                profileData.socialLinks?.tiktok) && (
                <View style={styles.socialLinksContainer}>
                  {profileData.socialLinks?.instagram && (
                    <TouchableOpacity style={styles.socialLinkButton}>
                      <Ionicons name="logo-instagram" size={20} color="#6B7280" />
                      <Text style={styles.socialLinkText}>Instagram</Text>
                    </TouchableOpacity>
                  )}
                  {profileData.socialLinks?.twitter && (
                    <TouchableOpacity style={styles.socialLinkButton}>
                      <Ionicons name="logo-twitter" size={20} color="#6B7280" />
                      <Text style={styles.socialLinkText}>Twitter</Text>
                    </TouchableOpacity>
                  )}
                  {profileData.socialLinks?.tiktok && (
                    <TouchableOpacity style={styles.socialLinkButton}>
                      <Ionicons name="logo-tiktok" size={20} color="#6B7280" />
                      <Text style={styles.socialLinkText}>TikTok</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
              {profileData.bio && (
                <Text style={styles.postsProfileBio}>
                  {profileData.bio}
                </Text>
              )}
            </View>

            {userPosts.length > 0 ? (
              <View style={styles.postsGrid}>
                {userPosts.map((post, index) => (
                  <AnimatedPostWrapper key={post.id} index={index}>
                    <TouchableOpacity 
                      style={styles.gridItem}
                      onPress={() => {
                        setSelectedPostIndex(index);
                        setShowFullScreenPost(true);
                      }}
                      onLongPress={() => {
                        console.log('🔍 Post selected for menu (long press):', post);
                        console.log('🔍 Post ID from post object:', post.id, 'Type:', typeof post.id);
                        setSelectedPostForMenu(post);
                        setShowPostMenu(true);
                      }}
                    >
                      {post.image && (post.image.startsWith('http://') || post.image.startsWith('https://')) ? (
                        <Image source={{ uri: post.image }} style={styles.gridImage} />
                      ) : (
                        <View style={styles.gridNoImage}>
                          <Ionicons name="restaurant" size={32} color="#9CA3AF" />
                          <Text style={styles.gridFoodName} numberOfLines={2}>
                            {post.food?.name || post.foodName}
                          </Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  </AnimatedPostWrapper>
                ))}
              </View>
            ) : (
              <View style={styles.emptyPostsContainer}>
                <Text style={styles.emptyPostsText}>No posts yet</Text>
                <Text style={styles.emptyPostsSubtext}>Your food posts will appear here</Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Full Screen Post Viewer */}
      {showFullScreenPost && selectedPostIndex !== null && (
        <Modal
          visible={showFullScreenPost}
          animationType="fade"
          onRequestClose={() => setShowFullScreenPost(false)}
        >
          <View style={styles.fullScreenContainer}>
            <FlatList
              data={userPosts}
              extraData={userPosts.length}
              renderItem={({ item }) => (
                <FullScreenPostCard 
                  post={item} 
                  onLike={handleLike} 
                  likedPosts={likedPosts}
                  likesCount={likesCount}
                  onFoodInfoPress={handleFoodInfoPress}
                  onMenuPress={() => {
                    setSelectedPostForMenu(item);
                    setShowPostMenu(true);
                  }}
                  navigation={navigation}
                  isOwnPost={true}
                />
              )}
              keyExtractor={(item) => item.id}
              pagingEnabled
              showsVerticalScrollIndicator={false}
              snapToInterval={height}
              snapToAlignment="start"
              decelerationRate="fast"
              initialScrollIndex={selectedPostIndex}
              getItemLayout={(data, index) => ({
                length: height,
                offset: height * index,
                index,
              })}
            />
            {/* Close Button */}
            <AnimatedButton 
              style={styles.fullScreenCloseButton}
              onPress={() => setShowFullScreenPost(false)}
            >
              <Ionicons name="close" size={28} color="#FFFFFF" />
            </AnimatedButton>
          </View>
        </Modal>
      )}

      {/* Food Detail Popup */}
      {showFoodDetail && selectedFood && (
        <FoodDetailPopup
          visible={showFoodDetail}
          food={selectedFood}
          onClose={handleCloseFoodDetail}
          onBookmark={handleBookmark}
          isLogged={false}
        />
      )}

      {/* Post Menu Modal */}
      <Modal
        visible={showPostMenu}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowPostMenu(false)}
      >
        <TouchableOpacity 
          style={styles.menuOverlay}
          activeOpacity={1}
          onPress={() => setShowPostMenu(false)}
        >
          <View style={styles.menuContainer}>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => {
                setShowPostMenu(false);
                if (selectedPostForMenu) {
                  const postId = selectedPostForMenu.id;
                  console.log('🔍 Post object for deletion:', selectedPostForMenu);
                  console.log('🔍 Post ID to delete:', postId);
                  console.log('🔍 Post ID type:', typeof postId);
                  // Close full screen post
                  setShowFullScreenPost(false);
                  // Show delete confirmation after modal closes
                  setTimeout(() => {
                    handleDeletePost(postId);
                  }, 100);
                }
              }}
            >
              <Ionicons name="trash-outline" size={24} color="#EF4444" />
              <Text style={styles.menuItemTextDelete}>Delete Post</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </Animated.View>
  );
}

// Food Post Card Component (same as AnalyticsScreen)
const FoodPostCard = ({ post, onLike, likedPosts, likesCount, onDelete, onFoodInfoPress }) => {
  const isLiked = likedPosts.has(post.id);
  const currentLikesCount = likesCount[post.id] || post.likes || 0;

  const formatTimeAgo = (timestamp) => {
    // If timestamp is already formatted (like "Just now"), return it
    if (typeof timestamp === 'string' && !timestamp.includes('T') && !timestamp.includes('-')) {
      return timestamp;
    }
    
    const now = new Date();
    let postTime;
    
    // Handle Firestore Timestamp objects
    if (timestamp && typeof timestamp === 'object' && timestamp.seconds) {
      postTime = new Date(timestamp.seconds * 1000);
    } else {
      postTime = new Date(timestamp);
    }
    
    // Check if the date is valid
    if (isNaN(postTime.getTime())) {
      return 'Just now';
    }
    
    const diffInSeconds = Math.floor((now - postTime) / 1000);
    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
    if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 604800)}w ago`;
    return `${Math.floor(diffInSeconds / 2592000)}mo ago`;
  };

  return (
    <View style={post.image ? styles.postCard : styles.twitterPostCard}>
      {/* Post Header */}
      <View style={styles.postHeader}>
        <View style={styles.userInfo}>
          <View style={styles.avatarContainer}>
            {post.userAvatar ? (
              <Image source={{ uri: post.userAvatar }} style={styles.avatar} />
            ) : (
              <View style={styles.defaultAvatar}>
                <Ionicons name="person" size={20} color="#8E8E93" />
              </View>
            )}
          </View>
          <View style={styles.userDetails}>
            <View style={styles.usernameRow}>
              <Text style={styles.username}>{post.user?.username || post.username || 'Unknown User'}</Text>
              <Text style={styles.headerTimestamp}>{formatTimeAgo(post.createdAt || post.timestamp)}</Text>
            </View>
          </View>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity 
            style={styles.deleteButton}
            onPress={() => onDelete(post.id)}
          >
            <Ionicons name="trash-outline" size={20} color="#8E8E93" />
          </TouchableOpacity>
        </View>
      </View>

      {post.image ? (
        // Gym Feed Style Layout (with image)
        <>
          {/* Food Image */}
          {post.image && (post.image.startsWith('http://') || post.image.startsWith('https://')) && (
            <View style={styles.imageContainer}>
              <Image source={{ uri: post.image }} style={styles.postImage} />
            </View>
          )}

          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            <View style={styles.leftActions}>
              <TouchableOpacity 
                style={styles.actionButton}
                onPress={() => onLike(post.id)}
              >
                <Ionicons 
                  name={isLiked ? "heart" : "heart-outline"} 
                  size={24} 
                  color={isLiked ? "#FF6B6B" : "#6B7280"} 
                />
              </TouchableOpacity>
              <Text style={styles.likesCountInline}>
                {currentLikesCount} {currentLikesCount === 1 ? 'like' : 'likes'}
              </Text>
            </View>
            <View style={styles.rightActions}>
              <TouchableOpacity 
                style={styles.foodInfoButton}
                onPress={() => onFoodInfoPress(post)}
              >
                <Text style={styles.foodInfoButtonText}>Food Info</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Food Info */}
          <View style={styles.foodInfo}>
            <Text style={styles.foodName}>{post.food?.name || post.foodName}</Text>
            <View style={styles.macrosRow}>
              <View style={styles.macroItem}>
                <Image source={calIcon} style={{ width: 14, height: 14 }} resizeMode="contain" />
                <Text style={styles.macroText}>{post.food?.calories || post.calories || 0} cal</Text>
              </View>
              <View style={styles.macroItem}>
                <Image source={proteinIcon} style={{ width: 14, height: 14 }} resizeMode="contain" />
                <Text style={styles.macroText}>{post.food?.protein || post.protein || 0}g protein</Text>
              </View>
              <View style={styles.macroItem}>
                <Image source={carbsIcon} style={{ width: 14, height: 14 }} resizeMode="contain" />
                <Text style={styles.macroText}>{post.food?.carbs || post.carbs || 0}g carbs</Text>
              </View>
              <View style={styles.macroItem}>
                <Ionicons name="water" size={14} color="#2196F3" />
                <Text style={styles.macroText}>{post.food?.fat || post.fat || 0}g fat</Text>
              </View>
            </View>
          </View>

          {/* Caption */}
          {post.caption && (
            <View style={styles.captionContainer}>
              <Text style={styles.caption}>
                {post.caption}
              </Text>
            </View>
          )}

        </>
      ) : (
        // Twitter Style Layout (without image)
        <>
          {/* Main Content */}
          <View style={styles.twitterContent}>
            {/* Food Info */}
            <View style={styles.twitterFoodInfo}>
              <Text style={styles.twitterFoodName}>{post.food?.name || post.foodName}</Text>
              <View style={styles.twitterMacrosRow}>
                <View style={styles.twitterMacroItem}>
                  <Image source={calIcon} style={{ width: 14, height: 14 }} resizeMode="contain" />
                  <Text style={styles.twitterMacroText}>{post.food?.calories || post.calories || 0} cal</Text>
                </View>
                <View style={styles.twitterMacroItem}>
                  <Image source={proteinIcon} style={{ width: 14, height: 14 }} resizeMode="contain" />
                  <Text style={styles.twitterMacroText}>{post.food?.protein || post.protein || 0}g protein</Text>
                </View>
                <View style={styles.twitterMacroItem}>
                  <Image source={carbsIcon} style={{ width: 14, height: 14 }} resizeMode="contain" />
                  <Text style={styles.twitterMacroText}>{post.food?.carbs || post.carbs || 0}g carbs</Text>
                </View>
                <View style={styles.twitterMacroItem}>
                  <Ionicons name="water" size={14} color="#2196F3" />
                  <Text style={styles.twitterMacroText}>{post.food?.fat || post.fat || 0}g fat</Text>
                </View>
              </View>
            </View>

            {/* Caption */}
            {post.caption && (
              <View style={styles.twitterCaptionContainer}>
                <Text style={styles.twitterCaption}>
                  {post.caption}
                </Text>
              </View>
            )}
          </View>

          {/* Separator Line */}
          <View style={styles.twitterSeparator} />

          {/* Actions */}
          <View style={styles.twitterActions}>
            <View style={styles.leftActions}>
              <TouchableOpacity 
                style={styles.twitterActionButton}
                onPress={() => onLike(post.id)}
              >
                <Ionicons 
                  name={isLiked ? "heart" : "heart-outline"} 
                  size={20} 
                  color={isLiked ? "#FF6B6B" : "#6B7280"} 
                />
                <Text style={styles.twitterActionText}>{currentLikesCount}</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.rightActions}>
              <TouchableOpacity 
                style={styles.foodInfoButton}
                onPress={() => onFoodInfoPress(post)}
              >
                <Text style={styles.foodInfoButtonText}>Food Info</Text>
              </TouchableOpacity>
            </View>
          </View>
        </>
      )}

    </View>
  );
};

// Full Screen Post Card Component (TikTok-style for profile viewer)
const FullScreenPostCard = ({ post, onLike, likedPosts, likesCount, onFoodInfoPress, onMenuPress, navigation, isOwnPost }) => {
  const isLiked = likedPosts.has(post.id);
  const currentLikesCount = likesCount[post.id] || post.likes || 0;

  const formatTimeAgo = (timestamp) => {
    if (typeof timestamp === 'string' && !timestamp.includes('T') && !timestamp.includes('-')) {
      return timestamp;
    }
    
    const now = new Date();
    let postTime;
    
    // Handle Firestore Timestamp objects
    if (timestamp && typeof timestamp === 'object' && timestamp.seconds) {
      postTime = new Date(timestamp.seconds * 1000);
    } else {
      postTime = new Date(timestamp);
    }
    
    if (isNaN(postTime.getTime())) {
      return 'Just now';
    }
    
    const diffInSeconds = Math.floor((now - postTime) / 1000);
    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
    if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 604800)}w ago`;
    return `${Math.floor(diffInSeconds / 2592000)}mo ago`;
  };

  // Only use image if it's a valid URL (http/https), filter out local URIs
  const isValidImageUrl = post.image && (post.image.startsWith('http://') || post.image.startsWith('https://'));
  const imageSource = isValidImageUrl ? { uri: post.image } : null;
  const hasImage = !!imageSource;

  // Thread style for no image
  if (!hasImage) {
    return (
      <View style={styles.fullScreenPost}>
        {/* 3 Dots Menu Button - Top Left */}
        {isOwnPost && onMenuPress && (
          <TouchableOpacity 
            style={styles.fullScreenMenuButtonThread}
            onPress={() => onMenuPress()}
          >
            <Ionicons name="ellipsis-horizontal" size={24} color="#000000" />
          </TouchableOpacity>
        )}
        <View style={styles.threadPostContainerFull}>
          <View style={styles.threadPostCardFull}>
            <Text style={styles.threadFoodNameFull}>{post.food?.name || post.foodName}</Text>
            {post.caption && (
              <Text style={styles.threadCaptionFull}>{post.caption}</Text>
            )}
            <View style={styles.threadMacrosRowFull}>
              <View style={styles.threadMacroItemFull}>
                <Image source={calIcon} style={{ width: 14, height: 14 }} resizeMode="contain" />
                <Text style={styles.threadMacroTextFull}>{post.food?.calories || post.calories || 0} cal</Text>
              </View>
              <View style={styles.threadMacroItemFull}>
                <Image source={proteinIcon} style={{ width: 14, height: 14 }} resizeMode="contain" />
                <Text style={styles.threadMacroTextFull}>{post.food?.protein || post.protein || 0}g</Text>
              </View>
              <View style={styles.threadMacroItemFull}>
                <Image source={carbsIcon} style={{ width: 14, height: 14 }} resizeMode="contain" />
                <Text style={styles.threadMacroTextFull}>{post.food?.carbs || post.carbs || 0}g</Text>
              </View>
              <View style={styles.threadMacroItemFull}>
                <Ionicons name="water" size={14} color="#2196F3" />
                <Text style={styles.threadMacroTextFull}>{post.food?.fat || post.fat || 0}g</Text>
              </View>
            </View>
            <View style={styles.threadActionsFull}>
              {/* Like Button */}
              <AnimatedButton style={styles.threadActionButtonVerticalFull} onPress={() => onLike(post.id)}>
                <Ionicons name={isLiked ? "heart" : "heart-outline"} size={24} color={isLiked ? "#FF6B6B" : "#6B7280"} />
                {currentLikesCount > 0 && (
                  <Text style={styles.threadActionCountFull}>{currentLikesCount}</Text>
                )}
              </AnimatedButton>
              {/* Comment Button */}
              <AnimatedButton style={styles.threadActionButtonVerticalFull} onPress={() => {
                // TODO: Add comments functionality if needed
              }}>
                <Ionicons name="chatbubble" size={24} color="#6B7280" />
                {(post.comments || 0) > 0 && (
                  <Text style={styles.threadActionCountFull}>{post.comments || 0}</Text>
                )}
              </AnimatedButton>
              {/* View Button */}
              <AnimatedButton style={styles.threadActionButtonVerticalFull} onPress={() => onFoodInfoPress(post)}>
                <Ionicons name="eye-outline" size={24} color="#6B7280" />
              </AnimatedButton>
            </View>
          </View>
        </View>
      </View>
    );
  }

  // TikTok style for with image
  return (
    <View style={styles.fullScreenPost}>
      <Image source={imageSource} style={styles.fullScreenImage} />
      {/* 3 Dots Menu Button - Top Left */}
      {isOwnPost && onMenuPress && (
        <TouchableOpacity 
          style={styles.fullScreenMenuButton}
          onPress={() => onMenuPress()}
        >
          <Ionicons name="ellipsis-horizontal" size={24} color="#FFFFFF" />
        </TouchableOpacity>
      )}
      <View style={styles.fullScreenInfo}>
        <Text style={styles.fullScreenFoodName}>{post.food?.name || post.foodName}</Text>
        {post.caption && (
          <Text style={styles.fullScreenCaption} numberOfLines={2}>{post.caption}</Text>
        )}
        <View style={styles.fullScreenMacros}>
          <View style={styles.fullScreenMacroItem}>
            <Image source={calIcon} style={{ width: 12, height: 12 }} resizeMode="contain" />
            <Text style={styles.fullScreenMacroText}>{post.food?.calories || post.calories || 0}</Text>
          </View>
          <View style={styles.fullScreenMacroItem}>
            <Image source={proteinIcon} style={{ width: 12, height: 12 }} resizeMode="contain" />
            <Text style={styles.fullScreenMacroText}>{post.food?.protein || post.protein || 0}g</Text>
          </View>
          <View style={styles.fullScreenMacroItem}>
            <Image source={carbsIcon} style={{ width: 12, height: 12 }} resizeMode="contain" />
            <Text style={styles.fullScreenMacroText}>{post.food?.carbs || post.carbs || 0}g</Text>
          </View>
          <View style={styles.fullScreenMacroItem}>
            <Ionicons name="water" size={12} color="#2196F3" />
            <Text style={styles.fullScreenMacroText}>{post.food?.fat || post.fat || 0}g</Text>
          </View>
        </View>
        <Text style={styles.fullScreenTimestamp}>{formatTimeAgo(post.createdAt || post.timestamp)}</Text>
      </View>
      <View style={styles.fullScreenActions}>
        <AnimatedButton style={styles.fullScreenActionButton} onPress={() => onLike(post.id)}>
          <Ionicons name={isLiked ? "heart" : "heart-outline"} size={32} color={isLiked ? "#FF6B6B" : "#FFFFFF"} />
          <Text style={styles.fullScreenActionCount}>{currentLikesCount > 0 ? currentLikesCount : ''}</Text>
        </AnimatedButton>
        <AnimatedButton style={styles.fullScreenActionButton} onPress={() => onFoodInfoPress(post)}>
          <View style={styles.fullScreenActionIconCircle}>
            <Ionicons name="restaurant" size={20} color="#FFFFFF" />
          </View>
        </AnimatedButton>
      </View>
    </View>
  );
};

// Animated Post Wrapper Component for stagger animations
const AnimatedPostWrapper = ({ children, index }) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 400,
        delay: index * 50,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        delay: index * 50,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <Animated.View
      style={{
        opacity,
        transform: [{ scale }],
      }}
    >
      {children}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  settingsButton: {
  },
  settingsText: {
    fontSize: dimensions.fontSize.md,
    fontWeight: '600',
    color: '#000000',
    textDecorationLine: 'underline',
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: dimensions.padding.md,
    paddingTop: RESPONSIVE.height(60),
    paddingBottom: RESPONSIVE.padding(20),
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  title: {
    fontSize: dimensions.fontSize.xxxl,
    fontWeight: 'bold',
    color: '#000000',
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: RESPONSIVE.padding(12),
  },
  editProfileButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    paddingHorizontal: dimensions.padding.md,
    paddingVertical: dimensions.padding.sm,
    borderRadius: RESPONSIVE.borderRadius(20),
  },
  editProfileText: {
    color: '#000000',
    fontSize: dimensions.fontSize.md,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    paddingHorizontal: dimensions.padding.md,
    paddingTop: RESPONSIVE.height(60),
  },
  profileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: RESPONSIVE.padding(20),
    marginBottom: RESPONSIVE.padding(24),
  },
  profileImage: {
    width: dimensions.image.profile.xl,
    height: dimensions.image.profile.xl,
    marginRight: dimensions.padding.md,
  },
  profileUploadedImage: {
    width: dimensions.image.profile.xl,
    height: dimensions.image.profile.xl,
    borderRadius: RESPONSIVE.width(40),
  },
  profileInitials: {
    fontSize: dimensions.fontSize.huge,
    fontWeight: 'bold',
    color: '#000000',
  },
  profileDetails: {
    flex: 1,
  },
  profileHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: RESPONSIVE.padding(12),
  },
  profileUsername: {
    fontSize: dimensions.fontSize.xxxl,
    fontWeight: 'bold',
    color: '#000000',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: RESPONSIVE.padding(40),
    marginBottom: RESPONSIVE.padding(12),
  },
  profileStatItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: dimensions.fontSize.xxl,
    fontWeight: 'bold',
    color: '#000000',
    marginBottom: dimensions.padding.xs,
  },
  statLabel: {
    fontSize: dimensions.fontSize.sm,
    color: '#8E8E93',
  },
  timeFilterContainer: {
    marginBottom: RESPONSIVE.padding(20),
  },
  timeFilterTitle: {
    fontSize: dimensions.fontSize.xl,
    fontWeight: '600',
    color: '#000000',
    marginBottom: RESPONSIVE.padding(12),
  },
  timeFilterButtons: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: RESPONSIVE.borderRadius(12),
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: dimensions.padding.xs,
  },
  timeFilterButton: {
    flex: 1,
    paddingVertical: dimensions.padding.sm,
    paddingHorizontal: RESPONSIVE.padding(12),
    borderRadius: RESPONSIVE.borderRadius(8),
    alignItems: 'center',
  },
  timeFilterButtonActive: {
    backgroundColor: '#007AFF',
  },
  timeFilterButtonText: {
    color: '#6B7280',
    fontSize: dimensions.fontSize.md,
    fontWeight: '500',
  },
  timeFilterButtonTextActive: {
    color: '#FFFFFF',
  },
  mainStatsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: RESPONSIVE.borderRadius(16),
    padding: RESPONSIVE.padding(24),
    alignItems: 'center',
    marginBottom: RESPONSIVE.padding(20),
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: RESPONSIVE.padding(2) },
    shadowOpacity: 0.1,
    shadowRadius: RESPONSIVE.padding(4),
    elevation: 3,
  },
  mainStatsValue: {
    fontSize: dimensions.fontSize.huge * 1.5,
    fontWeight: 'bold',
    color: '#000000',
    marginBottom: dimensions.padding.sm,
  },
  mainStatsLabel: {
    fontSize: dimensions.fontSize.md,
    color: '#6B7280',
  },
  sectionContainer: {
    marginBottom: RESPONSIVE.padding(24),
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: RESPONSIVE.borderRadius(16),
    padding: RESPONSIVE.padding(20),
    marginBottom: dimensions.padding.md,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: RESPONSIVE.padding(2) },
    shadowOpacity: 0.1,
    shadowRadius: RESPONSIVE.padding(4),
    elevation: 3,
  },
  sectionTitle: {
    fontSize: dimensions.fontSize.xl,
    fontWeight: '600',
    color: '#000000',
    marginBottom: dimensions.padding.md,
  },
  macroDistribution: {
    gap: RESPONSIVE.padding(12),
  },
  macroItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  macroBar: {
    height: RESPONSIVE.height(8),
    borderRadius: RESPONSIVE.borderRadius(4),
    marginRight: RESPONSIVE.padding(12),
    minWidth: RESPONSIVE.width(20),
  },
  macroInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flex: 1,
  },
  macroLabel: {
    color: '#000000',
    fontSize: 14,
    fontWeight: '500',
  },
  macroPercentage: {
    color: '#6B7280',
    fontSize: 14,
  },
  dailyAveragesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  dailyAverageItem: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: RESPONSIVE.borderRadius(12),
    padding: dimensions.padding.md,
    alignItems: 'center',
    marginBottom: RESPONSIVE.padding(12),
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: RESPONSIVE.padding(1) },
    shadowOpacity: 0.05,
    shadowRadius: RESPONSIVE.padding(2),
    elevation: 2,
  },
  dailyAverageValue: {
    fontSize: dimensions.fontSize.xxl,
    fontWeight: 'bold',
    color: '#000000',
    marginTop: dimensions.padding.sm,
    marginBottom: dimensions.padding.xs,
  },
  dailyAverageLabel: {
    fontSize: dimensions.fontSize.sm,
    color: '#6B7280',
  },
  topFoodItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: RESPONSIVE.padding(16),
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: RESPONSIVE.borderRadius(12),
    paddingHorizontal: RESPONSIVE.padding(16),
    marginBottom: RESPONSIVE.padding(16),
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    position: 'relative',
  },
  topFoodRankBadge: {
    position: 'absolute',
    top: -8,
    left: 12,
    paddingHorizontal: RESPONSIVE.padding(8),
    paddingVertical: RESPONSIVE.padding(4),
    borderRadius: RESPONSIVE.borderRadius(12),
    zIndex: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  topFoodRankBadgeText: {
    fontSize: dimensions.fontSize.sm,
    fontWeight: 'bold',
  },
  topFoodInfo: {
    flex: 1,
    marginLeft: RESPONSIVE.padding(8),
  },
  topFoodName: {
    fontSize: dimensions.fontSize.md,
    fontWeight: '600',
    color: '#000000',
    marginBottom: RESPONSIVE.padding(4),
  },
  topFoodCount: {
    fontSize: dimensions.fontSize.sm,
    color: '#8E8E93',
    marginBottom: RESPONSIVE.padding(4),
  },
  topFoodMacrosInline: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: RESPONSIVE.padding(6),
    marginTop: RESPONSIVE.padding(4),
  },
  recentMealItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: RESPONSIVE.padding(16),
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: RESPONSIVE.borderRadius(12),
    paddingHorizontal: RESPONSIVE.padding(16),
    marginBottom: RESPONSIVE.padding(16),
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  recentMealInfo: {
    flex: 1,
    marginLeft: RESPONSIVE.padding(12),
  },
  recentMealName: {
    fontSize: dimensions.fontSize.md,
    fontWeight: '600',
    color: '#000000',
    marginBottom: RESPONSIVE.padding(4),
  },
  recentMealTime: {
    fontSize: dimensions.fontSize.sm,
    color: '#8E8E93',
    marginBottom: RESPONSIVE.padding(8),
  },
  recentMealMacrosInline: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: RESPONSIVE.padding(6),
  },
  macroBadge: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: RESPONSIVE.padding(8),
    paddingVertical: RESPONSIVE.padding(4),
    borderRadius: RESPONSIVE.borderRadius(8),
  },
  macroBadgeText: {
    fontSize: dimensions.fontSize.xs,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  recentMealMacros: {
    alignItems: 'flex-end',
  },
  recentMealCalories: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  recentMealMacroText: {
    fontSize: 12,
    color: '#8E8E93',
  },
  emptyText: {
    color: '#8E8E93',
    fontSize: 14,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#000000',
    fontSize: 16,
    marginTop: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000000',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 16,
    color: '#8E8E93',
    textAlign: 'center',
    lineHeight: 24,
  },
  // Tab Navigation Styles
  tabContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 40,
    marginBottom: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tabButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    position: 'relative',
  },
  tabButtonText: {
    color: '#6B7280',
    fontSize: 17,
    fontWeight: '600',
  },
  tabButtonTextActive: {
    color: '#FF6B35',
  },
  tabUnderline: {
    position: 'absolute',
    bottom: -13,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: '#FF6B35',
    borderRadius: 2,
  },
  // Recommended Users Carousel
  recommendedSection: {
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  recommendedSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  recommendedLoadingContainer: {
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recommendedCarousel: {
    paddingHorizontal: 16,
    gap: 16,
  },
  recommendedUserItem: {
    alignItems: 'center',
    width: 80,
    marginRight: 8,
  },
  recommendedUserImageContainer: {
    marginBottom: 8,
  },
  recommendedUserImage: {
    borderWidth: 2,
    borderColor: '#E5E7EB',
  },
  recommendedUsername: {
    fontSize: 12,
    color: '#000000',
    marginBottom: 8,
    textAlign: 'center',
    maxWidth: 80,
    fontWeight: '500',
  },
  followButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#FF6B35',
    minWidth: 70,
    alignItems: 'center',
  },
  followingButton: {
    backgroundColor: '#E5E7EB',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    paddingHorizontal: 10,
    minWidth: 75,
  },
  followButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  followingButtonText: {
    fontSize: 9,
    fontWeight: '600',
    color: '#6B7280',
  },
  // Posts Styles
  postsContainer: {
    gap: 16,
  },
  postsProfileInfo: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  postsProfileHeader: {
    marginBottom: 16,
  },
  postsSocialStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  postsSocialStatItem: {
    alignItems: 'center',
    flex: 1,
  },
  postsSocialStatNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000000',
    marginBottom: 4,
  },
  postsSocialStatLabel: {
    fontSize: 12,
    color: '#8E8E93',
  },
  emptyPostsContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyPostsTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#000000',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyPostsDescription: {
    fontSize: 16,
    color: '#8E8E93',
    textAlign: 'center',
    lineHeight: 24,
  },
  // Food Post Card Styles (same as AnalyticsScreen)
  postCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  twitterPostCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: dimensions.padding.md,
    marginVertical: dimensions.padding.sm,
    borderRadius: RESPONSIVE.borderRadius(16),
    padding: dimensions.padding.md,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: RESPONSIVE.padding(2) },
    shadowOpacity: 0.1,
    shadowRadius: RESPONSIVE.padding(4),
    elevation: 3,
  },
  postHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: RESPONSIVE.padding(12),
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatarContainer: {
    marginRight: RESPONSIVE.padding(12),
  },
  avatar: {
    width: RESPONSIVE.width(40),
    height: RESPONSIVE.width(40),
    borderRadius: RESPONSIVE.width(20),
  },
  defaultAvatar: {
    width: RESPONSIVE.width(40),
    height: RESPONSIVE.width(40),
    borderRadius: RESPONSIVE.width(20),
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  userDetails: {
    flex: 1,
  },
  usernameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
    flex: 1,
  },
  username: {
    fontSize: dimensions.fontSize.md,
    fontWeight: '600',
    color: '#000000',
    flex: 1,
  },
  headerTimestamp: {
    fontSize: dimensions.fontSize.sm,
    color: '#6B7280',
    marginLeft: dimensions.padding.sm,
  },
  foodInfoButton: {
    padding: dimensions.padding.sm,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: RESPONSIVE.borderRadius(8),
    marginLeft: dimensions.padding.sm,
  },
  foodInfoButtonText: {
    color: '#6B7280',
    fontSize: dimensions.fontSize.sm,
    fontWeight: '500',
  },
  timestamp: {
    fontSize: dimensions.fontSize.sm,
    color: '#6B7280',
    marginLeft: dimensions.padding.sm,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  moreButton: {
    padding: dimensions.padding.sm,
    marginRight: dimensions.padding.sm,
  },
  deleteButton: {
    padding: dimensions.padding.sm,
  },
  imageContainer: {
    marginBottom: RESPONSIVE.padding(12),
    marginHorizontal: -dimensions.padding.md, // Extend to card edges
    borderRadius: 0, // Remove border radius for full width
    overflow: 'hidden',
    backgroundColor: '#000000',
  },
  postImage: {
    width: '100%',
    height: RESPONSIVE.height(200),
    resizeMode: 'contain',
    backgroundColor: '#000000',
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: dimensions.padding.sm,
  },
  leftActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    padding: dimensions.padding.sm,
    marginRight: dimensions.padding.sm,
  },
  likesCountInline: {
    color: '#6B7280',
    fontSize: dimensions.fontSize.md,
    fontWeight: '500',
  },
  foodInfo: {
    marginBottom: RESPONSIVE.padding(12),
  },
  foodName: {
    fontSize: dimensions.fontSize.xl,
    fontWeight: '600',
    color: '#000000',
    marginBottom: dimensions.padding.sm,
  },
  macrosRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: RESPONSIVE.padding(12),
  },
  macroItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    paddingHorizontal: dimensions.padding.sm,
    paddingVertical: dimensions.padding.xs,
    borderRadius: RESPONSIVE.borderRadius(12),
  },
  macroText: {
    color: '#374151',
    fontSize: dimensions.fontSize.md,
    fontWeight: '500',
    marginLeft: dimensions.padding.xs,
  },
  captionContainer: {
    marginBottom: dimensions.padding.sm,
  },
  caption: {
    fontSize: dimensions.fontSize.md,
    color: '#000000',
    lineHeight: RESPONSIVE.lineHeight(dimensions.fontSize.md),
  },
  captionUsername: {
    fontWeight: '600',
  },
  // Twitter Style Layout
  twitterContent: {
    marginBottom: RESPONSIVE.padding(12),
  },
  twitterFoodInfo: {
    marginBottom: RESPONSIVE.padding(12),
  },
  twitterFoodName: {
    fontSize: dimensions.fontSize.xl,
    fontWeight: '600',
    color: '#000000',
    marginBottom: dimensions.padding.sm,
  },
  twitterMacrosRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: RESPONSIVE.padding(12),
  },
  twitterMacroItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    paddingHorizontal: dimensions.padding.sm,
    paddingVertical: dimensions.padding.xs,
    borderRadius: RESPONSIVE.borderRadius(12),
  },
  twitterMacroText: {
    color: '#374151',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 4,
  },
  twitterCaptionContainer: {
    marginBottom: 8,
  },
  twitterCaption: {
    fontSize: 16,
    color: '#000000',
    lineHeight: 22,
  },
  twitterCaptionUsername: {
    fontWeight: '600',
  },
  twitterSeparator: {
    height: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    marginVertical: 8,
  },
  twitterActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
  },
  twitterActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  twitterActionText: {
    color: '#8E8E93',
    fontSize: 14,
    marginLeft: 6,
  },
  leftActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  // Social Links and Bio Styles
  socialLinksContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 12,
    gap: 8,
  },
  socialLinkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
    marginBottom: 4,
  },
  socialLinkText: {
    color: '#6B7280',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 6,
  },
  postsProfileBio: {
    color: '#000000',
    fontSize: 16,
    lineHeight: 22,
    marginTop: 12,
  },
  // Instagram-style grid
  postsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: width,
    marginLeft: -20,
    marginRight: -20,
    paddingHorizontal: 0,
  },
  gridItem: {
    width: (width - 24) / 3, // 24px = total margins (4px × 2 sides × 3 items)
    height: (width - 24) / 3,
    margin: 4,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#F9FAFB',
  },
  gridImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'contain',
    backgroundColor: '#000000',
  },
  gridNoImage: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    padding: 8,
  },
  gridFoodName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 8,
  },
  // Full Screen Viewer
  fullScreenContainer: {
    flex: 1,
    backgroundColor: '#000000',
  },
  fullScreenPost: {
    width: width,
    height: height,
    backgroundColor: '#000000',
  },
  fullScreenImage: {
    width: width,
    height: height,
    resizeMode: 'cover',
  },
  fullScreenInfo: {
    position: 'absolute',
    bottom: 100,
    left: 12,
    right: 80,
    paddingHorizontal: 4,
  },
  fullScreenFoodName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
    textShadowColor: 'rgba(0, 0, 0, 0.9)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  fullScreenCaption: {
    fontSize: 14,
    color: '#FFFFFF',
    lineHeight: 18,
    marginBottom: 8,
    textShadowColor: 'rgba(0, 0, 0, 0.9)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  fullScreenMacros: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 6,
  },
  fullScreenMacroItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  fullScreenMacroText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    marginLeft: 3,
    textShadowColor: 'rgba(0, 0, 0, 0.9)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  fullScreenTimestamp: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 11,
    fontWeight: '500',
    textShadowColor: 'rgba(0, 0, 0, 0.9)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  fullScreenActions: {
    position: 'absolute',
    bottom: 100,
    right: 12,
    alignItems: 'center',
    gap: 24,
  },
  fullScreenActionButton: {
    alignItems: 'center',
    gap: 4,
  },
  fullScreenActionCount: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    textShadowColor: 'rgba(0, 0, 0, 0.9)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  fullScreenActionIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  fullScreenCloseButton: {
    position: 'absolute',
    top: 60,
    right: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    zIndex: 20,
  },
  // Thread style for full screen (no image)
  threadPostContainerFull: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  threadPostCardFull: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 600,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  threadFoodNameFull: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 16,
  },
  threadCaptionFull: {
    fontSize: 16,
    color: '#374151',
    lineHeight: 24,
    marginBottom: 16,
  },
  threadMacrosRowFull: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  threadMacroItemFull: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  threadMacroTextFull: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginLeft: 6,
  },
  threadActionsFull: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  threadActionButtonFull: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  threadActionButtonVerticalFull: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  threadActionTextFull: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  threadActionCountFull: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  fullScreenMenuButton: {
    position: 'absolute',
    top: 60,
    left: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    zIndex: 20,
  },
  fullScreenMenuButtonThread: {
    position: 'absolute',
    top: 60,
    left: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    zIndex: 20,
  },
  menuOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 8,
    minWidth: 200,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 5,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    gap: 12,
  },
  menuItemTextDelete: {
    fontSize: 16,
    fontWeight: '600',
    color: '#EF4444',
  },
  foodItemImageContainerCompact: {
    width: 80,
    height: 80,
    borderRadius: 8,
    overflow: 'hidden',
  },
  foodItemImageCompact: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  foodItemImagePlaceholderCompact: {
    width: '100%',
    height: '100%',
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
});
