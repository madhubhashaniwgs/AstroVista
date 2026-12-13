import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Linking, Text } from 'react-native';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import articleDetailsReducer from '../articleDetailsSlice';
import favouritesReducer, {
  loadFavourites,
} from '../../favourites/favouritesSlice';
import { fetchArticleById } from '../api/articleDetailsApi';
import {
  getFavouriteArticles,
  saveFavouriteArticle,
  removeFavouriteArticle,
  clearFavourites,
} from '../../favourites/storage/favouriteStorage';
import { ArticleDetailsScreen } from './ArticleDetailsScreen';
import type { Article } from '../../home-feed/types';

jest.mock('@react-native-vector-icons/feather', () => 'Feather');

jest.mock('../api/articleDetailsApi', () => ({
  fetchArticleById: jest.fn(),
}));

jest.mock('../../favourites/storage/favouriteStorage', () => ({
  getFavouriteArticles: jest.fn(),
  saveFavouriteArticle: jest.fn(),
  removeFavouriteArticle: jest.fn(),
  clearFavourites: jest.fn(),
}));

const mockedFetch = fetchArticleById as jest.MockedFunction<
  typeof fetchArticleById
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

type ScreenProps = React.ComponentProps<typeof ArticleDetailsScreen>;

const ARTICLE: Article = {
  id: 7,
  title: 'Test Launch Article',
  authors: [{ name: 'Jane Doe' }, { name: 'John Roe' }],
  url: 'https://example.com/7',
  image_url: null,
  news_site: 'Space Daily',
  summary: 'A detailed summary of the launch.',
  published_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
  featured: false,
  launches: [],
  events: [],
};

const screenRoute = {
  key: 'Details',
  name: 'Details',
  params: { itemId: 7 },
} as ScreenProps['route'];

const screenNavigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
} as unknown as ScreenProps['navigation'];

function makeStore() {
  return configureStore({
    reducer: {
      articleDetails: articleDetailsReducer,
      favourites: favouritesReducer,
    },
  });
}

async function renderScreen(store = makeStore()) {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    tree = ReactTestRenderer.create(
      <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 0, height: 0 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
      <Provider store={store}>
        <ArticleDetailsScreen
          navigation={screenNavigation}
          route={screenRoute}
        />
      </Provider>
      </SafeAreaProvider>,
    );
  });
  return { tree, store };
}

function allText(tree: ReactTestRenderer.ReactTestRenderer): string[] {
  return tree.root
    .findAllByType(Text)
    .map(node => node.props.children)
    .flat()
    .filter((c): c is string => typeof c === 'string');
}

