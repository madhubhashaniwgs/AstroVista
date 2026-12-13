import React, { useMemo } from 'react';
import {
  Pressable,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { radius } from '../../theme/tokens/radius';
import { spacing } from '../../theme/tokens/spacing';
import { useThemeColors } from '../../theme/ThemeContext';
import type { Colors } from '../../theme/tokens/colors';

export type CardVariant = 'primary' | 'secondary' | 'tertiary';

export interface CardProps {
  children: React.ReactNode;
  variant?: CardVariant;
  padding?: keyof typeof spacing;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}

function makeStyles(colors: Colors) {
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

  return {
    variantStyles,
    container: {
      borderWidth: 1,
      borderColor: colors.border.subtle,
      borderRadius: radius.xl,
      boxShadow: '0px 4px 12px rgba(2, 6, 23, 0.45)',
    } as ViewStyle,
    pressed: {
      opacity: 0.85,
    } as ViewStyle,
  };
}

export function Card({
  children,
  variant = 'primary',
  padding = 4,
  style,
  onPress,
}: CardProps) {
  const colors = useThemeColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const cardStyle: StyleProp<ViewStyle> = [
    styles.container,
    styles.variantStyles[variant],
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
