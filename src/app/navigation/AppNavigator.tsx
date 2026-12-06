import React, { useEffect } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import type {
  AuthStackParamList,
  MainTabParamList,
  RootStackParamList,
} from './types';

import {
  DetailsScreen,
  FavouritesScreen,
} from './PlaceholderScreens';
import { HomeFeedScreen } from '../../features/home-feed/screens/HomeFeedScreen';
import { LoginScreen } from '../../features/authentication/screens/LoginScreen';
import { RegisterScreen } from '../../features/authentication/screens/RegisterScreen';
import { restoreSession } from '../../features/authentication/authSlice';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { LoadingState } from '../../components/ui/LoadingState';
import { colors } from '../../theme';

const RootStack = createNativeStackNavigator<RootStackParamList>();
const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

function AuthNavigator() {
  return (
    <AuthStack.Navigator initialRouteName="Login">
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="Register" component={RegisterScreen} />
    </AuthStack.Navigator>
  );
}

function MainTabNavigator() {
  return (
    <Tab.Navigator>
      <Tab.Screen name="Home" component={HomeFeedScreen} />
      <Tab.Screen name="Favourites" component={FavouritesScreen} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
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
    <RootStack.Navigator>
      {isAuthenticated ? (
        <>
          <RootStack.Screen
            name="Main"
            component={MainTabNavigator}
            options={{ headerShown: false }}
          />
          <RootStack.Screen
            name="Details"
            component={DetailsScreen}
            options={{ title: 'Space Details' }}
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
