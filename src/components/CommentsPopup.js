import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Dimensions,
  Alert,
  Keyboard,
  Easing
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFirebase } from '../context/FirebaseContext';
import firebaseService from '../services/firebaseService';
import { userDataService } from '../services/userDataService';
import ProfilePicture from './ProfilePicture';
import { RESPONSIVE } from '../utils/responsive';

const { height } = Dimensions.get('window');

export default function CommentsPopup({ visible, post, postType, onClose, navigation, onCommentAdded }) {
  const { user } = useFirebase();
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [userProfile, setUserProfile] = useState(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [likedComments, setLikedComments] = useState(new Set());
  const [commentLikesCount, setCommentLikesCount] = useState({});
  const slideAnim = useRef(new Animated.Value(height)).current;
  const inputTranslateY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible && post) {
      loadComments();
      loadUserProfile();
      // Slide up animation
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }).start();
    } else {
      // Slide down animation
      Animated.spring(slideAnim, {
        toValue: height,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, post]);

  // Handle keyboard show/hide
  useEffect(() => {
    const keyboardWillShow = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => {
        const height = e.endCoordinates.height;
        setKeyboardHeight(height);
        Animated.timing(inputTranslateY, {
          toValue: -height,
          duration: 250,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }).start();
      }
    );
    const keyboardWillHide = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        setKeyboardHeight(0);
        Animated.timing(inputTranslateY, {
          toValue: 0,
          duration: 250,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }).start();
      }
    );

    return () => {
      keyboardWillShow.remove();
      keyboardWillHide.remove();
    };
  }, []);

  const loadUserProfile = async () => {
    if (!user?.uid) return;
    try {
      const userData = await userDataService.getUserProfile(user.uid);
      if (userData) {
        setUserProfile({
          id: user.uid,
          username: userData.username || 'User',
          profilePicture: userData.profilePicture || 'default',
          uploadedImage: userData.uploadedImage || null
        });
      }
    } catch (error) {
      console.error('Error loading user profile:', error);
    }
  };

  const loadComments = async () => {
    if (!post?.id) return;
    setLoading(true);
    try {
      const result = await firebaseService.commentsService.getPostComments(post.id);
      if (result.success && result.data) {
        // Sort comments by createdAt (newest first)
        const sortedComments = result.data.sort((a, b) => {
          const aTime = a.createdAt?.seconds || (a.createdAt ? new Date(a.createdAt).getTime() / 1000 : 0);
          const bTime = b.createdAt?.seconds || (b.createdAt ? new Date(b.createdAt).getTime() / 1000 : 0);
          return bTime - aTime; // Descending order
        });
        setComments(sortedComments);
        
        // Initialize comment likes count from comment data
        const initialLikesCount = {};
        sortedComments.forEach(comment => {
          const commentId = comment.id;
          const likes = typeof comment.likes === 'number' ? comment.likes : 0;
          initialLikesCount[commentId] = likes;
        });
        setCommentLikesCount(prev => ({ ...prev, ...initialLikesCount }));
        console.log('📊 Comment likes count initialized:', Object.keys(initialLikesCount).length);
        
        // Load user's liked comments from Firebase
        if (user?.uid) {
          const likesResult = await firebaseService.commentLikesService.getUserLikedComments(user.uid);
          if (likesResult.success && likesResult.data) {
            const likedSet = new Set(likesResult.data);
            // Merge with existing to preserve any optimistic updates
            setLikedComments(prev => {
              const merged = new Set(likedSet);
              // Keep any comments that are in prev but not yet in Firebase (optimistic updates)
              prev.forEach(commentId => {
                if (!likedSet.has(commentId) && sortedComments.some(c => c.id === commentId)) {
                  merged.add(commentId);
                }
              });
              return merged;
            });
            console.log('❤️ Loaded user liked comments:', likedSet.size);
          }
        }
      } else {
        setComments([]);
      }
    } catch (error) {
      console.error('Error loading comments:', error);
      // If there's an index error, try without orderBy
      try {
        const result = await firebaseService.commentsService.getPostComments(post.id);
        if (result.success && result.data) {
          setComments(result.data);
          
          // Initialize comment likes count from comment data
          const initialLikesCount = {};
          result.data.forEach(comment => {
            const commentId = comment.id;
            const likes = typeof comment.likes === 'number' ? comment.likes : 0;
            initialLikesCount[commentId] = likes;
          });
          setCommentLikesCount(prev => ({ ...prev, ...initialLikesCount }));
          
          // Load user's liked comments from Firebase
          if (user?.uid) {
            const likesResult = await firebaseService.commentLikesService.getUserLikedComments(user.uid);
            if (likesResult.success && likesResult.data) {
              const likedSet = new Set(likesResult.data);
              // Merge with existing to preserve any optimistic updates
              setLikedComments(prev => {
                const merged = new Set(likedSet);
                // Keep any comments that are in prev but not yet in Firebase (optimistic updates)
                prev.forEach(commentId => {
                  if (!likedSet.has(commentId) && result.data.some(c => c.id === commentId)) {
                    merged.add(commentId);
                  }
                });
                return merged;
              });
            }
          }
        } else {
          setComments([]);
        }
      } catch (retryError) {
        console.error('Error loading comments (retry):', retryError);
        setComments([]);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitComment = async () => {
    if (!newComment.trim() || !user?.uid || !post?.id || !userProfile) return;

    setSubmitting(true);
    try {
      const result = await firebaseService.commentsService.addComment(
        user.uid,
        post.id,
        postType,
        newComment.trim(),
        userProfile
      );

      if (result.success) {
        setNewComment('');
        // Reload comments to show the new one
        await loadComments();
        // Notify parent that a comment was added
        if (onCommentAdded && post?.id) {
          onCommentAdded(post.id);
        }
      } else {
        Alert.alert('Error', result.error || 'Failed to post comment');
      }
    } catch (error) {
      console.error('Error submitting comment:', error);
      Alert.alert('Error', 'Failed to post comment');
    } finally {
      setSubmitting(false);
    }
  };

  const formatTimeAgo = (timestamp) => {
    if (!timestamp) return 'Just now';
    
    const now = new Date();
    let commentTime;
    
    // Handle Firestore Timestamp objects
    if (timestamp && typeof timestamp === 'object' && timestamp.seconds) {
      commentTime = new Date(timestamp.seconds * 1000);
    } else {
      commentTime = new Date(timestamp);
    }
    
    if (isNaN(commentTime.getTime())) return 'Just now';
    
    const diffInSeconds = Math.floor((now - commentTime) / 1000);
    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
    return commentTime.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const handleCommentLike = async (commentId) => {
    if (!user?.uid) {
      Alert.alert('Error', 'Please sign in to like comments');
      return;
    }

    const isCurrentlyLiked = likedComments.has(commentId);
    const currentCount = commentLikesCount[commentId] || 0;
    const newCount = isCurrentlyLiked ? Math.max(0, currentCount - 1) : currentCount + 1;

    // Optimistic update
    setLikedComments(prev => {
      const newSet = new Set(prev);
      if (isCurrentlyLiked) {
        newSet.delete(commentId);
      } else {
        newSet.add(commentId);
      }
      return newSet;
    });

    setCommentLikesCount(prev => ({
      ...prev,
      [commentId]: newCount
    }));

    // Update Firebase
    try {
      let result;
      if (isCurrentlyLiked) {
        result = await firebaseService.commentLikesService.unlikeComment(user.uid, commentId);
      } else {
        result = await firebaseService.commentLikesService.likeComment(user.uid, commentId);
      }

      if (result.success && result.newLikes !== undefined) {
        setCommentLikesCount(prev => ({
          ...prev,
          [commentId]: result.newLikes
        }));
      }
    } catch (error) {
      console.error('Error updating comment like:', error);
      // Revert optimistic update
      setLikedComments(prev => {
        const newSet = new Set(prev);
        if (isCurrentlyLiked) {
          newSet.add(commentId);
        } else {
          newSet.delete(commentId);
        }
        return newSet;
      });
      setCommentLikesCount(prev => ({
        ...prev,
        [commentId]: currentCount
      }));
    }
  };

  const handleUserPress = async (commentUser) => {
    if (!navigation || !commentUser?.id) return;
    
    try {
      onClose();
      
      // Load full user data from Firebase
      const userData = await userDataService.getUserData(commentUser.id);
      
      if (userData) {
        // Navigate with full userProfile object
        navigation.navigate('UserProfile', {
          userProfile: {
            id: commentUser.id,
            username: userData.username || commentUser.username || 'User',
            profilePicture: userData.profilePicture || commentUser.profilePicture || 'default',
            uploadedImage: userData.uploadedImage || commentUser.uploadedImage || null,
            bio: userData.bio || commentUser.bio || '',
            verified: userData.verified || commentUser.verified || false,
            followers: userData.followers || 0,
            following: userData.following || 0
          }
        });
      } else {
        // Fallback: use comment user data if available
        navigation.navigate('UserProfile', {
          userProfile: {
            id: commentUser.id,
            username: commentUser.username || 'User',
            profilePicture: commentUser.profilePicture || 'default',
            uploadedImage: commentUser.uploadedImage || null,
            bio: commentUser.bio || '',
            verified: commentUser.verified || false,
            followers: 0,
            following: 0
          }
        });
      }
    } catch (error) {
      console.error('Error loading user data for profile:', error);
      // Fallback navigation with minimal data
      navigation.navigate('UserProfile', {
        userProfile: {
          id: commentUser.id,
          username: commentUser.username || 'User',
          profilePicture: commentUser.profilePicture || 'default',
          uploadedImage: commentUser.uploadedImage || null,
          bio: commentUser.bio || '',
          verified: commentUser.verified || false,
          followers: 0,
          following: 0
        }
      });
    }
  };

  const renderComment = ({ item }) => {
    const isLiked = likedComments.has(item.id);
    const likesCount = commentLikesCount[item.id] || item.likes || 0;
    
    // Safety check: ensure user object exists
    const commentUser = item.user || {
      id: item.userId || 'unknown',
      username: 'User',
      profilePicture: 'default',
      uploadedImage: null
    };
    
    return (
      <View style={styles.commentItem}>
        <TouchableOpacity onPress={() => handleUserPress(commentUser)}>
          <ProfilePicture 
            user={commentUser} 
            size="sm" 
            style={styles.commentAvatar}
          />
        </TouchableOpacity>
        <View style={styles.commentContent}>
          <View style={styles.commentHeader}>
            <TouchableOpacity onPress={() => handleUserPress(commentUser)}>
              <Text style={styles.commentUsername}>{commentUser.username || 'User'}</Text>
            </TouchableOpacity>
            <Text style={styles.commentTime}>{formatTimeAgo(item.createdAt)}</Text>
          </View>
          <Text style={styles.commentText}>{item.text}</Text>
        </View>
        <View style={styles.commentActionsRight}>
          <TouchableOpacity 
            style={styles.commentLikeButton}
            onPress={() => handleCommentLike(item.id)}
          >
            <Ionicons 
              name={isLiked ? "heart" : "heart-outline"} 
              size={16} 
              color={isLiked ? "#FF6B6B" : "#9CA3AF"} 
            />
            {likesCount > 0 && (
              <Text style={styles.commentLikeCount}>{likesCount}</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <TouchableOpacity 
          style={styles.backdrop} 
          activeOpacity={1} 
          onPress={onClose}
        />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <Animated.View 
            style={[
              styles.container,
              {
                transform: [{ translateY: slideAnim }]
              }
            ]}
          >
            {/* Header */}
            <View style={styles.header}>
              <View style={styles.headerTitleContainer}>
                <Text style={styles.headerTitle}>Comments</Text>
                {comments.length > 0 && (
                  <Text style={styles.commentCount}>{comments.length} {comments.length === 1 ? 'comment' : 'comments'}</Text>
                )}
              </View>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <Ionicons name="close" size={24} color="#000000" />
              </TouchableOpacity>
            </View>

            {/* Comments List */}
            <FlatList
              data={comments}
              renderItem={renderComment}
              keyExtractor={(item) => item.id}
              style={styles.commentsList}
              contentContainerStyle={styles.commentsListContent}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="interactive"
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <Ionicons name="chatbubble-outline" size={48} color="#9CA3AF" />
                  <Text style={styles.emptyText}>No comments yet</Text>
                  <Text style={styles.emptySubtext}>Be the first to comment!</Text>
                </View>
              }
            />

            {/* Input Section */}
            <Animated.View 
              style={[
                styles.inputContainer,
                {
                  transform: [{ translateY: inputTranslateY }]
                }
              ]}
            >
              <TextInput
                style={styles.input}
                placeholder="Add a comment..."
                placeholderTextColor="#9CA3AF"
                value={newComment}
                onChangeText={setNewComment}
                multiline
                maxLength={500}
                returnKeyType="send"
                blurOnSubmit={false}
                onSubmitEditing={handleSubmitComment}
              />
              <TouchableOpacity
                style={[
                  styles.sendButton,
                  (!newComment.trim() || submitting) && styles.sendButtonDisabled
                ]}
                onPress={handleSubmitComment}
                disabled={!newComment.trim() || submitting}
              >
                <Ionicons 
                  name="send" 
                  size={20} 
                  color={newComment.trim() && !submitting ? "#007AFF" : "#9CA3AF"} 
                />
              </TouchableOpacity>
            </Animated.View>
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  backdrop: {
    flex: 1,
  },
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: height * 0.6,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000000',
  },
  closeButton: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  commentsList: {
    flex: 1,
  },
  commentsListContent: {
    paddingVertical: 8,
  },
  commentItem: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  commentAvatar: {
    marginRight: 12,
  },
  commentContent: {
    flex: 1,
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  commentUsername: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000000',
    marginRight: 8,
  },
  commentTime: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  commentText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
    marginBottom: 4,
  },
  commentActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  commentActionsRight: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    marginLeft: 8,
  },
  commentLikeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  commentLikeCount: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  headerTitleContainer: {
    flex: 1,
  },
  commentCount: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 2,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 12,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 4,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  input: {
    flex: 1,
    maxHeight: 100,
    fontSize: 14,
    color: '#000000',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#F3F4F6',
    borderRadius: 20,
    marginRight: 8,
  },
  sendButton: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 18,
    backgroundColor: '#F3F4F6',
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
});

