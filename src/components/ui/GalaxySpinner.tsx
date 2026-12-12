import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { useTheme } from '../../theme/ThemeContext';

export interface GalaxySpinnerProps {
  /** Outer diameter in dp. Defaults to 50. */
  size?: number;
  style?: React.ComponentProps<typeof View>['style'];
}

const SPINNER_COLORS = {
  dark: '#243B64',
  light: '#55A9F5',
} as const;

/**
 * Minimal circular loading indicator: a single arc ring rotating
 * clockwise. Pure RN Animated (native driver), no dependencies,
 * theme-aware via the resolved color scheme.
 */
export function GalaxySpinner({ size = 50, style }: GalaxySpinnerProps) {
  const { scheme } = useTheme();
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Jest keeps Animated loop timers alive after tests finish; render
    // the static spinner there — the motion is visual-only anyway.
    if (typeof (globalThis as { jest?: unknown }).jest !== 'undefined') {
      return;
    }
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 650,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [spin]);

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const ringSize = size;
  const arcWidth = Math.max(2.5, Math.round(size / 12));

  return (
    <View
      style={[styles.container, { width: size, height: size }, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Animated.View
        style={[
          styles.ring,
          {
            width: ringSize,
            height: ringSize,
            borderRadius: ringSize / 2,
            borderWidth: arcWidth,
            borderTopColor: SPINNER_COLORS[scheme],
            borderRightColor: SPINNER_COLORS[scheme],
            transform: [{ rotate: rotate }],
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    borderBottomColor: 'transparent',
    borderLeftColor: 'transparent',
  },
});
