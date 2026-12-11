import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';

import authReducer, { type AuthState } from '../../features/authentication/authSlice';
import type { AuthenticatedUser } from '../../features/authentication/types';
import { HomeHeaderRight } from './AppNavigator';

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

async function renderHeader(store: ReturnType<typeof makeStore>) {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    tree = ReactTestRenderer.create(
      <Provider store={store}>
        <HomeHeaderRight />
      </Provider>,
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
});
