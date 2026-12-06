import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';
import { Provider } from 'react-redux';

import { store } from '../store/store';
import { clearTokens } from '../../features/authentication/storage/tokenStorage';
import { HomeScreen } from './PlaceholderScreens';

jest.mock('../../features/authentication/storage/tokenStorage', () => ({
  saveTokens: jest.fn(),
  getTokens: jest.fn(),
  clearTokens: jest.fn(),
}));

const mockedClearTokens = clearTokens as jest.MockedFunction<
  typeof clearTokens
>;

const AUTHENTICATED_USER = {
  id: 1,
  username: 'emilys',
  email: 'emily.johnson@x.dummyjson.com',
  firstName: 'Emily',
  lastName: 'Johnson',
};

type HomeProps = React.ComponentProps<typeof HomeScreen>;

const mockNavigate = jest.fn();

const homeNavigation = {
  navigate: mockNavigate,
  getParent: () => null,
} as unknown as HomeProps['navigation'];

const homeRoute = {
  key: 'Home',
  name: 'Home',
} as HomeProps['route'];

function renderHome() {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  act(() => {
    tree = ReactTestRenderer.create(
      <Provider store={store}>
        <HomeScreen navigation={homeNavigation} route={homeRoute} />
      </Provider>,
    );
  });
  return tree;
}

function pressButton(
  tree: ReactTestRenderer.ReactTestRenderer,
  label: string,
) {
  const button = tree.root.find(
    node =>
      typeof node.props.onPress === 'function' &&
      node.props.accessibilityLabel === label,
  );
  act(() => {
    button.props.onPress();
  });
}

function pressLogout(tree: ReactTestRenderer.ReactTestRenderer) {
  pressButton(tree, 'Log out');
}

beforeEach(() => {
  jest.clearAllMocks();
  store.dispatch({
    type: 'auth/login/fulfilled',
    payload: AUTHENTICATED_USER,
  });
});

describe('HomeScreen logout', () => {
  it('clears tokens and returns to unauthenticated state on success', async () => {
    mockedClearTokens.mockResolvedValue(undefined);
    const tree = renderHome();

    await act(async () => {
      pressLogout(tree);
    });

    expect(mockedClearTokens).toHaveBeenCalled();
    expect(store.getState().auth.status).toBe('unauthenticated');
    expect(store.getState().auth.user).toBeNull();
  });

  it('shows a warning and stays consistent when token deletion fails', async () => {
    mockedClearTokens.mockRejectedValue(
      new Error('Failed to clear authentication tokens.'),
    );
    const tree = renderHome();

    await act(async () => {
      pressLogout(tree);
    });

    expect(store.getState().auth.status).toBe('unauthenticated');
    expect(store.getState().auth.user).toBeNull();

    const texts = tree.root
      .findAllByType(Text)
      .map(node => node.props.children)
      .flat()
      .join(' ');
    expect(texts).toContain('Failed to clear authentication tokens.');
  });
});

describe('HomeScreen navigation', () => {
  it('navigates to the Details route with itemId', () => {
    const tree = renderHome();

    pressButton(tree, 'View Details');

    expect(mockNavigate).toHaveBeenCalledWith('Details', { itemId: 1 });
  });
});
