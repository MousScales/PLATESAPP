import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions, Image } from 'react-native';

// Try to import Video from expo-av, but handle gracefully if not available
let Video = null;
try {
  const expoAv = require('expo-av');
  Video = expoAv.Video;
} catch (error) {
  console.warn('expo-av not available, using fallback:', error.message);
  Video = null;
}

const { width, height } = Dimensions.get('window');

const LoadingScreen = () => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const videoRef = useRef(null);

  // "Plates" text animation (fade in and slide up)
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 1000,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);


  // Handle video playback (only if Video component is available)
  useEffect(() => {
    if (Video && videoRef.current) {
      // Ensure video plays from the start and loops continuously
      videoRef.current.setPositionAsync(0).then(() => {
        return videoRef.current.playAsync();
      }).catch(error => {
        console.log('Video playback error:', error);
      });
    }
  }, []);

  return (
    <View style={styles.container}>
      {/* Video Background - only if Video component is available */}
      {Video ? (
        <Video
          ref={videoRef}
          source={require('../../assets/loadvid.mp4')}
          style={styles.video}
          resizeMode="cover"
          shouldPlay={true}
          isLooping={true}
          isMuted={true}
        />
      ) : (
        // Fallback: Use the 2.png image if video is not available
        <Image
          source={require('../../assets/2.png')}
          style={styles.video}
          resizeMode="cover"
        />
      )}

      {/* "Plates" Text - Top */}
      <Animated.View
        style={[
          styles.topTextContainer,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        <Text style={styles.topText}>Plates</Text>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  video: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: width,
    height: height,
  },
  topTextContainer: {
    position: 'absolute',
    top: height * 0.15, // Near the top (15% from top)
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topText: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 10,
    letterSpacing: 2,
  },
});

export default LoadingScreen;

