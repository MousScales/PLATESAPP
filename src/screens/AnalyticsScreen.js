import React, { useState, useRef, useEffect } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  FlatList,
  TouchableOpacity, 
  Image,
  Dimensions,
  Animated,
  PanGestureHandler,
  State,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Modal,
  TextInput,
  Easing
} from 'react-native';
// Removed expo-blur due to platform compatibility
import { Ionicons } from '@expo/vector-icons';

// Macro icons
const proteinIcon = require('../../assets/protein.png');
const carbsIcon = require('../../assets/carbs.png');
const calIcon = require('../../assets/cal.png');
import { useFirebase } from '../context/FirebaseContext';
import { useSubscription } from '../context/SubscriptionContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import firebaseService from '../services/firebaseService';
import ReportModal from '../components/ReportModal';
import CommentsPopup from '../components/CommentsPopup';
import FoodDetailPopup from '../components/FoodDetailPopup';
import AnimatedButton from '../components/AnimatedButton';
import ProfilePicture from '../components/ProfilePicture';
import { useScreenAnimation } from '../utils/useScreenAnimation';

const { width, height } = Dimensions.get('window');

// Weight Graph Component
const WeightGraph = () => {
  const [selectedPoint, setSelectedPoint] = useState(null);
  const [currentData, setCurrentData] = useState([
    { day: 1, weight: 187.8 },
    { day: 2, weight: 187.2 },
    { day: 3, weight: 186.8 },
    { day: 4, weight: 186.5 },
    { day: 5, weight: 186.2 },
    { day: 6, weight: 186.1 },
    { day: 7, weight: 186.0 }
  ]);

  const minWeight = 181;
  const maxWeight = 188;
  const weightRange = maxWeight - minWeight;
  const graphHeight = 160;
  const graphWidth = width - 100;

  const getBarHeight = (weight) => {
    return ((weight - minWeight) / weightRange) * graphHeight;
  };

  const getBarColor = (weight) => {
    const progress = (weight - minWeight) / weightRange;
    if (progress < 0.3) return '#EF4444';
    if (progress < 0.7) return '#F59E0B';
    return '#10B981';
  };

  const handlePointPress = (point, index) => {
    setSelectedPoint(selectedPoint === index ? null : index);
  };

  const addNewDataPoint = () => {
    const newDay = currentData.length + 1;
    const newWeight = 185.5 + Math.random() * 2;
    const newPoint = { day: newDay, weight: parseFloat(newWeight.toFixed(1)) };
    setCurrentData(prev => [...prev, newPoint]);
  };

  const resetData = () => {
    setCurrentData([
      { day: 1, weight: 187.8 },
      { day: 2, weight: 187.2 },
      { day: 3, weight: 186.8 },
      { day: 4, weight: 186.5 },
      { day: 5, weight: 186.2 },
      { day: 6, weight: 186.1 },
      { day: 7, weight: 186.0 }
    ]);
    setSelectedPoint(null);
  };

  return (
    <View style={styles.graphContainer}>
      {/* Header */}
      <View style={styles.graphHeader}>
        <View style={styles.headerLeft}>
          <Text style={styles.graphTitle}>Weight Progress</Text>
          {selectedPoint !== null && (
            <Text style={styles.selectedInfo}>
              Day {currentData[selectedPoint].day}: {currentData[selectedPoint].weight} lbs
            </Text>
          )}
        </View>
        <View style={styles.headerControls}>
          <TouchableOpacity style={styles.controlBtn} onPress={addNewDataPoint}>
            <Ionicons name="add" size={16} color="#6B7280" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.controlBtn} onPress={resetData}>
            <Ionicons name="refresh" size={16} color="#6B7280" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Graph Area */}
      <View style={styles.graphMainArea}>
        {/* Y-Axis */}
        <View style={styles.yAxis}>
          {[181, 182, 183, 184, 185, 186, 187, 188].map((weight) => (
            <Text key={weight} style={styles.yAxisLabel}>
              {weight}
            </Text>
          ))}
        </View>

        {/* Chart Area */}
        <View style={styles.chartArea}>
          {/* Background */}
          <View style={styles.chartBackground} />
          
          {/* Grid Lines */}
          {[181, 182, 183, 184, 185, 186, 187, 188].map((weight) => (
            <View
              key={`grid-${weight}`}
              style={[
                styles.gridLine,
                { top: ((weight - minWeight) / weightRange) * graphHeight }
              ]}
            />
          ))}

          {/* Line Chart */}
          <View style={styles.lineChart}>
            {/* Line Path */}
            <View style={styles.linePath}>
              {currentData.map((point, index) => {
                if (index === 0) return null;
                const prevPoint = currentData[index - 1];
                const chartWidth = width - 180; // Account for Y-axis, margins, and padding
                const x1 = ((index - 1) / Math.max(currentData.length - 1, 1)) * chartWidth;
                const y1 = graphHeight - getBarHeight(prevPoint.weight) + 8;
                const x2 = (index / Math.max(currentData.length - 1, 1)) * chartWidth;
                const y2 = graphHeight - getBarHeight(point.weight) + 8;
                
                const length = Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
                const angle = Math.atan2(y2 - y1, x2 - x1) * (180 / Math.PI);
                
                return (
                  <View
                    key={`line-${index}`}
                    style={[
                      styles.lineSegment,
                      {
                        left: x1,
                        top: y1,
                        width: length,
                        transform: [{ rotate: `${angle}deg` }],
                      }
                    ]}
                  />
                );
              })}
            </View>

            {/* Data Points */}
            {currentData.map((point, index) => {
              const pointColor = getBarColor(point.weight);
              const isSelected = selectedPoint === index;
              const chartWidth = width - 180; // Account for Y-axis, margins, and padding
              const pointLeft = (index / Math.max(currentData.length - 1, 1)) * chartWidth;
              const pointTop = graphHeight - getBarHeight(point.weight) + 8;
              
              return (
                <TouchableOpacity
                  key={`point-${point.day}`}
                  style={[
                    styles.dataPoint,
                    {
                      left: pointLeft - 8,
                      top: pointTop - 8,
                    }
                  ]}
                  onPress={() => handlePointPress(point, index)}
                  activeOpacity={0.7}
                >
                  <View
                    style={[
                      styles.pointCircle,
                      {
                        backgroundColor: pointColor,
                        transform: [{ scale: isSelected ? 1.4 : 1 }],
                      }
                    ]}
                  />
                  {isSelected && (
                    <View style={styles.pointInner} />
                  )}
                </TouchableOpacity>
              );
            })}

            {/* Value Labels */}
            {currentData.map((point, index) => {
              const isSelected = selectedPoint === index;
              const chartWidth = width - 180; // Account for Y-axis, margins, and padding
              const pointLeft = (index / Math.max(currentData.length - 1, 1)) * chartWidth;
              const pointTop = graphHeight - getBarHeight(point.weight) + 8;
              
              if (!isSelected) return null;
              
              return (
                <View
                  key={`label-${point.day}`}
                  style={[
                    styles.valueLabel,
                    {
                      left: pointLeft - 20,
                      top: pointTop - 40,
                    }
                  ]}
                >
                  <Text style={styles.valueText}>{point.weight} lbs</Text>
                </View>
              );
            })}
          </View>
        </View>
      </View>

      {/* X-Axis Labels */}
      <View style={styles.xAxis}>
        {currentData.map((point) => (
          <Text key={point.day} style={styles.xAxisLabel}>
            Day {point.day}
          </Text>
        ))}
      </View>

      {/* Legend */}
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#EF4444' }]} />
          <Text style={styles.legendText}>High</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#F59E0B' }]} />
          <Text style={styles.legendText}>Mid</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#10B981' }]} />
          <Text style={styles.legendText}>Low</Text>
        </View>
      </View>
    </View>
  );
};

