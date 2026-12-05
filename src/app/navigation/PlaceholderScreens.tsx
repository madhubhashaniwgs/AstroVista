
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { AuthStackParamList } from './types';

type LoginProps = NativeStackScreenProps<AuthStackParamList, 'Login'>;
type RegisterProps = NativeStackScreenProps<AuthStackParamList, 'Register'>;

function PlaceholderScreen({ title }: { title: string }) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
    </View>
  );
}


export function LoginScreen({ navigation }: LoginProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Login</Text>

      <Pressable
        style={styles.button}
        onPress={() => navigation.navigate('Register')}
      >
        <Text style={styles.buttonText}>Create Account</Text>
      </Pressable>

      <Pressable
        style={[styles.button, { marginTop: 12 }]}
        onPress={() => navigation.getParent()?.navigate('Main')}
      >
        <Text style={styles.buttonText}>Continue</Text>
      </Pressable>
    </View>
  );
}


export function RegisterScreen({ navigation }: RegisterProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Register</Text>

      <Pressable
        style={styles.button}
        onPress={() => navigation.goBack()}
      >
        <Text style={styles.buttonText}>Back to Login</Text>
      </Pressable>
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
  button: {
    backgroundColor: '#38BDF8',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  buttonText: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
