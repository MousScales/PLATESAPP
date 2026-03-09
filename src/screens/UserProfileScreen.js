import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  Alert, 
  ActivityIndicator, 
  RefreshControl,
  Image,
  Dimensions,
  FlatList,
  Modal
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useFirebase } from '../context/FirebaseContext';
import { useSubscription } from '../context/SubscriptionContext';

// Macro icons
const proteinIcon = require('../../assets/protein.png');
const carbsIcon = require('../../assets/carbs.png');
const calIcon = require('../../assets/cal.png');
import firebaseService from '../services/firebaseService';
import { userDataService } from '../services/userDataService';
import FoodDetailPopup from '../components/FoodDetailPopup';
import ReportModal from '../components/ReportModal';

const { width, height } = Dimensions.get('window');

// Import plate images
const dinImage = require('../../assets/din-removebg-preview.png');
const gymImage = require('../../assets/gymplate.png');

export default function UserProfileScreen({ navigation, route }) {
  const { user: currentUser } = useFirebase();
  const { hasActiveSubscription } = useSubscription();
  const { userProfile: initialUserProfile, userId } = route.params || {};
  
  // Handle both userProfile object and userId string
  const [userProfile, setUserProfile] = useState(
    initialUserProfile || (userId ? { id: userId } : null)
  );
  
  // Check if this is the current user's own profile
  const isOwnProfile = currentUser && userProfile && currentUser.uid === userProfile.id;
  
  // Redirect to subscription screen if not subscribed (unless viewing own profile)
  useEffect(() => {
    if (!isOwnProfile && hasActiveSubscription === false) {
      navigation.replace('Subscription');
    }
  }, [hasActiveSubscription, isOwnProfile, navigation]);
  
  // Don't render if not subscribed (unless viewing own profile)
  if (!isOwnProfile && hasActiveSubscription === false) {
    return null;
  }
  const [activeSide, setActiveSide] = useState('gym'); // 'gym', 'food'
  const [activeTab, setActiveTab] = useState('posts'); // 'posts', 'statistics'
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [isFollowingMe, setIsFollowingMe] = useState(false); // Track if profile user is following current user
  const [showStatistics, setShowStatistics] = useState(false);
  
  // Posts data
  const [gymPosts, setGymPosts] = useState([]);
  const [foodPosts, setFoodPosts] = useState([]);
  
  // Actual user data (workouts and logged foods)
  const [workouts, setWorkouts] = useState([]);
  const [loggedFoods, setLoggedFoods] = useState([]);
  
  // Full screen modal
  const [selectedPostIndex, setSelectedPostIndex] = useState(null);
  const [showFullScreenPost, setShowFullScreenPost] = useState(false);
  
  // Food detail states
  const [selectedFood, setSelectedFood] = useState(null);
  const [showFoodDetail, setShowFoodDetail] = useState(false);
  
  // Report states
  const [showReportModal, setShowReportModal] = useState(false);
  const [selectedPostId, setSelectedPostId] = useState(null);
  
  // Like states
  const [likedPosts, setLikedPosts] = useState(new Set());
  const [likesCount, setLikesCount] = useState({});
  
  // Statistics
  const [userStats, setUserStats] = useState({
    followers: 0,
    following: 0,
    // Gym stats
    totalWorkouts: 0,
    totalWorkoutTime: 0,
    totalExercises: 0,
    // Food stats
    totalMeals: 0,
    totalCalories: 0,
    avgProtein: 0,
    avgCarbs: 0,
    avgFat: 0
  });

  useEffect(() => {
    loadUserData();
  }, []);

  useEffect(() => {
    if (userProfile) {
      calculateUserStats();
    }
  }, [gymPosts, foodPosts, workouts, loggedFoods]);

  // Refresh follow status when screen comes into focus (e.g., after following from another screen)
  useFocusEffect(
    React.useCallback(() => {
      // Only refresh follow status if we have both current user and profile user
      if (currentUser?.uid && userProfile?.id && currentUser.uid !== userProfile.id) {
        const targetUserId = userProfile.id || userProfile.uid || userId || route.params?.userId;
        if (targetUserId) {
          // Refresh follow status
          const refreshFollowStatus = async () => {
            try {
              const followResult = await firebaseService.userService.isFollowing(currentUser.uid, targetUserId);
              if (followResult.success) {
                setIsFollowing(followResult.isFollowing);
              }
              
              // Check if profile user is following current user (reverse direction)
              const followingMeResult = await firebaseService.userService.isFollowing(targetUserId, currentUser.uid);
              if (followingMeResult.success) {
                setIsFollowingMe(followingMeResult.isFollowing);
              }
            } catch (error) {
              console.error('Error refreshing follow status:', error);
            }
          };
          refreshFollowStatus();
        }
      }
    }, [currentUser?.uid, userProfile?.id, userId, route.params?.userId])
  );

  const loadUserData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        loadUserProfile(),
        loadGymPosts(),
        loadFoodPosts(),
        loadWorkouts(),
        loadLoggedFoods()
      ]);
    } catch (error) {
      console.error('Error loading user data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadUserData();
    setRefreshing(false);
  };

  const loadUserProfile = async () => {
    try {
      // Get userId from either userProfile object or direct userId param
      const targetUserId = userProfile?.id || userProfile?.uid || userId || route.params?.userId;
      
      if (!targetUserId) {
        console.error('No userId available to load profile');
        setLoading(false);
        return;
      }
      
      const userData = await userDataService.getUserData(targetUserId);
      
      if (userData && Object.keys(userData).length > 0) {
        console.log('📱 Loaded user profile data from Firebase:', {
          username: userData.username,
          followers: userData.followers,
          following: userData.following,
          hasUploadedImage: !!userData.uploadedImage
        });
        
        setUserProfile(prev => ({
          ...prev,
          ...userData,
          // Ensure these fields are set
          followers: userData.followers || 0,
          following: userData.following || 0,
          bio: userData.bio || '',
          uploadedImage: userData.uploadedImage || null,
          profilePicture: userData.profilePicture || 'default'
        }));

        // Update userStats with followers and following
        setUserStats(prev => ({
          ...prev,
          followers: userData.followers || 0,
          following: userData.following || 0
        }));

        // Check if current user is following this user
        if (currentUser?.uid && currentUser.uid !== targetUserId) {
          const followResult = await firebaseService.userService.isFollowing(currentUser.uid, targetUserId);
          if (followResult.success) {
            setIsFollowing(followResult.isFollowing);
          }
          
          // Check if profile user is following current user (reverse direction)
          const followingMeResult = await firebaseService.userService.isFollowing(targetUserId, currentUser.uid);
          if (followingMeResult.success) {
            setIsFollowingMe(followingMeResult.isFollowing);
          }
        }
      } else {
        console.log('📱 No additional user data found, using initial profile');
      }
    } catch (error) {
      console.error('Error loading user profile:', error);
    }
  };

  const loadGymPosts = async () => {
    try {
      const targetUserId = userProfile?.id || userProfile?.uid || userId || route.params?.userId;
      if (!targetUserId) return;
      const result = await firebaseService.workoutService.getUserWorkoutPosts(targetUserId);
      
      if (result.success && result.data) {
        setGymPosts(result.data);
        console.log('📱 Loaded gym posts:', result.data.length);
        
        // Initialize likes count
        const initialLikesCount = {};
        result.data.forEach(post => {
          initialLikesCount[post.id] = post.likes || 0;
        });
        setLikesCount(prev => ({ ...prev, ...initialLikesCount }));

        // Load user's liked posts from Firebase
        if (currentUser?.uid) {
          const likesResult = await firebaseService.likesService.getUserLikedPosts(currentUser.uid);
          if (likesResult.success) {
            const likedSet = new Set(likesResult.data);
            setLikedPosts(likedSet);
          }
        }
      } else {
        setGymPosts([]);
      }
    } catch (error) {
      console.error('Error loading gym posts:', error);
      setGymPosts([]);
    }
  };

  const loadFoodPosts = async () => {
    try {
      const targetUserId = userProfile?.id || userProfile?.uid || userId || route.params?.userId;
      if (!targetUserId) return;
      const result = await firebaseService.foodService.getUserFoodPosts(targetUserId);
      
      if (result.success && result.data) {
        setFoodPosts(result.data);
        console.log('📱 Loaded food posts:', result.data.length);
        
        // Initialize likes count
        const initialLikesCount = {};
        result.data.forEach(post => {
          initialLikesCount[post.id] = post.likes || 0;
        });
        setLikesCount(prev => ({ ...prev, ...initialLikesCount }));

        // Load user's liked posts from Firebase
        if (currentUser?.uid) {
          const likesResult = await firebaseService.likesService.getUserLikedPosts(currentUser.uid);
          if (likesResult.success) {
            const likedSet = new Set(likesResult.data);
            setLikedPosts(likedSet);
          }
        }
      } else {
        setFoodPosts([]);
      }
    } catch (error) {
      console.error('Error loading food posts:', error);
      setFoodPosts([]);
    }
  };

  // Load all workouts for the user (not just posts)
  const loadWorkouts = async () => {
    try {
      const targetUserId = userProfile?.id || userProfile?.uid || userId || route.params?.userId;
      if (!targetUserId) return;
      
      const result = await firebaseService.workoutService.getUserWorkouts(targetUserId, 1000); // Get all workouts
      
      if (result.success && result.data) {
        setWorkouts(result.data);
        console.log('📱 Loaded workouts:', result.data.length);
      } else {
        setWorkouts([]);
      }
    } catch (error) {
      console.error('Error loading workouts:', error);
      setWorkouts([]);
    }
  };

  // Load all logged foods for the user (for macro statistics)
  const loadLoggedFoods = async () => {
    try {
      const targetUserId = userProfile?.id || userProfile?.uid || userId || route.params?.userId;
      if (!targetUserId) return;
      
      // Get all logged foods (pass null for date to get all)
      const result = await firebaseService.foodService.getUserLoggedFoods(targetUserId, null);
      
      if (result.success && result.data) {
        setLoggedFoods(result.data);
        console.log('📱 Loaded logged foods:', result.data.length);
      } else {
        setLoggedFoods([]);
      }
    } catch (error) {
      console.error('Error loading logged foods:', error);
      setLoggedFoods([]);
    }
  };

  const calculateUserStats = () => {
    // Calculate gym statistics
    // Total workouts = actual number of workouts (not posts)
    let totalWorkouts = workouts.length;
    let totalWorkoutTime = 0;
    let totalExercises = 0;

    // Calculate workout time and exercises from actual workouts data
    workouts.forEach(workout => {
      totalWorkoutTime += workout.duration || 0; // duration is in minutes
      totalExercises += workout.exercises?.length || 0;
    });

    // Calculate food statistics
    // Total meals = actual number of logged foods (not posts)
    let totalMeals = loggedFoods.length;
    
    // Calculate macro totals from actual logged foods data (for accurate totals)
    let totalCalories = 0;
    let totalProtein = 0;
    let totalCarbs = 0;
    let totalFat = 0;

    loggedFoods.forEach(food => {
      totalCalories += food.calories || 0;
      totalProtein += food.protein || 0;
      totalCarbs += food.carbs || 0;
      totalFat += food.fat || 0;
    });

    // Average macros based on logged foods count (for accurate averages)
    const loggedFoodsCount = loggedFoods.length;
    const avgProtein = loggedFoodsCount > 0 ? Math.round(totalProtein / loggedFoodsCount) : 0;
    const avgCarbs = loggedFoodsCount > 0 ? Math.round(totalCarbs / loggedFoodsCount) : 0;
    const avgFat = loggedFoodsCount > 0 ? Math.round(totalFat / loggedFoodsCount) : 0;

    console.log('📊 Calculated user statistics:', {
      username: userProfile?.username,
      followers: userProfile?.followers || 0,
      following: userProfile?.following || 0,
      gym: {
        totalWorkouts, // Based on actual workouts count
        totalWorkoutTime: formatTime(totalWorkoutTime),
        totalExercises,
        gymPostsCount: gymPosts.length,
        workoutsLoaded: workouts.length
      },
      food: {
        totalMeals, // Based on actual logged foods count
        totalCalories,
        avgProtein,
        avgCarbs,
        avgFat,
        foodPostsCount: foodPosts.length,
        loggedFoodsLoaded: loggedFoods.length
      }
    });

    setUserStats({
      followers: userProfile?.followers || 0,
      following: userProfile?.following || 0,
      totalWorkouts, // Based on actual workouts count
      totalWorkoutTime, // Store in minutes (not formatted string)
      totalExercises,
      totalMeals, // Based on actual logged foods count
      totalCalories,
      avgProtein,
      avgCarbs,
      avgFat
    });
  };

  const formatTime = (minutes) => {
    const totalMinutes = Math.floor(minutes);
    const secs = Math.floor((minutes % 1) * 60);
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    
    // If less than an hour, show minutes and seconds
    if (totalMinutes < 60) {
      return `${mins}m ${secs}s`;
    }
    // If an hour or more, show hours and minutes (no seconds)
    return `${hours}h ${mins}m`;
  };

  const handleFollowToggle = async () => {
    if (!currentUser?.uid || !userProfile?.id) {
      Alert.alert('Error', 'Unable to follow/unfollow');
      return;
    }

    const newFollowingState = !isFollowing;
    
    // Optimistic update
    setIsFollowing(newFollowingState);
    setUserStats(prev => ({
      ...prev,
      followers: newFollowingState ? prev.followers + 1 : Math.max(0, prev.followers - 1)
    }));

    try {
      if (newFollowingState) {
        const result = await firebaseService.userService.followUser(currentUser.uid, userProfile.id);
        if (!result.success) {
          throw new Error(result.error || 'Failed to follow user');
        }
      } else {
        const result = await firebaseService.userService.unfollowUser(currentUser.uid, userProfile.id);
        if (!result.success) {
          throw new Error(result.error || 'Failed to unfollow user');
        }
      }
      
      // Reload user profile to get updated counts
      await loadUserProfile();
    } catch (error) {
      console.error('Error toggling follow:', error);
      // Revert optimistic update
      setIsFollowing(!newFollowingState);
      setUserStats(prev => ({
        ...prev,
        followers: newFollowingState ? Math.max(0, prev.followers - 1) : prev.followers + 1
      }));
      Alert.alert('Error', error.message || 'Failed to update follow status');
    }
  };

  const handleFoodInfoPress = (post) => {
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

  const handlePostPress = (index) => {
    setSelectedPostIndex(index);
    setShowFullScreenPost(true);
  };

  const handleReport = async (postId, reason) => {
    console.log('Report submitted for post:', postId, 'Reason:', reason);
    
    // Determine which post array contains this post and get the post
    const gymPost = gymPosts.find(p => p.id === postId);
    const foodPost = foodPosts.find(p => p.id === postId);
    const post = gymPost || foodPost;
    
    if (post) {
      const newReportCount = (post.reports || 0) + 1;
      
      if (newReportCount >= 3) {
        // Delete from Firebase
        try {
          let result;
          if (gymPost) {
            result = await firebaseService.workoutService.deleteWorkoutPost(postId);
          } else {
            result = await firebaseService.foodService.deleteFoodPost(postId);
          }
          
          if (result.success) {
            console.log(`✅ ${gymPost ? 'Workout' : 'Food'} post deleted from Firebase due to 3 reports:`, postId);
            // Remove from local state
            if (gymPost) {
              setGymPosts(prev => prev.filter(p => p.id !== postId));
            } else {
              setFoodPosts(prev => prev.filter(p => p.id !== postId));
            }
            Alert.alert('Post Removed', 'This post has been removed due to multiple reports.');
          } else {
            console.error('❌ Failed to delete post from Firebase:', result.error);
            // Still remove from local state
            if (gymPost) {
              setGymPosts(prev => prev.filter(p => p.id !== postId));
            } else {
              setFoodPosts(prev => prev.filter(p => p.id !== postId));
            }
            Alert.alert('Post Removed', 'This post has been removed due to multiple reports.');
          }
        } catch (error) {
          console.error('❌ Error deleting post from Firebase:', error);
          // Still remove from local state
          if (gymPost) {
            setGymPosts(prev => prev.filter(p => p.id !== postId));
          } else {
            setFoodPosts(prev => prev.filter(p => p.id !== postId));
          }
          Alert.alert('Post Removed', 'This post has been removed due to multiple reports.');
        }
      } else {
        // Update report count
        if (gymPost) {
          setGymPosts(prev => prev.map(p => p.id === postId ? { ...p, reports: newReportCount } : p));
        } else {
          setFoodPosts(prev => prev.map(p => p.id === postId ? { ...p, reports: newReportCount } : p));
        }
        Alert.alert('Post Reported', `Thank you for your report. This post has ${newReportCount} report(s).`);
      }
    }
    
    setShowReportModal(false);
    setSelectedPostId(null);
  };

  const handleLike = async (postId) => {
    if (!currentUser?.uid) {
      Alert.alert('Error', 'Please sign in to like posts');
      return;
    }

    const isCurrentlyLiked = likedPosts.has(postId);
    const isGymPost = gymPosts.some(p => p.id === postId);
    const postType = isGymPost ? 'workout' : 'food';
    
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

    setLikesCount(prev => ({
      ...prev,
      [postId]: isCurrentlyLiked 
        ? Math.max(0, (prev[postId] || 0) - 1)
        : (prev[postId] || 0) + 1
    }));

    // Update Firebase
    try {
      if (isCurrentlyLiked) {
        await firebaseService.likesService.unlikePost(currentUser.uid, postId, postType);
      } else {
        await firebaseService.likesService.likePost(currentUser.uid, postId, postType);
      }
    } catch (error) {
      console.error('Error updating like:', error);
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
        [postId]: isCurrentlyLiked 
          ? (prev[postId] || 0) + 1
          : Math.max(0, (prev[postId] || 0) - 1)
      }));
    }
  };

  // Render 3x3 grid item
  const renderGridItem = ({ item, index }) => {
    const isGym = activeSide === 'gym';
    const hasImage = item.image;

    return (
      <TouchableOpacity 
        style={styles.gridItem}
        onPress={() => handlePostPress(index)}
      >
        {hasImage ? (
          <Image source={{ uri: item.image }} style={styles.gridImage} />
        ) : (
          <View style={[styles.gridTextPost, isGym ? styles.gridTextPostGym : styles.gridTextPostFood]}>
            <Ionicons 
              name={isGym ? "barbell" : "restaurant"} 
              size={24} 
              color={isGym ? "#FFFFFF" : "#FF6B35"} 
            />
            <Text style={[styles.gridTextPostTitle, isGym ? styles.gridTextPostTitleGym : styles.gridTextPostTitleFood]} numberOfLines={2}>
              {isGym ? item.workout?.name : item.food?.name || item.foodName}
            </Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  // Render full-screen post (TikTok style)
  const FullScreenPostCard = ({ post, index }) => {
    const isGym = activeSide === 'gym';
    const hasImage = post.image;
    const [isExpanded, setIsExpanded] = useState(false);
    const captionLength = post.caption ? post.caption.length : 0;
    const shouldShowViewMore = captionLength > 100;
    const isLiked = likedPosts.has(post.id);
    const currentLikesCount = likesCount[post.id] || post.likes || 0;

    if (!hasImage) {
      // Thread-style for text posts
      return (
        <View style={styles.fullScreenCard}>
          {/* Close Button (Top Right) */}
          <TouchableOpacity 
            style={styles.closeButton}
            onPress={() => setShowFullScreenPost(false)}
          >
            <Ionicons name="close" size={28} color={isGym ? "#FFFFFF" : "#000000"} />
          </TouchableOpacity>

          <View style={[styles.threadPostContainer, isGym ? styles.threadPostContainerGym : styles.threadPostContainerFood]}>
            <View style={[styles.threadPostCard, isGym ? styles.threadPostCardGym : styles.threadPostCardFood]}>
              {/* Header */}
              <View style={styles.threadPostHeader}>
                <TouchableOpacity style={styles.threadUserInfo}>
                  <View style={styles.threadAvatar}>
                    {post.user?.uploadedImage && (post.user.uploadedImage.startsWith('http://') || post.user.uploadedImage.startsWith('https://')) ? (
                      <Image source={{ uri: post.user.uploadedImage }} style={styles.threadAvatarImage} />
                    ) : (
                      <View style={[styles.threadDefaultAvatar, isGym ? styles.threadDefaultAvatarGym : styles.threadDefaultAvatarFood]}>
                        <Ionicons name="person" size={20} color={isGym ? "#FFFFFF" : "#6B7280"} />
                      </View>
                    )}
                  </View>
                  <View style={styles.threadUserDetails}>
                    <Text style={[styles.threadUsername, isGym ? styles.threadUsernameGym : styles.threadUsernameFood]}>
                      {post.user?.username || 'User'}
                    </Text>
                  </View>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.threadMoreButton}
                  onPress={() => {
                    setSelectedPostId(post.id);
                    setShowReportModal(true);
                  }}
                >
                  <Ionicons name="ellipsis-horizontal" size={20} color={isGym ? "#8E8E93" : "#6B7280"} />
                </TouchableOpacity>
              </View>

              {/* Content */}
              <View style={styles.threadContent}>
                <Text style={[styles.threadTitle, isGym ? styles.threadTitleGym : styles.threadTitleFood]}>
                  {isGym ? post.workout?.name : post.food?.name || post.foodName}
                </Text>
                
                {post.caption && (
                  <Text style={[styles.threadCaption, isGym ? styles.threadCaptionGym : styles.threadCaptionFood]}>
                    {post.caption}
                  </Text>
                )}

                {/* Stats */}
                {isGym ? (
                  <View style={styles.threadStatsRow}>
                    <View style={styles.threadStatItem}>
                      <Ionicons name="time" size={14} color={isGym ? "#8E8E93" : "#8E8E93"} />
                      <Text style={[styles.threadStatText, isGym ? styles.threadStatTextGym : styles.threadStatTextFood]}>
                        {formatTime(post.workout?.duration || 0)}
                      </Text>
                    </View>
                    <View style={styles.threadStatItem}>
                      <Ionicons name="barbell" size={14} color={isGym ? "#8E8E93" : "#8E8E93"} />
                      <Text style={[styles.threadStatText, isGym ? styles.threadStatTextGym : styles.threadStatTextFood]}>
                        {post.workout?.exercises?.length || 0} exercises
                      </Text>
                    </View>
                  </View>
                ) : (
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
                )}
              </View>

              {/* Actions */}
              <View style={[styles.threadActions, isGym ? styles.threadActionsGym : styles.threadActionsFood]}>
                {/* Like Button */}
                <TouchableOpacity 
                  style={[styles.threadActionButtonVertical, isGym ? styles.threadActionButtonGym : styles.threadActionButtonFood]}
                  onPress={() => handleLike(post.id)}
                >
                  <Ionicons 
                    name={isLiked ? "heart" : "heart-outline"} 
                    size={22} 
                    color={isLiked ? "#FF6B6B" : (isGym ? "#8E8E93" : "#6B7280")} 
                  />
                  {currentLikesCount > 0 && (
                    <Text style={[styles.threadActionCount, isGym ? styles.threadActionTextGym : styles.threadActionTextFood]}>
                      {currentLikesCount}
                    </Text>
                  )}
                </TouchableOpacity>

                {/* Comment Button */}
                <TouchableOpacity 
                  style={[styles.threadActionButtonVertical, isGym ? styles.threadActionButtonGym : styles.threadActionButtonFood]}
                  onPress={() => {
                    // TODO: Add comments functionality if needed
                  }}
                >
                  <Ionicons name="chatbubble" size={22} color={isGym ? "#8E8E93" : "#6B7280"} />
                  {(post.comments || 0) > 0 && (
                    <Text style={[styles.threadActionCount, isGym ? styles.threadActionTextGym : styles.threadActionTextFood]}>
                      {post.comments || 0}
                    </Text>
                  )}
                </TouchableOpacity>

                {/* View Button */}
                {isGym ? (
                  <TouchableOpacity 
                    style={[styles.threadActionButtonVertical, isGym ? styles.threadActionButtonGym : styles.threadActionButtonFood]}
                    onPress={() => {
                      setShowFullScreenPost(false);
                      navigation.navigate('WorkoutRoutineView', { post });
                    }}
                  >
                    <Ionicons name="eye-outline" size={22} color="#8E8E93" />
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity 
                    style={[styles.threadActionButtonVertical, isGym ? styles.threadActionButtonGym : styles.threadActionButtonFood]}
                    onPress={() => handleFoodInfoPress(post)}
                  >
                    <Ionicons name="eye-outline" size={22} color="#6B7280" />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </View>
        </View>
      );
    }

    // TikTok-style for image posts
    return (
      <View style={styles.fullScreenCard}>
        <Image source={{ uri: post.image }} style={styles.fullScreenImage} />
        
        {/* Top close button */}
        <TouchableOpacity 
          style={styles.closeButton}
          onPress={() => setShowFullScreenPost(false)}
        >
          <Ionicons name="close" size={28} color="#FFFFFF" />
        </TouchableOpacity>

        {/* Bottom info */}
        <View style={styles.tiktokLeftInfo}>
          {/* User */}
          <TouchableOpacity style={styles.tiktokUserSection}>
            <View style={styles.tiktokAvatar}>
              {post.user?.uploadedImage && (post.user.uploadedImage.startsWith('http://') || post.user.uploadedImage.startsWith('https://')) ? (
                <Image source={{ uri: post.user.uploadedImage }} style={styles.tiktokAvatarImage} />
              ) : (
                <View style={styles.tiktokDefaultAvatar}>
                  <Ionicons name="person" size={20} color="#FFFFFF" />
                </View>
              )}
            </View>
            <Text style={styles.tiktokUsername}>
              {post.user?.username || 'User'}
            </Text>
          </TouchableOpacity>

          {/* Title */}
          <Text style={styles.tiktokTitle}>
            {isGym ? post.workout?.name : post.food?.name || post.foodName}
          </Text>

          {/* Caption */}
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

          {/* Stats */}
          {isGym ? (
            <View style={styles.tiktokStatsRow}>
              <View style={styles.tiktokStatItem}>
                <Ionicons name="time" size={16} color="rgba(255, 255, 255, 0.8)" />
                <Text style={styles.tiktokStatText}>
                  {formatTime(post.workout?.duration || 0)}
                </Text>
              </View>
              <View style={styles.tiktokStatItem}>
                <Ionicons name="barbell" size={16} color="rgba(255, 255, 255, 0.8)" />
                <Text style={styles.tiktokStatText}>
                  {post.workout?.exercises?.length || 0} exercises
                </Text>
              </View>
            </View>
          ) : (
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
          )}
        </View>

        {/* Right actions */}
        <View style={styles.tiktokRightActions}>
          {/* Like Button */}
          <TouchableOpacity 
            style={styles.tiktokActionButton}
            onPress={() => handleLike(post.id)}
          >
            <View style={styles.tiktokActionIconCircle}>
              <Ionicons 
                name={isLiked ? "heart" : "heart-outline"} 
                size={28} 
                color={isLiked ? "#FF6B6B" : "#FFFFFF"} 
              />
            </View>
            <Text style={styles.tiktokActionLabel}>
              {currentLikesCount > 0 ? currentLikesCount : ''}
            </Text>
          </TouchableOpacity>

          {/* View Workout or Food Info Button */}
          {isGym ? (
            <TouchableOpacity 
              style={styles.tiktokActionButton}
              onPress={() => {
                setShowFullScreenPost(false);
                navigation.navigate('WorkoutRoutineView', { post });
              }}
            >
              <View style={styles.tiktokActionIconCircle}>
                <Ionicons name="barbell" size={24} color="#FFFFFF" />
              </View>
              <Text style={styles.tiktokActionLabel}>View</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity 
              style={styles.tiktokActionButton}
              onPress={() => handleFoodInfoPress(post)}
            >
              <View style={styles.tiktokActionIconCircle}>
                <Ionicons name="restaurant" size={24} color="#FFFFFF" />
              </View>
              <Text style={styles.tiktokActionLabel}>Info</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  const currentPosts = activeSide === 'gym' ? gymPosts : foodPosts;
  const isGym = activeSide === 'gym';

  return (
    <View style={[styles.container, isGym ? styles.containerGym : styles.containerFood]}>
      {/* Header */}
      <View style={[styles.header, isGym ? styles.headerGym : styles.headerFood]}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color={isGym ? "#FFFFFF" : "#000000"} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, isGym ? styles.headerTitleGym : styles.headerTitleFood]}>
          {userProfile.username || 'Profile'}
        </Text>
        <TouchableOpacity 
          style={styles.modeToggleButton}
          onPress={() => setActiveSide(activeSide === 'gym' ? 'food' : 'gym')}
        >
          <Image 
            source={isGym ? gymImage : dinImage} 
            style={styles.modeToggleImage}
            resizeMode="contain"
          />
        </TouchableOpacity>
      </View>

      <ScrollView 
        style={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={isGym ? "#FFFFFF" : "#FF6B35"}
          />
        }
      >
        {/* Profile Section */}
        <View style={styles.profileSection}>
          {/* Profile Info - Horizontal Layout */}
          <View style={styles.profileInfo}>
            {/* Profile Picture */}
            <View style={styles.profileImageContainer}>
              {userProfile.uploadedImage && (userProfile.uploadedImage.startsWith('http://') || userProfile.uploadedImage.startsWith('https://')) ? (
                <Image source={{ uri: userProfile.uploadedImage }} style={styles.profilePicture} />
              ) : (
                <View style={[styles.profilePicturePlaceholder, isGym ? styles.profilePicturePlaceholderGym : styles.profilePicturePlaceholderFood]}>
                  <Ionicons name="person" size={40} color={isGym ? "#FFFFFF" : "#FF6B35"} />
                </View>
              )}
            </View>

            {/* Profile Details */}
            <View style={styles.profileDetails}>
              {/* Username and Follow Button Row */}
              <View style={styles.usernameRow}>
                <Text style={[styles.profileUsername, isGym ? styles.profileUsernameGym : styles.profileUsernameFood]}>
                  {userProfile.username || 'User'}
                </Text>
                {!isOwnProfile && (
                  <TouchableOpacity 
                    style={[styles.followButtonInline, isFollowing && styles.followButtonActiveInline, isGym ? styles.followButtonGymInline : styles.followButtonFoodInline]}
                    onPress={handleFollowToggle}
                  >
                    <Text style={[styles.followButtonTextInline, isFollowing && styles.followButtonTextActiveInline, isGym ? styles.followButtonTextGymInline : styles.followButtonTextFoodInline]}>
                      {isFollowing ? 'Following' : (isFollowingMe ? 'Follow Back' : 'Follow')}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Stats Row - Followers, Following, Posts */}
              <View style={styles.statsRow}>
                <TouchableOpacity 
                  style={styles.profileStatItem}
                  onPress={() => navigation.navigate('FollowersList', { 
                    userId: userProfile.id || userProfile.uid, 
                    username: userProfile.username,
                    profileType: isGym ? 'workout' : 'food'
                  })}
                >
                  <Text style={[styles.statNumber, isGym ? styles.statNumberGym : styles.statNumberFood]}>
                    {userStats.followers}
                  </Text>
                  <Text style={[styles.statLabel, isGym ? styles.statLabelGym : styles.statLabelFood]}>
                    Followers
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.profileStatItem}
                  onPress={() => navigation.navigate('FollowingList', { 
                    userId: userProfile.id || userProfile.uid, 
                    username: userProfile.username,
                    profileType: isGym ? 'workout' : 'food'
                  })}
                >
                  <Text style={[styles.statNumber, isGym ? styles.statNumberGym : styles.statNumberFood]}>
                    {userStats.following}
                  </Text>
                  <Text style={[styles.statLabel, isGym ? styles.statLabelGym : styles.statLabelFood]}>
                    Following
                  </Text>
                </TouchableOpacity>
                <View style={styles.profileStatItem}>
                  <Text style={[styles.statNumber, isGym ? styles.statNumberGym : styles.statNumberFood]}>
                    {isGym ? gymPosts.length : foodPosts.length}
                  </Text>
                  <Text style={[styles.statLabel, isGym ? styles.statLabelGym : styles.statLabelFood]}>
                    Posts
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Bio (under profile info) */}
          {userProfile.bio && (
            <Text style={[styles.profileBio, isGym ? styles.profileBioGym : styles.profileBioFood]}>
              {userProfile.bio}
            </Text>
          )}

          {/* Statistics Collapsible */}
          <TouchableOpacity 
            style={[styles.statisticsHeader, isGym ? styles.statisticsHeaderGym : styles.statisticsHeaderFood]}
            onPress={() => setShowStatistics(!showStatistics)}
          >
            <Text style={[styles.statisticsHeaderText, isGym ? styles.statisticsHeaderTextGym : styles.statisticsHeaderTextFood]}>
              Statistics
            </Text>
            <Ionicons 
              name={showStatistics ? "chevron-up" : "chevron-down"} 
              size={20} 
              color={isGym ? "#FFFFFF" : "#000000"} 
            />
          </TouchableOpacity>

          {/* Statistics Content */}
          {showStatistics && (
            <View style={[styles.statisticsContent, isGym ? styles.statisticsContentGym : styles.statisticsContentFood]}>
              {isGym ? (
                <>
                  <View style={styles.statRow}>
                    <Text style={[styles.statLabel, isGym ? styles.statLabelGym : styles.statLabelFood]}>
                      Total Workouts
                    </Text>
                    <Text style={[styles.statValue, isGym ? styles.statValueGym : styles.statValueFood]}>
                      {userStats.totalWorkouts}
                    </Text>
                  </View>
                  <View style={styles.statRow}>
                    <Text style={[styles.statLabel, isGym ? styles.statLabelGym : styles.statLabelFood]}>
                      Exercises Completed
                    </Text>
                    <Text style={[styles.statValue, isGym ? styles.statValueGym : styles.statValueFood]}>
                      {userStats.totalExercises}
                    </Text>
                  </View>
                </>
              ) : (
                <>
                  <View style={styles.statRow}>
                    <Text style={[styles.statLabel, isGym ? styles.statLabelGym : styles.statLabelFood]}>
                      Total Meals
                    </Text>
                    <Text style={[styles.statValue, isGym ? styles.statValueGym : styles.statValueFood]}>
                      {userStats.totalMeals}
                    </Text>
                  </View>
                  <View style={styles.statRow}>
                    <Text style={[styles.statLabel, isGym ? styles.statLabelGym : styles.statLabelFood]}>
                      Total Calories
                    </Text>
                    <Text style={[styles.statValue, isGym ? styles.statValueGym : styles.statValueFood]}>
                      {userStats.totalCalories.toLocaleString()}
                    </Text>
                  </View>
                  <View style={styles.statRow}>
                    <Text style={[styles.statLabel, isGym ? styles.statLabelGym : styles.statLabelFood]}>
                      Avg Protein
                    </Text>
                    <Text style={[styles.statValue, isGym ? styles.statValueGym : styles.statValueFood]}>
                      {userStats.avgProtein}g
                    </Text>
                  </View>
                  <View style={styles.statRow}>
                    <Text style={[styles.statLabel, isGym ? styles.statLabelGym : styles.statLabelFood]}>
                      Avg Carbs
                    </Text>
                    <Text style={[styles.statValue, isGym ? styles.statValueGym : styles.statValueFood]}>
                      {userStats.avgCarbs}g
                    </Text>
                  </View>
                  <View style={styles.statRow}>
                    <Text style={[styles.statLabel, isGym ? styles.statLabelGym : styles.statLabelFood]}>
                      Avg Fat
                    </Text>
                    <Text style={[styles.statValue, isGym ? styles.statValueGym : styles.statValueFood]}>
                      {userStats.avgFat}g
                    </Text>
                  </View>
                </>
              )}
            </View>
          )}
        </View>

        {/* Posts Grid */}
        <View style={styles.postsSection}>
          <Text style={[styles.sectionTitle, isGym ? styles.sectionTitleGym : styles.sectionTitleFood]}>
            Posts
          </Text>
          {loading ? (
            <ActivityIndicator size="large" color={isGym ? "#FFFFFF" : "#FF6B35"} style={styles.loader} />
          ) : currentPosts.length > 0 ? (
            <FlatList
              data={currentPosts}
              renderItem={renderGridItem}
              keyExtractor={(item) => item.id}
              numColumns={3}
              scrollEnabled={false}
              style={styles.postsGrid}
            />
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons 
                name={isGym ? "barbell-outline" : "restaurant-outline"} 
                size={48} 
                color={isGym ? "#8E8E93" : "#FF6B35"} 
              />
              <Text style={[styles.emptyText, isGym ? styles.emptyTextGym : styles.emptyTextFood]}>
                No posts yet
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Full Screen Post Modal */}
      <Modal
        visible={showFullScreenPost}
        animationType="fade"
        onRequestClose={() => setShowFullScreenPost(false)}
      >
        <View style={styles.fullScreenModal}>
          <FlatList
            data={currentPosts}
            renderItem={({ item, index }) => <FullScreenPostCard post={item} index={index} />}
            keyExtractor={(item) => item.id}
            pagingEnabled
            showsVerticalScrollIndicator={false}
            initialScrollIndex={selectedPostIndex}
            getItemLayout={(data, index) => ({
              length: height,
              offset: height * index,
              index
            })}
            snapToInterval={height}
            snapToAlignment="start"
            decelerationRate="fast"
          />
        </View>
      </Modal>

      {/* Food Detail Popup */}
      {showFoodDetail && selectedFood && (
        <FoodDetailPopup
          food={selectedFood}
          visible={showFoodDetail}
          onClose={() => setShowFoodDetail(false)}
        />
      )}

      {/* Report Modal */}
      <ReportModal
        visible={showReportModal}
        onClose={() => {
          setShowReportModal(false);
          setSelectedPostId(null);
        }}
        onReport={handleReport}
        postId={selectedPostId}
        showSimpleMode={true}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  containerGym: {
    backgroundColor: '#000000',
  },
  containerFood: {
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  headerGym: {
    backgroundColor: '#1C1C1E',
    borderBottomColor: '#2A2A2A',
  },
  headerFood: {
    backgroundColor: '#FFFFFF',
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: -0.4,
  },
  headerTitleGym: {
    color: '#FFFFFF',
  },
  headerTitleFood: {
    color: '#000000',
  },
  modeToggleButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modeToggleImage: {
    width: 32,
    height: 32,
  },
  content: {
    flex: 1,
  },
  profileSection: {
    paddingVertical: 20,
    paddingHorizontal: 20,
  },
  profileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  profileImageContainer: {
    marginRight: 16,
  },
  profilePicture: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  profilePicturePlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
  },
  profilePicturePlaceholderGym: {
    backgroundColor: '#1C1C1E',
    borderColor: '#2A2A2A',
  },
  profilePicturePlaceholderFood: {
    backgroundColor: '#F2F2F7',
    borderColor: '#E5E7EB',
  },
  profileDetails: {
    flex: 1,
  },
  usernameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  profileUsername: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.5,
    flex: 1,
  },
  profileUsernameGym: {
    color: '#FFFFFF',
  },
  profileUsernameFood: {
    color: '#000000',
  },
  followButtonInline: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    marginLeft: 12,
  },
  followButtonGymInline: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  followButtonFoodInline: {
    backgroundColor: '#FF6B35',
    borderColor: '#FF6B35',
  },
  followButtonActiveInline: {
    backgroundColor: 'transparent',
  },
  followButtonTextInline: {
    fontSize: 14,
    fontWeight: '600',
  },
  followButtonTextGymInline: {
    color: '#000000',
  },
  followButtonTextFoodInline: {
    color: '#FFFFFF',
  },
  followButtonTextActiveInline: {
    color: '#8E8E93',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  profileStatItem: {
    alignItems: 'center',
    flex: 1,
  },
  statNumber: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  statNumberGym: {
    color: '#FFFFFF',
  },
  statNumberFood: {
    color: '#000000',
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  statLabelGym: {
    color: '#8E8E93',
  },
  statLabelFood: {
    color: '#8E8E93',
  },
  profileBio: {
    fontSize: 15,
    marginBottom: 16,
    lineHeight: 20,
  },
  profileBioGym: {
    color: '#8E8E93',
  },
  profileBioFood: {
    color: '#6B7280',
  },
  followButton: {
    paddingHorizontal: 40,
    paddingVertical: 10,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    alignSelf: 'stretch',
  },
  followButtonGym: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  followButtonFood: {
    backgroundColor: '#FF6B35',
    borderColor: '#FF6B35',
  },
  followButtonActive: {
    backgroundColor: 'transparent',
  },
  followButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  followButtonTextGym: {
    color: '#000000',
  },
  followButtonTextFood: {
    color: '#FFFFFF',
  },
  followButtonTextActive: {
  },
  statisticsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  statisticsHeaderGym: {
    backgroundColor: '#1C1C1E',
  },
  statisticsHeaderFood: {
    backgroundColor: '#F2F2F7',
  },
  statisticsHeaderText: {
    fontSize: 17,
    fontWeight: '600',
  },
  statisticsHeaderTextGym: {
    color: '#FFFFFF',
  },
  statisticsHeaderTextFood: {
    color: '#000000',
  },
  statisticsContent: {
    width: '100%',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 12,
  },
  statisticsContentGym: {
    backgroundColor: '#1C1C1E',
  },
  statisticsContentFood: {
    backgroundColor: '#F2F2F7',
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 15,
    fontWeight: '500',
  },
  statLabelGym: {
    color: '#8E8E93',
  },
  statLabelFood: {
    color: '#6B7280',
  },
  statValue: {
    fontSize: 17,
    fontWeight: '600',
  },
  statValueGym: {
    color: '#FFFFFF',
  },
  statValueFood: {
    color: '#000000',
  },
  postsSection: {
    paddingTop: 20,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
    letterSpacing: -0.5,
  },
  sectionTitleGym: {
    color: '#FFFFFF',
  },
  sectionTitleFood: {
    color: '#000000',
  },
  postsGrid: {
    width: width,
    marginLeft: -20,
    marginRight: -20,
    paddingHorizontal: 0,
  },
  gridRow: {
    gap: 0,
  },
  gridItem: {
    width: (width - 24) / 3, // 24px = total margins (4px × 2 sides × 3 items)
    height: (width - 24) / 3,
    margin: 4,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#1C1C1E',
  },
  gridImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'contain',
    backgroundColor: '#000000',
  },
  gridTextPost: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 8,
  },
  gridTextPostGym: {
    backgroundColor: '#1C1C1E',
  },
  gridTextPostFood: {
    backgroundColor: '#F2F2F7',
  },
  gridTextPostTitle: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 8,
  },
  gridTextPostTitleGym: {
    color: '#FFFFFF',
  },
  gridTextPostTitleFood: {
    color: '#000000',
  },
  emptyContainer: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    marginTop: 12,
  },
  emptyTextGym: {
    color: '#8E8E93',
  },
  emptyTextFood: {
    color: '#6B7280',
  },
  loader: {
    paddingVertical: 40,
  },
  
  // Full Screen Modal
  fullScreenModal: {
    flex: 1,
    backgroundColor: '#000000',
  },
  fullScreenCard: {
    width: width,
    height: height,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullScreenImage: {
    width: width,
    height: height,
    resizeMode: 'contain',
    backgroundColor: '#000000',
  },
  closeButton: {
    position: 'absolute',
    top: 60,
    right: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  
  // TikTok Style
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
    marginBottom: 12,
  },
  tiktokAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
    overflow: 'hidden',
  },
  tiktokAvatarImage: {
    width: '100%',
    height: '100%',
  },
  tiktokDefaultAvatar: {
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tiktokUsername: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    textShadowColor: 'rgba(0, 0, 0, 0.9)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  tiktokTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
    textShadowColor: 'rgba(0, 0, 0, 0.9)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  tiktokCaption: {
    color: '#FFFFFF',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
    textShadowColor: 'rgba(0, 0, 0, 0.9)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  tiktokViewMore: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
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
  tiktokStatsRow: {
    flexDirection: 'row',
    gap: 16,
  },
  tiktokStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tiktokStatText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    textShadowColor: 'rgba(0, 0, 0, 0.9)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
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
  tiktokActionLabel: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
    textShadowColor: 'rgba(0, 0, 0, 0.9)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  
  // Thread Style
  threadPostContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  threadPostContainerGym: {
    backgroundColor: '#000000',
  },
  threadPostContainerFood: {
    backgroundColor: '#FFFFFF',
  },
  threadPostCard: {
    borderRadius: 16,
    padding: 20,
    width: '100%',
    maxWidth: 600,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  threadPostCardGym: {
    backgroundColor: '#1C1C1E',
    borderColor: '#2A2A2A',
  },
  threadPostCardFood: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E5E7EB',
  },
  threadPostHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  threadUserInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  threadAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginRight: 12,
    overflow: 'hidden',
  },
  threadAvatarImage: {
    width: '100%',
    height: '100%',
  },
  threadDefaultAvatar: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  threadDefaultAvatarGym: {
    backgroundColor: '#2A2A2A',
  },
  threadDefaultAvatarFood: {
    backgroundColor: '#F2F2F7',
  },
  threadUserDetails: {
    flex: 1,
  },
  threadUsername: {
    fontSize: 16,
    fontWeight: '600',
  },
  threadUsernameGym: {
    color: '#FFFFFF',
  },
  threadUsernameFood: {
    color: '#000000',
  },
  threadMoreButton: {
    padding: 8,
  },
  threadContent: {
    gap: 12,
  },
  threadTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  threadTitleGym: {
    color: '#FFFFFF',
  },
  threadTitleFood: {
    color: '#000000',
  },
  threadCaption: {
    fontSize: 15,
    lineHeight: 22,
  },
  threadCaptionGym: {
    color: '#E5E5EA',
  },
  threadCaptionFood: {
    color: '#000000',
  },
  threadMacrosRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  threadMacroItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  threadMacroText: {
    color: '#374151',
    fontSize: 12,
    marginLeft: 4,
    fontWeight: '500',
  },
  threadStatsRow: {
    flexDirection: 'row',
    gap: 16,
  },
  threadStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  threadStatText: {
    fontSize: 13,
    fontWeight: '500',
  },
  threadStatTextGym: {
    color: '#8E8E93',
  },
  threadStatTextFood: {
    color: '#6B7280',
  },
  threadActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    marginTop: 12,
  },
  threadActionsGym: {
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  threadActionsFood: {
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
  },
  threadActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    gap: 6,
  },
  threadActionButtonVertical: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
  },
  threadActionButtonGym: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  threadActionButtonFood: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
  },
  threadActionText: {
    fontSize: 14,
    fontWeight: '500',
  },
  threadActionCount: {
    fontSize: 12,
    fontWeight: '600',
  },
  threadActionTextGym: {
    color: '#8E8E93',
  },
  threadActionTextFood: {
    color: '#6B7280',
  },
});
