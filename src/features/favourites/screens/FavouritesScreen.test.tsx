import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';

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
  published_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
  featured: false,
  launches: [],
  events: [],
};

function makeArticle(id: number, title = `Article ${id}`): Article {
  return { ...ARTICLE, id, title };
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

async function renderScreen(store: TestStore) {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    tree = ReactTestRenderer.create(
      <Provider store={store}>
        <FavouritesScreen
          navigation={screenNavigation}
          route={screenRoute}
        />
      </Provider>,
    );
  });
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
  const node = tree.root.find(
    candidate =>
      typeof candidate.props.onPress === 'function' &&
      candidate.props.accessibilityLabel === label,
  );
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

describe('FavouritesScreen', () => {
  it('shows a loading state while favourites are loading', async () => {
    mockedStorage.get.mockImplementation(() => new Promise(() => {}));
    const tree = await renderScreen(makeStore());

    expect(allText(tree)).toContain('Loading favourites...');
  });

  it('shows the empty state when there are no favourites', async () => {
    const tree = await renderScreen(makeStore());

    expect(allText(tree)).toContain('No favourites yet');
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

    await pressByLabel(tree, 'Retry');

    expect(allText(tree)).toContain('James Webb Spots New Galaxy');
  });

  it('navigates to Details with only the article id', async () => {
    mockedStorage.get.mockResolvedValue([ARTICLE]);
    const tree = await renderScreen(makeStore());

    const card = tree.root.findAll(
      node =>
        typeof node.props.onPress === 'function' &&
        node.props.accessibilityRole === 'button' &&
        typeof node.props.accessibilityLabel !== 'string',
    )[0];
    act(() => {
      card.props.onPress();
    });

    expect(mockNavigate).toHaveBeenCalledWith('Details', {
      itemId: 42,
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
    expect(allText(tree)).toContain('No favourites yet');
  });
});