export default function AnalyticsScreen({ navigation }) {
  const { user, isAuthenticated } = useFirebase();
  const { hasActiveSubscription } = useSubscription();
  const { fadeAnim, slideAnim } = useScreenAnimation();
  
  // Feed states
  const [foodPosts, setFoodPosts] = useState([]);
  const [loading, setLoading] = useState(true); // Start as true, will be set to false when cache loads or data loads
  const cacheLoadedRef = useRef(false);
  const [refreshing, setRefreshing] = useState(false);
  const [likedPosts, setLikedPosts] = useState(new Set());
  const [likesCount, setLikesCount] = useState({});
  const [reports, setReports] = useState({}); // Track reports per post
  const [activeTab, setActiveTab] = useState('discover'); // 'discover' or 'following'
  const [followingUsers, setFollowingUsers] = useState([]);
  
  // Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  
  // Food detail states
  const [selectedFood, setSelectedFood] = useState(null);
  const [showFoodDetail, setShowFoodDetail] = useState(false);
  
  // Comments states
  const [selectedPostForComments, setSelectedPostForComments] = useState(null);
  const [showComments, setShowComments] = useState(false);
  const [commentsCount, setCommentsCount] = useState({});

  // Load following users
  const loadFollowingUsers = async () => {
    try {
      if (!user?.uid) {
        console.log('No user authenticated, skipping following users load');
      setFollowingUsers([]);
        return;
      }
      
      // Load actual following users from Firebase
      const result = await firebaseService.userService.getFollowing(user.uid);
      
      if (result.success && result.data) {
        console.log('📱 Loaded following users from Firebase (food feed):', result.data.length);
        setFollowingUsers(result.data);
      } else {
        console.log('No following users found or error:', result.error);
        setFollowingUsers([]);
      }
    } catch (error) {
      console.error('Error loading following users:', error);
      setFollowingUsers([]);
    }
  };

  // Load all users for search
  const loadAllUsers = async () => {
    try {
      const result = await firebaseService.userService.getAllUsers();
      if (result.success && result.data) {
        setAllUsers(result.data);
        console.log('📱 Loaded users from Firebase:', result.data.length);
      } else {
        setAllUsers([]);
      }
    } catch (error) {
      console.error('Error loading all users:', error);
      setAllUsers([]);
    }
  };

  // Load cached food posts for instant display
  const loadCachedFoodPosts = async () => {
    try {
      const cacheKey = `@foodFeedCache_${activeTab}`;
      const cachedData = await AsyncStorage.getItem(cacheKey);
      if (cachedData) {
        const parsed = JSON.parse(cachedData);
        const cacheAge = Date.now() - (parsed.timestamp || 0);
        // Use cache if it's less than 5 minutes old
        if (cacheAge < 5 * 60 * 1000 && parsed.posts && parsed.posts.length > 0) {
          console.log('📦 Loading cached food feed:', parsed.posts.length, 'posts');
          // Set all cached data immediately
          setFoodPosts(parsed.posts || []);
          setLikesCount(parsed.likesCount || {});
          setCommentsCount(parsed.commentsCount || {});
          setLikedPosts(new Set(parsed.likedPosts || []));
          setLoading(false); // Don't show loading if we have cache
          return true; // Cache found and loaded
        }
      }
      // No cache or cache expired - only set loading if we don't have posts yet
      if (foodPosts.length === 0) {
        setLoading(true);
      }
      return false; // No cache found
    } catch (error) {
      console.error('Error loading cached food feed:', error);
      // Only set loading if we don't have posts yet
      if (foodPosts.length === 0) {
        setLoading(true);
      }
      return false;
    }
  };

  // Load food posts
  const loadFoodPosts = async (showLoading = true) => {
    try {
      // Only show loading if cache wasn't loaded and showLoading is true
      if (showLoading && !cacheLoadedRef.current) {
        setLoading(true);
      }
      
      // Load posts from Firebase
      const result = await firebaseService.foodService.getFoodPosts();
      let posts = [];
      
      if (result.success && result.data) {
        posts = result.data;
        console.log('📱 Loaded food posts from Firebase:', posts.length);
      } else {
        console.log('📱 No food posts found in Firebase');
        posts = [];
      }
      
      // Filter posts based on active tab
      let filteredPosts = [];
      
      if (activeTab === 'discover') {
        // Show all public posts
        filteredPosts = posts.filter(post => post.user?.isPublic === true);
      } else if (activeTab === 'following') {
        // Show only posts from users you follow
        const followingIds = followingUsers.map(user => user.id);
        console.log('📋 Following user IDs (food):', followingIds);
        console.log('📋 Total food posts before filter:', posts.length);
        
        filteredPosts = posts.filter(post => {
          const isPublic = post.user?.isPublic === true;
          const isFollowing = followingIds.includes(post.user?.id);
          if (isFollowing) {
            console.log('✅ Found food post from followed user:', post.user?.username);
          }
          return isPublic && isFollowing;
        });
        
        console.log('📋 Filtered food posts for following tab:', filteredPosts.length);
      }
      
      setFoodPosts(filteredPosts);
      
      // Initialize likes count for each post (ensure it's a number)
      const initialLikesCount = {};
      const initialCommentsCount = {};
      filteredPosts.forEach(post => {
        // Use Firestore document ID (post.id) and ensure likes is a number
        const postId = post.id;
        const likes = typeof post.likes === 'number' ? post.likes : 0;
        const comments = typeof post.comments === 'number' ? post.comments : 0;
        initialLikesCount[postId] = likes;
        initialCommentsCount[postId] = comments;
        console.log(`📊 Post ${postId} - likes: ${likes}, comments: ${comments}`);
      });
      setLikesCount(prev => ({ ...prev, ...initialLikesCount })); // Merge to preserve optimistic updates
      setCommentsCount(prev => ({ ...prev, ...initialCommentsCount })); // Merge to preserve optimistic updates
      console.log('📊 Total likes count initialized:', Object.keys(initialLikesCount).length);
      console.log('📊 Total comments count initialized:', Object.keys(initialCommentsCount).length);

      // Load user's liked posts from Firebase
      let currentLikedPosts = new Set();
      if (user?.uid) {
        const likesResult = await firebaseService.likesService.getUserLikedPosts(user.uid);
        if (likesResult.success) {
          currentLikedPosts = new Set(likesResult.data);
          setLikedPosts(currentLikedPosts);
        }
      }

      // Cache the loaded data
      try {
        const cacheKey = `@foodFeedCache_${activeTab}`;
        await AsyncStorage.setItem(cacheKey, JSON.stringify({
          posts: filteredPosts,
          likesCount: initialLikesCount,
          commentsCount: initialCommentsCount,
          likedPosts: Array.from(currentLikedPosts),
          timestamp: Date.now()
        }));
        console.log('💾 Cached food feed data');
      } catch (cacheError) {
        console.error('Error caching food feed:', cacheError);
      }
    } catch (error) {
      console.error('Error loading food posts:', error);
    } finally {
      if (showLoading) {
        setLoading(false);
      }
    }
  };

  // Get 5 random suggested users
  const getSuggestedUsers = () => {
    if (allUsers.length === 0) return [];
    // Shuffle array and get first 5
    const shuffled = [...allUsers].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, 5);
  };

  // Search functions
  const handleSearch = (query) => {
    setSearchQuery(query);
    // Don't close search screen when query is cleared - only clear results
    
    if (query.length > 0) {
      // Search for users matching the query
      const queryLower = query.toLowerCase().trim();
      const matchingUsers = allUsers.filter(user => {
        // Check if user has a username field
        if (!user.username) {
          return false;
        }
        // Normalize username and check if it includes the query
        const usernameLower = String(user.username).toLowerCase().trim();
        return usernameLower.includes(queryLower);
      });
      setSearchResults(matchingUsers);
    } else {
      // Show suggested users when query is empty
      setSearchResults(getSuggestedUsers());
    }
  };

  const clearSearch = () => {
    setSearchQuery('');
    setIsSearching(false);
    setSearchResults([]);
  };

  const handleUserPress = (user) => {
    // Check subscription before navigating to profile
    if (hasActiveSubscription !== true) {
      navigation.navigate('Subscription');
      return;
    }
    
    // Navigate to user profile
    console.log('📱 Navigating to user profile:', user);
    navigation.navigate('UserProfile', { 
      userProfile: {
        id: user.id,
        username: user.username || 'User',
        profilePicture: user.profilePicture || 'default',
        uploadedImage: user.uploadedImage || null,
        bio: user.bio || 'No bio yet',
        verified: user.verified || false,
        followers: Math.floor(Math.random() * 1000) + 100,
        following: Math.floor(Math.random() * 500) + 50,
        totalMeals: Math.floor(Math.random() * 200) + 10,
        totalCalories: Math.floor(Math.random() * 10000) + 1000
      }
    });
    clearSearch();
  };

  useEffect(() => {
    // Load cached data first, then fresh data
    const loadData = async () => {
      const hasCache = await loadCachedFoodPosts();
      // Only show loading if no cache was found
      if (!hasCache) {
        await loadFoodPosts();
      } else {
        // Load fresh data in background without showing loading
        loadFoodPosts(false);
      }
      loadFollowingUsers();
      loadAllUsers();
    };
    loadData();
  }, [user]);

  useEffect(() => {
    // Reset cache ref when switching tabs
    cacheLoadedRef.current = false;
    // Reload following users when switching to following tab
    if (activeTab === 'following') {
      loadFollowingUsers();
    }
    // Load cached data first, then fresh data
    const loadData = async () => {
      const hasCache = await loadCachedFoodPosts();
      // Always load fresh data in background when switching tabs
      loadFoodPosts(false);
    };
    loadData();
  }, [activeTab]);

  // Show suggested users when search opens
  useEffect(() => {
    if (isSearching && searchQuery.length === 0 && allUsers.length > 0) {
      setSearchResults(getSuggestedUsers());
    }
  }, [isSearching, allUsers]);

  // Check for post updates periodically
  useEffect(() => {
    const checkForUpdates = async () => {
      try {
        const lastUpdate = await AsyncStorage.getItem('@foodPostsUpdated');
        if (lastUpdate) {
          // Clear the flag and refresh
          await AsyncStorage.removeItem('@foodPostsUpdated');
          loadFoodPosts();
        }
      } catch (error) {
        console.error('Error checking for post updates:', error);
      }
    };

    // Check every 2 seconds when screen is focused
    const interval = setInterval(checkForUpdates, 2000);
    return () => clearInterval(interval);
  }, []);

  // Refresh data when screen comes into focus (e.g., returning from profile)
  useFocusEffect(
    React.useCallback(() => {
      // Load cached data first for instant display
      const loadData = async () => {
        await loadCachedFoodPosts();
        // Then refresh with fresh data in background
        loadFoodPosts(false);
      };
      loadData();
    }, [])
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadFoodPosts();
    setRefreshing(false);
  };

  const handleLike = async (postId) => {
    if (!user?.uid) {
      Alert.alert('Error', 'Please sign in to like posts');
      return;
    }

    console.log('❤️ Liking post with ID:', postId);
    const isCurrentlyLiked = likedPosts.has(postId);
    console.log('❤️ Currently liked:', isCurrentlyLiked);
    
    // Optimistic update
    setLikedPosts(prev => {
      const newLikedPosts = new Set(prev);
      if (isCurrentlyLiked) {
        newLikedPosts.delete(postId);
      } else {
        newLikedPosts.add(postId);
      }
      return newLikedPosts;
    });

    const currentCount = likesCount[postId] || 0;
    const newCount = isCurrentlyLiked ? Math.max(0, currentCount - 1) : currentCount + 1;
    
    setLikesCount(prev => ({
      ...prev,
      [postId]: newCount
    }));

    console.log(`❤️ Optimistic update: ${currentCount} -> ${newCount}`);

    // Update Firebase
    try {
      let result;
      if (isCurrentlyLiked) {
        result = await firebaseService.likesService.unlikePost(user.uid, postId, 'food');
      } else {
        result = await firebaseService.likesService.likePost(user.uid, postId, 'food');
      }
      
      if (result.success) {
        console.log('✅ Like updated successfully in Firebase');
        // Update like count from result if available
        if (result.newLikes !== undefined) {
          setLikesCount(prev => ({
            ...prev,
            [postId]: result.newLikes
          }));
          console.log(`✅ Updated like count from result: ${result.newLikes}`);
        } else {
          // If no newLikes in result, keep the optimistic update
          console.log(`✅ Keeping optimistic like count: ${newCount}`);
        }
      } else {
        console.error('❌ Failed to update like:', result.error);
        throw new Error(result.error);
      }
    } catch (error) {
      console.error('❌ Error updating like:', error);
      // Revert optimistic update on error
      setLikedPosts(prev => {
        const newLikedPosts = new Set(prev);
        if (isCurrentlyLiked) {
          newLikedPosts.add(postId);
        } else {
          newLikedPosts.delete(postId);
        }
        return newLikedPosts;
      });
      setLikesCount(prev => ({
        ...prev,
        [postId]: currentCount
      }));
      Alert.alert('Error', 'Failed to update like. Please try again.');
    }
  };

  const handleReport = (postId, reason) => {
    // Check if user already reported this post
    const reportKey = `${user?.uid || 'anonymous'}_${postId}`;
    if (reports[reportKey]) {
      Alert.alert('Already Reported', 'You have already reported this post.');
      return;
    }

    // Add report
    const newReport = {
      postId,
      reason,
      reporterId: user?.uid || 'anonymous',
      timestamp: new Date().toISOString()
    };

    setReports(prev => ({
      ...prev,
      [reportKey]: newReport
    }));

    // Count total reports for this post
    const postReports = Object.values(reports).filter(r => r.postId === postId);
    const totalReports = postReports.length + 1; // +1 for the new report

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
            setFoodPosts(prev => prev.filter(post => post.id !== postId));
            Alert.alert(
              'Post Removed', 
              'This post has been removed due to multiple reports.'
            );
          } else {
            console.error('❌ Failed to delete post from Firebase:', result.error);
            // Still remove from local state
            setFoodPosts(prev => prev.filter(post => post.id !== postId));
            Alert.alert(
              'Post Removed', 
              'This post has been removed due to multiple reports.'
            );
          }
        })
        .catch(error => {
          console.error('❌ Error deleting post from Firebase:', error);
          // Still remove from local state
          setFoodPosts(prev => prev.filter(post => post.id !== postId));
          Alert.alert(
            'Post Removed', 
            'This post has been removed due to multiple reports.'
          );
        });
    }
  };

  const handleCommentsPress = (post) => {
    setSelectedPostForComments(post);
    setShowComments(true);
  };

  const handleCommentAdded = (postId) => {
    // Update comment count when a new comment is added
    setCommentsCount(prev => ({
      ...prev,
      [postId]: (prev[postId] || 0) + 1
    }));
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

  // Render search result item
  // Handle follow toggle from search results
  const handleFollowFromSearch = async (targetUser, e) => {
    e?.stopPropagation?.(); // Prevent navigation when clicking follow button
    
    if (!user?.uid) {
      Alert.alert('Error', 'Please sign in to follow users');
      return;
    }

    if (targetUser.id === user.uid) {
      return; // Can't follow yourself
    }

    const isCurrentlyFollowing = followingUsers.some(u => u.id === targetUser.id);
    const newFollowingState = !isCurrentlyFollowing;

    // Optimistic update
    if (newFollowingState) {
      setFollowingUsers(prev => [...prev, targetUser]);
    } else {
      setFollowingUsers(prev => prev.filter(u => u.id !== targetUser.id));
    }

    try {
      if (newFollowingState) {
        const result = await firebaseService.userService.followUser(user.uid, targetUser.id);
        if (!result.success) {
          throw new Error(result.error || 'Failed to follow user');
        }
      } else {
        const result = await firebaseService.userService.unfollowUser(user.uid, targetUser.id);
        if (!result.success) {
          throw new Error(result.error || 'Failed to unfollow user');
        }
      }
    } catch (error) {
      console.error('Error toggling follow:', error);
      // Revert optimistic update
      if (newFollowingState) {
        setFollowingUsers(prev => prev.filter(u => u.id !== targetUser.id));
      } else {
        setFollowingUsers(prev => [...prev, targetUser]);
      }
      Alert.alert('Error', 'Failed to update follow status');
    }
  };

  const renderSearchResult = (user) => {
    const isFollowing = followingUsers.some(u => u.id === user.id);
    const isCurrentUser = user?.id === user?.uid;

    return (
      <TouchableOpacity 
        key={user.id} 
        style={styles.searchResultItem}
        onPress={() => handleUserPress(user)}
      >
        <View style={styles.searchProfilePicture}>
          <ProfilePicture user={user} size="sm" />
        </View>
        <View style={styles.searchUserInfo}>
          <View style={styles.searchUsernameRow}>
            <Text style={styles.searchUsername}>{user.username}</Text>
            {user.verified && (
              <Ionicons name="checkmark-circle" size={16} color="#6B7280" style={styles.verifiedIcon} />
            )}
          </View>
          {user.bio && (
            <Text style={styles.searchBio} numberOfLines={1}>{user.bio}</Text>
          )}
        </View>
        {!isCurrentUser && (
          <TouchableOpacity
            style={[styles.searchFollowButton, isFollowing && styles.searchFollowButtonActive]}
            onPress={(e) => handleFollowFromSearch(user, e)}
            activeOpacity={0.7}
          >
            <Text style={[styles.searchFollowButtonText, isFollowing && styles.searchFollowButtonTextActive]}>
              {isFollowing ? 'Following' : 'Follow'}
            </Text>
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <Animated.View 
      style={[
        styles.container,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }]
        }
      ]}
    >
      {isSearching ? (
        // Search View with white background
        <View style={styles.searchView}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Text style={styles.headerTitle}>Search</Text>
            </View>
            <TouchableOpacity onPress={clearSearch} style={styles.searchCloseButton}>
              <Ionicons name="close" size={24} color="#000000" />
            </TouchableOpacity>
          </View>

          {/* Search Bar */}
          <View style={styles.searchContainer}>
            <Ionicons name="search" size={20} color="#9CA3AF" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search users..."
              placeholderTextColor="#9CA3AF"
              value={searchQuery}
              onChangeText={handleSearch}
              returnKeyType="search"
              clearButtonMode="while-editing"
              autoFocus
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => handleSearch('')} style={styles.clearButton}>
                <Ionicons name="close-circle" size={20} color="#9CA3AF" />
              </TouchableOpacity>
            )}
          </View>

          {/* Search Results */}
          <ScrollView style={styles.searchScrollView}>
            {hasActiveSubscription === true && searchResults.length > 0 ? (
              <View style={styles.searchResultsContainer}>
                <Text style={styles.searchResultsTitle}>
                  {searchQuery.length > 0 ? 'Users' : 'Suggested'}
                </Text>
                {searchResults.map(renderSearchResult)}
              </View>
            ) : searchQuery.length > 0 ? (
              <View style={styles.emptySearchContainer}>
                <Ionicons name="search-outline" size={48} color="#6B7280" />
                <Text style={styles.emptyTitle}>No Users Found</Text>
                <Text style={styles.emptyText}>
                  No users found matching "{searchQuery}"
                </Text>
              </View>
            ) : hasActiveSubscription !== true ? (
              <View style={styles.emptySearchContainer}>
                <Ionicons name="lock-closed" size={48} color="#6B7280" />
                <Text style={styles.emptyTitle}>Subscription Required</Text>
                <Text style={styles.emptyText}>
                  Subscribe to search and view user profiles
                </Text>
              </View>
            ) : null}
          </ScrollView>
        </View>
      ) : loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#FF6B35" />
          <Text style={styles.loadingText}>Loading posts...</Text>
        </View>
      ) : foodPosts.length > 0 ? (
        <>
          {/* Full-screen vertical scrolling feed */}
          <FlatList
            data={foodPosts}
            renderItem={({ item, index }) => (
              <AnimatedPostWrapper index={index}>
                <TikTokPostCard 
                  post={item}
                  onLike={handleLike}
                  onReport={handleReport}
                  likedPosts={likedPosts}
                  likesCount={likesCount}
                  onFoodInfoPress={handleFoodInfoPress}
                  onUserPress={handleUserPress}
                  navigation={navigation}
                  onCommentsPress={handleCommentsPress}
                  commentsCount={commentsCount}
                />
              </AnimatedPostWrapper>
            )}
            keyExtractor={(item) => item.id}
            pagingEnabled
            showsVerticalScrollIndicator={false}
            snapToInterval={height}
            snapToAlignment="start"
            decelerationRate="fast"
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor="#FF6B35"
              />
            }
          />

          {/* Tab Navigation Overlay */}
          <View style={styles.topOverlayTabs}>
            <AnimatedButton 
              style={styles.overlayTabButton}
              onPress={() => setActiveTab('discover')}
            >
              <Text style={[styles.overlayTabButtonText, activeTab === 'discover' && styles.overlayTabButtonTextActive]}>
                Discover
              </Text>
              {activeTab === 'discover' && <View style={styles.tabUnderline} />}
            </AnimatedButton>
            <AnimatedButton 
              style={styles.overlayTabButton}
              onPress={() => setActiveTab('following')}
            >
              <Text style={[styles.overlayTabButtonText, activeTab === 'following' && styles.overlayTabButtonTextActive]}>
                Following
              </Text>
              {activeTab === 'following' && <View style={styles.tabUnderline} />}
            </AnimatedButton>
          </View>

          {/* Search Button Overlay */}
          <AnimatedButton 
            style={styles.searchButtonOverlay}
            onPress={() => setIsSearching(true)}
          >
            <Ionicons name="search" size={24} color="#FFFFFF" />
          </AnimatedButton>
        </>
      ) : (
        <>
          {/* Empty State - White Theme */}
          <View style={styles.emptyFullContainer}>
            <View style={styles.emptyStateCard}>
              <Text style={styles.emptyStateTitle}>
                {activeTab === 'following' ? 'No Posts Yet' : 'No Posts Available'}
              </Text>
              
              <Text style={styles.emptyStateSubtitle}>
                {activeTab === 'following' 
                  ? 'Follow some users to see their delicious food posts here!'
                  : 'Be the first to share your meals with the community'
                }
              </Text>
            </View>
          </View>

          {/* Tab Navigation Overlay for Empty State */}
          <View style={styles.topOverlayTabs}>
            <TouchableOpacity 
              style={styles.overlayTabButton}
              onPress={() => setActiveTab('discover')}
            >
              <Text style={[styles.overlayTabButtonText, activeTab === 'discover' && styles.overlayTabButtonTextActive]}>
                Discover
              </Text>
              {activeTab === 'discover' && <View style={styles.tabUnderline} />}
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.overlayTabButton}
              onPress={() => setActiveTab('following')}
            >
              <Text style={[styles.overlayTabButtonText, activeTab === 'following' && styles.overlayTabButtonTextActive]}>
                Following
              </Text>
              {activeTab === 'following' && <View style={styles.tabUnderline} />}
            </TouchableOpacity>
          </View>

          {/* Search Button Overlay for Empty State */}
          <TouchableOpacity 
            style={styles.searchButtonOverlay}
            onPress={() => setIsSearching(true)}
          >
            <Ionicons name="search" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </>
      )}
      
      {/* Food Detail Popup */}
      {showFoodDetail && selectedFood && (
        <FoodDetailPopup
          food={selectedFood}
          visible={showFoodDetail}
          onClose={() => setShowFoodDetail(false)}
        />
      )}
      
      {/* Comments Popup */}
      {selectedPostForComments && (
        <CommentsPopup
          visible={showComments}
          post={selectedPostForComments}
          postType="food"
          navigation={navigation}
          onCommentAdded={handleCommentAdded}
          onClose={() => {
            setShowComments(false);
            setSelectedPostForComments(null);
          }}
        />
      )}
    </Animated.View>
  );
}

