import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Alert,
  ActivityIndicator,
  TextInput,
  Image,
  Linking,
  Modal,
  Animated
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import { RESPONSIVE, getResponsiveDimensions } from '../utils/responsive';
import GooglePlacesService from '../services/googlePlacesService';

const { width, height } = Dimensions.get('window');
const dimensions = getResponsiveDimensions();

const distanceFilters = [5, 10, 25, 50]; // in miles

export default function GymFinderScreen({ navigation }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDistance, setSelectedDistance] = useState(10);
  const [showDistanceModal, setShowDistanceModal] = useState(false);
  const [gyms, setGyms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userLocation, setUserLocation] = useState(null);
  const [locationName, setLocationName] = useState('Finding location...');
  const [locationError, setLocationError] = useState(null);
  
  // Full-screen image modal state
  const [showFullScreenImage, setShowFullScreenImage] = useState(false);
  const [fullScreenImageSource, setFullScreenImageSource] = useState(null);
  const [fullScreenImageIndex, setFullScreenImageIndex] = useState(0);
  const [fullScreenImageSources, setFullScreenImageSources] = useState([]);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const headerAnim = useRef(new Animated.Value(0)).current;
  const searchAnim = useRef(new Animated.Value(0)).current;
  const modalAnim = useRef(new Animated.Value(0)).current;

  // Get distance options
  const getDistanceOptions = () => [
    { label: '5 mi', value: 5 },
    { label: '10 mi', value: 10 },
    { label: '25 mi', value: 25 },
    { label: '50 mi', value: 50 },
  ];

  useEffect(() => {
    requestLocationPermission();
    
    // Animate header and search on mount
    Animated.parallel([
      Animated.timing(headerAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(searchAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Monitor distance changes and trigger new search
  useEffect(() => {
    if (userLocation && selectedDistance) {
      searchGyms(userLocation);
    }
  }, [selectedDistance, userLocation]);

  // Animate gym cards when they load
  useEffect(() => {
    if (gyms.length > 0) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      fadeAnim.setValue(0);
      slideAnim.setValue(50);
      scaleAnim.setValue(0.9);
    }
  }, [gyms]);

  // Search for gyms when search query changes (with debounce)
  useEffect(() => {
    if (userLocation) {
      const timeoutId = setTimeout(() => {
        searchGyms(userLocation);
      }, 500); // 500ms debounce

      return () => clearTimeout(timeoutId);
    }
  }, [searchQuery, userLocation]);

  const requestLocationPermission = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        getCurrentLocation();
      } else {
        setLocationName('Permission Denied');
        setLocationError('Location permission denied');
        Alert.alert(
          'Location Permission Required',
          'Please enable location permissions in your device settings to find gyms near you.',
          [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: 'Try Again', 
              onPress: () => requestLocationPermission() 
            }
          ]
        );
        setGyms([]);
      }
    } catch (error) {
      console.error('Error requesting location permission:', error);
      setLocationName('Location Error');
      setLocationError('Failed to get location');
      setGyms([]);
    }
  };

  const getCurrentLocation = async () => {
    try {
      setLoading(true);
      setLocationError(null);
      
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const locationData = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };

      setUserLocation(locationData);

      // Get city name using reverse geocoding
      try {
        const [placemark] = await Location.reverseGeocodeAsync(location.coords);
        setLocationName(placemark.city || placemark.name || 'Unknown location');
      } catch (error) {
        console.error('Error getting location name:', error);
        setLocationName('Unknown location');
      }

      // Search for gyms once we have location - pass location directly
      // Don't set loading to false here - let searchGyms manage it
      await searchGyms(locationData);
    } catch (error) {
      console.error('Error getting location:', error);
      setLocationName('Location Error');
      setLocationError('Failed to get location');
      Alert.alert('Location Error', 'Failed to get your location. Please try again.');
      setGyms([]);
      setLoading(false);
    }
  };

  const searchGyms = async (locationOverride = null) => {
    const locationToUse = locationOverride || userLocation;
    if (!locationToUse) return;

    try {
      setLoading(true);
      // Use a large radius to get all results, then filter client-side
      const radius = 80500; // ~50 miles in meters to get all results

      let results = [];
      if (searchQuery.trim()) {
        // Use text search if there's a query
        results = await GooglePlacesService.searchGymsByText(
          searchQuery,
          locationToUse.latitude,
          locationToUse.longitude
        );
      } else {
        // Use nearby search if no query
        results = await GooglePlacesService.searchNearbyGyms(
          locationToUse.latitude,
          locationToUse.longitude,
          radius,
          'gym'
        );
      }

      // Filter by distance - show all results from 0 to selectedDistance
      let filteredResults = results.filter(gym => {
        // If distance wasn't calculated, calculate it now
        if (gym.distance === null || gym.distance === undefined) {
          if (gym.location && locationToUse) {
            gym.distance = GooglePlacesService.calculateDistance(
              locationToUse.latitude,
              locationToUse.longitude,
              gym.location.latitude,
              gym.location.longitude
            );
          } else {
            return true; // Include if we can't calculate distance
          }
        }
        // Include if distance is a valid number within range
        if (typeof gym.distance === 'number' && !isNaN(gym.distance)) {
          return gym.distance <= selectedDistance;
        }
        // Include if distance is a valid string that can be parsed
        const distanceNum = parseFloat(gym.distance);
        if (!isNaN(distanceNum)) {
          return distanceNum <= selectedDistance;
        }
        // Default: include if we can't determine distance
        return true;
      });

      // Filter out gyms without required data - only show complete gyms
      filteredResults = filteredResults.filter(gym => {
        // Must have at least name and placeId/id
        if (!gym.name || !gym.name.trim()) return false;
        if (!gym.id && !gym.placeId) return false;
        // Must have address
        if (!gym.address || !gym.address.trim()) return false;
        return true;
      });

      // Sort by distance
      filteredResults.sort((a, b) => {
        const distanceA = typeof a.distance === 'number' ? a.distance : parseFloat(a.distance) || Infinity;
        const distanceB = typeof b.distance === 'number' ? b.distance : parseFloat(b.distance) || Infinity;
        
        if (isNaN(distanceA) || distanceA === Infinity) return 1;
        if (isNaN(distanceB) || distanceB === Infinity) return -1;
        return distanceA - distanceB;
      });

      setGyms(filteredResults);
    } catch (error) {
      console.error('Error searching gyms:', error);
      Alert.alert('Error', 'Failed to search for gyms. Please try again.');
      setGyms([]);
    } finally {
      setLoading(false);
    }
  };

  const searchGymsByQuery = (query) => {
    setSearchQuery(query);
    // The useEffect will handle the actual search with debounce
  };

  const handleDistanceChange = (distance) => {
    setSelectedDistance(distance);
    setShowDistanceModal(false);
  };

  const openDistanceModal = () => {
    setShowDistanceModal(true);
    Animated.timing(modalAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const closeDistanceModal = () => {
    Animated.timing(modalAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => setShowDistanceModal(false));
  };

  const openFullScreenImage = (imageSources, currentIndex) => {
    setFullScreenImageSources(imageSources);
    setFullScreenImageIndex(currentIndex);
    setFullScreenImageSource(imageSources[currentIndex]);
    setShowFullScreenImage(true);
  };

  const closeFullScreenImage = () => {
    setShowFullScreenImage(false);
    setFullScreenImageSource(null);
    setFullScreenImageIndex(0);
    setFullScreenImageSources([]);
  };

  const nextFullScreenImage = () => {
    const nextIndex = (fullScreenImageIndex + 1) % fullScreenImageSources.length;
    setFullScreenImageIndex(nextIndex);
    setFullScreenImageSource(fullScreenImageSources[nextIndex]);
  };

  const prevFullScreenImage = () => {
    const prevIndex = fullScreenImageIndex === 0 ? fullScreenImageSources.length - 1 : fullScreenImageIndex - 1;
    setFullScreenImageIndex(prevIndex);
    setFullScreenImageSource(fullScreenImageSources[prevIndex]);
  };

  const handleGymPress = async (gym) => {
    if (!gym || (!gym.placeId && !gym.id)) {
      Alert.alert('Error', 'Invalid gym information');
      return;
    }

    const actions = [];
    
    // Add directions action
    if (gym.location) {
      actions.push({ 
        text: 'Directions', 
        onPress: () => {
          const { latitude, longitude } = gym.location;
          const url = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
          Linking.openURL(url);
        }
      });
    }

    // Try to get gym details for phone and website
    try {
      const placeId = gym.placeId || gym.id;
      const details = await GooglePlacesService.getPlaceDetails(placeId);
      
      if (details?.phoneNumber && details.phoneNumber !== 'Not available') {
        actions.push({ 
          text: `Call ${details.phoneNumber}`, 
          onPress: () => {
            Linking.openURL(`tel:${details.phoneNumber.replace(/\s+/g, '')}`);
          }
        });
      }
      
      if (details?.website && details.website !== 'Not available') {
        actions.push({ 
          text: 'Visit Website', 
          onPress: () => {
            Linking.openURL(details.website);
          }
        });
      }
    } catch (error) {
      console.error('Error fetching gym details:', error);
    }
    
    // Add cancel action
    actions.push({ text: 'Cancel', style: 'cancel' });
    
    Alert.alert(
      gym.name,
      '',
      actions
    );
  };

  const ImageCarousel = ({ photos, gymName }) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    
    // Process photos to get URLs
    const imageSources = photos && photos.length > 0
      ? photos
          .filter(photo => photo && photo.photoReference)
          .map(photo => GooglePlacesService.getPhotoUrl(photo.photoReference, 800))
      : [];
    
    const nextImage = () => {
      if (imageSources.length > 1) {
        setCurrentIndex((prevIndex) => 
          prevIndex === imageSources.length - 1 ? 0 : prevIndex + 1
        );
      }
    };

    const handleLongPress = () => {
      if (imageSources.length > 0) {
        openFullScreenImage(imageSources, currentIndex);
      }
    };

    return (
      <View style={styles.carouselContainer}>
        <TouchableOpacity 
          onPress={nextImage} 
          onLongPress={handleLongPress}
          activeOpacity={0.9} 
          style={styles.imageTouchable}
          delayLongPress={500}
        >
          {imageSources.length > 0 ? (
            <Image
              source={{ uri: imageSources[currentIndex] }}
              style={styles.gymImage}
              resizeMode="cover"
              onError={() => console.log('Image failed to load')}
            />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Ionicons name="fitness" size={32} color="#b0b0b0" />
            </View>
          )}
        </TouchableOpacity>
        
        {/* Carousel Indicators */}
        {imageSources.length > 1 && (
          <View style={styles.carouselIndicators}>
            {imageSources.map((_, index) => (
              <View
                key={index}
                style={[
                  styles.indicator,
                  index === currentIndex && styles.activeIndicator
                ]}
              />
            ))}
          </View>
        )}
      </View>
    );
  };

  const renderGym = (gym, index) => {
    // Validate gym data before rendering
    if (!gym || !gym.name || !gym.address || (!gym.id && !gym.placeId)) {
      return null;
    }

    const gymId = gym.id || gym.placeId;
    const distanceText = gym.distance !== null && gym.distance !== undefined
      ? typeof gym.distance === 'number'
        ? `${gym.distance.toFixed(1)} mi away`
        : `${gym.distance} mi away`
      : 'Distance unknown';

    return (
      <Animated.View
        key={gymId}
        style={[
          styles.gymCard,
          {
            opacity: fadeAnim,
            transform: [
              { translateY: slideAnim },
              { scale: scaleAnim }
            ]
          }
        ]}
      >
        <TouchableOpacity
          style={styles.gymCardTouchable}
          onPress={() => handleGymPress(gym)}
          activeOpacity={0.8}
        >
          <View style={styles.gymCardContent}>
            {/* Image Carousel */}
            <View style={styles.imageContainer}>
              <ImageCarousel photos={gym.photos} gymName={gym.name} />
            </View>
            
            {/* Gym Info */}
            <View style={styles.gymInfoContainer}>
              <Text style={styles.gymName} numberOfLines={2}>{gym.name}</Text>
              <Text style={styles.gymAddress} numberOfLines={2}>{gym.address}</Text>
              <View style={styles.gymDetails}>
                <Text style={styles.gymDistance}>{distanceText}</Text>
                {gym.rating && gym.rating > 0 && (
                  <View style={styles.ratingContainer}>
                    <Ionicons name="star" size={14} color="#FFD700" />
                    <Text style={styles.ratingText}>{gym.rating.toFixed(1)}</Text>
                    {gym.userRatingsTotal && gym.userRatingsTotal > 0 && (
                      <Text style={styles.ratingCount}>({gym.userRatingsTotal})</Text>
                    )}
                  </View>
                )}
              </View>
            </View>
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <LinearGradient colors={["#181818", "#232323"]} style={styles.gradient}>
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#121212" />
        
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="chevron-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Gym Finder</Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Location and Distance Display */}
        <View style={styles.locationContainer}>
          <View style={styles.locationInfo}>
            <Ionicons name="location" size={16} color="#FFD700" style={styles.locationIcon} />
            <Text style={styles.locationText}>{locationName}</Text>
          </View>
          <TouchableOpacity
            style={styles.distanceButton}
            onPress={openDistanceModal}
          >
            <Text style={styles.distanceButtonText}>{selectedDistance} mi</Text>
            <Ionicons name="chevron-down" size={16} color="#FFD700" />
          </TouchableOpacity>
        </View>

        {/* Distance Modal */}
        <Modal
          visible={showDistanceModal}
          transparent={true}
          animationType="fade"
          onRequestClose={closeDistanceModal}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={closeDistanceModal}
          >
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Search Radius</Text>
              {getDistanceOptions().map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.modalOption,
                    selectedDistance === option.value && styles.selectedOption
                  ]}
                  onPress={() => handleDistanceChange(option.value)}
                >
                  <Text style={[
                    styles.modalOptionText,
                    selectedDistance === option.value && styles.selectedOptionText
                  ]}>
                    {option.label}
                  </Text>
                  {selectedDistance === option.value && (
                    <Ionicons name="checkmark" size={20} color="#FFD700" />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </TouchableOpacity>
        </Modal>

        {/* Full-Screen Image Modal */}
        <Modal
          visible={showFullScreenImage}
          transparent={true}
          animationType="fade"
          onRequestClose={closeFullScreenImage}
        >
          <View style={styles.fullScreenModalOverlay}>
            {/* Close Button */}
            <TouchableOpacity
              style={styles.fullScreenCloseButton}
              onPress={closeFullScreenImage}
            >
              <Ionicons name="close" size={28} color="#fff" />
            </TouchableOpacity>

            {/* Image */}
            <TouchableOpacity
              style={styles.fullScreenImageContainer}
              onPress={nextFullScreenImage}
              activeOpacity={1}
            >
              <Image
                source={{ uri: fullScreenImageSource }}
                style={styles.fullScreenImage}
                resizeMode="contain"
              />
            </TouchableOpacity>

            {/* Navigation Buttons */}
            {fullScreenImageSources.length > 1 && (
              <>
                <TouchableOpacity
                  style={styles.fullScreenNavButton}
                  onPress={prevFullScreenImage}
                >
                  <Ionicons name="chevron-back" size={32} color="#fff" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.fullScreenNavButton, styles.fullScreenNavButtonRight]}
                  onPress={nextFullScreenImage}
                >
                  <Ionicons name="chevron-forward" size={32} color="#fff" />
                </TouchableOpacity>
              </>
            )}

            {/* Image Counter */}
            {fullScreenImageSources.length > 1 && (
              <View style={styles.fullScreenImageCounter}>
                <Text style={styles.fullScreenImageCounterText}>
                  {fullScreenImageIndex + 1} / {fullScreenImageSources.length}
                </Text>
              </View>
            )}
          </View>
        </Modal>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <View style={styles.searchBar}>
            <Ionicons name="search" size={20} color="#b0b0b0" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search gyms..."
              placeholderTextColor="#b0b0b0"
              value={searchQuery}
              onChangeText={searchGymsByQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={() => searchGymsByQuery('')}
                style={styles.clearButton}
              >
                <Ionicons name="close-circle" size={20} color="#b0b0b0" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Loading Indicator */}
        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#FFD700" />
            <Text style={styles.loadingText}>
              Finding gyms near you...
            </Text>
          </View>
        )}

        {/* Results */}
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {gyms.length > 0 ? (
            <>
              {/* Results Count */}
              <View style={styles.resultsCountContainer}>
                <Text style={styles.resultsCountText}>
                  {gyms.length} {gyms.length === 1 ? 'gym' : 'gyms'} found within {selectedDistance} mi
                </Text>
              </View>
              
              {gyms
                .filter(gym => gym && gym.name && gym.address && (gym.id || gym.placeId))
                .map((gym, index) => renderGym(gym, index))
                .filter(item => item !== null)
              }
            </>
          ) : !loading ? (
            <View style={styles.noResultsContainer}>
              <Ionicons name="fitness-outline" size={48} color="#b0b0b0" />
              <Text style={styles.noResultsText}>No gyms found</Text>
              <Text style={styles.noResultsSubtext}>
                {searchQuery ? 'Try a different search term' : 'Try adjusting your distance filter'}
              </Text>
            </View>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 20,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  headerSpacer: {
    width: 40,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  locationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationIcon: {
    marginRight: 8,
  },
  locationText: {
    fontSize: 14,
    color: '#b0b0b0',
  },
  distanceButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#232323',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#333',
  },
  distanceButtonText: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '600',
    marginRight: 8,
  },
  searchContainer: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#232323',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#333',
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#fff',
  },
  clearButton: {
    marginLeft: 8,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    color: '#b0b0b0',
    fontSize: 16,
    marginTop: 12,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  resultsCountContainer: {
    paddingHorizontal: 0,
    paddingVertical: 12,
    marginBottom: 8,
  },
  resultsCountText: {
    fontSize: 14,
    color: '#b0b0b0',
    textAlign: 'center',
    fontWeight: '500',
  },
  gymCard: {
    backgroundColor: '#232323',
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#333',
    overflow: 'hidden',
  },
  gymCardTouchable: {
    flex: 1,
  },
  gymCardContent: {
    flexDirection: 'row',
  },
  imageContainer: {
    width: 120,
    height: 120,
    overflow: 'hidden',
    borderTopLeftRadius: 16,
    borderBottomLeftRadius: 16,
    aspectRatio: 1,
  },
  carouselContainer: {
    width: 120,
    height: 120,
    position: 'relative',
    backgroundColor: '#1a1a1a',
    overflow: 'hidden',
    borderTopLeftRadius: 16,
    borderBottomLeftRadius: 16,
    aspectRatio: 1,
  },
  imageTouchable: {
    width: '100%',
    height: '100%',
  },
  gymImage: {
    width: '100%',
    height: '100%',
    borderRadius: 0,
    borderTopLeftRadius: 16,
    borderBottomLeftRadius: 16,
    backgroundColor: '#1a1a1a',
    aspectRatio: 1,
  },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#1a1a1a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  carouselIndicators: {
    position: 'absolute',
    bottom: 8,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  indicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    marginHorizontal: 2,
  },
  activeIndicator: {
    backgroundColor: '#FFD700',
  },
  gymInfoContainer: {
    flex: 1,
    padding: 16,
    justifyContent: 'space-between',
  },
  gymName: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  gymAddress: {
    fontSize: 11,
    color: '#b0b0b0',
    marginBottom: 8,
  },
  gymDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  gymDistance: {
    fontSize: 12,
    color: '#FFD700',
    fontWeight: '600',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    fontSize: 12,
    color: '#FFD700',
    fontWeight: '600',
    marginLeft: 4,
  },
  ratingCount: {
    fontSize: 10,
    color: '#b0b0b0',
    marginLeft: 4,
  },
  noResultsContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  noResultsText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    textAlign: 'center',
  },
  noResultsSubtext: {
    color: '#b0b0b0',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#232323',
    borderRadius: 12,
    padding: 20,
    width: '80%',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 20,
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 8,
    marginBottom: 8,
  },
  modalOptionText: {
    fontSize: 16,
    color: '#fff',
  },
  selectedOption: {
    backgroundColor: '#333',
    borderColor: '#FFD700',
    borderWidth: 1,
  },
  selectedOptionText: {
    color: '#FFD700',
  },
  fullScreenModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullScreenCloseButton: {
    position: 'absolute',
    top: 40,
    right: 20,
    zIndex: 10,
  },
  fullScreenImageContainer: {
    width: '90%',
    height: '90%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullScreenImage: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
  },
  fullScreenNavButton: {
    position: 'absolute',
    top: '50%',
    transform: [{ translateY: -20 }],
    zIndex: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 25,
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    left: 20,
  },
  fullScreenNavButtonRight: {
    left: 'auto',
    right: 20,
  },
  fullScreenImageCounter: {
    position: 'absolute',
    bottom: 20,
    zIndex: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  fullScreenImageCounterText: {
    color: '#fff',
    fontSize: 14,
  },
});
