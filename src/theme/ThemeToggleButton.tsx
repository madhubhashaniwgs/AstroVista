import React, { useMemo } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Feather from '@react-native-vector-icons/feather';

import { useTheme, useThemeColors } from './ThemeContext';
import type { Colors } from './tokens/colors';
import { spacing } from './tokens/spacing';

/**
 * Compact sun/moon toggle for screen headers. Flips between an explicit
 * light/dark preference; the first tap resolves 'system' to the opposite
 * of the current appearance, then pins the choice.
 *
 * Icon color assumes a colored header: white on the light-mode blue
 * chrome, theme text color on the dark navy chrome.
 */
export function ThemeToggleButton() {
  const colors = useThemeColors();
  const { scheme, setPreference } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const isDark = scheme === 'dark';
  const iconColor = isDark ? colors.text.primary : '#FFFFFF';

  const handlePress = () => {
    setPreference(isDark ? 'light' : 'dark');
  };

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={
        isDark ? 'Switch to light mode' : 'Switch to dark mode'
      }
      hitSlop={8}
      style={({ pressed }) => [
        styles.button,
        pressed && [
          styles.pressed,
          !isDark && { backgroundColor: 'rgba(255, 255, 255, 0.16)' },
        ],
      ]}
    >
      <Feather name={isDark ? 'sun' : 'moon'} size={20} color={iconColor} />
    </Pressable>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    button: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: spacing[2],
    },
    pressed: {
      backgroundColor: colors.surface.secondary,
      opacity: 0.8,
    },
  });
