import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import favouritesReducer, {
  clearAllFavourites,
} from '../favouritesSlice';
import {
  getFavouriteArticles,
  saveFavouriteArticle,
  removeFavouriteArticle,
  clearFavourites,
} from '../storage/favouriteStorage';
import { FavouritesScreen } from './FavouritesScreen';
import { CompactArticleCard } from '../../home-feed/components/CompactArticleCard';
import type { Article } from '../../home-feed/types';

jest.mock('@react-native-vector-icons/feather', () => 'Feather');

jest.mock('../storage/favouriteStorage', () => ({
  getFavouriteArticles: jest.fn(),
  saveFavouriteArticle: jest.fn(),
  removeFavouriteArticle: jest.fn(),
  clearFavourites: jest.fn(),
}));

const mockedStorage = {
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

type ScreenProps = React.ComponentProps<typeof FavouritesScreen>;

const mockNavigate = jest.fn();

const screenNavigation = {
  navigate: mockNavigate,
  getParent: () => null,
} as unknown as ScreenProps['navigation'];

const screenRoute = {
  key: 'Favourites',
  name: 'Favourites',
} as ScreenProps['route'];

const ARTICLE: Article = {
  id: 42,
  title: 'James Webb Spots New Galaxy',
  authors: [],
  url: 'https://example.com/42',
  image_url: null,
  news_site: 'Space Daily',
  summary: 'A short summary of the article.',
  published_at: new Date().toISOString(),
  updated_at: '2026-12-01T00:00:00Z',
  featured: false,
  launches: [],
  events: [],
};

function makeArticle(
  id: number,
  title = `Article ${id}`,
  publishedAt?: string,
): Article {
  return {
    ...ARTICLE,
    id,
    title,
    published_at: publishedAt ?? ARTICLE.published_at,
  };
}

function daysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

function makeStore() {
  return configureStore({
    reducer: {
      app: (state = { initialized: true }) => state,
      favourites: favouritesReducer,
    },
  });
}

type TestStore = ReturnType<typeof makeStore>;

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
          <FavouritesScreen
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

function allText(tree: ReactTestRenderer.ReactTestRenderer): string {
  return tree.root
    .findAllByType(Text)
    .map(node => node.props.children)
    .flat()
    .join(' ');
}

async function pressByLabel(
  tree: ReactTestRenderer.ReactTestRenderer,
  label: string,
) {
  // Labelled controls may match more than once — press the
  // first (either heart drives the same Redux action).
  const node = tree.root.findAll(
    candidate =>
      typeof candidate.props.onPress === 'function' &&
      candidate.props.accessibilityLabel === label,
  )[0];
  await act(async () => {
    await node.props.onPress();
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockedStorage.get.mockResolvedValue([]);
  mockedStorage.save.mockResolvedValue(undefined);
  mockedStorage.remove.mockResolvedValue(undefined);
  mockedStorage.clear.mockResolvedValue(undefined);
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

describe('FavouritesScreen', () => {
  it('shows a loading state while favourites are loading', async () => {
    mockedStorage.get.mockImplementation(() => new Promise(() => {}));
    const tree = await renderScreen(makeStore());

    expect(allText(tree)).toContain('Loading favourites...');
  });

  it('shows the empty state when there are no favourites', async () => {
    const tree = await renderScreen(makeStore());

    expect(allText(tree)).toContain('Your universe is waiting');
  });

  it('renders saved favourite articles', async () => {
    mockedStorage.get.mockResolvedValue([ARTICLE, makeArticle(7)]);
    const tree = await renderScreen(makeStore());

    const text = allText(tree);
    expect(text).toContain('James Webb Spots New Galaxy');
    expect(text).toContain('Article 7');
  });

  it('shows an error state and retries after a failed load', async () => {
    mockedStorage.get
      .mockRejectedValueOnce(new Error('storage offline'))
      .mockResolvedValueOnce([ARTICLE]);
    const tree = await renderScreen(makeStore());

    expect(allText(tree)).toContain('Unable to load favourites');
    expect(allText(tree)).toContain('storage offline');

    // The retry label must stay on a single line.
    const retryLabel = tree.root
      .findAllByType(Text)
      .find(node => node.props.children === 'Tap to retry');
    expect(retryLabel?.props.numberOfLines).toBe(1);

    await pressByLabel(tree, 'Tap to retry');

    expect(allText(tree)).toContain('James Webb Spots New Galaxy');
  });

  it('navigates to Details with only the article id', async () => {
    // Articles 7–8 are older than yesterday → they land in the compact
    // main list while 1–6 fill the Recent Discoveries rail.
    mockedStorage.get.mockResolvedValue(
      Array.from({ length: 8 }, (_, i) =>
        makeArticle(i + 1, `Article ${i + 1}`, daysAgoIso(i < 6 ? 0 : 5)),
      ),
    );
    const tree = await renderScreen(makeStore());

    const card = tree.root.findAll(
      node =>
        typeof node.props.onPress === 'function' &&
        node.props.accessibilityRole === 'button' &&
        node.props.accessibilityLabel === 'Article 7',
    )[0];
    act(() => {
      card.props.onPress();
    });

    expect(mockNavigate).toHaveBeenCalledWith('Details', {
      itemId: 7,
    });
  });

  it('removes a favourite from the list after persistence succeeds', async () => {
    mockedStorage.get.mockResolvedValue([ARTICLE, makeArticle(7)]);
    const store = makeStore();
    const tree = await renderScreen(store);

    await pressByLabel(
      tree,
      `Remove article "${ARTICLE.title}" from favourites`,
    );

    expect(mockedStorage.remove).toHaveBeenCalledWith(42);
    expect(
      store.getState().favourites.articles.map(a => a.id),
    ).toEqual([7]);
    expect(allText(tree)).not.toContain('James Webb Spots New Galaxy');
    expect(allText(tree)).toContain('Article 7');
  });

  it('keeps the article visible when removal fails', async () => {
    mockedStorage.get.mockResolvedValue([ARTICLE]);
    mockedStorage.remove.mockRejectedValue(new Error('io error'));
    const alertSpy = jest
      .spyOn(require('react-native').Alert, 'alert')
      .mockImplementation(() => {});
    const tree = await renderScreen(makeStore());

    await pressByLabel(
      tree,
      `Remove article "${ARTICLE.title}" from favourites`,
    );

    expect(alertSpy).toHaveBeenCalled();
    expect(allText(tree)).toContain('James Webb Spots New Galaxy');
    alertSpy.mockRestore();
  });

  it('does not duplicate the persisted load on mount', async () => {
    mockedStorage.get.mockResolvedValue([ARTICLE]);
    await renderScreen(makeStore());

    // AppProviders dispatches loadFavourites once at startup; the screen's
    // own dispatch is skipped by the thunk condition (initialized=true).
    expect(mockedStorage.get).toHaveBeenCalledTimes(1);
  });

  it('stays synchronized when favourites change in Redux', async () => {
    mockedStorage.get.mockResolvedValue([ARTICLE]);
    const store = makeStore();
    const tree = await renderScreen(store);

    await act(async () => {
      await store.dispatch(clearAllFavourites());
    });

    expect(store.getState().favourites.articles).toEqual([]);
    expect(allText(tree)).toContain('Your universe is waiting');
  });
});

describe('Saved Universe layout', () => {
  const MISSION = {
    ...ARTICLE,
    id: 60,
    title: 'Artemis Launch Sends Orion Capsule to the Moon',
    summary: 'The crew began its mission.',
  };
  const TELESCOPE = {
    ...ARTICLE,
    id: 61,
    title: 'Webb Telescope Finds New Galaxy',
    summary: 'Astronomers observed the galaxy.',
  };

  it('shows the saved count in the header', async () => {
    mockedStorage.get.mockResolvedValue([ARTICLE, MISSION]);
    const tree = await renderScreen(makeStore());
    expect(allText(tree)).toContain('Saved Universe');
    expect(allText(tree)).toContain('2');
  });

  it('shows each saved article exactly once', async () => {
    mockedStorage.get.mockResolvedValue([ARTICLE, MISSION, TELESCOPE]);
    const tree = await renderScreen(makeStore());
    const text = allText(tree);
    for (const title of [
      ARTICLE.title,
      MISSION.title,
      TELESCOPE.title,
    ]) {
      expect(text.split(title).length - 1).toBe(1);
    }
  });

  it('renders the category filter chips', async () => {
    mockedStorage.get.mockResolvedValue([ARTICLE]);
    const tree = await renderScreen(makeStore());
    const text = allText(tree);
    for (const label of ['All', 'Space', 'Astronomy', 'Missions', 'Technology']) {
      expect(text).toContain(label);
    }
  });

  it('filters the list when a category chip is selected', async () => {
    mockedStorage.get.mockResolvedValue([ARTICLE, MISSION, TELESCOPE]);
    const tree = await renderScreen(makeStore());

    await pressByLabel(tree, 'Missions');

    const text = allText(tree);
    expect(text).toContain(MISSION.title);
    expect(text).not.toContain(ARTICLE.title);
    expect(text).not.toContain(TELESCOPE.title);
  });

  it('renders the Recent Discoveries rail', async () => {
    mockedStorage.get.mockResolvedValue([ARTICLE, MISSION, TELESCOPE]);
    const tree = await renderScreen(makeStore());
    expect(allText(tree)).toContain('Recent Discoveries');
  });

  it('puts all articles in Recent Discoveries and shows the remainder empty state for small collections', async () => {
    mockedStorage.get.mockResolvedValue([ARTICLE, MISSION, TELESCOPE]);
    const tree = await renderScreen(makeStore());
    const text = allText(tree);
    expect(text).toContain('Recent Discoveries');
    expect(text).toContain('Everything is featured above');
    for (const title of [ARTICLE.title, MISSION.title, TELESCOPE.title]) {
      expect(text.split(title).length - 1).toBe(1);
    }
  });

  it('shows only the 6 newest in Recent Discoveries and the rest in the main list', async () => {
    const articles = Array.from({ length: 8 }, (_, i) =>
      makeArticle(i + 1, `Deep Article ${i + 1}`),
    );
    mockedStorage.get.mockResolvedValue(articles);
    const tree = await renderScreen(makeStore());
    const text = allText(tree);
    // Newest six (3–8) appear once each; oldest two (1–2) appear once
    // each in the compact list — nothing duplicated anywhere.
    for (const a of articles) {
      expect(text.split(a.title).length - 1).toBe(1);
    }
    expect(text).toContain('Deep Article 8');
    expect(text).toContain('Deep Article 1');
  });

  it('includes yesterday-published articles in Recent Discoveries', async () => {
    mockedStorage.get.mockResolvedValue([
      makeArticle(1, 'Yesterday Galaxy', daysAgoIso(1)),
      makeArticle(2, 'Ancient Comet', daysAgoIso(30)),
    ]);
    const tree = await renderScreen(makeStore());

    const railCards = tree.root.findAllByType(CompactArticleCard);
    expect(railCards).toHaveLength(1);
    expect(railCards[0].props.article.title).toBe('Yesterday Galaxy');
    // The old article appears only in the main list — exactly once overall.
    const text = allText(tree);
    expect(text.split('Ancient Comet').length - 1).toBe(1);
    expect(text.split('Yesterday Galaxy').length - 1).toBe(1);
  });

  it('excludes future-dated articles from Recent Discoveries', async () => {
    const future = new Date();
    future.setDate(future.getDate() + 3);
    mockedStorage.get.mockResolvedValue([
      makeArticle(1, 'Future Story', future.toISOString()),
      makeArticle(2, 'Today Story'),
    ]);
    const tree = await renderScreen(makeStore());

    const railCards = tree.root.findAllByType(CompactArticleCard);
    expect(railCards).toHaveLength(1);
    expect(railCards[0].props.article.title).toBe('Today Story');
    expect(allText(tree).split('Future Story').length - 1).toBe(1);
  });

  it('hides Recent Discoveries entirely when nothing is from today or yesterday', async () => {
    mockedStorage.get.mockResolvedValue([
      makeArticle(1, 'Old Mission One', daysAgoIso(10)),
      makeArticle(2, 'Old Mission Two', daysAgoIso(20)),
    ]);
    const tree = await renderScreen(makeStore());

    expect(allText(tree)).not.toContain('Recent Discoveries');
    expect(tree.root.findAllByType(CompactArticleCard)).toHaveLength(0);
    const text = allText(tree);
    expect(text).toContain('Old Mission One');
    expect(text).toContain('Old Mission Two');
  });

  it('applies category filtering to both Recent Discoveries and the main list', async () => {
    mockedStorage.get.mockResolvedValue([ARTICLE, MISSION, TELESCOPE]);
    const tree = await renderScreen(makeStore());

    await pressByLabel(tree, 'Missions');

    const text = allText(tree);
    expect(text).toContain(MISSION.title);
    expect(text).not.toContain(ARTICLE.title);
    expect(text).not.toContain(TELESCOPE.title);
  });

  it('shows an empty-filter state for a category with no saved articles', async () => {
    mockedStorage.get.mockResolvedValue([MISSION]);
    const tree = await renderScreen(makeStore());

    await pressByLabel(tree, 'Technology');

    expect(allText(tree)).toContain('Nothing saved in this topic');
    expect(allText(tree)).not.toContain(MISSION.title);
  });
});
