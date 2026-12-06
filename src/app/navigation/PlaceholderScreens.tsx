
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type {
  MainTabParamList,
  RootStackParamList,
} from './types';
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


type HomeScreenProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Home'>,
  NativeStackScreenProps<RootStackParamList>
>;

export function HomeScreen({ navigation }: HomeScreenProps) {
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
      <View style={styles.actions}>
        <Button
          title="View Details"
          onPress={() => navigation.navigate('Details', { itemId: 1 })}
        />
        <Button
          title="Log out"
          variant="outline"
          onPress={handleLogout}
          loading={isLoggingOut}
          disabled={isLoggingOut}
        />
      </View>
    </View>
  );
}

export function FavouritesScreen() {
  return <PlaceholderScreen title="My Favourites" />;
}

type DetailsScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'Details'
>;

export function DetailsScreen({ route }: DetailsScreenProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Space Details</Text>
      <Text style={styles.detail}>Item ID: {route.params.itemId}</Text>
    </View>
  );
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
  actions: {
    gap: spacing[3],
    alignItems: 'center',
  },
  detail: {
    color: colors.text.secondary,
    fontSize: fontSizes.md,
    fontWeight: fontWeights.regular,
    lineHeight: lineHeights.md,
    letterSpacing: letterSpacing.normal,
    marginTop: spacing[2],
  },
});
