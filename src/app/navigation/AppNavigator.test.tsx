import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';

import authReducer, { type AuthState } from '../../features/authentication/authSlice';
import type { AuthenticatedUser } from '../../features/authentication/types';
import { getTabBarColors, HomeHeaderRight } from './AppNavigator';
import AppNavigator from './AppNavigator';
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

// Screen-level mocks keep the navigation-flow tests focused on which
// stack/tab the navigator mounts for each auth status.
jest.mock('../../features/home-feed/screens/HomeFeedScreen', () => {
  const mockReact = require('react');
  const mockRN = require('react-native');
  return {
    HomeFeedScreen: () =>
      mockReact.createElement(mockRN.Text, null, 'MockHomeFeed'),
  };
});
jest.mock('../../features/favourites/screens/FavouritesScreen', () => {
  const mockReact = require('react');
  const mockRN = require('react-native');
  return {
    FavouritesScreen: () =>
      mockReact.createElement(mockRN.Text, null, 'MockFavourites'),
  };
});
jest.mock('../../features/article-details/screens/ArticleDetailsScreen', () => {
  const mockReact = require('react');
  const mockRN = require('react-native');
  return {
    ArticleDetailsScreen: () =>
      mockReact.createElement(mockRN.Text, null, 'MockDetails'),
  };
});
jest.mock('../../features/authentication/screens/WelcomeScreen', () => {
  const mockReact = require('react');
  const mockRN = require('react-native');
  return {
    WelcomeScreen: () =>
      mockReact.createElement(mockRN.Text, null, 'MockWelcome'),
  };
});
jest.mock('../../features/authentication/screens/LoginScreen', () => {
  const mockReact = require('react');
  const mockRN = require('react-native');
  return {
    LoginScreen: () =>
      mockReact.createElement(mockRN.Text, null, 'MockLogin'),
  };
});
jest.mock('../../features/authentication/screens/RegisterScreen', () => {
  const mockReact = require('react');
  const mockRN = require('react-native');
  return {
    RegisterScreen: () =>
      mockReact.createElement(mockRN.Text, null, 'MockRegister'),
  };
});
jest.mock('../../components/ui/LoadingState', () => {
  const mockReact = require('react');
  const mockRN = require('react-native');
  return {
    LoadingState: () =>
      mockReact.createElement(mockRN.Text, null, 'MockLoadingState'),
  };
});

// Keep the real reducer but neutralize the session-restore thunk so the
// preloaded auth status under test is not overwritten mid-render.
jest.mock('../../features/authentication/authSlice', () => {
  const actual = jest.requireActual(
    '../../features/authentication/authSlice',
  );
  return {
    __esModule: true,
    ...actual,
    restoreSession: jest.fn(() => ({ type: 'auth/restoreSession/skip' })),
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

describe('AppNavigator auth flow', () => {
  // Track rendered trees so afterEach can unmount them — navigators
  // schedule timers (e.g. BottomTabView) that would otherwise fire after
  // the test finishes ("Cannot log after tests are done" / import after
  // teardown).
  const renderedTrees: ReactTestRenderer.ReactTestRenderer[] = [];

  async function renderNavigator(auth: Partial<AuthState>) {
    const store = makeStore(auth);
    let tree!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = ReactTestRenderer.create(
        <SafeAreaProvider
          initialMetrics={{
            frame: { x: 0, y: 0, width: 0, height: 0 },
            insets: { top: 0, left: 0, right: 0, bottom: 0 },
          }}
        >
          <ThemeProvider>
            <NavigationContainer>
              <Provider store={store}>
                <AppNavigator />
              </Provider>
            </NavigationContainer>
          </ThemeProvider>
        </SafeAreaProvider>,
      );
    });
    renderedTrees.push(tree);
    return tree;
  }

  afterEach(() => {
    act(() => {
      for (const tree of renderedTrees.splice(0)) {
        tree.unmount();
      }
    });
  });

  function allText(tree: ReactTestRenderer.ReactTestRenderer): string {
    return tree.root
      .findAllByType(Text)
      .map(node => node.props.children)
      .flat()
      .join(' ');
  }

  it('shows the restoring splash while the session is checked', async () => {
    const tree = await renderNavigator({ status: 'restoring' });
    expect(allText(tree)).toContain('MockLoadingState');
  });

  it('mounts the auth stack on Welcome when unauthenticated', async () => {
    const tree = await renderNavigator({ status: 'unauthenticated' });
    const text = allText(tree);
    expect(text).toContain('MockWelcome');
    expect(text).not.toContain('MockHomeFeed');
  });

  it('mounts the Home tab when authenticated', async () => {
    const tree = await renderNavigator({
      status: 'authenticated',
      user: USER,
    });
    expect(allText(tree)).toContain('MockHomeFeed');
    expect(allText(tree)).not.toContain('MockWelcome');
  });
});
