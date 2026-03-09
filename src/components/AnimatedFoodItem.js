import React, { useRef, useEffect } from 'react';
import { View, Animated, Easing } from 'react-native';
import AnimatedButton from './AnimatedButton';

/**
 * Animated food list item wrapper with stagger animation
 */
const AnimatedFoodItem = ({ children, index, delay = 50, style }) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    // Reset values first
    opacity.setValue(0);
    translateY.setValue(40);
    
    // Start animation after a brief delay to ensure component is mounted
    const timer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 500,
          delay: index * delay,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.spring(translateY, {
          toValue: 0,
          delay: index * delay,
          tension: 40,
          friction: 7,
          useNativeDriver: true,
        }),
      ]).start();
    }, 50);

    return () => clearTimeout(timer);
  }, []);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity,
          transform: [{ translateY }]
        }
      ]}
    >
      {children}
    </Animated.View>
  );
};

export default AnimatedFoodItem;

