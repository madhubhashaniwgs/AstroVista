import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useThemeColors } from '../../theme/ThemeContext';
import { radius } from '../../theme/tokens/radius';
import { spacing } from '../../theme/tokens/spacing';
import {
  fontSizes,
  fontWeights,
  lineHeights,
} from '../../theme/tokens/typography';

export interface CategoryChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Selectable pill used for category/tag filtering. */
export function CategoryChip({
  label,
  selected = false,
  onPress,
  disabled = false,
  style,
}: CategoryChipProps) {
  const colors = useThemeColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      // Visual pill stays 36px tall; hitSlop extends the tappable area to
      // 48dp vertically without changing the chip's appearance or letting
      // neighbouring chips overlap horizontally.
      hitSlop={{ top: 6, bottom: 6, left: 0, right: 0 }}
      android_ripple={{ color: 'rgba(255, 255, 255, 0.12)' }}
      style={({ pressed }) => [
        styles.chip,
        selected
          ? [styles.chipSelected, { backgroundColor: colors.primary.main, borderColor: colors.primary.main }]
          : [styles.chipDefault, { backgroundColor: colors.surface.secondary, borderColor: colors.border.subtle }],
        disabled && styles.chipDisabled,
        pressed && !disabled && styles.chipPressed,
        style,
      ]}
    >
      <Text
        style={[
          styles.label,
          { color: selected ? colors.text.inverse : colors.text.secondary },
          selected && styles.labelSelected,
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 36,
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[4],
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipDefault: {
      },
  chipSelected: {
      },
  chipDisabled: {
    opacity: 0.5,
  },
  chipPressed: {
    opacity: 0.8,
  },
  label: {
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.medium,
    lineHeight: lineHeights.sm,
  },
  labelSelected: {
    fontWeight: fontWeights.semibold,
  },
});
