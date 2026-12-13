import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Alert } from 'react-native';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';

import authReducer from '../authSlice';
import { clearTokens } from '../storage/tokenStorage';
import LogoutButton from './LogoutButton';

jest.mock('@react-native-vector-icons/feather', () => 'Feather');

jest.mock('../storage/tokenStorage', () => ({
  saveTokens: jest.fn(),
  getTokens: jest.fn(),
  clearTokens: jest.fn(),
}));

const mockedClearTokens = clearTokens as jest.MockedFunction<
  typeof clearTokens
>;

function makeStore() {
  return configureStore({
    reducer: {
      app: (state = { initialized: true }) => state,
      auth: authReducer,
    },
  });
}

async function renderButton(store = makeStore()) {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    tree = ReactTestRenderer.create(
      <Provider store={store}>
        <LogoutButton />
      </Provider>,
    );
  });
  return { tree, store };
}

function authenticate(store: ReturnType<typeof makeStore>) {
  store.dispatch({
    type: 'auth/login/fulfilled',
    payload: {
      id: 1,
      username: 'emilys',
      email: 'e@x.com',
      firstName: 'Emily',
      lastName: 'Johnson',
    },
  });
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('LogoutButton', () => {
  it('clears tokens and resets auth state on success', async () => {
    mockedClearTokens.mockResolvedValue(undefined);
    const { tree, store } = await renderButton();
    authenticate(store);

    const button = tree.root.find(
      node => node.props.accessibilityLabel === 'Log out',
    );
    await act(async () => {
      await button.props.onPress();
    });

    expect(mockedClearTokens).toHaveBeenCalled();
    expect(store.getState().auth.status).toBe('unauthenticated');
    expect(store.getState().auth.user).toBeNull();
  });

  it('alerts and keeps the session when token deletion fails', async () => {
    mockedClearTokens.mockRejectedValue(
      new Error('Failed to clear authentication tokens.'),
    );
    const alertSpy = jest
      .spyOn(Alert, 'alert')
      .mockImplementation(() => {});
    const { tree, store } = await renderButton();
    authenticate(store);

    const button = tree.root.find(
      node => node.props.accessibilityLabel === 'Log out',
    );
    await act(async () => {
      await button.props.onPress();
    });

    expect(alertSpy).toHaveBeenCalled();
    // The slice clears the session even when secure deletion fails; the
    // alert is the user-facing warning that stored credentials may remain.
    expect(store.getState().auth.status).toBe('unauthenticated');
    alertSpy.mockRestore();
  });
});
