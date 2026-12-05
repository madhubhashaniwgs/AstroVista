
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

function PlaceholderScreen({ title }: { title: string }) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
    </View>
  );
}


export function HomeScreen() {
  return <PlaceholderScreen title="AstroVista Home" />;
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
});