// Animated Post Wrapper Component for stagger animations
const AnimatedPostWrapper = ({ children, index }) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 400,
        delay: index * 100,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        delay: index * 100,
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
    backgroundColor: '#000000',
  },
  // Search View (full screen with white background)
  searchView: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  searchScrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000000',
  },
  searchCloseButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Top Overlay (Tabs & Search Button)
  topOverlayTabs: {
    position: 'absolute',
    top: 60,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 40,
    paddingHorizontal: 16,
    paddingVertical: 16,
    zIndex: 10,
    pointerEvents: 'box-none',
  },
  overlayTabButton: {
    paddingVertical: 8,
    paddingBottom: 12,
    alignItems: 'center',
  },
  overlayTabButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.6)',
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  overlayTabButtonTextActive: {
    color: '#FFFFFF',
  },
  tabUnderline: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
  },
  searchButtonOverlay: {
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
    zIndex: 11,
  },
  // Search container styles
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F2F2F7',
    marginHorizontal: 16,
    marginVertical: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    color: '#000000',
    fontSize: 16,
    paddingVertical: 4,
  },
  clearButton: {
    marginLeft: 8,
  },
  searchResultsContainer: {
    padding: 16,
  },
  searchResultsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000000',
    marginBottom: 12,
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    marginBottom: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchFollowButton: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#FF6B35',
    marginRight: 8,
  },
  searchFollowButtonActive: {
    backgroundColor: '#E5E7EB',
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  searchFollowButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  searchFollowButtonTextActive: {
    color: '#374151',
  },
  searchProfilePicture: {
    marginRight: 12,
  },
  profilePicturePlaceholder: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F2F2F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchUserInfo: {
    flex: 1,
  },
  searchUsernameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchUsername: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
  },
  searchBio: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
  settingsButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  graphContainer: {
    flex: 1,
  },
  graphHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerLeft: {
    flex: 1,
  },
  graphTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
  },
  selectedInfo: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
    marginTop: 4,
  },
  headerControls: {
    flexDirection: 'row',
    gap: 8,
  },
  controlBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  graphMainArea: {
    flexDirection: 'row',
    height: 160,
    marginBottom: 15,
    overflow: 'hidden',
  },
  yAxis: {
    width: 35,
    height: 160,
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  yAxisLabel: {
    fontSize: 11,
    color: '#6B7280',
    textAlign: 'right',
    fontWeight: '500',
  },
  chartArea: {
    flex: 1,
    height: 160,
    position: 'relative',
    marginLeft: 15,
    paddingLeft: 10,
    paddingRight: 10,
    overflow: 'hidden',
  },
  chartBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#FAFBFC',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  gridLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: '#E2E8F0',
    opacity: 0.5,
  },
  lineChart: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  linePath: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  lineSegment: {
    position: 'absolute',
    height: 2,
    backgroundColor: '#8E8E93',
    borderRadius: 1,
    transformOrigin: 'left center',
  },
  dataPoint: {
    position: 'absolute',
    width: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pointCircle: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  pointInner: {
    position: 'absolute',
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
  },
  valueLabel: {
    position: 'absolute',
    top: -30,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    minWidth: 40,
    alignItems: 'center',
  },
  valueText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  xAxis: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 15,
  },
  xAxisLabel: {
    fontSize: 11,
    color: '#6B7280',
    textAlign: 'center',
    fontWeight: '500',
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6B7280',
  },
  analyticsGrid: {
    marginTop: 20,
  },
  analyticsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  analyticsRowCentered: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 16,
  },
  analyticsBox: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 20,
    padding: 20,
    marginHorizontal: 6,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  analyticsBoxCentered: {
    width: '50%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  analyticsIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  analyticsLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: 8,
    textAlign: 'center',
  },
  analyticsValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
    textAlign: 'center',
  },
  analyticsSubtext: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.5)',
    textAlign: 'center',
    fontWeight: '500',
  },
  timeframeIndicator: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#E5E7EB',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  timeframeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#6B7280',
  },
  // Feed styles
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: '#FFFFFF',
  },
  tabText: {
    fontSize: 16,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.6)',
  },
  activeTabText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  feedContainer: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  loadingText: {
    color: '#000000',
    fontSize: 16,
    marginTop: 12,
  },
  emptySearchContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyFullContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 40,
  },
  emptyStateCard: {
    backgroundColor: 'transparent',
    alignItems: 'center',
    width: '100%',
  },
  emptyStateTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#000000',
    marginBottom: 12,
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  emptyStateSubtitle: {
    fontSize: 16,
    color: '#000000',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 28,
  },
  emptyStateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF6B35',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 24,
    gap: 8,
    shadowColor: '#FF6B35',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  emptyStateButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  // TikTok Style Post Card
  doubleTapHeart: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginLeft: -40,
    marginTop: -40,
    width: 80,
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  tiktokPostCard: {
    width: width,
    height: height,
    backgroundColor: '#000000',
  },
  tiktokPostImage: {
    width: width,
    height: height,
    resizeMode: 'contain',
    backgroundColor: '#000000',
  },
  // Left Info Section (TikTok Style)
  tiktokLeftInfo: {
    position: 'absolute',
    bottom: 120,
    left: 12,
    right: 80,
    paddingHorizontal: 4,
  },
  tiktokUserSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  tiktokAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  tiktokAvatarImage: {
    width: '100%',
    height: '100%',
  },
  tiktokDefaultAvatar: {
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tiktokUsername: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.9)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  tiktokCaptionSection: {
    marginBottom: 8,
  },
  tiktokFoodName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
    textShadowColor: 'rgba(0, 0, 0, 0.9)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  tiktokCaption: {
    fontSize: 14,
    color: '#FFFFFF',
    lineHeight: 18,
    textShadowColor: 'rgba(0, 0, 0, 0.9)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
    marginBottom: 4,
  },
  tiktokViewMore: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    fontWeight: '600',
    marginBottom: 8,
    textShadowColor: 'rgba(0, 0, 0, 0.9)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  tiktokMacrosRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 6,
  },
  tiktokMacroItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tiktokMacroText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    marginLeft: 3,
    textShadowColor: 'rgba(0, 0, 0, 0.9)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  tiktokTimestamp: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 11,
    fontWeight: '500',
    textShadowColor: 'rgba(0, 0, 0, 0.9)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  // Right Actions (TikTok Style - Vertical Stack)
  tiktokRightActions: {
    position: 'absolute',
    bottom: 120,
    right: 12,
    alignItems: 'center',
    gap: 24,
  },
  tiktokActionButton: {
    alignItems: 'center',
    gap: 4,
  },
  tiktokActionCount: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    textShadowColor: 'rgba(0, 0, 0, 0.9)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  tiktokActionLabel: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
    textShadowColor: 'rgba(0, 0, 0, 0.9)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  tiktokActionIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  tiktokMoreButton: {
    position: 'absolute',
    top: 60,
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    zIndex: 15,
  },
  // Thread-style posts (no image)
  threadPostContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  threadPostCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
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
  threadPostHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  threadUserInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  threadAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  threadAvatarImage: {
    width: '100%',
    height: '100%',
  },
  threadDefaultAvatar: {
    width: '100%',
    height: '100%',
    backgroundColor: '#F2F2F7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  threadUserDetails: {
    flex: 1,
  },
  threadUsername: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 2,
  },
  threadTimestamp: {
    fontSize: 13,
    color: '#6B7280',
  },
  threadMoreButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#F2F2F7',
  },
  threadContent: {
    marginBottom: 16,
  },
  threadFoodName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 12,
    lineHeight: 28,
  },
  threadCaption: {
    fontSize: 16,
    color: '#374151',
    lineHeight: 24,
    marginBottom: 16,
  },
  threadMacrosRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  threadMacroItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  threadMacroText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginLeft: 6,
  },
  threadActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  threadActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  threadActionButtonVertical: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  threadActionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  threadActionCount: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  // Post card styles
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
  postHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatarContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 12,
    overflow: 'hidden',
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  defaultAvatar: {
    width: '100%',
    height: '100%',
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
    color: '#000000',
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  foodInfoButton: {
    padding: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 8,
    marginLeft: 8,
  },
  foodInfoButtonText: {
    color: '#6B7280',
    fontSize: 12,
    fontWeight: '500',
  },
  timestamp: {
    color: '#6B7280',
    fontSize: 12,
    marginTop: 2,
  },
  moreButton: {
    padding: 4,
  },
  imageContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000000',
  },
  postImage: {
    width: width - 32,
    height: (width - 32) * 0.75,
    resizeMode: 'contain',
    backgroundColor: '#000000',
  },
  foodInfo: {
    paddingHorizontal: 16,
    paddingTop: 0,
    paddingBottom: 12,
  },
  foodName: {
    color: '#000000',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 6,
  },
  macrosRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  macroItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  macroText: {
    color: '#374151',
    fontSize: 12,
    marginLeft: 4,
    fontWeight: '500',
  },
  captionContainer: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  caption: {
    color: '#000000',
    fontSize: 14,
    lineHeight: 20,
  },
  captionUsername: {
    fontWeight: '600',
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  leftActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    padding: 8,
    marginRight: 4,
  },
  likesCountInline: {
    color: '#6B7280',
    fontSize: 14,
    fontWeight: '600',
  },
  timestamp: {
    color: '#6B7280',
    fontSize: 12,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  // Twitter Style Layout (no image)
  twitterPostCard: {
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
  twitterContent: {
    marginTop: 8,
  },
  twitterFoodInfo: {
    marginBottom: 12,
  },
  twitterFoodName: {
    color: '#000000',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  twitterMacrosRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  twitterMacroItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  twitterMacroText: {
    color: '#374151',
    fontSize: 12,
    marginLeft: 4,
    fontWeight: '500',
  },
  twitterCaptionContainer: {
    marginBottom: 12,
  },
  twitterCaption: {
    color: '#000000',
    fontSize: 15,
    lineHeight: 22,
  },
  twitterCaptionUsername: {
    fontWeight: '600',
  },
  twitterActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
  },
  twitterActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
  },
  twitterActionText: {
    color: '#6B7280',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 6,
  },
  leftActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  
  // Search styles
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginVertical: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    color: '#000000',
    fontSize: 16,
    paddingVertical: 4,
  },
  clearButton: {
    marginLeft: 8,
  },
  searchResultsContainer: {
    padding: 16,
  },
  searchResultsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000000',
    marginBottom: 12,
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    marginBottom: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  searchProfilePicture: {
    marginRight: 12,
  },
  profilePicturePlaceholder: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#2C2C2E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchUserInfo: {
    flex: 1,
  },
  searchUsernameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchUsername: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
  },
  searchBio: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
});

