import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Dimensions, 
  TouchableOpacity, 
  ScrollView, 
  Image, 
  Alert,
  RefreshControl,
  ActivityIndicator,
  Modal,
  TextInput,
  FlatList,
  Animated,
  Easing
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useFirebase } from '../context/FirebaseContext';
import { useSubscription } from '../context/SubscriptionContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ReportModal from '../components/ReportModal';
import ProfilePicture from '../components/ProfilePicture';
import firebaseService from '../services/firebaseService';
import AnimatedButton from '../components/AnimatedButton';
import AnimatedFoodItem from '../components/AnimatedFoodItem';
import { useScreenAnimation } from '../utils/useScreenAnimation';
import { RESPONSIVE, getResponsiveDimensions } from '../utils/responsive';
import CommentsPopup from '../components/CommentsPopup';

const { width, height } = Dimensions.get('window');
const dimensions = getResponsiveDimensions();

export default function WorkoutFeedScreen({ navigation }) {
  const { user, isAuthenticated } = useFirebase();
  const { fadeAnim, slideAnim } = useScreenAnimation();
  const [workoutPosts, setWorkoutPosts] = useState([]);
  const [loading, setLoading] = useState(true); // Start as true, will be set to false when cache loads or data loads
  const cacheLoadedRef = useRef(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [selectedPostId, setSelectedPostId] = useState(null);
  const [activeTab, setActiveTab] = useState('discover'); // 'discover' or 'following'
  const [followingUsers, setFollowingUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [likedPosts, setLikedPosts] = useState(new Set());
  const [likesCount, setLikesCount] = useState({});
  const [commentsCount, setCommentsCount] = useState({});
  const [selectedPostForComments, setSelectedPostForComments] = useState(null);
  const [showComments, setShowComments] = useState(false);

  useEffect(() => {
    // Load cached data first, then fresh data
    const loadData = async () => {
      const hasCache = await loadCachedWorkoutFeed();
      // Only show loading if no cache was found
      if (!hasCache) {
        await loadWorkoutFeed();
      } else {
        // Load fresh data in background without showing loading
        loadWorkoutFeed(false);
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
      const hasCache = await loadCachedWorkoutFeed();
      // Always load fresh data in background when switching tabs
      loadWorkoutFeed(false);
    };
    loadData();
  }, [activeTab]);

  useFocusEffect(
    React.useCallback(() => {
      // Load cached data first for instant display
      const loadData = async () => {
        await loadCachedWorkoutFeed();
        // Then refresh with fresh data in background
        loadWorkoutFeed(false);
      };
      loadData();
    }, [])
  );

  useEffect(() => {
    const checkForUpdates = async () => {
      try {
        const lastUpdate = await AsyncStorage.getItem('@postsUpdated');
        if (lastUpdate) {
          await AsyncStorage.removeItem('@postsUpdated');
          loadWorkoutFeed();
        }
      } catch (error) {
        console.error('Error checking for post updates:', error);
      }
    };

    const interval = setInterval(checkForUpdates, 2000);
    return () => clearInterval(interval);
  }, []);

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
        console.log('📱 Loaded following users from Firebase:', result.data.length);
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

  // Get 5 random suggested users
  const getSuggestedUsers = () => {
    if (allUsers.length === 0) return [];
    // Shuffle array and get first 5
    const shuffled = [...allUsers].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, 5);
  };

  const handleSearch = (query) => {
    setSearchQuery(query);
    // Don't close search screen when query is cleared - only clear results
    
    if (query.length > 0) {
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
    
    navigation.navigate('UserProfile', { 
      userProfile: {
        id: user.id,
        username: user.username,
        profilePicture: user.profilePicture,
        uploadedImage: user.uploadedImage,
        bio: user.bio,
        verified: user.verified,
        followers: Math.floor(Math.random() * 1000) + 100,
        following: Math.floor(Math.random() * 500) + 50,
        totalWorkouts: Math.floor(Math.random() * 200) + 10,
        totalWorkoutTime: Math.floor(Math.random() * 1000) + 100
      }
    });
    clearSearch();
  };

  // Load cached workout feed for instant display
  const loadCachedWorkoutFeed = async () => {
    try {
      const cacheKey = `@workoutFeedCache_${activeTab}`;
      const cachedData = await AsyncStorage.getItem(cacheKey);
      if (cachedData) {
        const parsed = JSON.parse(cachedData);
        const cacheAge = Date.now() - (parsed.timestamp || 0);
        // Use cache if it's less than 5 minutes old
        if (cacheAge < 5 * 60 * 1000 && parsed.posts && parsed.posts.length > 0) {
          console.log('📦 Loading cached workout feed:', parsed.posts.length, 'posts');
          // Set all cached data immediately
          setWorkoutPosts(parsed.posts || []);
          setLikesCount(parsed.likesCount || {});
          setCommentsCount(parsed.commentsCount || {});
          setLikedPosts(new Set(parsed.likedPosts || []));
          setLoading(false); // Don't show loading if we have cache
          return true; // Cache found and loaded
        }
      }
      // No cache or cache expired - only set loading if we don't have posts yet
      if (workoutPosts.length === 0) {
        setLoading(true);
      }
      return false; // No cache found
    } catch (error) {
      console.error('Error loading cached workout feed:', error);
      // Only set loading if we don't have posts yet
      if (workoutPosts.length === 0) {
        setLoading(true);
      }
      return false;
    }
  };

  const loadWorkoutFeed = async (showLoading = true) => {
    try {
      // Only show loading if cache wasn't loaded and showLoading is true
      if (showLoading && !cacheLoadedRef.current) {
        setLoading(true);
      }
      
      const result = await firebaseService.workoutService.getWorkoutPosts();
      let posts = [];
      
      if (result.success && result.data) {
        posts = result.data;
        console.log('📱 Loaded workout posts from Firebase:', posts.length);
      } else {
        posts = [];
      }
      
      let filteredPosts = [];
      
      if (!isSearching) {
        if (activeTab === 'discover') {
          filteredPosts = posts.filter(post => post.user?.isPublic === true);
        } else if (activeTab === 'following') {
          const followingIds = followingUsers.map(user => user.id);
          console.log('📋 Following user IDs:', followingIds);
          console.log('📋 Total posts before filter:', posts.length);
          
          filteredPosts = posts.filter(post => {
            const isPublic = post.user?.isPublic === true;
            const isFollowing = followingIds.includes(post.user?.id);
            if (isFollowing) {
              console.log('✅ Found post from followed user:', post.user?.username);
            }
            return isPublic && isFollowing;
          });
          
          console.log('📋 Filtered posts for following tab:', filteredPosts.length);
        }
      }
      
      setWorkoutPosts(filteredPosts);
      
      // Initialize likes count and comments count for each post (ensure it's a number)
      const initialLikesCount = {};
      const initialCommentsCount = {};
      filteredPosts.forEach(post => {
        // Use Firestore document ID (post.id) and ensure likes is a number
        const postId = post.id;
        const likes = typeof post.likes === 'number' ? post.likes : 0;
        const comments = typeof post.comments === 'number' ? post.comments : 0;
        initialLikesCount[postId] = likes;
        initialCommentsCount[postId] = comments;
        console.log(`📊 Workout post ${postId} - likes: ${likes}, comments: ${comments}`);
      });
      setLikesCount(prev => ({ ...prev, ...initialLikesCount })); // Merge with existing to preserve optimistic updates
      setCommentsCount(prev => ({ ...prev, ...initialCommentsCount })); // Merge with existing to preserve optimistic updates
      console.log('📊 Total workout likes count initialized:', Object.keys(initialLikesCount).length);
      console.log('📊 Total workout comments count initialized:', Object.keys(initialCommentsCount).length);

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
        const cacheKey = `@workoutFeedCache_${activeTab}`;
        await AsyncStorage.setItem(cacheKey, JSON.stringify({
          posts: filteredPosts,
          likesCount: initialLikesCount,
          commentsCount: initialCommentsCount,
          likedPosts: Array.from(currentLikedPosts),
          timestamp: Date.now()
        }));
        console.log('💾 Cached workout feed data');
      } catch (cacheError) {
        console.error('Error caching workout feed:', cacheError);
      }
    } catch (error) {
      console.error('Error loading workout feed:', error);
    } finally {
      if (showLoading) {
        setLoading(false);
      }
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadWorkoutFeed();
    setRefreshing(false);
  };

  const handleReport = async (postId, reason) => {
    if (selectedPostId) {
      const post = workoutPosts.find(p => p.id === selectedPostId);
      if (post) {
        const newReportCount = (post.reports || 0) + 1;
        
        if (newReportCount >= 3) {
          // Delete from Firebase
          try {
            const result = await firebaseService.workoutService.deleteWorkoutPost(selectedPostId);
            if (result.success) {
              console.log('✅ Workout post deleted from Firebase due to 3 reports:', selectedPostId);
              // Remove from local state
              setWorkoutPosts(prevPosts => prevPosts.filter(p => p.id !== selectedPostId));
              Alert.alert('Post Removed', 'This post has been removed due to multiple reports.');
            } else {
              console.error('❌ Failed to delete post from Firebase:', result.error);
              // Still remove from local state
              setWorkoutPosts(prevPosts => prevPosts.filter(p => p.id !== selectedPostId));
              Alert.alert('Post Removed', 'This post has been removed due to multiple reports.');
            }
          } catch (error) {
            console.error('❌ Error deleting post from Firebase:', error);
            // Still remove from local state
            setWorkoutPosts(prevPosts => prevPosts.filter(p => p.id !== selectedPostId));
            Alert.alert('Post Removed', 'This post has been removed due to multiple reports.');
          }
        } else {
          // Update report count
          setWorkoutPosts(prevPosts => {
            return prevPosts.map(p => {
              if (p.id === selectedPostId) {
                return { ...p, reports: newReportCount };
              }
              return p;
            });
          });
          Alert.alert('Post Reported', `Report submitted. (${newReportCount}/3 reports)`);
        }
      }
    }
    setShowReportModal(false);
    setSelectedPostId(null);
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

  const handleLike = async (postId) => {
    if (!user?.uid) {
      Alert.alert('Error', 'Please sign in to like posts');
      return;
    }

    console.log('❤️ Liking workout post with ID:', postId);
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
        result = await firebaseService.likesService.unlikePost(user.uid, postId, 'workout');
      } else {
        result = await firebaseService.likesService.likePost(user.uid, postId, 'workout');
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

  const formatTime = (timeInMinutes) => {
    const totalSeconds = Math.floor(timeInMinutes * 60);
    const hours = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    
    if (hours > 0) {
      return `${hours}h ${mins}m ${secs}s`;
    }
    if (mins > 0) {
      return `${mins}m ${secs}s`;
    }
    return `${secs}s`;
  };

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

  // Search Results Component
  const renderSearchResult = (user) => {
    const isFollowing = followingUsers.some(u => u.id === user.id);
    const isCurrentUser = user?.id === user?.uid;

    return (
      <AnimatedButton 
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
              <Ionicons name="checkmark-circle" size={16} color="#8E8E93" style={styles.verifiedIcon} />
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
      </AnimatedButton>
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
      {/* Search View */}
      {isSearching ? (
        <View style={styles.searchView}>
          <View style={styles.searchHeader}>
            <AnimatedButton onPress={clearSearch} style={styles.searchBackButton}>
              <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
            </AnimatedButton>
            <View style={styles.searchBarContainer}>
              <Ionicons name="search" size={20} color="#9CA3AF" style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search users..."
                placeholderTextColor="#9CA3AF"
                value={searchQuery}
                onChangeText={handleSearch}
                autoFocus
                returnKeyType="search"
              />
              {searchQuery.length > 0 && (
                <AnimatedButton onPress={() => handleSearch('')} style={styles.clearButton}>
                  <Ionicons name="close-circle" size={20} color="#9CA3AF" />
                </AnimatedButton>
              )}
            </View>
            <AnimatedButton onPress={clearSearch} style={styles.searchCloseButton}>
              <Ionicons name="close" size={24} color="#FFFFFF" />
            </AnimatedButton>
          </View>

          <ScrollView style={styles.searchResults}>
            {hasActiveSubscription === true && searchResults.length > 0 ? (
              <>
                <View style={styles.searchResultsHeader}>
                  <Text style={styles.searchResultsTitle}>
                    {searchQuery.length > 0 ? 'Users' : 'Suggested'}
                  </Text>
                </View>
                {searchResults.map((user, index) => (
                  <AnimatedFoodItem key={user.id} index={index} style={styles.searchResultWrapper}>
                    {renderSearchResult(user)}
                  </AnimatedFoodItem>
                ))}
              </>
            ) : searchQuery.length > 0 ? (
              <View style={styles.emptySearchContainer}>
                <Ionicons name="search-outline" size={64} color="#6B7280" />
                <Text style={styles.emptySearchTitle}>No Users Found</Text>
                <Text style={styles.emptySearchText}>
                  No users found matching "{searchQuery}"
                </Text>
              </View>
            ) : hasActiveSubscription !== true ? (
              <View style={styles.emptySearchContainer}>
                <Ionicons name="lock-closed" size={64} color="#6B7280" />
                <Text style={styles.emptySearchTitle}>Subscription Required</Text>
                <Text style={styles.emptySearchText}>
                  Subscribe to search and view user profiles
                </Text>
              </View>
            ) : null}
          </ScrollView>
        </View>
      ) : loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#FFFFFF" />
          <Text style={styles.loadingText}>Loading posts...</Text>
        </View>
      ) : workoutPosts.length > 0 ? (
        <>
          {/* Full-screen vertical scrolling feed */}
          <FlatList
            data={workoutPosts}
            renderItem={({ item, index }) => (
              <AnimatedFoodItem index={index} style={styles.postWrapper}>
                <TikTokWorkoutCard 
                  post={item} 
                  onLike={handleLike} 
                  onReport={() => {
                    setSelectedPostId(item.id);
                    setShowReportModal(true);
                  }}
                  likedPosts={likedPosts}
                  likesCount={likesCount}
                  onUserPress={handleUserPress}
                  formatTime={formatTime}
                  navigation={navigation}
                  onCommentsPress={handleCommentsPress}
                  commentsCount={commentsCount}
                />
              </AnimatedFoodItem>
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
                tintColor="#FFFFFF"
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
          <View style={styles.emptyFullContainer}>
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

            {activeTab === 'following' ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>No Posts from Following</Text>
                <Text style={styles.emptyText}>
                  Follow users to see their workout posts here
                </Text>
              </View>
            ) : (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>No Posts Available</Text>
                <Text style={styles.emptyText}>
                  Check back later for workout posts
                </Text>
              </View>
            )}
          </View>

          {/* Search Button Overlay for Empty State */}
          <AnimatedButton 
            style={styles.searchButtonOverlay}
            onPress={() => setIsSearching(true)}
          >
            <Ionicons name="search" size={24} color="#FFFFFF" />
          </AnimatedButton>
        </>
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
      
      {/* Comments Popup */}
      {selectedPostForComments && (
        <CommentsPopup
          visible={showComments}
          post={selectedPostForComments}
          postType="workout"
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

// TikTok-style Workout Post Card Component
const TikTokWorkoutCard = ({ post, onLike, onReport, likedPosts, likesCount, onUserPress, formatTime, navigation, onCommentsPress, commentsCount }) => {
  const isLiked = likedPosts.has(post.id);
  const currentLikesCount = likesCount[post.id] || post.likes || 0;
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

  // Only use image if it's a valid URL (http/https), filter out local URIs
  const isValidImageUrl = post.image && (post.image.startsWith('http://') || post.image.startsWith('https://'));
  const imageSource = isValidImageUrl ? { uri: post.image } : null;
  const hasImage = !!imageSource;
  const captionLength = post.caption ? post.caption.length : 0;
  const shouldShowViewMore = captionLength > 100;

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

  // Thread-style for posts without images
  if (!hasImage) {
    return (
      <View style={styles.tiktokPostCard}>
        <View style={styles.threadPostContainer}>
          <View style={styles.threadPostCard}>
            {/* Header */}
            <View style={styles.threadPostHeader}>
              <AnimatedButton 
                style={styles.threadUserInfo}
                onPress={() => onUserPress(post.user || { 
                  id: post.userId, 
                  username: post.user?.username || 'User',
                  profilePicture: post.user?.profilePicture || 'default',
                  uploadedImage: post.user?.uploadedImage,
                  bio: post.user?.bio,
                  verified: post.user?.verified
                })}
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
              
              <AnimatedButton 
                style={styles.threadMoreButton}
                onPress={onReport}
              >
                <Ionicons name="ellipsis-horizontal" size={20} color="#8E8E93" />
              </AnimatedButton>
            </View>

            {/* Workout Content */}
            <View style={styles.threadContent}>
              <Text style={styles.threadWorkoutName}>
                {post.workout?.name || 'Workout'}
              </Text>
              
              {post.caption && (
                <Text style={styles.threadCaption}>
                  {post.caption}
                </Text>
              )}

              {/* Workout Stats */}
              <View style={styles.threadStatsRow}>
                <View style={styles.threadStatItem}>
                  <Ionicons name="time" size={14} color="#8E8E93" />
                  <Text style={styles.threadStatText}>
                    {formatTime(post.workout?.duration || 0)}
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

              {/* View Button */}
              <AnimatedButton 
                style={styles.threadActionButtonVertical}
                onPress={() => navigation.navigate('WorkoutRoutineView', { post })}
              >
                <Ionicons name="eye-outline" size={22} color="#8E8E93" />
              </AnimatedButton>
            </View>
          </View>
        </View>
      </View>
    );
  }

  // TikTok-style for posts with images
  return (
    <TouchableOpacity 
      style={styles.tiktokPostCard}
      activeOpacity={1}
      onPress={handleDoubleTap}
    >
      {/* Background Image */}
      <Image source={imageSource} style={styles.tiktokPostImage} />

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

      {/* More Button (top-left) */}
      <AnimatedButton 
        style={styles.tiktokMoreButton}
        onPress={onReport}
      >
        <Ionicons name="ellipsis-horizontal" size={24} color="#FFFFFF" />
      </AnimatedButton>

      {/* Left Info Section (bottom-left) */}
      <View style={styles.tiktokLeftInfo}>
        {/* User Info */}
        <AnimatedButton 
          style={styles.tiktokUserSection}
          onPress={() => onUserPress(post.user || { 
            id: post.userId, 
            username: post.user?.username || 'User',
            profilePicture: post.user?.profilePicture || 'default',
            uploadedImage: post.user?.uploadedImage,
            bio: post.user?.bio,
            verified: post.user?.verified
          })}
        >
          <View style={styles.tiktokAvatar}>
            {post.user?.uploadedImage && (post.user.uploadedImage.startsWith('http://') || post.user.uploadedImage.startsWith('https://')) ? (
              <Image source={{ uri: post.user.uploadedImage }} style={styles.tiktokAvatarImage} />
            ) : (
              <View style={styles.tiktokDefaultAvatar}>
                <Ionicons name="person" size={16} color="#6B7280" />
              </View>
            )}
          </View>
          <Text style={styles.tiktokUsername}>
            {post.user?.username || 'User'}
          </Text>
        </AnimatedButton>

        {/* Workout Name */}
        <Text style={styles.tiktokWorkoutName}>
          {post.workout?.name || 'Workout'}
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
              <AnimatedButton onPress={() => setIsExpanded(!isExpanded)}>
                <Text style={styles.tiktokViewMore}>
                  {isExpanded ? 'View Less' : 'View More'}
                </Text>
              </AnimatedButton>
            )}
          </View>
        )}

        {/* Workout Stats */}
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

        {/* Timestamp */}
        <Text style={styles.tiktokTimestamp}>
          {formatTimeAgo(post.createdAt || post.timestamp)}
        </Text>
      </View>

      {/* Right Actions Section (bottom-right) */}
      <View style={styles.tiktokRightActions}>
        {/* Like Button - Moved Higher */}
        <AnimatedButton 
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
          <Text style={styles.tiktokActionText}>
            {currentLikesCount > 0 ? currentLikesCount : ''}
          </Text>
        </AnimatedButton>

        {/* Comments Button */}
        <AnimatedButton 
          style={styles.tiktokActionButton}
          onPress={() => {
            if (onCommentsPress) {
              onCommentsPress(post);
            }
          }}
        >
          <Ionicons name="chatbubble" size={32} color="#FFFFFF" />
          {(commentsCount[post.id] || post.comments || 0) > 0 && (
            <Text style={styles.tiktokActionText}>
              {commentsCount[post.id] || post.comments || 0}
            </Text>
          )}
        </AnimatedButton>

        {/* View Workout Button - Moved Below Comments */}
        <AnimatedButton 
          style={styles.tiktokActionButton}
          onPress={() => navigation.navigate('WorkoutRoutineView', { post })}
        >
          <Ionicons name="barbell" size={32} color="#FFFFFF" />
          <Text style={styles.tiktokActionText}>View</Text>
        </AnimatedButton>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000000',
  },
  loadingText: {
    color: '#FFFFFF',
    marginTop: 16,
    fontSize: 16,
  },

  // TikTok Post Card Styles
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
    width: '100%',
    height: '100%',
    resizeMode: 'contain',
    backgroundColor: '#000000',
  },
  tiktokMoreButton: {
    position: 'absolute',
    top: RESPONSIVE.height(60),
    left: dimensions.padding.md,
    width: RESPONSIVE.width(40),
    height: RESPONSIVE.width(40),
    borderRadius: RESPONSIVE.width(20),
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 15,
  },
  tiktokLeftInfo: {
    position: 'absolute',
    bottom: RESPONSIVE.height(120),
    left: dimensions.padding.md,
    right: RESPONSIVE.width(100),
    zIndex: 10,
  },
  tiktokUserSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  tiktokAvatar: {
    width: RESPONSIVE.width(32),
    height: RESPONSIVE.width(32),
    borderRadius: RESPONSIVE.width(16),
    marginRight: dimensions.padding.sm,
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
    color: '#FFFFFF',
    fontSize: dimensions.fontSize.md,
    fontWeight: '600',
  },
  tiktokWorkoutName: {
    fontSize: dimensions.fontSize.xxl,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: dimensions.padding.sm,
  },
  tiktokCaption: {
    fontSize: dimensions.fontSize.md,
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: dimensions.padding.xs,
    lineHeight: RESPONSIVE.lineHeight(dimensions.fontSize.md),
  },
  tiktokViewMore: {
    fontSize: dimensions.fontSize.md,
    color: 'rgba(255, 255, 255, 0.7)',
    fontWeight: '600',
    marginBottom: dimensions.padding.sm,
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
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
    fontWeight: '500',
  },
  tiktokTimestamp: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 12,
  },
  tiktokRightActions: {
    position: 'absolute',
    bottom: 120,
    right: 16,
    alignItems: 'center',
    gap: 24,
    zIndex: 10,
  },
  tiktokActionButton: {
    alignItems: 'center',
    gap: 4,
  },
  tiktokActionButtonTop: {
    marginTop: -40, // Move like button higher
  },
  tiktokActionText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },

  // Thread-style Post (no image)
  threadPostContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000000',
    paddingHorizontal: dimensions.padding.md,
  },
  threadPostCard: {
    backgroundColor: '#1C1C1E',
    borderRadius: RESPONSIVE.borderRadius(16),
    padding: RESPONSIVE.padding(24),
    width: '100%',
    maxWidth: RESPONSIVE.width(600),
    borderWidth: 1,
    borderColor: '#2A2A2A',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: RESPONSIVE.padding(4) },
    shadowOpacity: 0.3,
    shadowRadius: RESPONSIVE.padding(8),
    elevation: 4,
  },
  threadPostHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: dimensions.padding.md,
  },
  threadUserInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  threadAvatar: {
    width: RESPONSIVE.width(40),
    height: RESPONSIVE.width(40),
    borderRadius: RESPONSIVE.width(20),
    marginRight: RESPONSIVE.padding(12),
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
    fontSize: dimensions.fontSize.md,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: RESPONSIVE.padding(2),
  },
  threadTimestamp: {
    fontSize: dimensions.fontSize.md,
    color: '#8E8E93',
  },
  threadMoreButton: {
    padding: dimensions.padding.sm,
  },
  threadContent: {
    marginBottom: dimensions.padding.md,
  },
  threadWorkoutName: {
    fontSize: dimensions.fontSize.xxl,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: RESPONSIVE.padding(12),
  },
  threadCaption: {
    fontSize: dimensions.fontSize.lg,
    color: '#E5E5EA',
    lineHeight: RESPONSIVE.lineHeight(dimensions.fontSize.lg),
    marginBottom: dimensions.padding.md,
  },
  threadStatsRow: {
    flexDirection: 'row',
    gap: dimensions.padding.md,
  },
  threadStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: RESPONSIVE.padding(6),
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    paddingHorizontal: RESPONSIVE.padding(12),
    paddingVertical: dimensions.padding.sm,
    borderRadius: RESPONSIVE.borderRadius(20),
    borderWidth: 1,
    borderColor: '#2A2A2A',
  },
  threadStatText: {
    fontSize: dimensions.fontSize.md,
    color: '#8E8E93',
    fontWeight: '500',
  },
  threadActions: {
    flexDirection: 'row',
    gap: dimensions.padding.md,
    paddingTop: dimensions.padding.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  threadActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: dimensions.padding.sm,
    paddingVertical: dimensions.padding.sm,
    paddingHorizontal: RESPONSIVE.padding(12),
  },
  threadActionButtonVertical: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  threadActionText: {
    color: '#8E8E93',
    fontSize: dimensions.fontSize.md,
    fontWeight: '500',
  },
  threadActionCount: {
    fontSize: 12,
    fontWeight: '600',
    color: '#8E8E93',
  },

  // Top Overlay (Tabs)
  topOverlayTabs: {
    position: 'absolute',
    top: RESPONSIVE.height(60),
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: RESPONSIVE.padding(40),
    paddingHorizontal: dimensions.padding.md,
    paddingVertical: dimensions.padding.md,
    zIndex: 10,
    pointerEvents: 'box-none',
  },
  overlayTabButton: {
    paddingVertical: dimensions.padding.sm,
    paddingHorizontal: dimensions.padding.md,
    position: 'relative',
  },
  overlayTabButtonText: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: dimensions.fontSize.lg,
    fontWeight: '600',
  },
  overlayTabButtonTextActive: {
    color: '#FFFFFF',
  },
  tabUnderline: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: RESPONSIVE.padding(3),
    backgroundColor: '#FFFFFF',
    borderRadius: RESPONSIVE.padding(2),
  },

  // Search Button Overlay
  searchButtonOverlay: {
    position: 'absolute',
    top: RESPONSIVE.height(60),
    right: dimensions.padding.md,
    width: RESPONSIVE.width(44),
    height: RESPONSIVE.width(44),
    borderRadius: RESPONSIVE.width(22),
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 11,
  },

  // Search View
  searchView: {
    flex: 1,
    backgroundColor: '#000000',
  },
  searchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: dimensions.padding.md,
    paddingTop: RESPONSIVE.height(60),
    paddingBottom: dimensions.padding.md,
    backgroundColor: '#000000',
    gap: RESPONSIVE.padding(12),
  },
  searchBackButton: {
    width: RESPONSIVE.width(40),
    height: RESPONSIVE.width(40),
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchBarContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
    borderRadius: RESPONSIVE.borderRadius(12),
    paddingHorizontal: RESPONSIVE.padding(12),
    height: dimensions.buttonHeight.md,
  },
  searchCloseButton: {
    width: RESPONSIVE.width(40),
    height: RESPONSIVE.width(40),
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchIcon: {
    marginRight: dimensions.padding.sm,
  },
  searchInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: dimensions.fontSize.md,
  },
  clearButton: {
    padding: dimensions.padding.xs,
  },
  searchResults: {
    flex: 1,
  },
  searchResultWrapper: {
    // Animated wrapper for search results
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#1A1A1A',
    borderBottomWidth: 1,
    borderBottomColor: '#2A2A2A',
  },
  searchFollowButton: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    marginRight: 8,
  },
  searchFollowButtonActive: {
    backgroundColor: '#2A2A2A',
    borderWidth: 1,
    borderColor: '#4A4A4A',
  },
  searchFollowButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000000',
  },
  searchFollowButtonTextActive: {
    color: '#FFFFFF',
  },
  postWrapper: {
    // Animated wrapper for posts
  },
  searchProfilePicture: {
    width: 48,
    height: 48,
    marginRight: 12,
  },
  searchUserInfo: {
    flex: 1,
  },
  searchUsernameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  searchUsername: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginRight: 6,
  },
  verifiedIcon: {
    marginLeft: 4,
  },
  searchBio: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  searchResultsHeader: {
    paddingHorizontal: dimensions.padding.md,
    paddingTop: dimensions.padding.md,
    paddingBottom: dimensions.padding.sm,
  },
  searchResultsTitle: {
    fontSize: RESPONSIVE.fontSize(16),
    fontWeight: '600',
    color: '#FFFFFF',
  },
  emptySearchContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingTop: 100,
  },
  emptySearchTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySearchText: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
  },

  // Empty State (Full Screen)
  emptyFullContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000000',
    paddingHorizontal: 40,
  },
  emptyCard: {
    backgroundColor: 'transparent',
    alignItems: 'center',
    width: '100%',
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#FFFFFF',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  emptyButton: {
    backgroundColor: '#8E8E93',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  emptyButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
