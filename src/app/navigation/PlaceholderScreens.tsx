
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../components/ui/Button';
import { colors } from '../../theme/tokens/colors';
import { spacing } from '../../theme/tokens/spacing';
import {
  fontSizes,
  fontWeights,
  letterSpacing,
  lineHeights,
} from '../../theme/tokens/typography';
import { useAppDispatch } from '../store/hooks';
import { logoutUser } from '../../features/authentication/authSlice';

function PlaceholderScreen({ title }: { title: string }) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
    </View>
  );
}


export function HomeScreen() {
  const dispatch = useAppDispatch();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  const handleLogout = async () => {
    if (isLoggingOut) {
      return;
    }
    setIsLoggingOut(true);
    setLogoutError(null);
    try {
      // On success the auth slice resets state and declarative navigation
      // returns to the Login screen automatically.
      await dispatch(logoutUser()).unwrap();
    } catch (error) {
      // Secure token deletion failed — warn without claiming the stored
      // credentials were removed.
      setLogoutError(
        typeof error === 'string'
          ? error
          : 'Logout failed. Please try again.',
      );
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>AstroVista Home</Text>
      {logoutError ? <Text style={styles.error}>{logoutError}</Text> : null}
      <Button
        title="Log out"
        variant="outline"
        onPress={handleLogout}
        loading={isLoggingOut}
        disabled={isLoggingOut}
      />
    </View>
  );
}

export function FavouritesScreen() {
  return <PlaceholderScreen title="My Favourites" />;
}

export function DetailsScreen() {
  return <PlaceholderScreen title="Space Details" />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0F172A',
  },
  title: {
    color: '#F8FAFC',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 24,
  },
  error: {
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.medium,
    lineHeight: lineHeights.sm,
    letterSpacing: letterSpacing.normal,
    color: colors.error.main,
    textAlign: 'center',
    marginBottom: spacing[4],
    paddingHorizontal: spacing[6],
  },
});