function pressButton(
  tree: ReactTestRenderer.ReactTestRenderer,
  label: string | RegExp,
) {
  const match =
    typeof label === 'string'
      ? (text: string) => text === label
      : (text: string) => label.test(text);
  const target = tree.root
    .findAll(candidate => {
      const candidateLabel = candidate.props?.accessibilityLabel;
      return (
        typeof candidateLabel === 'string' && match(candidateLabel)
      );
    })[0];
  expect(target).toBeDefined();
  act(() => {
    target.props.onPress?.();
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockedFavStorage.get.mockResolvedValue([]);
  mockedFavStorage.save.mockResolvedValue(undefined);
  mockedFavStorage.remove.mockResolvedValue(undefined);
  mockedFavStorage.clear.mockResolvedValue(undefined);
});

describe('ArticleDetailsScreen', () => {
  it('fetches the article by route param id and renders its content', async () => {
    mockedFetch.mockResolvedValue(ARTICLE);
    const { tree } = await renderScreen();

    expect(mockedFetch).toHaveBeenCalledWith(7);
    const texts = allText(tree);
    expect(texts).toContain('Test Launch Article');
    expect(texts).toContain('A detailed summary of the launch.');
    expect(texts).toContain('Space Daily');
    expect(texts).toContain('Jane Doe, John Roe');
    expect(texts).toContain('Read full article');
  });

  it('shows a loading state before the article resolves', async () => {
    mockedFetch.mockImplementation(() => new Promise(() => {}));
    const { tree } = await renderScreen();

    expect(allText(tree)).toContain('Loading article...');
  });

  it('shows an error state with retry after failure', async () => {
    mockedFetch
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValueOnce(ARTICLE);
    const { tree } = await renderScreen();

    expect(allText(tree)).toContain('Unable to load article');
    expect(allText(tree)).toContain('boom');

    pressButton(tree, 'Retry');
    await act(async () => {});

    expect(mockedFetch).toHaveBeenCalledTimes(2);
    expect(allText(tree)).toContain('Test Launch Article');
  });

  it('does not show a stale article while switching ids', async () => {
    const store = makeStore();
    mockedFetch.mockResolvedValueOnce(ARTICLE);
    await act(async () => {
      ReactTestRenderer.create(
        <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 0, height: 0 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
      <Provider store={store}>
          <ArticleDetailsScreen
            navigation={screenNavigation}
            route={screenRoute}
          />
        </Provider>
      </SafeAreaProvider>,
      );
    });
    expect(store.getState().articleDetails.article?.id).toBe(7);

    // Simulate navigating to a different article id.
    const otherRoute = {
      ...screenRoute,
      params: { itemId: 8 },
    } as ScreenProps['route'];
    mockedFetch.mockImplementationOnce(() => new Promise(() => {}));

    let tree2!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      tree2 = ReactTestRenderer.create(
        <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 0, height: 0 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
      <Provider store={store}>
          <ArticleDetailsScreen
            navigation={screenNavigation}
            route={otherRoute}
          />
        </Provider>
      </SafeAreaProvider>,
      );
    });

    expect(mockedFetch).toHaveBeenCalledWith(8);
    expect(allText(tree2)).toContain('Loading article...');
    expect(allText(tree2)).not.toContain('Test Launch Article');
  });

  it('opens the external article URL when the button is pressed', async () => {
    mockedFetch.mockResolvedValue(ARTICLE);
    const openURL = jest
      .spyOn(Linking, 'openURL')
      .mockResolvedValue(true as never);
    const { tree } = await renderScreen();

    pressButton(tree, 'Read full article');
    await act(async () => {});

    expect(openURL).toHaveBeenCalledWith('https://example.com/7');
    openURL.mockRestore();
  });

  it('shows related launches and events with real provider data', async () => {
    mockedFetch.mockResolvedValue({
      ...ARTICLE,
      launches: [
        { launch_id: 'abc-123', provider: 'Launch Library 2' },
        { launch_id: 'def-456', provider: 'Launch Library 2' },
      ],
      events: [{ event_id: 1454, provider: 'Launch Library 2' }],
    });
    const { tree } = await renderScreen();

    const texts = allText(tree);
    expect(texts).toContain('Related launches');
    expect(texts).toContain('Related events');
    expect(texts).toContain('2 launches · Launch Library 2');
    expect(texts).toContain('1 event · Launch Library 2');
  });

  it('hides related sections when launches and events are empty', async () => {
    mockedFetch.mockResolvedValue(ARTICLE);
    const { tree } = await renderScreen();

    const texts = allText(tree);
    expect(texts).not.toContain('Related launches');
    expect(texts).not.toContain('Related events');
  });

  it('ignores malformed launch and event entries', async () => {
    mockedFetch.mockResolvedValue({
      ...ARTICLE,
      launches: [null, 'junk', { provider: 'SpaceX' }],
      events: [{ event_id: 'not-a-number' }],
    });
    const { tree } = await renderScreen();

    const texts = allText(tree);
    expect(texts).toContain('1 launch · SpaceX');
    // The malformed event object has no provider but still counts as an
    // object entry; only non-object junk is dropped.
    expect(texts).toContain('1 event');
  });

  it('shows a Featured badge only when the article is featured', async () => {
    mockedFetch.mockResolvedValue({ ...ARTICLE, featured: true });
    const { tree } = await renderScreen();
    expect(allText(tree)).toContain('Featured');
  });

  it('does not show a Featured badge for non-featured articles', async () => {
    mockedFetch.mockResolvedValue(ARTICLE);
    const { tree } = await renderScreen();
    expect(allText(tree)).not.toContain('Featured');
  });

  it('shows an Updated meta entry when updated_at differs', async () => {
    mockedFetch.mockResolvedValue({
      ...ARTICLE,
      updated_at: '2026-12-05T00:00:00Z',
    });
    const { tree } = await renderScreen();
    const texts = allText(tree);
    expect(texts.some(t => t.startsWith('Updated '))).toBe(true);
  });

  it('collapses long summaries behind Read more / Show less', async () => {
    const longSummary = 'word '.repeat(200).trim();
    mockedFetch.mockResolvedValue({ ...ARTICLE, summary: longSummary });
    const { tree } = await renderScreen();

    // Collapsed by default: the toggle is offered.
    pressButton(tree, 'Read more of the summary');
    await act(async () => {});
    pressButton(tree, 'Show less of the summary');
    await act(async () => {});
    expect(allText(tree)).toContain('Read more');
  });

  it('prompts readers to the source when the summary is very short', async () => {
    mockedFetch.mockResolvedValue({ ...ARTICLE, summary: 'Brief note.' });
    const { tree } = await renderScreen();
    expect(allText(tree)).toContain(
      'This story is brief — the full article is on Space Daily.',
    );
    // No Read more toggle for a short summary.
    expect(
      tree.root.findAll(
        n => n.props.accessibilityLabel === 'Read more of the summary',
      ),
    ).toHaveLength(0);
  });

  it('shares the article title and URL via the native Share API', async () => {
    mockedFetch.mockResolvedValue(ARTICLE);
    const shareSpy = jest
      .spyOn(require('react-native').Share, 'share')
      .mockResolvedValue({ action: 'sharedAction' } as never);
    const { tree } = await renderScreen();

    pressButton(tree, 'Share article');
    await act(async () => {});

    expect(shareSpy).toHaveBeenCalledWith({
      title: 'Test Launch Article',
      message: 'Test Launch Article\nhttps://example.com/7',
    });
    shareSpy.mockRestore();
  });

  it('shows an inline error for an invalid URL instead of sharing', async () => {
    mockedFetch.mockResolvedValue({ ...ARTICLE, url: 'notaurl' });
    const shareSpy = jest
      .spyOn(require('react-native').Share, 'share')
      .mockResolvedValue({ action: 'sharedAction' } as never);
    const { tree } = await renderScreen();

    pressButton(tree, 'Share article');
    await act(async () => {});

    expect(shareSpy).not.toHaveBeenCalled();
    expect(allText(tree)).toContain('This article link is unavailable.');
    shareSpy.mockRestore();
  });

  it('shows an inline error when the external link cannot be opened', async () => {
    mockedFetch.mockResolvedValue(ARTICLE);
    const openURL = jest
      .spyOn(Linking, 'openURL')
      .mockRejectedValue(new Error('no handler') as never);
    const { tree } = await renderScreen();

    pressButton(tree, 'Read full article');
    await act(async () => {});

    expect(allText(tree)).toContain('Unable to open the article link.');
    openURL.mockRestore();
  });
});

