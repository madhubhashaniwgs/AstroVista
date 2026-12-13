import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { ActivityIndicator, FlatList, Image, Text } from 'react-native';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { ThemeProvider } from '../../../theme/ThemeContext';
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
import {
  HomeFeedScreen,
  nextRailOffset,
  pickFeaturedArticle,
} from './HomeFeedScreen';
import * as articleCategories from '../articleCategories';
import { FeaturedArticleCard } from '../components/FeaturedArticleCard';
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

// Track every rendered tree so afterEach can unmount it — VirtualizedList
// schedules a setTimeout for cell updates that would otherwise fire after
// the test finishes ("Cannot log after tests are done").
const renderedTrees: ReactTestRenderer.ReactTestRenderer[] = [];

async function renderScreen(store: TestStore) {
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
          <HomeFeedScreen
            navigation={screenNavigation}
            route={screenRoute}
          />
        </Provider>
      </SafeAreaProvider>,
    );
  });
  renderedTrees.push(tree);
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

beforeEach(() => {
  jest.clearAllMocks();
  mockedFavStorage.get.mockResolvedValue([]);
  mockedFavStorage.save.mockResolvedValue(undefined);
  mockedFavStorage.remove.mockResolvedValue(undefined);
  mockedFavStorage.clear.mockResolvedValue(undefined);
});

afterEach(() => {
  // Unmount clears VirtualizedList's pending cell-update timeout so it
  // can't fire after the test completes.
  act(() => {
    for (const tree of renderedTrees.splice(0)) {
      tree.unmount();
    }
  });
});

describe('HomeFeedScreen states', () => {
  it('shows the loading state while fetching', async () => {
    mockedFetch.mockImplementation(() => new Promise(() => {}));
    mockedClearTokens.mockResolvedValue(undefined);
    const store = makeTestStore();

    const tree = await renderScreen(store);

    expect(allText(tree)).toContain('Loading articles...');
    // One persistent native ActivityIndicator — no custom spinner.
    const indicators = tree.root.findAllByType(ActivityIndicator);
    expect(indicators).toHaveLength(1);
    // Dark fallback palette: primary.main is #38BDF8.
    expect(indicators[0].props.size).toBe(44);
    expect(indicators[0].props.color).toBe('#38BDF8');
  });

  it('uses the light-theme accent color for the loader in light mode', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValueOnce('light');
    mockedFetch.mockImplementation(() => new Promise(() => {}));
    mockedClearTokens.mockResolvedValue(undefined);
    const store = makeTestStore();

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
            <Provider store={store}>
              <HomeFeedScreen
                navigation={screenNavigation}
                route={screenRoute}
              />
            </Provider>
          </ThemeProvider>
        </SafeAreaProvider>,
      );
    });
    renderedTrees.push(tree);

    const indicators = tree.root.findAllByType(ActivityIndicator);
    expect(indicators).toHaveLength(1);
    // Light palette: primary.main is #0284C7.
    expect(indicators[0].props.color).toBe('#0284C7');
  });

  it('hides the initial loader once articles load', async () => {
    mockedFetch.mockResolvedValue(makeResponse([ARTICLE]));
    mockedClearTokens.mockResolvedValue(undefined);
    const store = makeTestStore();

    const tree = await renderScreen(store);

    expect(tree.root.findAllByType(ActivityIndicator).length).toBe(0);
    expect(allText(tree)).toContain(ARTICLE.title);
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
        node.props.accessibilityRole === 'button' &&
        typeof node.props.accessibilityLabel !== 'string',
    )[0];
    act(() => {
      card.props.onPress();
    });

    expect(mockNavigate).toHaveBeenCalledWith('Details', { itemId: 42 });
  });
});

