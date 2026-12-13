import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import authReducer, { type AuthState } from '../authSlice';
import { login } from '../api/authApi';
import { saveTokens } from '../storage/tokenStorage';
import { LoginScreen } from './LoginScreen';

jest.mock('@react-native-vector-icons/feather', () => 'Feather');

jest.mock('../api/authApi', () => ({
  login: jest.fn(),
  register: jest.fn(),
}));

jest.mock('../storage/tokenStorage', () => ({
  saveTokens: jest.fn(),
  getTokens: jest.fn(),
  clearTokens: jest.fn(),
}));

const mockedLogin = login as jest.MockedFunction<typeof login>;
const mockedSaveTokens = saveTokens as jest.MockedFunction<
  typeof saveTokens
>;

type ScreenProps = React.ComponentProps<typeof LoginScreen>;

const screenNavigation = {
  navigate: jest.fn(),
} as unknown as ScreenProps['navigation'];

function makeStore(auth: Partial<AuthState> = {}) {
  return configureStore({
    reducer: { auth: authReducer },
    preloadedState: {
      auth: {
        status: 'unauthenticated' as AuthState['status'],
        user: null,
        error: null,
        ...auth,
      },
    },
  });
}

async function renderScreen(store = makeStore()) {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    tree = ReactTestRenderer.create(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 0, height: 0 },
          insets: { top: 0, left: 0, right: 0, bottom: 0 },
        }}
      >
        <Provider store={store}>
          <LoginScreen navigation={screenNavigation} route={{} as never} />
        </Provider>
      </SafeAreaProvider>,
    );
  });
  return { tree, store };
}

function allText(tree: ReactTestRenderer.ReactTestRenderer): string {
  return tree.root
    .findAllByType(Text)
    .map(node => node.props.children)
    .flat()
    .join(' ');
}

function pressByLabel(
  tree: ReactTestRenderer.ReactTestRenderer,
  label: string,
) {
  const node = tree.root.find(
    candidate =>
      typeof candidate.props.onPress === 'function' &&
      candidate.props.accessibilityLabel === label,
  );
  act(() => {
    node.props.onPress();
  });
}

function changeText(
  tree: ReactTestRenderer.ReactTestRenderer,
  label: string,
  value: string,
) {
  const input = tree.root.find(
    candidate => candidate.props.accessibilityLabel === label,
  );
  act(() => {
    input.props.onChangeText(value);
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockedSaveTokens.mockResolvedValue(undefined);
});

describe('LoginScreen', () => {
  it('shows required-field errors and does not submit when empty', async () => {
    const { tree } = await renderScreen();

    pressByLabel(tree, 'Sign In');

    const text = allText(tree);
    expect(text).toContain('Username is required.');
    expect(text).toContain('Password is required.');
    expect(mockedLogin).not.toHaveBeenCalled();
  });

  it('submits trimmed credentials through the login thunk', async () => {
    mockedLogin.mockResolvedValue({
      id: 1,
      username: 'emilys',
      email: 'emily@example.com',
      firstName: 'Emily',
      lastName: 'Johnson',
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    });
    const { tree, store } = await renderScreen();

    changeText(tree, 'Username', '  emilys  ');
    changeText(tree, 'Password', 'secret123');
    pressByLabel(tree, 'Sign In');
    await act(async () => {});

    expect(mockedLogin).toHaveBeenCalledWith({
      username: 'emilys',
      password: 'secret123',
    });
    expect(store.getState().auth.status).toBe('authenticated');
  });

  it('shows the API auth error returned by the store', async () => {
    mockedLogin.mockRejectedValue(new Error('Invalid credentials'));
    const { tree } = await renderScreen();

    changeText(tree, 'Username', 'emilys');
    changeText(tree, 'Password', 'wrong');
    pressByLabel(tree, 'Sign In');
    await act(async () => {});

    expect(allText(tree)).toContain('Invalid credentials');
  });

  it('navigates to Register from the create-account button', async () => {
    const { tree } = await renderScreen();
    pressByLabel(tree, 'Create an account');
    expect(screenNavigation.navigate).toHaveBeenCalledWith('Register');
  });
});
