import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Feather from '@react-native-vector-icons/feather';

import { colors } from '../../theme/tokens/colors';
import { spacing } from '../../theme/tokens/spacing';
import {
  fontSizes,
  fontWeights,
  letterSpacing,
  lineHeights,
} from '../../theme/tokens/typography';
import { Button } from './Button';

export interface EmptyStateProps {
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
  /** Optional Feather icon name shown in a tinted badge above the title. */
  icon?: React.ComponentProps<typeof Feather>['name'];
}

export function EmptyState({
  title,
  message,
  actionLabel,
  onAction,
  style,
  icon,
}: EmptyStateProps) {
  return (
    <View
      style={[styles.container, style]}
      accessibilityRole="summary"
      accessibilityLabel={title}
    >
      {icon ? (
        <View style={styles.iconBadge}>
          <Feather name={icon} size={28} color={colors.primary.main} />
        </View>
      ) : null}
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      {actionLabel && onAction ? (
        <Button
          title={actionLabel}
          onPress={onAction}
          variant="secondary"
          style={styles.action}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing[6],
  },
  iconBadge: {
    width: 64,
    height: 64,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    marginBottom: spacing[4],
  },
  title: {
    fontSize: fontSizes.lg,
    fontWeight: fontWeights.semibold,
    lineHeight: lineHeights.lg,
    letterSpacing: letterSpacing.normal,
    color: colors.text.primary,
    textAlign: 'center',
  },
  message: {
    marginTop: spacing[2],
    fontSize: fontSizes.md,
    fontWeight: fontWeights.regular,
    lineHeight: lineHeights.md,
    letterSpacing: letterSpacing.normal,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  action: {
    marginTop: spacing[6],
    alignSelf: 'center',
  },
});
