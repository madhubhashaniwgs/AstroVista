import React, { useMemo, useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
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
import { ThemeToggleButton } from '../../theme/ThemeToggleButton';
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
});

const LIGHT_TAB_BAR = {
  backgroundColor: '#287CB8',
  activeTint: '#FFFFFF',
  // Slightly softened white keeps inactive tabs distinguishable while
  // staying in the same white family as required.
  inactiveTint: 'rgba(255, 255, 255, 0.65)',
  borderTopColor: 'rgba(255, 255, 255, 0.18)',
} as const;

export function getTabBarColors(isLight: boolean, colors: Colors) {
  return isLight
    ? LIGHT_TAB_BAR
    : {
        backgroundColor: colors.background.secondary,
        activeTint: colors.primary.main,
        inactiveTint: colors.text.tertiary,
        borderTopColor: colors.border.subtle,
      };
}

const makeHeaderOptions = (colors: Colors, isLight: boolean) => ({
  headerStyle: {
    // Light mode gets a medium-blue header that also sits behind the
    // Android status bar inset, matching the tab bar; dark mode keeps
    // the navy chrome.
    backgroundColor: isLight ? '#287CB8' : colors.background.secondary,
  },
  headerTintColor: isLight ? '#FFFFFF' : colors.text.primary,
  headerTitleStyle: {
    fontSize: fontSizes.lg,
    fontWeight: fontWeights.semibold,
    color: isLight ? '#FFFFFF' : colors.text.primary,
  },
  headerShadowVisible: false,
});

// Stable headerRight renderer shared by the auth screens — defined at
// module scope so React Navigation doesn't see a new component type each
// render.
const authHeaderRight = () => <ThemeToggleButton />;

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
        options={{ title: 'Sign In', headerRight: authHeaderRight }}
      />
      <AuthStack.Screen
        name="Register"
        component={RegisterScreen}
        options={{ title: 'Create Account', headerRight: authHeaderRight }}
      />
    </AuthStack.Navigator>
  );
}

export function HomeHeaderRight() {
  const colors = useThemeColors();
  const { scheme } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const user = useAppSelector(state => state.auth.user);
  const displayName = user?.firstName || user?.username || null;
  const isLight = scheme === 'light';
  // On the light-mode blue header, chrome text/icons go white.
  const chromeText = isLight ? '#FFFFFF' : colors.text.secondary;

  return (
    <View style={styles.headerRight}>
      {displayName ? (
        <Text
          style={[styles.headerGreeting, { color: chromeText }]}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          Hi, {displayName}
        </Text>
      ) : null}
      <ThemeToggleButton />
      <LogoutButton />
    </View>
  );
}

// Stable tab icon renderers — defined at module scope so React
// Navigation doesn't see a new component type on every render.
type TabIconProps = {
  color: string;
  size: number;
  focused?: boolean;
};

function HomeTabIcon({ color, size }: TabIconProps) {
  return <Feather name="home" color={color} size={size} />;
}

function FavouritesTabIcon({ color, size }: TabIconProps) {
  return <Feather name="heart" color={color} size={size} />;
}

function MainTabNavigator() {
  const colors = useThemeColors();
  const { scheme } = useTheme();
  const themedHeaderOptions = useMemo(() => makeHeaderOptions(colors, scheme === 'light'), [colors, scheme]);
  const insets = useSafeAreaInsets();
  const isLight = scheme === 'light';
  const tabColors = getTabBarColors(isLight, colors);

  return (
    <Tab.Navigator
      screenOptions={() => ({
        ...themedHeaderOptions,
        tabBarActiveTintColor: tabColors.activeTint,
        tabBarInactiveTintColor: tabColors.inactiveTint,
        tabBarLabelStyle: {
          fontSize: fontSizes.xs,
          fontWeight: fontWeights.medium,
        },
        tabBarStyle: {
          backgroundColor: tabColors.backgroundColor,
          borderTopColor: tabColors.borderTopColor,
          height: TAB_BAR_HEIGHT + insets.bottom,
          paddingBottom: insets.bottom,
        },
      })}
    >
      <Tab.Screen
        name="Home"
        component={HomeFeedScreen}
        options={{ headerRight: HomeHeaderRight, tabBarIcon: HomeTabIcon }}
      />
      <Tab.Screen
        name="Favourites"
        component={FavouritesScreen}
        options={{ tabBarIcon: FavouritesTabIcon }}
      />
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
