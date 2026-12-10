import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { FlatList, Text } from 'react-native';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';

import authReducer from '../../authentication/authSlice';
import favouritesReducer, {
  loadFavourites,
} from '../../favourites/favouritesSlice';
import homeFeedReducer from '../homeFeedSlice';
import { clearTokens } from '../../authentication/storage/tokenStorage';
import {
  getFavouriteArticles,
  saveFavouriteArticle,
  removeFavouriteArticle,
  clearFavourites,
} from '../../favourites/storage/favouriteStorage';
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

jest.mock('../../favourites/storage/favouriteStorage', () => ({
  getFavouriteArticles: jest.fn(),
  saveFavouriteArticle: jest.fn(),
  removeFavouriteArticle: jest.fn(),
  clearFavourites: jest.fn(),
}));

const mockedFetch = fetchLatestArticles as jest.MockedFunction<
  typeof fetchLatestArticles
>;
const mockedClearTokens = clearTokens as jest.MockedFunction<
  typeof clearTokens
>;

const mockedFavStorage = {
  get: getFavouriteArticles as jest.MockedFunction<
    typeof getFavouriteArticles
  >,
  save: saveFavouriteArticle as jest.MockedFunction<
    typeof saveFavouriteArticle
  >,
  remove: removeFavouriteArticle as jest.MockedFunction<
    typeof removeFavouriteArticle
  >,
  clear: clearFavourites as jest.MockedFunction<typeof clearFavourites>,
};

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

function makeResponse(
  results: Article[],
  next: string | null = null,
): ArticlesResponse {
  return { count: results.length, next, previous: null, results };
}

function makeArticles(prefix: string, count: number, startId: number): Article[] {
  return Array.from({ length: count }, (_, i) => ({
    ...ARTICLE,
    id: startId + i,
    title: `${prefix} Article ${i}`,
  }));
}