// TikTok Style Post Card Component
const TikTokPostCard = ({ post, onLike, onReport, likedPosts, likesCount, onFoodInfoPress, onUserPress, navigation, onCommentsPress, commentsCount }) => {
  const isLiked = likedPosts.has(post.id);
  // Prioritize likesCount state, then post.likes from Firebase, then 0
  const currentLikesCount = likesCount[post.id] !== undefined 
    ? likesCount[post.id] 
    : (typeof post.likes === 'number' ? post.likes : 0);
  const [showReportModal, setShowReportModal] = useState(false);
  const [selectedPostId, setSelectedPostId] = useState(null);
  const [isExpanded, setIsExpanded] = useState(false);
  
  // Animation values
  const heartScale = useRef(new Animated.Value(1)).current;
  const doubleTapHeartScale = useRef(new Animated.Value(0)).current;
  const doubleTapHeartOpacity = useRef(new Animated.Value(0)).current;
  const lastTap = useRef(null);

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

  // Use portrait orientation for images (9:16 aspect ratio)
  const imageSource = post.image ? { uri: post.image } : null;
  const hasImage = !!imageSource;
  const captionLength = post.caption ? post.caption.length : 0;
  const shouldShowViewMore = captionLength > 100;

  // If no image, show thread-style card
  if (!hasImage) {
    return (
      <View style={styles.tiktokPostCard}>
        {/* White background for text posts */}
        <View style={styles.threadPostContainer}>
          <View style={styles.threadPostCard}>
            {/* Header with user info */}
            <View style={styles.threadPostHeader}>
              <TouchableOpacity 
                style={styles.threadUserInfo}
                onPress={() => onUserPress(post.user || { 
                  id: post.userId, 
                  username: post.username || post.user?.username,
                  profilePicture: post.user?.profilePicture || 'default',
                  uploadedImage: post.user?.uploadedImage,
                  bio: post.user?.bio,
                  verified: post.user?.verified
                })}
              >
                <View style={styles.threadAvatar}>
                  {post.user?.uploadedImage && (post.user.uploadedImage.startsWith('http://') || post.user.uploadedImage.startsWith('https://')) ? (
                    <Image source={{ uri: post.user.uploadedImage }} style={styles.threadAvatarImage} />
                  ) : post.user?.profilePicture && post.user.profilePicture !== 'default' && (post.user.profilePicture.startsWith('http://') || post.user.profilePicture.startsWith('https://')) ? (
                    <Image source={{ uri: post.user.profilePicture }} style={styles.threadAvatarImage} />
                  ) : (
                    <View style={styles.threadDefaultAvatar}>
                      <Ionicons name="person" size={20} color="#6B7280" />
                    </View>
                  )}
                </View>
                <View style={styles.threadUserDetails}>
                  <Text style={styles.threadUsername}>
                    {post.user?.username || post.username || 'User'}
                  </Text>
                  <Text style={styles.threadTimestamp}>
                    {formatTimeAgo(post.createdAt || post.timestamp)}
                  </Text>
                </View>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.threadMoreButton}
                onPress={() => setShowReportModal(true)}
              >
                <Ionicons name="ellipsis-horizontal" size={20} color="#6B7280" />
              </TouchableOpacity>
            </View>

            {/* Food info */}
            <View style={styles.threadContent}>
              <Text style={styles.threadFoodName}>
                {post.food?.name || post.foodName}
              </Text>
              
              {post.caption && (
                <Text style={styles.threadCaption}>
                  {post.caption}
                </Text>
              )}

              {/* Macros */}
              <View style={styles.threadMacrosRow}>
                <View style={styles.threadMacroItem}>
                  <Image source={calIcon} style={{ width: 14, height: 14 }} resizeMode="contain" />
                  <Text style={styles.threadMacroText}>
                    {post.food?.calories || post.calories || 0} cal
                  </Text>
                </View>
                <View style={styles.threadMacroItem}>
                  <Image source={proteinIcon} style={{ width: 14, height: 14 }} resizeMode="contain" />
                  <Text style={styles.threadMacroText}>
                    {post.food?.protein || post.protein || 0}g
                  </Text>
                </View>
                <View style={styles.threadMacroItem}>
                  <Image source={carbsIcon} style={{ width: 14, height: 14 }} resizeMode="contain" />
                  <Text style={styles.threadMacroText}>
                    {post.food?.carbs || post.carbs || 0}g
                  </Text>
                </View>
                <View style={styles.threadMacroItem}>
                  <Ionicons name="water" size={14} color="#2196F3" />
                  <Text style={styles.threadMacroText}>
                    {post.food?.fat || post.fat || 0}g
                  </Text>
                </View>
              </View>
            </View>

            {/* Actions */}
            <View style={styles.threadActions}>
              {/* Like Button */}
              <AnimatedButton 
                style={styles.threadActionButtonVertical}
                onPress={() => onLike(post.id)}
              >
                <Ionicons 
                  name={isLiked ? "heart" : "heart-outline"} 
                  size={22} 
                  color={isLiked ? "#FF6B6B" : "#6B7280"} 
                />
                {currentLikesCount > 0 && (
                  <Text style={styles.threadActionCount}>
                    {currentLikesCount}
                  </Text>
                )}
              </AnimatedButton>

              {/* Comment Button */}
              <AnimatedButton 
                style={styles.threadActionButtonVertical}
                onPress={(e) => {
                  e.stopPropagation();
                  if (onCommentsPress) {
                    onCommentsPress(post);
                  }
                }}
              >
                <Ionicons name="chatbubble" size={22} color="#6B7280" />
                {(commentsCount[post.id] || post.comments || 0) > 0 && (
                  <Text style={styles.threadActionCount}>
                    {commentsCount[post.id] || post.comments || 0}
                  </Text>
                )}
              </AnimatedButton>

              {/* View/Info Button */}
              <AnimatedButton 
                style={styles.threadActionButtonVertical}
                onPress={(e) => {
                  e.stopPropagation();
                  onFoodInfoPress(post);
                }}
              >
                <Ionicons name="eye-outline" size={22} color="#6B7280" />
              </AnimatedButton>
            </View>
          </View>
        </View>

        {/* Report Modal */}
        <ReportModal
          visible={showReportModal}
          onClose={() => setShowReportModal(false)}
          onReport={(reason) => {
            onReport(post.id, reason);
            setShowReportModal(false);
          }}
          postId={post.id}
          showSimpleMode={false}
        />
      </View>
    );
  }

  // Handle double tap to like
  const handleDoubleTap = () => {
    const now = Date.now();
    const DOUBLE_PRESS_DELAY = 300;
    
    if (lastTap.current && (now - lastTap.current) < DOUBLE_PRESS_DELAY) {
      // Double tap detected
      if (!isLiked) {
        onLike(post.id);
        // Show double tap heart animation
        doubleTapHeartScale.setValue(0);
        doubleTapHeartOpacity.setValue(1);
        Animated.parallel([
          Animated.spring(doubleTapHeartScale, {
            toValue: 1.5,
            tension: 50,
            friction: 7,
            useNativeDriver: true,
          }),
          Animated.timing(doubleTapHeartOpacity, {
            toValue: 0,
            duration: 600,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
        ]).start(() => {
          doubleTapHeartScale.setValue(0);
          doubleTapHeartOpacity.setValue(0);
        });
      }
      lastTap.current = null;
    } else {
      lastTap.current = now;
    }
  };

  // Handle like button press with animation
  const handleLikePress = () => {
    onLike(post.id);
    
    // Animate heart button
    if (!isLiked) {
      // Scale animation when liking
      Animated.sequence([
        Animated.spring(heartScale, {
          toValue: 1.3,
          tension: 100,
          friction: 3,
          useNativeDriver: true,
        }),
        Animated.spring(heartScale, {
          toValue: 1,
          tension: 100,
          friction: 3,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      // Scale animation when unliking
      Animated.spring(heartScale, {
        toValue: 0.8,
        tension: 100,
        friction: 3,
        useNativeDriver: true,
      }).start(() => {
        Animated.spring(heartScale, {
          toValue: 1,
          tension: 100,
          friction: 3,
          useNativeDriver: true,
        }).start();
      });
    }
  };

  // Original TikTok-style layout for posts with images
  return (
    <TouchableOpacity 
      style={styles.tiktokPostCard}
      activeOpacity={1}
      onPress={handleDoubleTap}
    >
      {/* Full Screen Image Background */}
      {imageSource ? (
        <Image source={imageSource} style={styles.tiktokPostImage} />
      ) : (
        <View style={[styles.tiktokPostImage, { backgroundColor: '#1C1C1E' }]} />
      )}

      {/* Double Tap Heart Animation */}
      <Animated.View
        style={[
          styles.doubleTapHeart,
          {
            transform: [{ scale: doubleTapHeartScale }],
            opacity: doubleTapHeartOpacity,
          },
        ]}
        pointerEvents="none"
      >
        <Ionicons name="heart" size={80} color="#FF6B6B" />
      </Animated.View>

      {/* More Button (Top Left) */}
      <AnimatedButton 
        style={styles.tiktokMoreButton}
        onPress={() => setShowReportModal(true)}
      >
        <Ionicons name="ellipsis-horizontal" size={20} color="#FFFFFF" />
      </AnimatedButton>

      {/* Bottom Left Info Section (TikTok Style) */}
      <View style={styles.tiktokLeftInfo}>
        {/* User Section */}
        <TouchableOpacity 
          style={styles.tiktokUserSection}
          onPress={() => onUserPress(post.user || { 
            id: post.userId, 
            username: post.username || post.user?.username,
            profilePicture: post.user?.profilePicture || 'default',
            uploadedImage: post.user?.uploadedImage,
            bio: post.user?.bio,
            verified: post.user?.verified
          })}
        >
          <View style={styles.tiktokAvatar}>
            {post.user?.uploadedImage && (post.user.uploadedImage.startsWith('http://') || post.user.uploadedImage.startsWith('https://')) ? (
              <Image source={{ uri: post.user.uploadedImage }} style={styles.tiktokAvatarImage} />
            ) : post.user?.profilePicture && post.user.profilePicture !== 'default' && (post.user.profilePicture.startsWith('http://') || post.user.profilePicture.startsWith('https://')) ? (
              <Image source={{ uri: post.user.profilePicture }} style={styles.tiktokAvatarImage} />
            ) : (
              <View style={styles.tiktokDefaultAvatar}>
                <Ionicons name="person" size={20} color="#FFFFFF" />
              </View>
            )}
          </View>
          <Text style={styles.tiktokUsername}>
            {post.user?.username || post.username || 'User'}
          </Text>
        </TouchableOpacity>

        {/* Food Name & Caption */}
        <View style={styles.tiktokCaptionSection}>
          <Text style={styles.tiktokFoodName}>
            {post.food?.name || post.foodName}
          </Text>
          {post.caption && (
            <View>
              <Text 
                style={styles.tiktokCaption} 
                numberOfLines={isExpanded ? undefined : 2}
              >
                {post.caption}
              </Text>
              {shouldShowViewMore && (
                <TouchableOpacity onPress={() => setIsExpanded(!isExpanded)}>
                  <Text style={styles.tiktokViewMore}>
                    {isExpanded ? 'View Less' : 'View More'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>

        {/* Macros Row */}
        <View style={styles.tiktokMacrosRow}>
          <View style={styles.tiktokMacroItem}>
            <Image source={calIcon} style={{ width: 12, height: 12 }} resizeMode="contain" />
            <Text style={styles.tiktokMacroText}>
              {post.food?.calories || post.calories || 0}
            </Text>
          </View>
          <View style={styles.tiktokMacroItem}>
            <Image source={proteinIcon} style={{ width: 12, height: 12 }} resizeMode="contain" />
            <Text style={styles.tiktokMacroText}>
              {post.food?.protein || post.protein || 0}g
            </Text>
          </View>
          <View style={styles.tiktokMacroItem}>
            <Image source={carbsIcon} style={{ width: 12, height: 12 }} resizeMode="contain" />
            <Text style={styles.tiktokMacroText}>
              {post.food?.carbs || post.carbs || 0}g
            </Text>
          </View>
          <View style={styles.tiktokMacroItem}>
            <Ionicons name="water" size={12} color="#2196F3" />
            <Text style={styles.tiktokMacroText}>
              {post.food?.fat || post.fat || 0}g
            </Text>
          </View>
        </View>

        {/* Timestamp */}
        <Text style={styles.tiktokTimestamp}>
          {formatTimeAgo(post.createdAt || post.timestamp)}
        </Text>
      </View>

      {/* Right Side Actions (TikTok Style) */}
      <View style={styles.tiktokRightActions}>
        {/* Like Button - Moved Higher */}
        <TouchableOpacity 
          style={[styles.tiktokActionButton, styles.tiktokActionButtonTop]}
          onPress={handleLikePress}
        >
          <Animated.View style={{ transform: [{ scale: heartScale }] }}>
            <Ionicons 
              name="heart" 
              size={32} 
              color={isLiked ? "#FF6B6B" : "#FFFFFF"} 
            />
          </Animated.View>
          <Text style={styles.tiktokActionCount}>
            {currentLikesCount > 0 ? currentLikesCount : ''}
          </Text>
        </TouchableOpacity>

        {/* Comments Button */}
        <TouchableOpacity 
          style={styles.tiktokActionButton}
          onPress={(e) => {
            e.stopPropagation();
            if (onCommentsPress) {
              onCommentsPress(post);
            }
          }}
        >
          <Ionicons name="chatbubble" size={32} color="#FFFFFF" />
          {(commentsCount[post.id] || post.comments || 0) > 0 && (
            <Text style={styles.tiktokActionCount}>
              {commentsCount[post.id] || post.comments || 0}
            </Text>
          )}
        </TouchableOpacity>

        {/* Food Info Button - Moved Below Comments */}
        <TouchableOpacity 
          style={styles.tiktokActionButton}
          onPress={(e) => {
            e.stopPropagation();
            onFoodInfoPress(post);
          }}
        >
          <View style={styles.tiktokActionIconCircle}>
            <Ionicons name="restaurant" size={20} color="#FFFFFF" />
          </View>
          <Text style={styles.tiktokActionLabel}>Info</Text>
        </TouchableOpacity>
      </View>

      {/* Report Modal */}
      <ReportModal
        visible={showReportModal}
        onClose={() => setShowReportModal(false)}
        onReport={(reason) => {
          onReport(post.id, reason);
          setShowReportModal(false);
        }}
        postId={post.id}
        showSimpleMode={false}
      />
    </TouchableOpacity>
  );
};

// Food Post Card Component (OLD - keeping for reference if needed)
const FoodPostCard = ({ post, onLike, onReport, likedPosts, likesCount, onFoodInfoPress, onUserPress, navigation }) => {
  const isLiked = likedPosts.has(post.id);
  // Prioritize likesCount state, then post.likes from Firebase, then 0
  const currentLikesCount = likesCount[post.id] !== undefined 
    ? likesCount[post.id] 
    : (typeof post.likes === 'number' ? post.likes : 0);
  const [showReportModal, setShowReportModal] = useState(false);
  const [selectedPostId, setSelectedPostId] = useState(null);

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
    
    const diffInMinutes = Math.floor((now - postTime) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays}d ago`;
    const diffInWeeks = Math.floor(diffInDays / 7);
    if (diffInWeeks < 4) return `${diffInWeeks}w ago`;
    const diffInMonths = Math.floor(diffInDays / 30);
    return `${diffInMonths}mo ago`;
  };

  return (
    <View style={post.image ? styles.postCard : styles.twitterPostCard}>
      {/* Post Header */}
      <View style={styles.postHeader}>
        <TouchableOpacity 
          style={styles.userInfo}
          onPress={() => onUserPress(post.user || { 
            id: post.userId, 
            username: post.username || post.user?.username,
            profilePicture: post.user?.profilePicture || 'default',
            bio: post.user?.bio,
            verified: post.user?.verified
          })}
        >
          <View style={styles.avatarContainer}>
            {post.userAvatar ? (
              <Image source={{ uri: post.userAvatar }} style={styles.avatar} />
            ) : (
              <View style={styles.defaultAvatar}>
                <Ionicons name="person" size={20} color="#6B7280" />
              </View>
            )}
          </View>
          <View style={styles.userDetails}>
            <View style={styles.usernameRow}>
              <Text style={styles.username}>{post.user?.username || post.username || 'Unknown User'}</Text>
            </View>
          </View>
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.moreButton}
          onPress={() => {
            setSelectedPostId(post.id);
            setShowReportModal(true);
          }}
        >
          <Ionicons name="ellipsis-horizontal" size={20} color="#6B7280" />
        </TouchableOpacity>
      </View>

      {post.image ? (
        // Gym Feed Style Layout (with image)
        <>
          {/* Food Image */}
          {post.image && (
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
                onPress={(e) => {
                  e.stopPropagation();
                  onFoodInfoPress(post);
                }}
              >
                <Text style={styles.foodInfoButtonText}>Food Info</Text>
              </TouchableOpacity>
              <Text style={styles.timestamp}>{formatTimeAgo(post.createdAt || post.timestamp)}</Text>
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

          {/* Twitter Style Actions */}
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
                <Text style={styles.twitterActionText}>
                  {currentLikesCount} {currentLikesCount === 1 ? 'like' : 'likes'}
                </Text>
              </TouchableOpacity>
            </View>
            <View style={styles.rightActions}>
              <TouchableOpacity 
                style={styles.foodInfoButton}
                onPress={(e) => {
                  e.stopPropagation();
                  onFoodInfoPress(post);
                }}
              >
                <Text style={styles.foodInfoButtonText}>Food Info</Text>
              </TouchableOpacity>
              <Text style={styles.timestamp}>{formatTimeAgo(post.createdAt || post.timestamp)}</Text>
            </View>
          </View>
        </>
      )}

      {/* Report Modal */}
      <ReportModal
        visible={showReportModal}
        onClose={() => {
          setShowReportModal(false);
          setSelectedPostId(null);
        }}
        onReport={onReport}
        postId={selectedPostId}
        showSimpleMode={false}
      />
    </View>
  );
};