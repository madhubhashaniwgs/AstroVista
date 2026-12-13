import React, { useMemo, useCallback, useState  } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
} from 'react-native';
import Feather from '@react-native-vector-icons/feather';

import { useAppDispatch } from '../../../app/store/hooks';
import { useTheme, useThemeColors } from '../../../theme/ThemeContext';
import type { Colors } from '../../../theme/tokens/colors';
import { spacing } from '../../../theme/tokens/spacing';
import { logoutUser } from '../authSlice';

/**
 * Compact account/logout control for the navigation header. On success the
 * auth slice resets state and declarative navigation returns to Login; on
 * failure an alert warns without claiming credentials were removed.
 */
export default function LogoutButton() {
  const colors = useThemeColors();
  const { scheme } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  // Sits in the navigation header — white chrome on the light-mode
  // blue header, theme text color otherwise.
  const iconColor = scheme === 'light' ? '#FFFFFF' : colors.text.primary;
  const dispatch = useAppDispatch();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handlePress = useCallback(async () => {
    if (isLoggingOut) {
      return;
    }
    setIsLoggingOut(true);
    try {
      await dispatch(logoutUser()).unwrap();
    } catch (err) {
      Alert.alert(
        'Logout failed',
        typeof err === 'string'
          ? err
          : 'Please try again.',
      );
    } finally {
      setIsLoggingOut(false);
    }
  }, [dispatch, isLoggingOut]);

  return (
    <Pressable
      onPress={handlePress}
      disabled={isLoggingOut}
      accessibilityRole="button"
      accessibilityLabel="Log out"
      accessibilityState={{ busy: isLoggingOut, disabled: isLoggingOut }}
      hitSlop={8}
      android_ripple={{ color: 'rgba(255, 255, 255, 0.12)' }}
      style={({ pressed }) => [
        styles.button,
        pressed && [
          styles.pressed,
          scheme === 'light' && {
            backgroundColor: 'rgba(255, 255, 255, 0.16)',
          },
        ],
      ]}
    >
      {isLoggingOut ? (
        <ActivityIndicator size="small" color={iconColor} />
      ) : (
        <Feather name="log-out" size={20} color={iconColor} />
      )}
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
  },
});
