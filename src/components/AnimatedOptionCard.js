import React, { useRef, useEffect } from 'react';
import { Animated, Easing } from 'react-native';

/**
 * Animated option card wrapper with stagger animation
 */
const AnimatedOptionCard = ({ children, index, delay = 100, style }) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    // Reset values first
    opacity.setValue(0);
    translateY.setValue(30);
    
    // Start animation after a brief delay
    const timer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 400,
          delay: index * delay,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.spring(translateY, {
          toValue: 0,
          delay: index * delay,
          tension: 50,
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

export default AnimatedOptionCard;



