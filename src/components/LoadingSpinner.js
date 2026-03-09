import React from 'react';
import { View, ActivityIndicator, StyleSheet, Animated } from 'react-native';
import { useSpin } from '../utils/animations';

/**
 * Animated loading spinner component
 */
const LoadingSpinner = ({ size = 'large', color = '#007AFF', style }) => {
  const spin = useSpin();

  return (
    <View style={[styles.container, style]}>
      <Animated.View style={{ transform: [{ rotate: spin }] }}>
        <ActivityIndicator size={size} color={color} />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
});

export default LoadingSpinner;



