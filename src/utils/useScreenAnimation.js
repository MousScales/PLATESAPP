import React, { useRef } from 'react';
import { Animated, Easing } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

/**
 * Hook that triggers fade-in animation when screen comes into focus
 */
export const useScreenAnimation = () => {
  const fadeAnim = useRef(new Animated.Value(1)).current; // Start visible to prevent white screen
  const slideAnim = useRef(new Animated.Value(0)).current; // Start at final position
  const isInitialMount = useRef(true);

  useFocusEffect(
    React.useCallback(() => {
      // Skip animation on initial mount to prevent white screen
      if (isInitialMount.current) {
        isInitialMount.current = false;
        return;
      }

      // Reset values for subsequent focus events
      fadeAnim.setValue(0);
      slideAnim.setValue(20);

      // Animate in
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 300,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ]).start();

      return () => {
        // Optional cleanup
      };
    }, [fadeAnim, slideAnim])
  );

  return { fadeAnim, slideAnim };
};

