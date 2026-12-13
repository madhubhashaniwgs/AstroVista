import React from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Feather from '@react-native-vector-icons/feather';

import { radius } from '../../theme/tokens/radius';
import { spacing } from '../../theme/tokens/spacing';
import {
  fontSizes,
  letterSpacing,
  lineHeights,
} from '../../theme/tokens/typography';
import { useThemeColors } from '../../theme/ThemeContext';

export interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  accessibilityLabel?: string;
}

const MIN_TOUCH = 44;

/** Reusable themed search field with icon and clear action. */
export function SearchBar({
  value,
  onChangeText,
  placeholder = 'Search articles',
  accessibilityLabel = 'Search',
}: SearchBarProps) {
  const colors = useThemeColors();
  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface.primary,
          borderColor: colors.border.subtle,
        },
      ]}
    >
      <Feather
        name="search"
        size={18}
        color={colors.text.tertiary}
        accessibilityElementsHidden
      />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.text.tertiary}
        style={[styles.input, { color: colors.text.primary }]}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        accessibilityLabel={accessibilityLabel}
      />
      {value.length > 0 ? (
        <Pressable
          onPress={() => onChangeText('')}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          hitSlop={8}
          style={({ pressed }) => [
            styles.clear,
            { backgroundColor: colors.surface.secondary },
            pressed && styles.clearPressed,
          ]}
        >
          <Feather name="x" size={16} color={colors.text.secondary} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.lg,
    borderWidth: 1,
    paddingHorizontal: spacing[3],
    minHeight: MIN_TOUCH + 8,
    gap: spacing[2],
  },
  input: {
    flex: 1,
    fontSize: fontSizes.md,
    lineHeight: lineHeights.md,
    letterSpacing: letterSpacing.normal,
    paddingVertical: spacing[2],
  },
  clear: {
    width: MIN_TOUCH - 12,
    height: MIN_TOUCH - 12,
    borderRadius: (MIN_TOUCH - 12) / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearPressed: {
    opacity: 0.7,
  },
});
