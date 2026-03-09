import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  ActivityIndicator,
  Image,
  RefreshControl
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ProfilePicture from '../components/ProfilePicture';
import firebaseService from '../services/firebaseService';

export default function FollowingListScreen({ navigation, route }) {
  const { userId, username, profileType = 'food' } = route.params;
  const [following, setFollowing] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadFollowing();
  }, []);

  const loadFollowing = async () => {
    setLoading(true);
    try {
      const result = await firebaseService.userService.getFollowing(userId);
      if (result.success && result.data) {
        setFollowing(result.data);
        console.log('📱 Loaded following from Firebase:', result.data.length);
      } else {
        setFollowing([]);
      }
    } catch (error) {
      console.error('Error loading following:', error);
      setFollowing([]);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadFollowing();
    setRefreshing(false);
  };


  const renderProfilePicture = (user) => {
    return <ProfilePicture user={user} size="md" style={styles.profileImage} />;
  };

  const handleUserPress = (user) => {
    navigation.navigate('UserProfile', { 
      userProfile: {
        id: user.id,
        username: user.username,
        profilePicture: user.profilePicture,
        uploadedImage: user.uploadedImage,
        bio: user.bio,
        verified: user.verified,
        followers: user.followers,
        following: user.following,
        totalWorkouts: user.totalWorkouts,
        totalWorkoutTime: user.totalWorkoutTime
      }
    });
  };

  const renderFollowingUser = ({ item }) => (
    <TouchableOpacity 
      style={[styles.followingItem, profileType === 'workout' ? styles.darkFollowingItem : styles.lightFollowingItem]}
      onPress={() => handleUserPress(item)}
    >
      <View style={styles.profileImageContainer}>
        {renderProfilePicture(item)}
      </View>
      <View style={styles.userInfo}>
        <View style={styles.usernameRow}>
          <Text style={[styles.username, profileType === 'workout' ? styles.darkUsername : styles.lightUsername]}>{item.username}</Text>
          {item.verified && (
            <Ionicons name="checkmark-circle" size={16} color={profileType === 'workout' ? "#8E8E93" : "#6B7280"} style={styles.verifiedIcon} />
          )}
        </View>
        {item.bio && (
          <Text style={[styles.bio, profileType === 'workout' ? styles.darkBio : styles.lightBio]} numberOfLines={1}>{item.bio}</Text>
        )}
      </View>
      <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color="#000000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Following</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#8E8E93" />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, profileType === 'workout' ? styles.darkContainer : styles.lightContainer]}>
      {/* Background Wallpaper - only for food profile */}
      {profileType === 'food' && (
        <Image source={require('../../wallpaper.png')} style={styles.backgroundWallpaper} />
      )}
      
      <View style={[styles.header, profileType === 'workout' ? styles.darkHeader : styles.lightHeader]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={profileType === 'workout' ? "#FFFFFF" : "#000000"} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, profileType === 'workout' ? styles.darkHeaderTitle : styles.lightHeaderTitle]}>{following.length} Following</Text>
        <View style={{ width: 24 }} />
      </View>

      <FlatList
        data={following}
        keyExtractor={(item) => item.id}
        renderItem={renderFollowingUser}
        style={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#8E8E93"
            colors={['#8E8E93']}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>Not Following Anyone</Text>
            <Text style={styles.emptyText}>This user isn't following anyone yet</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F2F7',
  },
  backgroundWallpaper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000000',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  list: {
    flex: 1,
  },
  followingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  profileImageContainer: {
    marginRight: 12,
  },
  profileImage: {
    width: 50,
    height: 50,
  },
  userInfo: {
    flex: 1,
  },
  usernameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  username: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
  },
  verifiedIcon: {
    marginLeft: 4,
  },
  bio: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
    flex: 1,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000000',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  // Dark theme styles
  darkContainer: {
    backgroundColor: '#000000',
  },
  lightContainer: {
    backgroundColor: '#F2F2F7',
  },
  darkHeader: {
    backgroundColor: '#1F2937',
    borderBottomColor: '#1F2937',
  },
  lightHeader: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  darkHeaderTitle: {
    color: '#FFFFFF',
  },
  lightHeaderTitle: {
    color: '#000000',
  },
  darkFollowingItem: {
    backgroundColor: '#1F2937',
    marginHorizontal: 16,
    marginVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#374151',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  lightFollowingItem: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  darkUsername: {
    color: '#FFFFFF',
  },
  lightUsername: {
    color: '#000000',
  },
  darkBio: {
    color: '#9CA3AF',
  },
  lightBio: {
    color: '#6B7280',
  },
});