describe('ArticleDetailsScreen favourites', () => {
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

  it('adds the displayed article to favourites', async () => {
    mockedFetch.mockResolvedValue(ARTICLE);
    const { tree, store } = await renderScreen();

    await pressByLabel(tree, ADD_LABEL);

    expect(mockedFavStorage.save).toHaveBeenCalledWith(ARTICLE);
    expect(
      store.getState().favourites.articles.map(a => a.id),
    ).toEqual([7]);
  });

  it('removes the article from favourites when already saved', async () => {
    mockedFetch.mockResolvedValue(ARTICLE);
    mockedFavStorage.get.mockResolvedValue([ARTICLE]);
    const { tree, store } = await renderScreen();
    await act(async () => {
      await store.dispatch(loadFavourites());
    });

    await pressByLabel(tree, REMOVE_LABEL);

    expect(mockedFavStorage.remove).toHaveBeenCalledWith(7);
    expect(store.getState().favourites.articles).toEqual([]);
  });

  it('shows an alert and keeps state when removing fails', async () => {
    mockedFetch.mockResolvedValue(ARTICLE);
    mockedFavStorage.get.mockResolvedValue([ARTICLE]);
    mockedFavStorage.remove.mockRejectedValue(new Error('io error'));
    const alertSpy = jest
      .spyOn(require('react-native').Alert, 'alert')
      .mockImplementation(() => {});
    const { tree, store } = await renderScreen();
    await act(async () => {
      await store.dispatch(loadFavourites());
    });

    await pressByLabel(tree, REMOVE_LABEL);

    expect(alertSpy).toHaveBeenCalled();
    expect(store.getState().favourites.articles).toHaveLength(1);
    alertSpy.mockRestore();
  });
});
