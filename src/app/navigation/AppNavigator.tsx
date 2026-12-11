import React, { useMemo, useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@react-native-vector-icons/feather';

import type {
  AuthStackParamList,
  MainTabParamList,
  RootStackParamList,
} from './types';

import { FavouritesScreen } from '../../features/favourites/screens/FavouritesScreen';
import { ArticleDetailsScreen } from '../../features/article-details/screens/ArticleDetailsScreen';
import { HomeFeedScreen } from '../../features/home-feed/screens/HomeFeedScreen';
import { LoginScreen } from '../../features/authentication/screens/LoginScreen';
import { WelcomeScreen } from '../../features/authentication/screens/WelcomeScreen';
import { RegisterScreen } from '../../features/authentication/screens/RegisterScreen';
import { restoreSession } from '../../features/authentication/authSlice';
import LogoutButton from '../../features/authentication/components/LogoutButton';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { LoadingState } from '../../components/ui/LoadingState';
import { fontSizes, fontWeights } from '../../theme/tokens/typography';
import {
  useTheme,
  useThemeColors,
} from '../../theme/ThemeContext';
import type { Colors } from '../../theme/tokens/colors';

const RootStack = createNativeStackNavigator<RootStackParamList>();
const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

const TAB_BAR_HEIGHT = 60;

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    maxWidth: 220,
  },
  headerGreeting: {
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.medium,
    color: colors.text.secondary,
    flexShrink: 1,
  },
  themeToggle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeTogglePressed: {
    backgroundColor: colors.surface.secondary,
    opacity: 0.8,
  },
});

const makeHeaderOptions = (colors: Colors, isLight: boolean) => ({
  headerStyle: {
    // Light mode gets a soft blue header that also sits behind the
    // Android status bar inset; dark mode keeps the navy chrome.
    backgroundColor: isLight ? '#DCEEFF' : colors.background.secondary,
  },
  headerTintColor: isLight ? '#0F172A' : colors.text.primary,
  headerTitleStyle: {
    fontSize: fontSizes.lg,
    fontWeight: fontWeights.semibold,
    color: isLight ? '#0F172A' : colors.text.primary,
  },
  headerShadowVisible: false,
});

function AuthNavigator() {
  const colors = useThemeColors();
  const { scheme } = useTheme();
  const themedHeaderOptions = useMemo(() => makeHeaderOptions(colors, scheme === 'light'), [colors, scheme]);
  return (
    <AuthStack.Navigator
      initialRouteName="Welcome"
      screenOptions={themedHeaderOptions}
    >
      <AuthStack.Screen
        name="Welcome"
        component={WelcomeScreen}
        options={{ headerShown: false }}
      />
      <AuthStack.Screen
        name="Login"
        component={LoginScreen}
        options={{ title: 'Sign In' }}
      />
      <AuthStack.Screen
        name="Register"
        component={RegisterScreen}
        options={{ title: 'Create Account' }}
      />
    </AuthStack.Navigator>
  );
}

export function HomeHeaderRight() {
  const colors = useThemeColors();
  const { preference, scheme, setPreference } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const user = useAppSelector(state => state.auth.user);
  const displayName = user?.firstName || user?.username || null;

  // Toggle resolves 'system' to the opposite of the *current* appearance on
  // first tap, then pins an explicit light/dark preference afterwards.
  const isDark = scheme === 'dark';
  const handleThemeToggle = () => {
    setPreference(isDark ? 'light' : 'dark');
  };

  return (
    <View style={styles.headerRight}>
      {displayName ? (
        <Text
          style={styles.headerGreeting}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          Hi, {displayName}
        </Text>
      ) : null}
      <Pressable
        onPress={handleThemeToggle}
        accessibilityRole="button"
        accessibilityLabel={
          isDark ? 'Switch to light mode' : 'Switch to dark mode'
        }
        accessibilityHint={
          preference === 'system'
            ? 'Currently following system appearance'
            : undefined
        }
        hitSlop={8}
        style={({ pressed }) => [
          styles.themeToggle,
          pressed && styles.themeTogglePressed,
        ]}
      >
        <Feather
          name={isDark ? 'sun' : 'moon'}
          size={20}
          color={colors.text.primary}
        />
      </Pressable>
      <LogoutButton />
    </View>
  );
}

function MainTabNavigator() {
  const colors = useThemeColors();
  const { scheme } = useTheme();
  const themedHeaderOptions = useMemo(() => makeHeaderOptions(colors, scheme === 'light'), [colors, scheme]);
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        ...themedHeaderOptions,
        tabBarActiveTintColor: colors.primary.main,
        tabBarInactiveTintColor: colors.text.tertiary,
        tabBarLabelStyle: {
          fontSize: fontSizes.xs,
          fontWeight: fontWeights.medium,
        },
        tabBarStyle: {
          backgroundColor: colors.background.secondary,
          borderTopColor: colors.border.subtle,
          height: TAB_BAR_HEIGHT + insets.bottom,
          paddingBottom: insets.bottom,
        },
        tabBarIcon: ({ color, size }) => {
          const iconName = route.name === 'Home' ? 'home' : 'heart';
          return <Feather name={iconName} color={color} size={size} />;
        },
      })}
    >
      <Tab.Screen
        name="Home"
        component={HomeFeedScreen}
        options={{ headerRight: HomeHeaderRight }}
      />
      <Tab.Screen name="Favourites" component={FavouritesScreen} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const colors = useThemeColors();
  const { scheme } = useTheme();
  const themedHeaderOptions = useMemo(() => makeHeaderOptions(colors, scheme === 'light'), [colors, scheme]);
  const dispatch = useAppDispatch();
  const status = useAppSelector(state => state.auth.status);

  useEffect(() => {
    dispatch(restoreSession());
  }, [dispatch]);

  // While the stored session is being validated, show a splash instead of
  // guessing which flow to display.
  if (status === 'restoring') {
    return (
      <LoadingState
        message="Restoring your session..."
        fullScreen
        style={{ backgroundColor: colors.background.primary }}
      />
    );
  }

  const isAuthenticated = status === 'authenticated';

  return (
    <RootStack.Navigator screenOptions={themedHeaderOptions}>
      {isAuthenticated ? (
        <>
          <RootStack.Screen
            name="Main"
            component={MainTabNavigator}
            options={{ headerShown: false }}
          />
          <RootStack.Screen
            name="Details"
            component={ArticleDetailsScreen}
            options={{ title: 'Article Details' }}
          />
        </>
      ) : (
        <RootStack.Screen
          name="Auth"
          component={AuthNavigator}
          options={{ headerShown: false }}
        />
      )}
    </RootStack.Navigator>
  );
}