function makeTestStore() {
  return configureStore({
    reducer: {
      app: (state = { initialized: true }) => state,
      auth: authReducer,
      favourites: favouritesReducer,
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
  mockedFavStorage.get.mockResolvedValue([]);
  mockedFavStorage.save.mockResolvedValue(undefined);
  mockedFavStorage.remove.mockResolvedValue(undefined);
  mockedFavStorage.clear.mockResolvedValue(undefined);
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

describe('HomeFeedScreen pagination', () => {
  const NEXT_URL = 'https://next-page';

  async function renderWithArticles(
    firstPage: Article[],
    next: string | null,
  ) {
    mockedFetch
      .mockResolvedValueOnce(makeResponse(firstPage, next))
      .mockResolvedValue(makeResponse([], null));
    mockedClearTokens.mockResolvedValue(undefined);
    const store = makeTestStore();
    const tree = await renderScreen(store);
    return { tree, store };
  }

  function getFlatList(tree: ReactTestRenderer.ReactTestRenderer) {
    return tree.root.findByType(FlatList);
  }

  it('fetches the next page when the end is reached', async () => {
    const firstPage = makeArticles('a', 10, 1000);
    const { tree } = await renderWithArticles(firstPage, NEXT_URL);

    await act(async () => {
      getFlatList(tree).props.onEndReached();
    });

    // initial + next page
    expect(mockedFetch).toHaveBeenCalledTimes(2);
    expect(mockedFetch).toHaveBeenLastCalledWith({ limit: 10, offset: 10 });
  });

  it('shows a footer loader while a page is loading', async () => {
    const firstPage = makeArticles('a', 10, 1000);
    mockedFetch
      .mockResolvedValueOnce(makeResponse(firstPage, NEXT_URL))
      .mockImplementationOnce(() => new Promise(() => {}));
    mockedClearTokens.mockResolvedValue(undefined);
    const store = makeTestStore();
    const tree = await renderScreen(store);

    await act(async () => {
      getFlatList(tree).props.onEndReached();
    });

    expect(store.getState().homeFeed.paginationStatus).toBe('loading');
  });

  it('shows a retryable pagination error when a page fails', async () => {
    const firstPage = makeArticles('a', 10, 1000);
    mockedFetch
      .mockResolvedValueOnce(makeResponse(firstPage, NEXT_URL))
      .mockRejectedValueOnce(new Error('page failed'))
      .mockResolvedValueOnce(makeResponse([], null));
    mockedClearTokens.mockResolvedValue(undefined);
    const store = makeTestStore();
    const tree = await renderScreen(store);

    await act(async () => {
      getFlatList(tree).props.onEndReached();
    });

    expect(allText(tree)).toContain('page failed');
    expect(allText(tree)).toContain('Tap to retry');
    expect(store.getState().homeFeed.articles).toHaveLength(10);

    await act(async () => {
      pressButton(tree, 'Retry loading more articles');
    });

    expect(mockedFetch).toHaveBeenCalledTimes(3);
  });

  it('does not fetch more when the feed is exhausted', async () => {
    const { tree } = await renderWithArticles(
      makeArticles('a', 10, 1000),
      null,
    );

    await act(async () => {
      getFlatList(tree).props.onEndReached();
    });

    expect(mockedFetch).toHaveBeenCalledTimes(1);
  });
});

describe('HomeFeedScreen pull-to-refresh', () => {
  it('refreshes from offset 0 and replaces the feed', async () => {
    mockedFetch
      .mockResolvedValueOnce(
        makeResponse(makeArticles('old', 10, 1000), 'next'),
      )
      .mockResolvedValueOnce(
        makeResponse(makeArticles('new', 10, 2000), null),
      );
    mockedClearTokens.mockResolvedValue(undefined);
    const store = makeTestStore();
    const tree = await renderScreen(store);

    const flatList = tree.root.findByType(FlatList);

    await act(async () => {
      flatList.props.refreshControl.props.onRefresh();
    });

    expect(mockedFetch).toHaveBeenCalledTimes(2);
    // Refresh re-requests the first page with default limit/offset.
    expect(mockedFetch.mock.lastCall).toEqual([]);
    const state = store.getState().homeFeed;
    expect(state.articles[0].title).toBe('new Article 0');
    expect(state.isRefreshing).toBe(false);
  });
});

describe('HomeFeedScreen pagination stability', () => {
  it('does not auto-retry a failed page on end-reached; retry is manual', async () => {
    const firstPage = makeArticles('a', 10, 1000);
    mockedFetch
      .mockResolvedValueOnce(
        makeResponse(firstPage, 'https://next-page'),
      )
      .mockRejectedValueOnce(new Error('offline'));
    mockedClearTokens.mockResolvedValue(undefined);
    const store = makeTestStore();
    const tree = await renderScreen(store);

    const flatList = tree.root.findByType(FlatList);

    // First end-reached triggers the failing page request.
    await act(async () => {
      flatList.props.onEndReached();
    });
    expect(mockedFetch).toHaveBeenCalledTimes(2);
    expect(store.getState().homeFeed.paginationStatus).toBe('failed');

    // Repeated end-reached events must not fire more requests — this was
    // the offline flicker/jump loop.
    await act(async () => {
      flatList.props.onEndReached();
      flatList.props.onEndReached();
    });
    expect(mockedFetch).toHaveBeenCalledTimes(2);

    // Manual retry still works.
    mockedFetch.mockResolvedValueOnce(makeResponse([], null));
    await act(async () => {
      pressButton(tree, 'Retry loading more articles');
    });
    expect(mockedFetch).toHaveBeenCalledTimes(3);
  });

  it('surfaces a refresh failure inline and keeps articles', async () => {
    mockedFetch
      .mockResolvedValueOnce(
        makeResponse(makeArticles('a', 10, 1000), null),
      )
      .mockRejectedValueOnce(new Error('refresh offline'));
    mockedClearTokens.mockResolvedValue(undefined);
    const store = makeTestStore();
    const tree = await renderScreen(store);

    const flatList = tree.root.findByType(FlatList);
    await act(async () => {
      flatList.props.refreshControl.props.onRefresh();
    });

    expect(allText(tree)).toContain('refresh offline');
    expect(store.getState().homeFeed.articles).toHaveLength(10);
    expect(store.getState().homeFeed.isRefreshing).toBe(false);
  });
});

describe('HomeFeedScreen list stability', () => {
  it('passes ListFooterComponent as an element, not an unstable component type', async () => {
    mockedFetch.mockResolvedValueOnce(
      makeResponse(makeArticles('a', 10, 1000), null),
    );
    mockedClearTokens.mockResolvedValue(undefined);
    const store = makeTestStore();
    const tree = await renderScreen(store);

    const flatList = tree.root.findByType(FlatList);
    const footer = flatList.props.ListFooterComponent;

    // A function here would be re-created every render and remounted by
    // VirtualizedList on each state change — the root cause of the scroll
    // jumps and chained page fetches.
    expect(typeof footer).not.toBe('function');
    expect(footer).toHaveProperty('props');
  });
});

describe('HomeFeedScreen favourites', () => {
  const ADD_LABEL = `Add article "${ARTICLE.title}" to favourites`;
  const REMOVE_LABEL = `Remove article "${ARTICLE.title}" from favourites`;

  async function pressByLabel(
    tree: ReactTestRenderer.ReactTestRenderer,
    label: string,
  ) {
    const node = tree.root.find(
      candidate =>
        typeof candidate.props.onPress === 'function' &&
        candidate.props.accessibilityLabel === label,
    );
    await act(async () => {
      await node.props.onPress();
    });
  }

  async function renderWithArticle() {
    mockedFetch.mockResolvedValue(makeResponse([ARTICLE]));
    mockedClearTokens.mockResolvedValue(undefined);
    const store = makeTestStore();
    const tree = await renderScreen(store);
    return { tree, store };
  }

  it('adds an article to favourites from the card heart', async () => {
    const { tree, store } = await renderWithArticle();

    await pressByLabel(tree, ADD_LABEL);

    expect(mockedFavStorage.save).toHaveBeenCalledWith(ARTICLE);
    expect(
      store.getState().favourites.articles.map(a => a.id),
    ).toEqual([42]);
  });

  it('removes a favourited article from the card heart', async () => {
    mockedFavStorage.get.mockResolvedValue([ARTICLE]);
    const { tree, store } = await renderWithArticle();
    await act(async () => {
      await store.dispatch(loadFavourites());
    });
    expect(store.getState().favourites.articles).toHaveLength(1);

    await pressByLabel(tree, REMOVE_LABEL);

    expect(mockedFavStorage.remove).toHaveBeenCalledWith(42);
    expect(store.getState().favourites.articles).toEqual([]);
  });

  it('does not trigger article navigation when the heart is pressed', async () => {
    const { tree } = await renderWithArticle();
    mockNavigate.mockClear();

    await pressByLabel(tree, ADD_LABEL);

    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('shows an alert and keeps state when saving fails', async () => {
    mockedFavStorage.save.mockRejectedValue(new Error('disk full'));
    const alertSpy = jest
      .spyOn(require('react-native').Alert, 'alert')
      .mockImplementation(() => {});
    const { tree, store } = await renderWithArticle();

    await pressByLabel(tree, ADD_LABEL);

    expect(alertSpy).toHaveBeenCalled();
    expect(store.getState().favourites.articles).toEqual([]);
    alertSpy.mockRestore();
  });
});
