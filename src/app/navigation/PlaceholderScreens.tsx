import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from './types';
import { colors } from '../../theme/tokens/colors';
import { spacing } from '../../theme/tokens/spacing';
import {
  fontSizes,
  fontWeights,
  letterSpacing,
  lineHeights,
} from '../../theme/tokens/typography';

function PlaceholderScreen({ title }: { title: string }) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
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
  detail: {
    color: colors.text.secondary,
    fontSize: fontSizes.md,
    fontWeight: fontWeights.regular,
    lineHeight: lineHeights.md,
    letterSpacing: letterSpacing.normal,
    marginTop: spacing[2],
  },
});
