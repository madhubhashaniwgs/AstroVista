import React from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { colors } from '../../theme/tokens/colors';
import { radius } from '../../theme/tokens/radius';
import { spacing } from '../../theme/tokens/spacing';

export type CardVariant = 'primary' | 'secondary' | 'tertiary';

export interface CardProps {
  children: React.ReactNode;
  variant?: CardVariant;
  padding?: keyof typeof spacing;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}

const variantStyles: Record<CardVariant, ViewStyle> = {
  primary: {
    backgroundColor: colors.surface.primary,
  },
  secondary: {
    backgroundColor: colors.surface.secondary,
  },
  tertiary: {
    backgroundColor: colors.surface.tertiary,
  },
};

export function Card({
  children,
  variant = 'primary',
  padding = 4,
  style,
  onPress,
}: CardProps) {
  const cardStyle: StyleProp<ViewStyle> = [
    styles.container,
    variantStyles[variant],
    { padding: spacing[padding] },
    style,
  ];

  if (!onPress) {
    return <View style={cardStyle}>{children}</View>;
  }

  return (
    <Pressable
      onPress={onPress}
      android_ripple={{ color: 'rgba(255, 255, 255, 0.08)' }}
      accessibilityRole="button"
      style={({ pressed }) => [
        cardStyle,
        pressed && styles.pressed,
      ]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderColor: colors.border.subtle,
    borderRadius: radius.xl,
    // Subtle elevation for the premium layered look; kept faint so long
    // lists stay cheap to render.
    boxShadow: '0px 4px 12px rgba(2, 6, 23, 0.45)',
  },
  pressed: {
    opacity: 0.85,
  },
});
