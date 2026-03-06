import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator, RefreshControl, Image, Dimensions, Modal, FlatList, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useFirebase } from '../context/FirebaseContext';
import { useSubscription } from '../context/SubscriptionContext';
import { useWeightUnit } from '../context/WeightUnitContext';
import userDataService from '../services/userDataService';
import ProfilePicture from '../components/ProfilePicture';
import firebaseService from '../services/firebaseService';
import AnimatedButton from '../components/AnimatedButton';
import AnimatedFoodItem from '../components/AnimatedFoodItem';
import { useScreenAnimation } from '../utils/useScreenAnimation';
import { RESPONSIVE, getResponsiveDimensions } from '../utils/responsive';
import { getWorkoutImageSource } from '../utils/workoutImageMap';
import { allExercisesFromImages } from '../data/exercisesFromImages';

const { width, height } = Dimensions.get('window');
const dimensions = getResponsiveDimensions();

export default function ProfileScreen({ navigation }) {
  const { user, isAuthenticated, workoutService } = useFirebase();
  const { hasActiveSubscription } = useSubscription();
  const { weightUnit, convertToDisplayUnit } = useWeightUnit();
  const { fadeAnim, slideAnim } = useScreenAnimation();
  const [workoutData, setWorkoutData] = useState({
    totalWorkouts: 0,
    totalHours: 0,
    thisWeekHours: 0,
    thisMonthHours: 0,
    thisYearHours: 0,
    workoutDays: [],
    recentWorkouts: []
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
  const [selectedPostIndex, setSelectedPostIndex] = useState(null);
  const [showFullScreenPost, setShowFullScreenPost] = useState(false);
  const [showPostMenu, setShowPostMenu] = useState(false);
  const [selectedPostForMenu, setSelectedPostForMenu] = useState(null);
  const [expandedWorkouts, setExpandedWorkouts] = useState(new Set());
  const [recommendedUsers, setRecommendedUsers] = useState([]);
  const [followingUsers, setFollowingUsers] = useState(new Set());
  const [loadingRecommendedUsers, setLoadingRecommendedUsers] = useState(true);

  // Load workout data
  useEffect(() => {
    if (isAuthenticated && user) {
      loadWorkoutData();
      loadProfileData();
      loadUserPosts();
      loadRecommendedUsers();
    } else {
      setLoading(false);
    }
  }, [isAuthenticated, user]);

  // Load profile data
  const loadProfileData = async () => {
    try {
      if (!user?.uid) {
        console.log('No user UID available for profile data');
        setLoading(false);
        return;
      }
      
      // Load user data from Firebase
      const result = await firebaseService.userService.getUser(user.uid);
      
      if (result.success && result.data) {
        const userData = result.data;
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
        console.log('📱 Loaded profile data from Firebase:', userData.username);
      } else {
        // Set default profile data if Firebase fails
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
    }
  };

  // Load user posts
  const loadUserPosts = async () => {
    try {
      if (!user?.uid) {
        console.log('No user UID available for posts');
        setUserPosts([]);
        return;
      }
      
      const result = await firebaseService.workoutService.getUserWorkoutPosts(user.uid);
      
      if (result.success && result.data) {
        console.log('🔍 Gym posts loaded from Firebase - IDs:', result.data.map(p => p.id));
        setUserPosts(result.data);
        
        // Load likes for all posts
        const likesResult = await firebaseService.likesService.getUserLikedPosts(user.uid);
        if (likesResult.success) {
          const likedSet = new Set(likesResult.data);
          setLikedPosts(likedSet);
        }
        
        // Set likes count from posts
        const likesCountMap = {};
        result.data.forEach(post => {
          likesCountMap[post.id] = post.likes || 0;
        });
        setLikesCount(likesCountMap);
        
        console.log('📱 Loaded user posts from Firebase:', result.data.length);
      } else {
        console.log('📱 No user posts found in Firebase');
        setUserPosts([]);
      }
    } catch (error) {
      console.error('Error loading user posts:', error);
      setUserPosts([]);
    }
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
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive', 
          onPress: async () => {
            try {
              if (!user?.uid) {
                Alert.alert('Error', 'User not authenticated');
                return;
              }
              
              console.log('🗑️ Attempting to delete workout post:', postId);
              const result = await firebaseService.workoutService.deleteWorkoutPost(postId);
              
              if (result.success) {
                console.log('✅ Workout post deleted from Firebase:', postId);
                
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
          }
        }
      ]
    );
  };

  const handleLike = async (postId) => {
    if (!user?.uid) {
      Alert.alert('Error', 'Please sign in to like posts');
      return;
    }

    const isCurrentlyLiked = likedPosts.has(postId);
    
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

    setLikesCount(prevCount => ({
      ...prevCount,
      [postId]: isCurrentlyLiked 
        ? Math.max(0, (prevCount[postId] || 0) - 1)
        : (prevCount[postId] || 0) + 1
    }));

    // Update Firebase
    try {
      if (isCurrentlyLiked) {
        await firebaseService.likesService.unlikePost(user.uid, postId, 'workout');
      } else {
        await firebaseService.likesService.likePost(user.uid, postId, 'workout');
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
      setLikesCount(prevCount => ({
        ...prevCount,
        [postId]: isCurrentlyLiked 
          ? (prevCount[postId] || 0) + 1
          : Math.max(0, (prevCount[postId] || 0) - 1)
      }));
    }
  };

  // Refresh data when screen comes into focus (e.g., returning from workout)
  useFocusEffect(
    React.useCallback(() => {
      if (isAuthenticated && user) {
        console.log('🔄 Screen focused - refreshing workout data and profile');
        loadWorkoutData(false, false); // Don't show loading when refreshing
        loadProfileData();
        loadUserPosts();
      }
    }, [isAuthenticated, user])
  );

  const loadWorkoutData = async (isRefresh = false, showLoading = true) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else if (showLoading) {
        setLoading(true);
      }

      if (!user?.uid) {
        console.log('No user UID available for workout data');
        if (showLoading) {
          setLoading(false);
        }
        setRefreshing(false);
        return;
      }

      console.log('🔄 Loading workout data from Firebase...');

      // Load workouts from Firebase
      const result = await firebaseService.workoutService.getUserWorkouts(user.uid, 1000); // Get all workouts

      if (!result.success || !result.data) {
        console.log('No workouts found in Firebase');
        setWorkoutData({
          totalWorkouts: 0,
          totalHours: 0,
          thisWeekHours: 0,
          thisMonthHours: 0,
          thisYearHours: 0,
          workoutDays: [],
          recentWorkouts: []
        });
        if (showLoading) {
          setLoading(false);
        }
        setRefreshing(false);
        return;
      }

      const workouts = result.data;
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const weekAgo = new Date(today);
      weekAgo.setDate(weekAgo.getDate() - 7);
      const monthAgo = new Date(today);
      monthAgo.setMonth(monthAgo.getMonth() - 1);
      const yearAgo = new Date(today);
      yearAgo.setFullYear(yearAgo.getFullYear() - 1);

      // Calculate statistics from Firebase workouts
      let totalHours = 0;
      let thisWeekHours = 0;
      let thisMonthHours = 0;
      let thisYearHours = 0;
      const workoutDaysSet = new Set();
      const recentWorkouts = [];

      workouts.forEach(workout => {
        const workoutDate = workout.createdAt?.toDate ? workout.createdAt.toDate() : new Date(workout.createdAt);
        const durationSeconds = workout.duration || 0; // duration in seconds (from Firebase)
        const durationMinutes = durationSeconds / 60; // convert to minutes
        const hours = durationMinutes / 60;

        totalHours += hours;

        if (workoutDate >= yearAgo) {
          thisYearHours += hours;
        }
        if (workoutDate >= monthAgo) {
          thisMonthHours += hours;
        }
        if (workoutDate >= weekAgo) {
          thisWeekHours += hours;
        }

        // Track workout days (last 30 days)
        const thirtyDaysAgo = new Date(today);
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        if (workoutDate >= thirtyDaysAgo) {
          const dateStr = workoutDate.toISOString().split('T')[0];
          workoutDaysSet.add(dateStr);
        }
      });

      // Get recent workouts (last 5)
      const sortedWorkouts = workouts
        .sort((a, b) => {
          const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt);
          const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt);
          return dateB - dateA;
        })
        .slice(0, 5)
        .map(workout => {
          // Calculate volume from exercises if available
          let volume = 0;
          if (workout.exercises && Array.isArray(workout.exercises)) {
            volume = workout.exercises.reduce((total, exercise) => {
              if (exercise.sets && Array.isArray(exercise.sets)) {
                const exerciseVolume = exercise.sets.reduce((setTotal, set) => {
                  const weight = set.weight || 0;
                  const reps = set.reps || 0;
                  return setTotal + (weight * reps);
                }, 0);
                return total + exerciseVolume;
              }
              return total;
            }, 0);
          }
          
          // Duration from Firebase is in seconds, convert to minutes for display
          const durationSeconds = workout.duration || 0;
          const durationMinutes = durationSeconds / 60;
          
          return {
            id: workout.id,
            date: workout.createdAt?.toDate ? workout.createdAt.toDate().toISOString() : workout.createdAt,
            name: workout.routineName || workout.name || 'Custom Workout',
            duration: durationMinutes, // Store in minutes for formatTime function
            exercises: workout.exercises || [],
            volume: volume || workout.totalVolume || 0
          };
        });

      const workoutDays = Array.from(workoutDaysSet).map(dateStr => ({
        date: dateStr,
        hasWorkout: true
      }));

      console.log('📊 Calculated workout statistics from Firebase:', {
        totalWorkouts: workouts.length,
        totalHours: totalHours.toFixed(2),
        thisWeekHours: thisWeekHours.toFixed(2),
        thisMonthHours: thisMonthHours.toFixed(2),
        recentWorkoutsCount: sortedWorkouts.length
      });

      const workoutData = {
        totalWorkouts: workouts.length,
        totalHours: Math.round(totalHours * 100) / 100, // Round to 2 decimal places
        thisWeekHours: Math.round(thisWeekHours * 100) / 100,
        thisMonthHours: Math.round(thisMonthHours * 100) / 100,
        thisYearHours: Math.round(thisYearHours * 100) / 100,
        workoutDays: workoutDays,
        recentWorkouts: sortedWorkouts
      };

      setWorkoutData(workoutData);
    } catch (error) {
      console.error('Error loading workout data from Firebase:', error);
      if (showLoading) {
        Alert.alert('Error', 'Failed to load workout data');
      }
    } finally {
      if (showLoading) {
        setLoading(false);
      }
      setRefreshing(false);
    }
  };


  const onRefresh = () => {
    loadWorkoutData(true);
    loadRecommendedUsers();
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


  const renderProfilePicture = (user) => {
    return <ProfilePicture user={user} size="sm" style={styles.gymFeedProfileImage} />;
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

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      weekday: 'long', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const formatTimestamp = (date) => {
    const now = new Date();
    const postDate = new Date(date);
    const diffInSeconds = Math.floor((now - postDate) / 1000);
    
    if (diffInSeconds < 60) {
      return 'Just now';
    } else if (diffInSeconds < 3600) {
      const minutes = Math.floor(diffInSeconds / 60);
      return `${minutes}m ago`;
    } else if (diffInSeconds < 86400) {
      const hours = Math.floor(diffInSeconds / 3600);
      return `${hours}h ago`;
    } else if (diffInSeconds < 604800) {
      const days = Math.floor(diffInSeconds / 86400);
      return `${days}d ago`;
    } else {
      return postDate.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric' 
      });
    }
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
      case 'week': return workoutData.thisWeekHours;
      case 'month': return workoutData.thisMonthHours;
      case 'year': return workoutData.thisYearHours;
      default: return workoutData.thisWeekHours;
    }
  };

  const handleDashboardItem = (item) => {
    switch (item) {
      case 'exercises':
        navigation.navigate('MyExercises');
        break;
      case 'calendar':
        navigation.navigate('Calendar');
        break;
    }
  };

  if (!isAuthenticated) {
    return (
      <View style={styles.container}>
        <View style={styles.emptyContainer}>
          <Ionicons name="lock-closed" size={48} color="#6B7280" />
          <Text style={styles.emptyTitle}>Please Sign In</Text>
          <Text style={styles.emptyDescription}>
            Sign in to view your workout profile and statistics
          </Text>
        </View>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#FFFFFF" />
          <Text style={styles.loadingText}>Loading your profile...</Text>
        </View>
      </View>
    );
  }

  return (
    <Animated.View 
      style={[
        styles.container,
        {
          opacity: fadeAnim || 1,
          transform: [{ translateY: slideAnim || 0 }]
        }
      ]}
    >
      {/* Profile Content */}
      <ScrollView 
        style={styles.content} 
        contentContainerStyle={styles.scrollContent}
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
            <ProfilePicture 
              user={profileData} 
              size="xl" 
              style={styles.profileUploadedImage}
              showBorder={false}
            />
          </View>
          <View style={styles.profileDetails}>
            <View style={styles.profileHeaderRow}>
              <Text style={styles.profileUsername}>
                {profileData.username}
              </Text>
              <AnimatedButton 
                style={styles.settingsButton}
                onPress={() => navigation.navigate('Settings', { activeSide: 'gym' })}
              >
                <Text style={styles.settingsText}>Settings</Text>
              </AnimatedButton>
            </View>
            <View style={styles.statsRow}>
              <View style={styles.profileStatItem}>
                <Text style={styles.statNumber}>{workoutData.totalWorkouts}</Text>
                <Text style={styles.statLabel}>Workouts</Text>
              </View>
              <View style={styles.profileStatItem}>
                <Text style={styles.statNumber}>{workoutData.workoutDays.filter(day => day.hasWorkout).length}</Text>
                <Text style={styles.statLabel}>Active Days</Text>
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
                <ActivityIndicator size="small" color="#FFFFFF" />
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
            {/* Time Analytics */}
        <View style={styles.timeAnalyticsSection}>
          <View style={styles.timeAnalyticsHeader}>
            <Text style={styles.sectionTitle}>Time Analytics</Text>
            <AnimatedButton 
              style={styles.timeFilter}
              onPress={() => {
                const filters = ['week', 'month', 'year'];
                const currentIndex = filters.indexOf(timeFilter);
                const nextIndex = (currentIndex + 1) % filters.length;
                setTimeFilter(filters[nextIndex]);
              }}
            >
              <Text style={styles.timeFilterText}>{getTimeFilterText()}</Text>
              <Ionicons name="chevron-down" size={16} color="#8E8E93" />
            </AnimatedButton>
          </View>
          
          <View style={styles.timeStatsContainer}>
            <View style={styles.timeStatCard}>
              <Text style={styles.timeStatValue}>{formatTime(getTimeFilterValue() * 60)}</Text>
              <Text style={styles.timeStatLabel}>Workout Time</Text>
            </View>
            <View style={styles.timeStatCard}>
              <Text style={styles.timeStatValue}>
                {workoutData.workoutDays.filter(day => day.hasWorkout).length}
              </Text>
              <Text style={styles.timeStatLabel}>Workout Days</Text>
            </View>
          </View>

        </View>

        {/* Dashboard */}
        <View style={styles.dashboardSection}>
            <Text style={styles.sectionTitle}>Dashboard</Text>
            <View style={styles.dashboardGrid}>
              <AnimatedButton 
                style={styles.dashboardItem}
                onPress={() => handleDashboardItem('exercises')}
              >
                <Ionicons name="barbell" size={24} color="#FFFFFF" />
              </AnimatedButton>
              <AnimatedButton 
                style={styles.dashboardItem}
                onPress={() => handleDashboardItem('calendar')}
              >
                <Ionicons name="calendar" size={24} color="#FFFFFF" />
              </AnimatedButton>
            </View>
        </View>

        {/* Recent Workouts */}
        <View style={styles.workoutsSection}>
          <Text style={styles.sectionTitle}>Recent Workouts</Text>
          {workoutData.recentWorkouts && workoutData.recentWorkouts.length > 0 ? (
            workoutData.recentWorkouts.map((workout, index) => {
              const exercises = workout.exercises || [];
              
              // Calculate total volume
              const totalVolume = workout.totalVolume || workout.volume || 0;
              
              // Format duration (already in minutes from line 418)
              const timeDisplay = formatTime(workout.duration || 0);
              
              // Format date
              const workoutDate = workout.date ? new Date(workout.date) : (workout.createdAt?.toDate ? workout.createdAt.toDate() : new Date(workout.createdAt));
              const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
              const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
              const dateDisplay = `${weekdays[workoutDate.getDay()]}, ${months[workoutDate.getMonth()]} ${workoutDate.getDate()}, ${workoutDate.getFullYear()}`;
              
              // Calculate total sets
              const totalSets = exercises.reduce((total, ex) => total + (ex.sets?.length || 0), 0);
              
              const getNormalSetNumber = (sets, currentIndex) => {
                const normalSets = sets.filter(s => s.type === 'normal');
                const normalSetIndex = sets.slice(0, currentIndex + 1).filter(s => s.type === 'normal').length;
                return normalSetIndex;
              };
              
              return (
                <View key={workout.id || index}>
                  {index > 0 && <View style={styles.workoutSeparator} />}
                  <AnimatedFoodItem index={index} style={styles.workoutCardWrapper}>
                    <View style={styles.workoutCardNew}>
                      {/* Header with Profile Picture, Username, Date, and Menu */}
                      <View style={styles.workoutCardHeaderNew}>
                        <View style={styles.workoutCardHeaderLeft}>
                          <ProfilePicture 
                            user={profileData} 
                            size="md" 
                            style={styles.workoutProfilePicture}
                          />
                          <View style={styles.workoutHeaderText}>
                            <Text style={styles.workoutUsername}>{profileData.username}</Text>
                            <Text style={styles.workoutDateNew}>{dateDisplay}</Text>
                            {workout.name || workout.routineName ? (
                              <Text style={styles.workoutRoutineName}>{workout.name || workout.routineName}</Text>
                            ) : null}
                          </View>
                        </View>
                        <TouchableOpacity 
                          style={styles.workoutMenuNew}
                          onPress={() => {
                            navigation.navigate('WorkoutDetail', { workout });
                          }}
                        >
                          <Text style={styles.workoutExpandText}>View Details</Text>
                        </TouchableOpacity>
                      </View>
                      
                      {/* Stats Bar */}
                      <View style={styles.workoutStatsBar}>
                        <View style={styles.workoutStatItemBar}>
                          <Text style={styles.workoutStatValueBar}>{timeDisplay}</Text>
                          <Text style={styles.workoutStatLabelBar}>Time</Text>
                        </View>
                        <View style={styles.workoutStatSeparator} />
                        <View style={styles.workoutStatItemBar}>
                          <Text style={styles.workoutStatValueBar}>{exercises.length}</Text>
                          <Text style={styles.workoutStatLabelBar}>Exercises</Text>
                        </View>
                        <View style={styles.workoutStatSeparator} />
                        <View style={styles.workoutStatItemBar}>
                          <Text style={styles.workoutStatValueBar}>{totalSets}</Text>
                          <Text style={styles.workoutStatLabelBar}>Sets</Text>
                        </View>
                        <View style={styles.workoutStatSeparator} />
                        <View style={styles.workoutStatItemBar}>
                          <Text style={styles.workoutStatValueBar}>{convertToDisplayUnit(totalVolume, 'lbs').toFixed(0).toLocaleString()}</Text>
                          <Text style={styles.workoutStatLabelBar}>Volume</Text>
                        </View>
                      </View>
                    </View>
                  </AnimatedFoodItem>
                </View>
              );
            })
          ) : (
            <View style={styles.emptyWorkoutsContainer}>
              <Text style={styles.emptyWorkoutsText}>
                No recent workouts
              </Text>
            </View>
          )}
        </View>
          </>
        ) : (
          /* Posts Tab Content */
          <View style={styles.postsSection}>
            {/* Bio and Social Stats for Posts Tab */}
            <View style={styles.postsProfileInfo}>
              <View style={styles.postsProfileHeader}>
                <View style={styles.postsSocialStats}>
                  <AnimatedButton 
                    style={styles.postsSocialStatItem}
                    onPress={() => navigation.navigate('FollowersList', { 
                      userId: user?.uid, 
                      username: profileData.username,
                      profileType: 'workout'
                    })}
                  >
                    <Text style={styles.postsSocialStatNumber}>{profileData.followers || 0}</Text>
                    <Text style={styles.postsSocialStatLabel}>Followers</Text>
                  </AnimatedButton>
                  <AnimatedButton 
                    style={styles.postsSocialStatItem}
                    onPress={() => navigation.navigate('FollowingList', { 
                      userId: user?.uid, 
                      username: profileData.username,
                      profileType: 'workout'
                    })}
                  >
                    <Text style={styles.postsSocialStatNumber}>{profileData.following || 0}</Text>
                    <Text style={styles.postsSocialStatLabel}>Following</Text>
                  </AnimatedButton>
                  <View style={styles.postsSocialStatItem}>
                    <Text style={styles.postsSocialStatNumber}>{userPosts.length}</Text>
                    <Text style={styles.postsSocialStatLabel}>Posts</Text>
                  </View>
                </View>
                {/* Social Links */}
                {(profileData.socialLinks?.instagram || 
                  profileData.socialLinks?.twitter || 
                  profileData.socialLinks?.tiktok) && (
                  <View style={styles.socialLinksContainer}>
                    {profileData.socialLinks?.instagram && (
                      <AnimatedButton style={styles.socialLinkButton}>
                        <Ionicons name="logo-instagram" size={20} color="#8E8E93" />
                        <Text style={styles.socialLinkText}>Instagram</Text>
                      </AnimatedButton>
                    )}
                    {profileData.socialLinks?.twitter && (
                      <AnimatedButton style={styles.socialLinkButton}>
                        <Ionicons name="logo-twitter" size={20} color="#8E8E93" />
                        <Text style={styles.socialLinkText}>Twitter</Text>
                      </AnimatedButton>
                    )}
                    {profileData.socialLinks?.tiktok && (
                      <AnimatedButton style={styles.socialLinkButton}>
                        <Ionicons name="logo-tiktok" size={20} color="#8E8E93" />
                        <Text style={styles.socialLinkText}>TikTok</Text>
                      </AnimatedButton>
                    )}
                  </View>
                )}
                {profileData.bio && (
                  <Text style={styles.postsProfileBio}>
                    {profileData.bio}
                  </Text>
                )}
              </View>
            </View>
            {userPosts && userPosts.length > 0 ? (
              <View style={styles.postsGrid}>
                {userPosts.map((post, index) => (
                  <AnimatedFoodItem key={post.id} index={index} style={styles.gridItemWrapper}>
                    <AnimatedButton 
                      style={styles.gridItem}
                      onPress={() => {
                        setSelectedPostIndex(index);
                        setShowFullScreenPost(true);
                      }}
                      onLongPress={() => {
                        console.log('🔍 Gym post selected for menu (long press):', post);
                        console.log('🔍 Gym post ID from post object:', post.id, 'Type:', typeof post.id);
                        setSelectedPostForMenu(post);
                        setShowPostMenu(true);
                      }}
                    >
                      {post.image && (post.image.startsWith('http://') || post.image.startsWith('https://')) ? (
                        <Image source={{ uri: post.image }} style={styles.gridImage} />
                      ) : (
                        <View style={styles.gridNoImage}>
                          <Ionicons name="barbell" size={32} color="#8E8E93" />
                          <Text style={styles.gridWorkoutName} numberOfLines={2}>
                            {post.workout?.name || 'Workout'}
                          </Text>
                        </View>
                      )}
                    </AnimatedButton>
                  </AnimatedFoodItem>
                ))}
              </View>
            ) : (
              <View style={styles.emptyPostsContainer}>
                <Text style={styles.emptyPostsTitle}>No Posts Yet</Text>
                <Text style={styles.emptyPostsText}>
                  Complete a workout to create your first post
                </Text>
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
                <FullScreenWorkoutCard 
                  post={item} 
                  onLike={handleLike} 
                  likedPosts={likedPosts}
                  likesCount={likesCount}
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
            <AnimatedButton
              style={styles.menuItem}
              onPress={() => {
                setShowPostMenu(false);
                if (selectedPostForMenu) {
                  const postId = selectedPostForMenu.id;
                  console.log('🔍 Gym post object for deletion:', selectedPostForMenu);
                  console.log('🔍 Gym post ID to delete:', postId);
                  console.log('🔍 Gym post ID type:', typeof postId);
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
            </AnimatedButton>
          </View>
        </TouchableOpacity>
      </Modal>
    </Animated.View>
  );
}

// Full Screen Workout Card Component
const FullScreenWorkoutCard = ({ post, onLike, likedPosts, likesCount, onMenuPress, navigation, isOwnPost }) => {
  const isLiked = likedPosts.has(post.id);
  const currentLikesCount = likesCount[post.id] || post.likes || 0;
  const hasImage = post.image && post.image.trim() !== '';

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

  // Format time for posts (expects minutes, converts to readable format like "5:30")
  const formatTimeForPost = (minutes) => {
    if (!minutes || isNaN(minutes)) return '0:00';
    const mins = Math.floor(minutes);
    const secs = Math.floor((minutes % 1) * 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // TikTok-style for posts with images
  if (hasImage) {
    return (
      <View style={styles.fullScreenPost}>
        {post.image && (post.image.startsWith('http://') || post.image.startsWith('https://')) ? (
          <Image source={{ uri: post.image }} style={styles.fullScreenImage} />
        ) : null}
        
        {/* 3 Dots Menu Button - Top Left */}
        {isOwnPost && onMenuPress && (
          <AnimatedButton 
            style={styles.fullScreenMenuButton}
            onPress={() => onMenuPress()}
          >
            <Ionicons name="ellipsis-horizontal" size={24} color="#FFFFFF" />
          </AnimatedButton>
        )}
        
        {/* Bottom overlay with info */}
        <View style={styles.tiktokBottomOverlay}>
          {/* Left side - User info and workout details */}
          <View style={styles.tiktokLeftInfo}>
            <AnimatedButton 
              style={styles.tiktokUserInfo}
              onPress={() => navigation.navigate('UserProfile', { userProfile: post.user })}
            >
              <View style={styles.tiktokAvatar}>
                {post.user?.uploadedImage && (post.user.uploadedImage.startsWith('http://') || post.user.uploadedImage.startsWith('https://')) ? (
                  <Image source={{ uri: post.user.uploadedImage }} style={styles.tiktokAvatarImage} />
                ) : (
                  <View style={styles.tiktokDefaultAvatar}>
                    <Ionicons name="person" size={16} color="#FFFFFF" />
                  </View>
                )}
              </View>
              <Text style={styles.tiktokUsername}>{post.user?.username || 'User'}</Text>
            </AnimatedButton>

            <Text style={styles.tiktokWorkoutName}>{post.workout?.name || 'Workout'}</Text>

            {post.caption && (
              <Text style={styles.tiktokCaption} numberOfLines={2}>
                {post.caption}
              </Text>
            )}

            <View style={styles.tiktokStatsRow}>
              <View style={styles.tiktokStatItem}>
                <Ionicons name="time" size={14} color="rgba(255, 255, 255, 0.8)" />
                <Text style={styles.tiktokStatText}>
                  {formatTimeForPost(post.workout?.duration || 0)}
                </Text>
              </View>
              <View style={styles.tiktokStatItem}>
                <Ionicons name="barbell" size={14} color="rgba(255, 255, 255, 0.8)" />
                <Text style={styles.tiktokStatText}>
                  {post.workout?.exercises?.length || 0} exercises
                </Text>
              </View>
            </View>

            <Text style={styles.tiktokTimestamp}>
              {formatTimeAgo(post.createdAt || post.timestamp)}
            </Text>
          </View>

          {/* Right side - Action buttons */}
          <View style={styles.tiktokRightActions}>
            <AnimatedButton 
              style={styles.tiktokActionButton}
              onPress={() => onLike(post.id)}
            >
              <Ionicons 
                name={isLiked ? "heart" : "heart-outline"} 
                size={32} 
                color={isLiked ? "#FF6B6B" : "#FFFFFF"} 
              />
              <Text style={styles.tiktokActionText}>{currentLikesCount}</Text>
            </AnimatedButton>

            <AnimatedButton 
              style={styles.tiktokActionButton}
              onPress={() => navigation.navigate('WorkoutRoutineView', { post })}
            >
              <Ionicons name="eye-outline" size={32} color="#FFFFFF" />
              <Text style={styles.tiktokActionText}>View</Text>
            </AnimatedButton>
          </View>
        </View>
      </View>
    );
  }

  // Thread-style for posts without images
  return (
    <View style={styles.fullScreenPost}>
      {/* 3 Dots Menu Button - Top Left */}
      {isOwnPost && onMenuPress && (
        <AnimatedButton 
          style={styles.fullScreenMenuButtonThread}
          onPress={() => onMenuPress()}
        >
          <Ionicons name="ellipsis-horizontal" size={24} color="#FFFFFF" />
        </AnimatedButton>
      )}
      <View style={styles.threadPostContainer}>
        <View style={styles.threadPostCard}>
          {/* Header */}
          <View style={styles.threadPostHeader}>
            <AnimatedButton 
              style={styles.threadUserInfo}
              onPress={() => navigation.navigate('UserProfile', { userProfile: post.user })}
            >
              <View style={styles.threadAvatar}>
                {post.user?.uploadedImage && (post.user.uploadedImage.startsWith('http://') || post.user.uploadedImage.startsWith('https://')) ? (
                  <Image source={{ uri: post.user.uploadedImage }} style={styles.threadAvatarImage} />
                ) : (
                  <View style={styles.threadDefaultAvatar}>
                    <Ionicons name="person" size={20} color="#FFFFFF" />
                  </View>
                )}
              </View>
              <View style={styles.threadUserDetails}>
                <Text style={styles.threadUsername}>
                  {post.user?.username || 'User'}
                </Text>
                <Text style={styles.threadTimestamp}>
                  {formatTimeAgo(post.createdAt || post.timestamp)}
                </Text>
              </View>
            </AnimatedButton>
          </View>

          {/* Content */}
          <View style={styles.threadContent}>
            <Text style={styles.threadWorkoutName}>
              {post.workout?.name || 'Workout'}
            </Text>

            {post.caption && (
              <Text style={styles.threadCaption}>{post.caption}</Text>
            )}

            <View style={styles.threadStatsRow}>
              <View style={styles.threadStatItem}>
                <Ionicons name="time" size={14} color="#8E8E93" />
                <Text style={styles.threadStatText}>
                  {formatTimeForPost(post.workout?.duration || 0)}
                </Text>
              </View>
              <View style={styles.threadStatItem}>
                <Ionicons name="barbell" size={14} color="#8E8E93" />
                <Text style={styles.threadStatText}>
                  {post.workout?.exercises?.length || 0} exercises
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
                color={isLiked ? "#FF6B6B" : "#8E8E93"} 
              />
              {currentLikesCount > 0 && (
                <Text style={styles.threadActionCount}>{currentLikesCount}</Text>
              )}
            </AnimatedButton>

            {/* Comment Button */}
            <AnimatedButton 
              style={styles.threadActionButtonVertical}
              onPress={() => {
                // TODO: Add comments functionality if needed
              }}
            >
              <Ionicons name="chatbubble" size={22} color="#8E8E93" />
              {(post.comments || 0) > 0 && (
                <Text style={styles.threadActionCount}>{post.comments || 0}</Text>
              )}
            </AnimatedButton>

            {/* View Button */}
            <AnimatedButton 
              style={styles.threadActionButtonVertical}
              onPress={() => navigation.navigate('WorkoutRoutineView', { post })}
            >
              <Ionicons name="eye-outline" size={22} color="#8E8E93" />
            </AnimatedButton>
          </View>
        </View>

        {/* Close Button */}
        <AnimatedButton 
          style={styles.closeButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="close" size={28} color="#FFFFFF" />
        </AnimatedButton>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
  },
  settingsButton: {
  },
  settingsText: {
    fontSize: dimensions.fontSize.md,
    fontWeight: '600',
    color: '#FFFFFF',
    textDecorationLine: 'underline',
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: dimensions.padding.md,
    paddingTop: RESPONSIVE.height(60),
    paddingBottom: RESPONSIVE.padding(20),
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  title: {
    fontSize: dimensions.fontSize.xxxl,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
    paddingHorizontal: dimensions.padding.md,
    paddingTop: RESPONSIVE.height(60),
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  settingsButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: RESPONSIVE.padding(12),
    paddingVertical: dimensions.padding.sm,
    borderRadius: RESPONSIVE.borderRadius(20),
  },
  editProfileButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: dimensions.padding.md,
    paddingVertical: dimensions.padding.sm,
    borderRadius: RESPONSIVE.borderRadius(20),
  },
  editProfileText: {
    color: '#FFFFFF',
    fontSize: dimensions.fontSize.md,
    fontWeight: '600',
  },
  // Loading and Empty States
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: dimensions.padding.md,
  },
  loadingText: {
    fontSize: dimensions.fontSize.md,
    color: '#9CA3AF',
    marginTop: dimensions.padding.md,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: dimensions.padding.md,
  },
  emptyTitle: {
    fontSize: dimensions.fontSize.xxl,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: dimensions.padding.md,
    marginBottom: dimensions.padding.sm,
  },
  emptyDescription: {
    fontSize: dimensions.fontSize.md,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: RESPONSIVE.lineHeight(dimensions.fontSize.md),
  },
  // Profile Info
  profileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: RESPONSIVE.padding(40),
    marginBottom: RESPONSIVE.padding(24),
  },
  profileImage: {
    width: dimensions.image.profile.xl,
    height: dimensions.image.profile.xl,
    marginRight: dimensions.padding.md,
    backgroundColor: 'transparent',
  },
  profileInitials: {
    fontSize: dimensions.fontSize.huge,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  profileUploadedImage: {
    width: dimensions.image.profile.xl,
    height: dimensions.image.profile.xl,
    borderRadius: RESPONSIVE.width(40),
    backgroundColor: 'transparent',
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
    color: '#FFFFFF',
  },
  profileBio: {
    fontSize: dimensions.fontSize.md,
    color: '#8E8E93',
    marginBottom: dimensions.padding.md,
    lineHeight: RESPONSIVE.lineHeight(dimensions.fontSize.md),
    letterSpacing: -0.2,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 60,
    marginBottom: RESPONSIVE.padding(12),
  },
  statNumber: {
    fontSize: dimensions.fontSize.xxl,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: dimensions.padding.xs,
  },
  statLabel: {
    fontSize: dimensions.fontSize.sm,
    color: '#8E8E93',
  },
  socialStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: dimensions.padding.md,
  },
  socialStatItem: {
    alignItems: 'center',
  },
  socialStatNumber: {
    fontSize: dimensions.fontSize.xl,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: dimensions.padding.xs,
    letterSpacing: -0.3,
  },
  socialStatLabel: {
    fontSize: dimensions.fontSize.sm,
    color: '#8E8E93',
    fontWeight: '500',
    letterSpacing: -0.2,
  },
  // Time Analytics
  timeAnalyticsSection: {
    marginBottom: RESPONSIVE.padding(24),
  },
  timeAnalyticsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: dimensions.padding.md,
  },
  timeStatsContainer: {
    flexDirection: 'row',
    gap: RESPONSIVE.padding(12),
    marginBottom: RESPONSIVE.padding(20),
  },
  timeStatCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: RESPONSIVE.borderRadius(16),
    padding: RESPONSIVE.padding(20),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: RESPONSIVE.padding(2) },
    shadowOpacity: 0.1,
    shadowRadius: RESPONSIVE.padding(4),
    elevation: 3,
  },
  timeStatValue: {
    fontSize: dimensions.fontSize.xxl,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: dimensions.padding.xs,
    textAlign: 'center',
  },
  timeStatLabel: {
    fontSize: dimensions.fontSize.sm,
    color: '#8E8E93',
    textAlign: 'center',
  },
  timeFilter: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: RESPONSIVE.padding(12),
    paddingVertical: dimensions.padding.sm,
    borderRadius: RESPONSIVE.borderRadius(12),
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  timeFilterText: {
    fontSize: dimensions.fontSize.md,
    fontWeight: '500',
    color: '#FFFFFF',
    marginRight: RESPONSIVE.padding(6),
  },
  // Chart
  chartContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: RESPONSIVE.borderRadius(16),
    padding: RESPONSIVE.padding(20),
    marginBottom: RESPONSIVE.padding(20),
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: RESPONSIVE.padding(2) },
    shadowOpacity: 0.1,
    shadowRadius: RESPONSIVE.padding(4),
    elevation: 3,
  },
  chartTitle: {
    fontSize: dimensions.fontSize.xl,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: dimensions.padding.md,
  },
  chart: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    height: RESPONSIVE.height(120),
  },
  chartBarContainer: {
    alignItems: 'center',
    flex: 1,
  },
  chartBar: {
    width: RESPONSIVE.width(20),
    borderRadius: RESPONSIVE.borderRadius(10),
    marginBottom: dimensions.padding.sm,
  },
  chartBarLabel: {
    fontSize: 11,
    color: '#8E8E93',
    fontWeight: '500',
    letterSpacing: -0.1,
  },
  chartFilters: {
    flexDirection: 'row',
    gap: 8,
  },
  filterButton: {
    flex: 1,
    backgroundColor: '#2C2C2E',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  filterButtonActive: {
    backgroundColor: '#FFFFFF',
  },
  filterButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#8E8E93',
    letterSpacing: -0.2,
  },
  filterButtonTextActive: {
    fontSize: 15,
    fontWeight: '600',
    color: '#000000',
    letterSpacing: -0.2,
  },
  // Dashboard
  dashboardSection: {
    marginBottom: RESPONSIVE.padding(24),
  },
  sectionTitle: {
    fontSize: dimensions.fontSize.xl,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: dimensions.padding.md,
  },
  dashboardGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: RESPONSIVE.padding(12),
  },
  dashboardItem: {
    width: '48%',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: RESPONSIVE.borderRadius(16),
    padding: RESPONSIVE.padding(20),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: RESPONSIVE.padding(12),
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: RESPONSIVE.padding(1) },
    shadowOpacity: 0.05,
    shadowRadius: RESPONSIVE.padding(2),
    elevation: 2,
    minHeight: 80, // Ensure consistent height for icon centering
  },
  dashboardText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginTop: 12,
    textAlign: 'center',
  },
  // Workouts
  workoutsSection: {
    marginBottom: 24,
  },
  workoutCardWrapper: {
    // Animated wrapper for workout cards
  },
  workoutCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: RESPONSIVE.borderRadius(16),
    padding: RESPONSIVE.padding(20),
    marginBottom: dimensions.padding.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: RESPONSIVE.padding(2) },
    shadowOpacity: 0.1,
    shadowRadius: RESPONSIVE.padding(4),
    elevation: 3,
  },
  workoutHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: RESPONSIVE.padding(12),
  },
  workoutInfo: {
    flex: 1,
  },
  workoutName: {
    fontSize: dimensions.fontSize.xl,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: dimensions.padding.xs,
  },
  workoutDate: {
    fontSize: dimensions.fontSize.md,
    color: '#8E8E93',
  },
  workoutMenu: {
    padding: dimensions.padding.xs,
  },
  workoutStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileStatItem: {
    alignItems: 'center',
  },
  statText: {
    fontSize: dimensions.fontSize.md,
    color: '#8E8E93',
    marginLeft: RESPONSIVE.padding(6),
  },
  // New Workout Card Styles
  workoutCardNew: {
    backgroundColor: 'transparent',
    padding: RESPONSIVE.padding(20),
    paddingBottom: RESPONSIVE.padding(16),
  },
  workoutSeparator: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginVertical: RESPONSIVE.padding(8),
  },
  workoutCardHeaderNew: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: RESPONSIVE.padding(16),
  },
  workoutCardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  workoutProfilePicture: {
    marginRight: RESPONSIVE.padding(12),
  },
  workoutHeaderText: {
    flex: 1,
  },
  workoutUsername: {
    fontSize: dimensions.fontSize.lg,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: RESPONSIVE.padding(4),
  },
  workoutDateNew: {
    fontSize: dimensions.fontSize.sm,
    color: '#8E8E93',
    fontWeight: '500',
    marginBottom: RESPONSIVE.padding(4),
  },
  workoutRoutineName: {
    fontSize: dimensions.fontSize.md,
    color: '#FFFFFF',
    fontWeight: '600',
    marginTop: RESPONSIVE.padding(4),
  },
  workoutMenuNew: {
    padding: RESPONSIVE.padding(4),
    paddingHorizontal: RESPONSIVE.padding(8),
  },
  workoutStatsNew: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: RESPONSIVE.padding(16),
    paddingTop: RESPONSIVE.padding(16),
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  workoutStatItemNew: {
    alignItems: 'flex-start',
  },
  workoutStatLabel: {
    fontSize: dimensions.fontSize.sm,
    color: '#8E8E93',
    marginBottom: RESPONSIVE.padding(4),
    fontWeight: '500',
  },
  workoutStatValue: {
    fontSize: dimensions.fontSize.lg,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  workoutRecordsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: RESPONSIVE.padding(4),
  },
  workoutExercisesList: {
    marginBottom: RESPONSIVE.padding(12),
  },
  workoutExerciseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: RESPONSIVE.padding(12),
  },
  workoutExerciseImageContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
    marginRight: RESPONSIVE.padding(12),
    backgroundColor: '#2C2C2E',
    justifyContent: 'center',
    alignItems: 'center',
  },
  workoutExerciseImage: {
    width: '100%',
    height: '100%',
  },
  workoutExerciseIcon: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  workoutExerciseIconPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
  },
  workoutStatsBar: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 0,
    paddingVertical: 10,
    backgroundColor: '#000000',
    marginHorizontal: 0,
    marginBottom: 12,
  },
  workoutStatItemBar: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  workoutStatSeparator: {
    width: 1,
    height: 40,
    backgroundColor: '#2C2C2E',
    marginHorizontal: 8,
  },
  workoutStatValueBar: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 2,
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  workoutStatLabelBar: {
    fontSize: 11,
    fontWeight: '500',
    color: '#8E8E93',
    letterSpacing: -0.2,
    textAlign: 'center',
  },
  workoutExpandText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  workoutExercisesExpanded: {
    marginTop: 8,
    paddingHorizontal: 0,
  },
  workoutExerciseCard: {
    backgroundColor: 'transparent',
    paddingHorizontal: 0,
    paddingVertical: 8,
    marginHorizontal: 0,
    width: '100%',
    alignSelf: 'stretch',
  },
  workoutExerciseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 16,
  },
  workoutExerciseTitleContainer: {
    flex: 1,
  },
  workoutExerciseTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  workoutSetsTable: {
    marginBottom: 16,
    width: '100%',
    marginHorizontal: 0,
    alignSelf: 'stretch',
    position: 'relative',
    left: 0,
    right: 0,
  },
  workoutSetsHeader: {
    flexDirection: 'row',
    marginBottom: 0,
    marginHorizontal: 0,
    paddingHorizontal: 0,
    paddingVertical: 8,
    backgroundColor: '#000000',
    width: '100%',
  },
  workoutSetsHeaderText: {
    flex: 1,
    fontSize: 10,
    fontWeight: '600',
    color: '#9CA3AF',
    textAlign: 'center',
    paddingHorizontal: 0,
  },
  workoutSetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 0,
    marginHorizontal: 0,
    backgroundColor: '#000000',
    width: '100%',
  },
  workoutSetRowAlternate: {
    backgroundColor: '#1C1C1E',
  },
  workoutSetNumberContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 32,
    paddingHorizontal: 0,
  },
  workoutSetTypeIndicator: {
    width: 36,
    height: 36,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  workoutWarmupSetIndicator: {
    backgroundColor: 'transparent',
  },
  workoutNormalSetIndicator: {
    backgroundColor: 'transparent',
  },
  workoutFailureSetIndicator: {
    backgroundColor: 'transparent',
  },
  workoutDropsetSetIndicator: {
    backgroundColor: 'transparent',
  },
  workoutSetTypeText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  workoutWarmupSetText: {
    color: '#F59E0B',
  },
  workoutNormalSetText: {
    color: '#FFFFFF',
  },
  workoutFailureSetText: {
    color: '#EF4444',
  },
  workoutDropsetSetText: {
    color: '#3B82F6',
  },
  workoutWeightInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 0,
  },
  workoutRepInputContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 0,
  },
  workoutSetInput: {
    width: '100%',
    backgroundColor: 'transparent',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 2,
    fontSize: 16,
    color: '#FFFFFF',
    textAlign: 'center',
    borderWidth: 0,
    minHeight: 32,
    textAlignVertical: 'center',
    fontWeight: '600',
  },
  workoutExerciseText: {
    fontSize: dimensions.fontSize.md,
    color: '#FFFFFF',
    fontWeight: '500',
    flex: 1,
  },
  workoutSeeMoreButton: {
    alignItems: 'center',
    paddingVertical: RESPONSIVE.padding(12),
  },
  workoutSeeMoreText: {
    fontSize: dimensions.fontSize.sm,
    color: '#8E8E93',
    fontWeight: '500',
  },
  emptyWorkoutsContainer: {
    alignItems: 'center',
    paddingVertical: RESPONSIVE.padding(30),
  },
  emptyWorkoutsText: {
    fontSize: dimensions.fontSize.md,
    color: '#8E8E93',
    textAlign: 'center',
  },
  // Tab Navigation Styles
  tabContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: RESPONSIVE.padding(40),
    marginBottom: RESPONSIVE.padding(20),
    paddingVertical: RESPONSIVE.padding(12),
    borderBottomWidth: 1,
    borderBottomColor: '#2A2A2A',
  },
  tabButton: {
    paddingVertical: dimensions.padding.sm,
    paddingHorizontal: dimensions.padding.md,
    position: 'relative',
  },
  tabButtonText: {
    fontSize: dimensions.fontSize.lg,
    fontWeight: '600',
    color: '#8E8E93',
  },
  tabButtonTextActive: {
    color: '#FFFFFF',
  },
  tabUnderline: {
    position: 'absolute',
    bottom: RESPONSIVE.padding(-13),
    left: 0,
    right: 0,
    height: RESPONSIVE.padding(3),
    backgroundColor: '#FFFFFF',
    borderRadius: RESPONSIVE.padding(2),
  },
  // Posts Tab Styles (matching gym feed exactly)
  postsSection: {
    marginBottom: RESPONSIVE.padding(20),
  },
  postsProfileInfo: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: RESPONSIVE.borderRadius(16),
    padding: RESPONSIVE.padding(20),
    marginBottom: dimensions.padding.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: RESPONSIVE.padding(2) },
    shadowOpacity: 0.1,
    shadowRadius: RESPONSIVE.padding(4),
    elevation: 3,
  },
  postsProfileHeader: {
    marginBottom: dimensions.padding.md,
  },
  postsProfileBio: {
    fontSize: dimensions.fontSize.md,
    color: '#8E8E93',
    lineHeight: RESPONSIVE.lineHeight(dimensions.fontSize.md),
    marginTop: RESPONSIVE.padding(12),
  },
  socialLinksContainer: {
    flexDirection: 'row',
    marginTop: RESPONSIVE.padding(12),
    gap: dimensions.padding.md,
  },
  socialLinkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2C2C2E',
    paddingHorizontal: RESPONSIVE.padding(12),
    paddingVertical: dimensions.padding.sm,
    borderRadius: RESPONSIVE.borderRadius(20),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: RESPONSIVE.padding(1) },
    shadowOpacity: 0.2,
    shadowRadius: RESPONSIVE.padding(4),
    elevation: 2,
  },
  socialLinkText: {
    fontSize: dimensions.fontSize.md,
    color: '#8E8E93',
    marginLeft: RESPONSIVE.padding(6),
    fontWeight: '500',
    letterSpacing: -0.2,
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
    fontSize: dimensions.fontSize.xl,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: dimensions.padding.xs,
  },
  postsSocialStatLabel: {
    fontSize: dimensions.fontSize.sm,
    color: '#8E8E93',
  },
  gymFeedPostContainer: {
    backgroundColor: '#000000',
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#1F2937',
    paddingBottom: 16,
  },
  gymFeedPostHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  gymFeedUserInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  gymFeedProfilePicture: {
    width: RESPONSIVE.width(40),
    height: RESPONSIVE.width(40),
    borderRadius: RESPONSIVE.width(20),
    backgroundColor: '#808080',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: RESPONSIVE.padding(12),
  },
  gymFeedProfileEmoji: {
    fontSize: dimensions.fontSize.xxl,
  },
  gymFeedProfileImage: {
    width: RESPONSIVE.width(40),
    height: RESPONSIVE.width(40),
    borderRadius: RESPONSIVE.width(20),
  },
  gymFeedUserDetails: {
    flex: 1,
  },
  gymFeedUsernameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  gymFeedUsername: {
    fontSize: dimensions.fontSize.md,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  gymFeedVerifiedIcon: {
    marginLeft: dimensions.padding.xs,
  },
  deleteButton: {
    padding: dimensions.padding.sm,
    borderRadius: RESPONSIVE.borderRadius(20),
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
  },
  gymFeedHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  gymFeedWorkoutBreakdownButton: {
    backgroundColor: '#1C1C1E',
    paddingHorizontal: RESPONSIVE.padding(14),
    paddingVertical: dimensions.padding.sm,
    borderRadius: RESPONSIVE.borderRadius(18),
    marginRight: dimensions.padding.sm,
    alignItems: 'center',
    borderWidth: 0.5,
    borderColor: '#333333',
  },
  gymFeedWorkoutBreakdownText: {
    fontSize: dimensions.fontSize.sm,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  gymFeedLocation: {
    fontSize: dimensions.fontSize.md,
    color: '#9CA3AF',
    marginTop: RESPONSIVE.padding(2),
  },
  gymFeedImageContainer: {
    position: 'relative',
  },
  gymFeedPostImage: {
    width: '100%',
    height: RESPONSIVE.height(300),
    backgroundColor: '#808080',
  },
  gymFeedWorkoutOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    padding: dimensions.padding.md,
  },
  gymFeedWorkoutName: {
    fontSize: dimensions.fontSize.xl,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  gymFeedWorkoutDuration: {
    fontSize: dimensions.fontSize.md,
    color: '#FFFFFF',
    marginTop: dimensions.padding.xs,
  },
  gymFeedActionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: dimensions.padding.md,
    paddingVertical: RESPONSIVE.padding(12),
  },
  gymFeedLeftActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  gymFeedLikesCount: {
    fontSize: dimensions.fontSize.md,
    fontWeight: '600',
    color: '#FFFFFF',
    paddingHorizontal: dimensions.padding.md,
    paddingBottom: dimensions.padding.sm,
  },
  gymFeedCaptionContainer: {
    paddingHorizontal: dimensions.padding.md,
    paddingBottom: dimensions.padding.sm,
  },
  gymFeedCaption: {
    fontSize: dimensions.fontSize.md,
    color: '#FFFFFF',
    lineHeight: RESPONSIVE.lineHeight(dimensions.fontSize.md),
  },
  gymFeedCaptionUsername: {
    fontWeight: '600',
  },
  gymFeedTimestamp: {
    fontSize: dimensions.fontSize.sm,
    color: '#9CA3AF',
    paddingHorizontal: dimensions.padding.md,
    paddingBottom: dimensions.padding.md,
  },
  emptyPostsContainer: {
    alignItems: 'center',
    paddingVertical: RESPONSIVE.padding(40),
    paddingHorizontal: dimensions.padding.md,
  },
  emptyPostsTitle: {
    fontSize: dimensions.fontSize.xl,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: dimensions.padding.sm,
    textAlign: 'center',
  },
  emptyPostsText: {
    fontSize: dimensions.fontSize.md,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: RESPONSIVE.lineHeight(dimensions.fontSize.md),
  },
  // Post styles (matching WorkoutFeedScreen)
  postContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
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
  profilePicture: {
    width: 32,
    height: 32,
    marginRight: 12,
  },
  userDetails: {
    flex: 1,
  },
  usernameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  username: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  verifiedIcon: {
    marginLeft: 4,
  },
  timestamp: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 12,
    marginTop: 2,
  },
  location: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTimestamp: {
    fontSize: 12,
    color: '#6B7280',
    marginRight: 12,
  },
  workoutBreakdownButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginRight: 8,
  },
  workoutBreakdownText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
  },
  deleteButton: {
    padding: 4,
  },
  imageContainer: {
    marginBottom: 12,
    marginHorizontal: -16, // Extend to card edges
    borderRadius: 0, // Remove border radius for full width
    overflow: 'hidden',
  },
  postImage: {
    width: '100%',
    height: 200,
    resizeMode: 'contain',
    backgroundColor: '#000000',
  },
  routineOverlay: {
    position: 'absolute',
    top: 16,
    left: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  routineName: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  timeOverlay: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  timeText: {
    color: '#FFFFFF',
    fontSize: 14,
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
    padding: 4,
  },
  likesCountInline: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginLeft: 4,
  },
  captionContainer: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  caption: {
    fontSize: 16,
    color: '#FFFFFF',
    lineHeight: 20,
  },
  // Twitter Post Styles
  twitterPostContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  twitterContent: {
    paddingVertical: 8,
  },
  twitterWorkoutInfo: {
    marginBottom: 8,
  },
  twitterWorkoutName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 6,
  },
  twitterWorkoutStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  twitterStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 10,
  },
  twitterStatText: {
    fontSize: 11,
    color: '#FFFFFF',
    marginLeft: 3,
    fontWeight: '500',
  },
  twitterCaptionContainer: {
    marginBottom: 8,
  },
  twitterCaption: {
    fontSize: 15,
    color: '#FFFFFF',
    lineHeight: 18,
  },
  twitterActionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  twitterLikesCount: {
    fontSize: 13,
    fontWeight: '500',
    color: '#FFFFFF',
    marginLeft: 4,
  },
  // Grid Styles
  postsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: width,
    marginLeft: -20,
    marginRight: -20,
    paddingHorizontal: 0,
  },
  gridItemWrapper: {
    // Animated wrapper for grid items
  },
  gridItem: {
    width: (width - dimensions.padding.md * 2) / 3,
    height: (width - dimensions.padding.md * 2) / 3,
    margin: dimensions.padding.xs,
    borderRadius: RESPONSIVE.borderRadius(8),
    overflow: 'hidden',
    backgroundColor: '#1C1C1E',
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
    backgroundColor: '#2A2A2A',
    padding: dimensions.padding.sm,
  },
  gridWorkoutName: {
    fontSize: dimensions.fontSize.sm,
    fontWeight: '600',
    color: '#8E8E93',
    textAlign: 'center',
    marginTop: dimensions.padding.sm,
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
    resizeMode: 'contain',
    backgroundColor: '#000000',
  },
  fullScreenCloseButton: {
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
  // TikTok-style Post (with image)
  tiktokBottomOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
    paddingBottom: 75,
    backgroundColor: 'transparent',
  },
  tiktokLeftInfo: {
    flex: 1,
    marginRight: 16,
  },
  tiktokUserInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  tiktokAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 8,
    backgroundColor: '#2A2A2A',
    overflow: 'hidden',
  },
  tiktokAvatarImage: {
    width: '100%',
    height: '100%',
  },
  tiktokDefaultAvatar: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#2A2A2A',
  },
  tiktokUsername: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  tiktokWorkoutName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  tiktokCaption: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 20,
    marginBottom: 12,
  },
  tiktokStatsRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 8,
  },
  tiktokStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tiktokStatText: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  tiktokTimestamp: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
  },
  tiktokRightActions: {
    alignItems: 'center',
    gap: 24,
  },
  tiktokActionButton: {
    alignItems: 'center',
  },
  // Recommended Users Carousel
  recommendedSection: {
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#2A2A2A',
  },
  recommendedSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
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
    borderColor: '#3A3A3A',
  },
  recommendedUsername: {
    fontSize: 12,
    color: '#FFFFFF',
    marginBottom: 8,
    textAlign: 'center',
    maxWidth: 80,
  },
  followButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#007AFF',
    minWidth: 70,
    alignItems: 'center',
  },
  followingButton: {
    backgroundColor: '#2A2A2A',
    borderWidth: 1,
    borderColor: '#3A3A3A',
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
    color: '#FFFFFF',
  },
  tiktokActionText: {
    fontSize: 12,
    color: '#FFFFFF',
    marginTop: 4,
  },
  // Thread-style Post (no image) - Dark Theme
  threadPostContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000000',
    paddingHorizontal: 20,
  },
  threadPostCard: {
    backgroundColor: '#1C1C1E',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 600,
    borderWidth: 1,
    borderColor: '#2A2A2A',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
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
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
    backgroundColor: '#2A2A2A',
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
    backgroundColor: '#2A2A2A',
  },
  threadUserDetails: {
    flex: 1,
  },
  threadUsername: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  threadTimestamp: {
    fontSize: 14,
    color: '#8E8E93',
  },
  threadContent: {
    marginBottom: 16,
  },
  threadWorkoutName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  threadCaption: {
    fontSize: 15,
    color: '#E5E5EA',
    lineHeight: 22,
    marginBottom: 16,
  },
  threadStatsRow: {
    flexDirection: 'row',
    gap: 16,
  },
  threadStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#2A2A2A',
  },
  threadStatText: {
    fontSize: 14,
    color: '#8E8E93',
    fontWeight: '500',
  },
  threadActions: {
    flexDirection: 'row',
    gap: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  threadActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  threadActionButtonVertical: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  threadActionText: {
    color: '#8E8E93',
    fontSize: 14,
    fontWeight: '500',
  },
  threadActionCount: {
    fontSize: 12,
    fontWeight: '600',
    color: '#8E8E93',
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
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    zIndex: 20,
  },
  menuOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuContainer: {
    backgroundColor: '#000000',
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
  menuItemText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  menuItemTextDelete: {
    fontSize: 16,
    fontWeight: '600',
    color: '#EF4444',
  },
});
