import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';

import authReducer from '../../authentication/authSlice';
import homeFeedReducer from '../homeFeedSlice';
import { clearTokens } from '../../authentication/storage/tokenStorage';
import { fetchLatestArticles } from '../api/homeFeedApi';
import { HomeFeedScreen } from './HomeFeedScreen';
import type { Article, ArticlesResponse } from '../types';

jest.mock('@react-native-vector-icons/feather', () => 'Feather');

jest.mock('../../authentication/storage/tokenStorage', () => ({
  saveTokens: jest.fn(),
  getTokens: jest.fn(),
  clearTokens: jest.fn(),
}));

jest.mock('../api/homeFeedApi', () => ({
  fetchLatestArticles: jest.fn(),
}));

const mockedFetch = fetchLatestArticles as jest.MockedFunction<
  typeof fetchLatestArticles
>;
const mockedClearTokens = clearTokens as jest.MockedFunction<
  typeof clearTokens
>;

type ScreenProps = React.ComponentProps<typeof HomeFeedScreen>;

const mockNavigate = jest.fn();

const screenNavigation = {
  navigate: mockNavigate,
  getParent: () => null,
} as unknown as ScreenProps['navigation'];

const screenRoute = {
  key: 'Home',
  name: 'Home',
} as ScreenProps['route'];

const ARTICLE: Article = {
  id: 42,
  title: 'James Webb Spots New Galaxy',
  authors: [],
  url: 'https://example.com/42',
  image_url: null,
  news_site: 'Space Daily',
  summary: 'A short summary of the article.',
  published_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
  featured: false,
  launches: [],
  events: [],
};

function makeResponse(results: Article[]): ArticlesResponse {
  return { count: results.length, next: null, previous: null, results };
}

function makeTestStore() {
  return configureStore({
    reducer: {
      app: (state = { initialized: true }) => state,
      auth: authReducer,
      homeFeed: homeFeedReducer,
    },
  });
}

type TestStore = ReturnType<typeof makeTestStore>;

async function renderScreen(store: TestStore) {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    tree = ReactTestRenderer.create(
      <Provider store={store}>
        <HomeFeedScreen
          navigation={screenNavigation}
          route={screenRoute}
        />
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

function allText(tree: ReactTestRenderer.ReactTestRenderer): string {
  return tree.root
    .findAllByType(Text)
    .map(node => node.props.children)
    .flat()
    .join(' ');
}

function authenticate(store: TestStore) {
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

describe('HomeFeedScreen states', () => {
  it('shows the loading state while fetching', async () => {
    mockedFetch.mockImplementation(() => new Promise(() => {}));
    mockedClearTokens.mockResolvedValue(undefined);
    const store = makeTestStore();

    const tree = await renderScreen(store);

    expect(allText(tree)).toContain('Loading articles...');
  });

  it('shows an error state with Retry and refetches on press', async () => {
    mockedFetch
      .mockRejectedValueOnce(new Error('Network request failed.'))
      .mockResolvedValueOnce(makeResponse([]));
    mockedClearTokens.mockResolvedValue(undefined);
    const store = makeTestStore();

    const tree = await renderScreen(store);

    expect(allText(tree)).toContain('Unable to load articles');
    expect(allText(tree)).toContain('Network request failed.');

    await act(async () => {
      pressButton(tree, 'Retry');
    });

    expect(mockedFetch).toHaveBeenCalledTimes(2);
    expect(allText(tree)).toContain('No articles yet');
  });

  it('shows the empty state when there are no articles', async () => {
    mockedFetch.mockResolvedValue(makeResponse([]));
    mockedClearTokens.mockResolvedValue(undefined);
    const store = makeTestStore();

    const tree = await renderScreen(store);

    expect(allText(tree)).toContain('No articles yet');
  });

  it('renders article cards and navigates to Details with itemId only', async () => {
    mockedFetch.mockResolvedValue(makeResponse([ARTICLE]));
    mockedClearTokens.mockResolvedValue(undefined);
    const store = makeTestStore();

    const tree = await renderScreen(store);

    expect(allText(tree)).toContain('James Webb Spots New Galaxy');
    expect(allText(tree)).toContain('Space Daily');

    const card = tree.root.findAll(
      node =>
        typeof node.props.onPress === 'function' &&
        node.props.accessibilityRole === 'button',
    )[0];
    act(() => {
      card.props.onPress();
    });

    expect(mockNavigate).toHaveBeenCalledWith('Details', { itemId: 42 });
  });
});

describe('HomeFeedScreen logout', () => {
  it('clears tokens and resets auth state on success', async () => {
    mockedFetch.mockResolvedValue(makeResponse([]));
    mockedClearTokens.mockResolvedValue(undefined);
    const store = makeTestStore();
    authenticate(store);

    const tree = await renderScreen(store);

    await act(async () => {
      pressButton(tree, 'Log out');
    });

    expect(mockedClearTokens).toHaveBeenCalled();
    expect(store.getState().auth.status).toBe('unauthenticated');
    expect(store.getState().auth.user).toBeNull();
  });

  it('shows a warning when token deletion fails', async () => {
    mockedFetch.mockResolvedValue(makeResponse([]));
    mockedClearTokens.mockRejectedValue(
      new Error('Failed to clear authentication tokens.'),
    );
    const store = makeTestStore();
    authenticate(store);

    const tree = await renderScreen(store);

    await act(async () => {
      pressButton(tree, 'Log out');
    });

    expect(store.getState().auth.status).toBe('unauthenticated');
    expect(allText(tree)).toContain(
      'Failed to clear authentication tokens.',
    );
  });
});
