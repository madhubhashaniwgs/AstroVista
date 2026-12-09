import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '../../theme/tokens/colors';
import { spacing } from '../../theme/tokens/spacing';
import {
  fontSizes,
  fontWeights,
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background.secondary,
  },
  title: {
    color: colors.text.primary,
    fontSize: fontSizes['2xl'],
    fontWeight: fontWeights.bold,
    marginBottom: spacing[6],
  },
});
