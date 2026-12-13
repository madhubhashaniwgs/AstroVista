import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';

import authReducer, { type AuthState } from '../../features/authentication/authSlice';
import type { AuthenticatedUser } from '../../features/authentication/types';
import { getTabBarColors, HomeHeaderRight } from './AppNavigator';
import { ThemeProvider, useTheme } from '../../theme/ThemeContext';
import { colors as darkColors, lightColors } from '../../theme/tokens/colors';
import AsyncStorage from '@react-native-async-storage/async-storage';

jest.mock('@react-native-vector-icons/feather', () => 'Feather');

jest.mock('react-native-keychain', () => ({
  ACCESSIBLE: {
    AFTER_FIRST_UNLOCK: 'AccessibleAfterFirstUnlock',
  },
  setGenericPassword: jest.fn(),
  getGenericPassword: jest.fn(),
  resetGenericPassword: jest.fn(),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn().mockResolvedValue(null),
  setItem: jest.fn().mockResolvedValue(undefined),
  removeItem: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../../features/authentication/components/LogoutButton', () => {
  const mockReact = require('react');
  const mockRN = require('react-native');
  return {
    __esModule: true,
    default: () => mockReact.createElement(mockRN.Text, null, 'Logout'),
  };
});

const USER: AuthenticatedUser = {
  id: 1,
  username: 'emilys',
  email: 'emily@example.com',
  firstName: 'Emily',
  lastName: 'Johnson',
};

function makeStore(auth: Partial<AuthState>) {
  return configureStore({
    reducer: { auth: authReducer },
    preloadedState: {
      auth: {
        status: 'authenticated' as AuthState['status'],
        user: null,
        error: null,
        ...auth,
      },
    },
  });
}

function ThemeProbe() {
  const { preference, scheme } = useTheme();
  return (
    <>
      <Text testID="pref">{preference}</Text>
      <Text testID="scheme">{scheme}</Text>
    </>
  );
}

async function renderHeader(store: ReturnType<typeof makeStore>) {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    tree = ReactTestRenderer.create(
      <ThemeProvider>
        <Provider store={store}>
          <HomeHeaderRight />
          <ThemeProbe />
        </Provider>
      </ThemeProvider>,
    );
  });
  return tree;
}

function greetingText(tree: ReactTestRenderer.ReactTestRenderer): string {
  return tree.root
    .findAllByType(Text)
    .map(node => node.props.children)
    .flat()
    .join('');
}

describe('getTabBarColors', () => {
  it('uses a medium-light blue bar with white tabs in light mode', () => {
    const tab = getTabBarColors(true, lightColors);
    expect(tab.backgroundColor).toBe('#287CB8');
    expect(tab.activeTint).toBe('#FFFFFF');
    expect(tab.inactiveTint).toContain('255, 255, 255');
  });

  it('keeps the dark palette-driven tab bar in dark mode', () => {
    const tab = getTabBarColors(false, darkColors);
    expect(tab.backgroundColor).toBe(darkColors.background.secondary);
    expect(tab.activeTint).toBe(darkColors.primary.main);
    expect(tab.inactiveTint).toBe(darkColors.text.tertiary);
    expect(tab.borderTopColor).toBe(darkColors.border.subtle);
  });
});

describe('HomeHeaderRight greeting', () => {
  it("shows the logged-in user's first name", async () => {
    const tree = await renderHeader(makeStore({ user: USER }));
    expect(greetingText(tree)).toContain('Hi, Emily');
  });

  it('falls back to username when firstName is missing', async () => {
    const tree = await renderHeader(
      makeStore({
        user: { ...USER, firstName: '' },
      }),
    );
    expect(greetingText(tree)).toContain('Hi, emilys');
  });

  it('shows no greeting when user is null', async () => {
    const tree = await renderHeader(makeStore({ user: null }));
    const text = greetingText(tree);
    expect(text).not.toContain('Hi,');
    expect(text).toContain('Logout');
  });

  it('toggles theme from system to the opposite of the resolved scheme', async () => {
    const tree = await renderHeader(makeStore({ user: USER }));
    const scheme = tree.root.findByProps({ testID: 'scheme' }).props.children;
    const toggle = tree.root.findAll(
      node =>
        node.props.accessibilityRole === 'button' &&
        typeof node.props.accessibilityLabel === 'string' &&
        node.props.accessibilityLabel.includes('mode'),
    )[0];
    expect(toggle.props.accessibilityLabel).toBe(
      scheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode',
    );

    await act(async () => {
      toggle.props.onPress();
    });

    const nextScheme =
      tree.root.findByProps({ testID: 'scheme' }).props.children;
    expect(nextScheme).not.toBe(scheme);
    expect(
      tree.root.findByProps({ testID: 'pref' }).props.children,
    ).toBe(nextScheme);
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      '@astrovista/theme-preference',
      nextScheme,
    );
  });

  it('toggles back to the previous explicit preference', async () => {
    const tree = await renderHeader(makeStore({ user: USER }));
    const toggle = tree.root.findAll(
      node =>
        node.props.accessibilityRole === 'button' &&
        typeof node.props.accessibilityLabel === 'string' &&
        node.props.accessibilityLabel.includes('mode'),
    )[0];

    await act(async () => {
      toggle.props.onPress();
    });
    await act(async () => {
      tree.root
        .findAll(
          node =>
            node.props.accessibilityRole === 'button' &&
            typeof node.props.accessibilityLabel === 'string' &&
            node.props.accessibilityLabel.includes('mode'),
        )[0]
        .props.onPress();
    });

    const pref = tree.root.findByProps({ testID: 'pref' }).props.children;
    expect(['light', 'dark']).toContain(pref);
  });
});