// Logout moved to the compact header control (LogoutButton in the auth
// feature) — its behaviour is covered by LogoutButton.test.tsx.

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
    // Footer shows the same native ActivityIndicator style as the
    // initial loader — one indicator, no custom spinner.
    const indicators = tree.root.findAllByType(ActivityIndicator);
    expect(indicators).toHaveLength(1);
    expect(indicators[0].props.size).toBe(36);
    expect(indicators[0].props.color).toBe('#38BDF8');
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
    // The retry label must stay on a single line.
    const retryLabel = tree.root
      .findAllByType(Text)
      .find(node => node.props.children === 'Tap to retry');
    expect(retryLabel?.props.numberOfLines).toBe(1);
    expect(store.getState().homeFeed.articles).toHaveLength(10);

    await act(async () => {
      pressButton(tree, 'Retry loading more articles');
    });

    expect(mockedFetch).toHaveBeenCalledTimes(3);
  });

  it('keeps the centered loader while auto-paging an empty Latest Discoveries feed', async () => {
    // First page is entirely lesson content (relevance-filtered out)
    // with more pages expected; the second page never resolves.
    const lessonArticle: Article = {
      ...ARTICLE,
      id: 500,
      title: 'Basic Object Motion Lesson Plan',
      news_site: 'NASA',
      summary: 'classroom worksheet for students',
    };
    mockedFetch
      .mockResolvedValueOnce(makeResponse([lessonArticle], NEXT_URL))
      .mockImplementationOnce(() => new Promise(() => {}));
    mockedClearTokens.mockResolvedValue(undefined);
    const store = makeTestStore();
    const tree = await renderScreen(store);

    // Auto-paging is in flight but nothing relevant to show yet: the
    // centered loader stays mounted — no EmptyState flash, no footer
    // spinner position jump.
    expect(store.getState().homeFeed.paginationStatus).toBe('loading');
    expect(tree.root.findAllByType(ActivityIndicator)).toHaveLength(1);
    expect(allText(tree)).not.toContain('No articles in this category');
    expect(allText(tree)).toContain('Loading articles...');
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

describe('HomeFeedScreen editorial layout', () => {
  function countText(
    tree: ReactTestRenderer.ReactTestRenderer,
    title: string,
  ): number {
    return tree.root
      .findAllByType(Text)
      .filter(node => node.props.children === title).length;
  }

  it('uses the flagged featured article as hero and renders it once', async () => {
    const featured = { ...ARTICLE, id: 50, title: 'Featured Story', featured: true };
    const others = makeArticles('std', 3, 60);
    mockedFetch.mockResolvedValue(
      makeResponse([others[0], featured, others[1], others[2]]),
    );
    mockedClearTokens.mockResolvedValue(undefined);
    const tree = await renderScreen(makeTestStore());

    expect(countText(tree, 'Featured Story')).toBe(1);
    expect(allText(tree)).toContain('Trending in Space');
  });

  it('falls back to the first article as hero when none is featured', async () => {
    const articles = makeArticles('fb', 3, 70).map(a => ({
      ...a,
      featured: false,
    }));
    mockedFetch.mockResolvedValue(makeResponse(articles));
    mockedClearTokens.mockResolvedValue(undefined);
    const tree = await renderScreen(makeTestStore());

    // First article is the hero; every article still renders exactly once.
    for (const article of articles) {
      expect(countText(tree, article.title)).toBe(1);
    }
  });

  it('shows the Latest Discoveries section for articles beyond the rail', async () => {
    mockedFetch.mockResolvedValue(
      makeResponse(makeArticles('pg', 12, 80)),
    );
    mockedClearTokens.mockResolvedValue(undefined);
    const tree = await renderScreen(makeTestStore());

    // 12 articles: 1 hero + 8 rail + 3 latest.
    expect(allText(tree)).toContain('Latest Discoveries');
    for (const article of makeArticles('pg', 12, 80)) {
      expect(countText(tree, article.title)).toBe(1);
    }
  });
});

describe('HomeFeedScreen category filters', () => {
  const ASTRO = {
    ...ARTICLE,
    id: 90,
    title: 'Webb Telescope Finds New Galaxy',
    news_site: 'Space Daily',
  };
  const MISSION = {
    ...ARTICLE,
    id: 91,
    title: 'NASA Artemis Launch Sends Orion to the Moon',
    news_site: 'NASA',
  };
  const OTHER = { ...ARTICLE, id: 92, title: 'Market Report: Rocket Stocks Rise' };

  async function renderFiltered() {
    mockedFetch.mockResolvedValue(
      makeResponse([ASTRO, MISSION, OTHER]),
    );
    mockedClearTokens.mockResolvedValue(undefined);
    const store = makeTestStore();
    const tree = await renderScreen(store);
    return { tree, store };
  }

  async function pressChip(
    tree: ReactTestRenderer.ReactTestRenderer,
    label: string,
  ) {
    const chip = tree.root.find(
      node =>
        node.props.accessibilityRole === 'button' &&
        node.props.accessibilityLabel === label &&
        node.props.accessibilityState?.selected !== undefined,
    );
    await act(async () => {
      await chip.props.onPress();
    });
  }

  it('renders all five category chips', async () => {
    const { tree } = await renderFiltered();
    for (const label of ['All', 'Space', 'Astronomy', 'Missions', 'Technology']) {
      expect(allText(tree)).toContain(label);
    }
  });

  it('filters articles when a category is selected', async () => {
    const { tree } = await renderFiltered();

    await pressChip(tree, 'Astronomy');

    expect(allText(tree)).toContain('Webb Telescope Finds New Galaxy');
    expect(allText(tree)).not.toContain('NASA Artemis Launch');
  });

  it('shows every article under All', async () => {
    const { tree } = await renderFiltered();

    await pressChip(tree, 'Astronomy');
    await pressChip(tree, 'All');

    const text = allText(tree);
    expect(text).toContain('Webb Telescope Finds New Galaxy');
    expect(text).toContain('NASA Artemis Launch');
    expect(text).toContain('Market Report');
  });

  it('shows an empty state for a category with no matches', async () => {
    mockedFetch.mockResolvedValue(makeResponse([OTHER]));
    mockedClearTokens.mockResolvedValue(undefined);
    const tree = await renderScreen(makeTestStore());

    await pressChip(tree, 'Astronomy');

    expect(allText(tree)).toContain('No articles in this category');
  });

  it('still paginates while a category filter is active', async () => {
    mockedFetch
      .mockResolvedValueOnce(makeResponse([ASTRO, MISSION], 'https://next'))
      .mockResolvedValue(makeResponse([ASTRO], null));
    mockedClearTokens.mockResolvedValue(undefined);
    const store = makeTestStore();
    const tree = await renderScreen(store);

    await pressChip(tree, 'Astronomy');

    const flatList = tree.root.findByType(FlatList);
    await act(async () => {
      flatList.props.onEndReached();
    });

    expect(mockedFetch).toHaveBeenCalledTimes(2);
  });

  it('navigates with itemId only after filtering', async () => {
    const { tree } = await renderFiltered();
    mockNavigate.mockClear();

    await pressChip(tree, 'Astronomy');

    const card = tree.root.findAll(
      node =>
        typeof node.props.onPress === 'function' &&
        node.props.accessibilityRole === 'button' &&
        typeof node.props.accessibilityLabel !== 'string',
    )[0];
    act(() => {
      card.props.onPress();
    });

    expect(mockNavigate).toHaveBeenCalledWith('Details', { itemId: 90 });
  });
});

describe('HomeFeedScreen polish', () => {
  it('selects the featured article per category', async () => {
    const astroFeatured = {
      ...ARTICLE,
      id: 200,
      title: 'Featured Galaxy Story',
      featured: true,
    };
    const missionArticle = {
      ...ARTICLE,
      id: 201,
      title: 'NASA Orion Launch to the Moon',
    };
    mockedFetch.mockResolvedValue(
      makeResponse([astroFeatured, missionArticle]),
    );
    mockedClearTokens.mockResolvedValue(undefined);
    const tree = await renderScreen(makeTestStore());

    // Under All, the flagged article is the hero.
    expect(allText(tree)).toContain('Featured Galaxy Story');

    // Under Missions only the mission article remains — it becomes the
    // hero even though it is not flagged featured.
    const chip = tree.root.find(
      node =>
        node.props.accessibilityRole === 'button' &&
        node.props.accessibilityLabel === 'Missions',
    );
    await act(async () => {
      await chip.props.onPress();
    });

    const text = allText(tree);
    expect(text).toContain('NASA Orion Launch to the Moon');
    expect(text).not.toContain('Featured Galaxy Story');
  });

  it('renders trending rail arrow controls', async () => {
    mockedFetch.mockResolvedValue(
      makeResponse(makeArticles('rail', 12, 300)),
    );
    mockedClearTokens.mockResolvedValue(undefined);
    const tree = await renderScreen(makeTestStore());

    const left = tree.root.find(
      node =>
        node.props.accessibilityLabel ===
        'Scroll trending articles left',
    );
    const right = tree.root.find(
      node =>
        node.props.accessibilityLabel ===
        'Scroll trending articles right',
    );
    expect(left.props.disabled).toBe(true);
    expect(right.props.disabled).toBe(false);
  });
});

describe('Trending rail scrolling', () => {
  it('nextRailOffset steps by one card and clamps to bounds', () => {
    expect(nextRailOffset(0, 1, 2000)).toBe(272);
    expect(nextRailOffset(272, -1, 2000)).toBe(0);
    expect(nextRailOffset(1900, 1, 2000)).toBe(2000);
    expect(nextRailOffset(0, -1, 2000)).toBe(0);
  });

  it('enables the left arrow only after the rail is scrolled', async () => {
    mockedFetch.mockResolvedValue(
      makeResponse(makeArticles('rail', 12, 300)),
    );
    mockedClearTokens.mockResolvedValue(undefined);
    const tree = await renderScreen(makeTestStore());

    // The rail ScrollView is the horizontal one carrying
    // onContentSizeChange (the chip row does not).
    const rail = tree.root.find(
      node =>
        node.props.horizontal === true &&
        typeof node.props.onContentSizeChange === 'function',
    );

    const leftLabel = 'Scroll trending articles left';
    const rightLabel = 'Scroll trending articles right';
    const findArrow = (label: string) =>
      tree.root.find(
        node => node.props.accessibilityLabel === label,
      );

    expect(findArrow(leftLabel).props.disabled).toBe(true);
    expect(findArrow(rightLabel).props.disabled).toBe(false);

    // Simulate the user swiping the rail to the middle.
    await act(async () => {
      rail.props.onScroll({
        nativeEvent: {
          contentOffset: { x: 500 },
          layoutMeasurement: { width: 360, height: 120 },
          contentSize: { width: 3000, height: 120 },
        },
      });
    });

    expect(findArrow(leftLabel).props.disabled).toBe(false);
    // 500 + 360 = 860 < 3000 - 4 → still scrollable right.
    expect(findArrow(rightLabel).props.disabled).toBe(false);

    // Simulate reaching the end.
    await act(async () => {
      rail.props.onScroll({
        nativeEvent: {
          contentOffset: { x: 2640 },
          layoutMeasurement: { width: 360, height: 120 },
          contentSize: { width: 3000, height: 120 },
        },
      });
    });

    expect(findArrow(rightLabel).props.disabled).toBe(true);
  });
});

describe('Featured image across categories', () => {
  it('shows the category-selected article image, not a stale one', async () => {
    const astro = {
      ...ARTICLE,
      id: 300,
      title: 'Galaxy Survey Telescope Findings',
      image_url: 'https://img.example.com/astro.jpg',
    };
    const mission = {
      ...ARTICLE,
      id: 301,
      title: 'NASA Rocket Launches Crew Capsule',
      image_url: 'https://img.example.com/mission.jpg',
    };
    mockedFetch.mockResolvedValue(makeResponse([astro, mission]));
    mockedClearTokens.mockResolvedValue(undefined);
    const tree = await renderScreen(makeTestStore());

    // All → first article (astro) is the hero with its own image.
    let images = tree.root
      .findAllByType(Image)
      .map(i => i.props.source?.uri)
      .filter(Boolean);
    expect(images).toContain('https://img.example.com/astro.jpg');

    const chip = tree.root.find(
      node =>
        node.props.accessibilityRole === 'button' &&
        node.props.accessibilityLabel === 'Missions',
    );
    await act(async () => {
      await chip.props.onPress();
    });

    images = tree.root
      .findAllByType(Image)
      .map(i => i.props.source?.uri)
      .filter(Boolean);
    expect(images).toContain('https://img.example.com/mission.jpg');
    expect(images).not.toContain('https://img.example.com/astro.jpg');
  });
});

describe('Trending arrow visibility', () => {
  it('keeps both arrows rendered (disabled, not hidden) at boundaries', async () => {
    mockedFetch.mockResolvedValue(
      makeResponse(makeArticles('rail', 12, 300)),
    );
    mockedClearTokens.mockResolvedValue(undefined);
    const tree = await renderScreen(makeTestStore());

    const left = tree.root.find(
      node =>
        node.props.accessibilityLabel ===
        'Scroll trending articles left',
    );
    const right = tree.root.find(
      node =>
        node.props.accessibilityLabel ===
        'Scroll trending articles right',
    );
    // Both exist in the tree at the start boundary — disabled ≠ hidden.
    expect(left.props.disabled).toBe(true);
    expect(right.props.disabled).toBe(false);
    expect(left.props.style).toBeDefined();
    expect(right.props.style).toBeDefined();
  });
});

describe('pickFeaturedArticle', () => {
  const shared = {
    ...ARTICLE,
    id: 400,
    title: 'NASA Space Station Research Advances Moon Infrastructure',
    summary:
      'Researchers tested materials and tools for future explorers.',
  };
  const missionDense = {
    ...ARTICLE,
    id: 401,
    title: 'Artemis III Launch Sends Orion Capsule with Astronaut Crew',
    summary: 'The launch vehicle lifted off for translunar injection.',
  };
  const techDense = {
    ...ARTICLE,
    id: 402,
    title: 'New AI Software and Robotics System for Spacecraft',
    summary: 'Machine learning algorithms improve autonomous systems.',
  };
  const candidates = [shared, missionDense, techDense];

  it('selects different, on-topic heroes for Missions and Technology', () => {
    expect(pickFeaturedArticle(candidates, 'missions').id).toBe(401);
    expect(pickFeaturedArticle(candidates, 'technology').id).toBe(402);
  });

  it('prefers a featured-flagged article on tied relevance', () => {
    const flagged = { ...missionDense, id: 403, featured: true };
    expect(
      pickFeaturedArticle([shared, flagged, missionDense], 'missions')
        .id,
    ).toBe(403);
  });

  it('falls back to the first article when scores tie at zero', () => {
    const plain = { ...ARTICLE, id: 404, title: 'Weekly Roundup', summary: '' };
    expect(pickFeaturedArticle([plain, shared], 'missions').id).toBe(
      shared.id,
    );
    expect(pickFeaturedArticle([plain], 'missions').id).toBe(404);
  });

  it('keeps All/Space/Astronomy on the flagged-or-first rule', () => {
    const flagged = { ...ARTICLE, id: 405, featured: true };
    expect(
      pickFeaturedArticle([shared, flagged], 'all').id,
    ).toBe(405);
    expect(pickFeaturedArticle([shared, missionDense], 'all').id).toBe(
      shared.id,
    );
  });
});

describe('pickRandomFeaturedId', () => {
  const a1 = { ...ARTICLE, id: 500, title: 'Rocket Launch Report' };
  const a2 = { ...ARTICLE, id: 501, title: 'Satellite Orbit Update' };
  const a3 = { ...ARTICLE, id: 502, title: 'Planetary Science News' };

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('picks randomly among multiple eligible articles', () => {
    jest.spyOn(Math, 'random').mockReturnValue(0.99);
    expect(articleCategories.pickRandomFeaturedId([a1, a2], 'all')).toBe(502 - 1);
    jest.spyOn(Math, 'random').mockReturnValue(0);
    expect(articleCategories.pickRandomFeaturedId([a1, a2], 'all')).toBe(500);
  });

  it('avoids the previous selection when alternatives exist', () => {
    jest.spyOn(Math, 'random').mockReturnValue(0);
    // excludeId 500 → pool is [a2] only after filtering… actually pool
    // keeps both minus excluded = [a2] → always 501.
    expect(articleCategories.pickRandomFeaturedId([a1, a2], 'all', 500)).toBe(501);
    // With three candidates, excluded id is removed from the draw.
    expect(articleCategories.pickRandomFeaturedId([a1, a2, a3], 'all', 500)).not.toBe(500);
  });

  it('returns the only article when the pool has one member', () => {
    expect(articleCategories.pickRandomFeaturedId([a1], 'all', 999)).toBe(500);
  });

  it('restricts Missions/Technology pools to scored articles', () => {
    const weak = {
      ...ARTICLE,
      id: 503,
      title: 'General Space News Brief',
      summary: 'A short roundup.',
    };
    const strong = {
      ...ARTICLE,
      id: 504,
      title: 'Artemis Launch Sends Orion Capsule to the Moon',
      summary: 'The crew began its mission.',
    };
    jest.spyOn(Math, 'random').mockReturnValue(0);
    expect(
      articleCategories.pickRandomFeaturedId([weak, strong], 'missions'),
    ).toBe(504);
  });

  it('returns null for an empty list', () => {
    expect(articleCategories.pickRandomFeaturedId([], 'all')).toBeNull();
  });
});

describe('HomeFeedScreen search', () => {
  const JWST = {
    ...ARTICLE,
    id: 700,
    title: 'JWST Captures Stellar Nursery',
    summary: 'New star formation imagery.',
    news_site: 'NASA',
  };
  const VOYAGER = {
    ...ARTICLE,
    id: 701,
    title: 'Voyager 1 Telemetry Restored',
    summary: 'Engineers revived the probe.',
    news_site: 'SpaceNews',
  };

  async function renderSearchable() {
    mockedFetch.mockResolvedValue(makeResponse([JWST, VOYAGER]));
    mockedClearTokens.mockResolvedValue(undefined);
    const store = makeTestStore();
    const tree = await renderScreen(store);
    return { tree, store };
  }

  function typeQuery(
    tree: ReactTestRenderer.ReactTestRenderer,
    text: string,
  ) {
    const input = tree.root.findByProps({
      accessibilityLabel: 'Search articles',
    });
    act(() => {
      input.props.onChangeText(text);
    });
  }

  it('filters articles live as the user types', async () => {
    const { tree } = await renderSearchable();
    expect(allText(tree)).toContain('Voyager 1 Telemetry Restored');

    typeQuery(tree, 'jwst');

    const text = allText(tree);
    expect(text).toContain('JWST Captures Stellar Nursery');
    expect(text).not.toContain('Voyager 1 Telemetry Restored');
  });

  it('matches summary and news_site, case-insensitively', async () => {
    const { tree } = await renderSearchable();

    typeQuery(tree, 'SPACENews'.toLowerCase());
    let text = allText(tree);
    expect(text).toContain('Voyager 1 Telemetry Restored');
    expect(text).not.toContain('JWST Captures Stellar Nursery');

    typeQuery(tree, '');
    typeQuery(tree, 'teLemetry');
    text = allText(tree);
    expect(text).toContain('Voyager 1 Telemetry Restored');
    expect(text).not.toContain('JWST Captures Stellar Nursery');
  });

  it('shows the empty state when nothing matches and restores on clear', async () => {
    const { tree } = await renderSearchable();

    typeQuery(tree, 'zzz-no-match');
    expect(allText(tree)).toContain('No articles match your search');

    typeQuery(tree, '');
    const text = allText(tree);
    expect(text).toContain('JWST Captures Stellar Nursery');
    expect(text).toContain('Voyager 1 Telemetry Restored');
  });

  it('combines search with the active category filter', async () => {
    const { tree } = await renderSearchable();

    // Select Missions — neither fixture is mission-scored, so the feed
    // may fall back; use All-compatible titles instead: search narrows
    // within whatever category is active.
    typeQuery(tree, 'voyager');
    const chip = tree.root.find(
      node =>
        node.props.accessibilityRole === 'button' &&
        node.props.accessibilityLabel === 'Missions',
    );
    await act(async () => {
      await chip.props.onPress();
    });

    const text = allText(tree);
    expect(text).toContain('Voyager 1 Telemetry Restored');
    expect(text).not.toContain('JWST Captures Stellar Nursery');
  });
});

describe('HomeFeedScreen relevance filtering', () => {
  const lesson = (id: number, title: string): Article => ({
    ...ARTICLE,
    id,
    title,
    news_site: 'NASA',
  });
  const spaceNews = (id: number, title: string): Article => ({
    ...ARTICLE,
    id,
    title,
    news_site: 'SpaceNews',
  });

  it('excludes lesson articles and auto-fetches the next page', async () => {
    const lessons = [
      lesson(600, 'Basic Object Motion'),
      lesson(601, 'Motion of Free Falling Object'),
      lesson(602, 'Free Fall without Air Resistance'),
      lesson(603, 'Kinematics in One Dimension'),
      lesson(604, 'Projectile Motion'),
      lesson(605, 'Newton’s Laws of Motion'),
    ];
    const space = [
      spaceNews(610, 'Artemis II Mission Completes Lunar Flyby'),
      spaceNews(611, 'Voyager 1 Engineering Data Restored'),
      spaceNews(612, 'ESA Rocket Completes Static Fire Test'),
      spaceNews(613, 'SpaceX Starship Reaches Orbit'),
    ];
    mockedFetch
      .mockResolvedValueOnce(makeResponse([...lessons, ...space.slice(0, 2)], 'https://next'))
      .mockResolvedValueOnce(makeResponse(space.slice(2), null));
    mockedClearTokens.mockResolvedValue(undefined);
    const store = makeTestStore();
    const tree = await renderScreen(store);

    // First page had only 2 relevant articles (< MIN_VISIBLE_ARTICLES)
    // and hasMore — the screen auto-fetched page 2 without onEndReached.
    expect(mockedFetch).toHaveBeenCalledTimes(2);
    // nextOffset tracks raw API records consumed (8), not displayed
    // articles — offsets stay correct even though lessons were filtered.
    expect(mockedFetch).toHaveBeenLastCalledWith({ limit: 10, offset: 8 });

    const text = allText(tree);
    for (const title of [
      'Basic Object Motion',
      'Motion of Free Falling Object',
      'Free Fall without Air Resistance',
    ]) {
      expect(text).not.toContain(title);
    }
    expect(text).toContain('Artemis II Mission Completes Lunar Flyby');
    expect(text).toContain('Voyager 1 Engineering Data Restored');
    expect(text).toContain('SpaceX Starship Reaches Orbit');

    // Raw Redux data still holds every API article — nothing was lost.
    expect(store.getState().homeFeed.articles.length).toBeGreaterThanOrEqual(10);
  });

  it('cannot select an excluded lesson article as the Featured hero', async () => {
    // The lesson is flagged `featured` and sits first — without the
    // relevance filter it would win pickFeaturedArticle's fallback.
    const lessonHero = {
      ...lesson(620, 'Motion of Free Falling Object'),
      featured: true,
    };
    const space = [
      spaceNews(621, 'Artemis II Mission Completes Lunar Flyby'),
      spaceNews(622, 'Voyager 1 Engineering Data Restored'),
      spaceNews(623, 'ESA Rocket Completes Static Fire Test'),
    ];
    mockedFetch.mockResolvedValue(makeResponse([lessonHero, ...space]));
    mockedClearTokens.mockResolvedValue(undefined);
    const store = makeTestStore();
    const tree = await renderScreen(store);

    // The lesson article is filtered before row building, so it can
    // never reach the hero slot — or any row.
    expect(allText(tree)).not.toContain('Motion of Free Falling Object');
    const hero = tree.root.findByType(FeaturedArticleCard);
    expect(hero.props.article.id).not.toBe(620);
    expect(['621', '622', '623']).toContain(String(hero.props.article.id));
    expect(store.getState().homeFeed.articles).toHaveLength(4);
  });

  it('keeps rendering normally when the whole feed is space news', async () => {
    mockedFetch.mockResolvedValue(
      makeResponse(makeArticles('space', 10, 700)),
    );
    mockedClearTokens.mockResolvedValue(undefined);
    const tree = await renderScreen(makeTestStore());

    expect(mockedFetch).toHaveBeenCalledTimes(1);
    expect(allText(tree)).toContain('space Article 0');
  });
});

describe('Random featured selection', () => {
  function featuredIdOf(
    tree: ReactTestRenderer.ReactTestRenderer,
  ): number | undefined {
    const card = tree.root.findAllByType(FeaturedArticleCard)[0];
    return card?.props.article.id;
  }

  it('re-picks the featured article after a successful refresh', async () => {
    const pickSpy = jest.spyOn(articleCategories, 'pickRandomFeaturedId');
    mockedFetch
      .mockResolvedValueOnce(makeResponse(makeArticles('r1', 10, 2100)))
      .mockResolvedValueOnce(makeResponse(makeArticles('r2', 10, 2200), null));
    mockedClearTokens.mockResolvedValue(undefined);
    const store = makeTestStore();
    const tree = await renderScreen(store);
    const callsBefore = pickSpy.mock.calls.length;

    const flatList = tree.root.findByType(FlatList);
    await act(async () => {
      flatList.props.refreshControl.props.onRefresh();
    });

    expect(pickSpy.mock.calls.length).toBeGreaterThan(callsBefore);
    pickSpy.mockRestore();
  });

  it('preserves the featured pick when refresh fails', async () => {
    const pickSpy = jest.spyOn(articleCategories, 'pickRandomFeaturedId');
    mockedFetch
      .mockResolvedValueOnce(makeResponse(makeArticles('ok', 10, 2300)))
      .mockRejectedValueOnce(new Error('Network request failed.'));
    mockedClearTokens.mockResolvedValue(undefined);
    const store = makeTestStore();
    const tree = await renderScreen(store);
    const heroBefore = featuredIdOf(tree);
    const callsAfterLoad = pickSpy.mock.calls.length;

    const flatList = tree.root.findByType(FlatList);
    await act(async () => {
      flatList.props.refreshControl.props.onRefresh();
    });

    expect(featuredIdOf(tree)).toBe(heroBefore);
    expect(pickSpy.mock.calls.length).toBe(callsAfterLoad);
    pickSpy.mockRestore();
  });
});
