import { configureStore } from '@reduxjs/toolkit';

import favouritesReducer, {
  addFavourite,
  clearAllFavourites,
  loadFavourites,
  removeFavourite,
  selectFavouriteArticles,
  selectFavouriteCount,
  selectFavouritesError,
  selectFavouritesInitialized,
  selectFavouritesStatus,
  selectIsFavourite,
} from './favouritesSlice';
import {
  clearFavourites,
  getFavouriteArticles,
  removeFavouriteArticle,
  saveFavouriteArticle,
} from './storage/favouriteStorage';
import type { Article } from '../home-feed/types';

jest.mock('./storage/favouriteStorage', () => ({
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

const ARTICLE: Article = {
  id: 1,
  title: 'Test Article',
  authors: [],
  url: 'https://example.com/1',
  image_url: null,
  news_site: 'Test',
  summary: 'Summary',
  published_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
  featured: false,
  launches: [],
  events: [],
};

function makeArticle(id: number): Article {
  return { ...ARTICLE, id, title: `Article ${id}` };
}

function makeStore() {
  return configureStore({
    reducer: { favourites: favouritesReducer },
  });
}

type TestStore = ReturnType<typeof makeStore>;

function stateOf(store: TestStore) {
  return store.getState().favourites;
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('initial state', () => {
  it('starts idle with no articles and uninitialized', () => {
    const state = stateOf(makeStore());
    expect(state).toEqual({
      articles: [],
      status: 'idle',
      error: null,
      initialized: false,
      pendingMutations: 0,
    });
  });
});

describe('loadFavourites', () => {
  it('loads persisted favourites and marks initialized', async () => {
    const articles = [makeArticle(1), makeArticle(2)];
    mockedStorage.get.mockResolvedValue(articles);
    const store = makeStore();

    await store.dispatch(loadFavourites());

    const state = stateOf(store);
    expect(state.status).toBe('succeeded');
    expect(state.articles).toEqual(articles);
    expect(state.initialized).toBe(true);
    expect(state.error).toBeNull();
  });

  it('sets failed status and error on storage failure', async () => {
    mockedStorage.get.mockRejectedValue(new Error('read failed'));
    const store = makeStore();

    await store.dispatch(loadFavourites());

    const state = stateOf(store);
    expect(state.status).toBe('failed');
    expect(state.error).toBe('read failed');
    expect(state.initialized).toBe(false);
  });

  it('does not run twice once initialized', async () => {
    mockedStorage.get.mockResolvedValue([]);
    const store = makeStore();

    await store.dispatch(loadFavourites());
    await store.dispatch(loadFavourites());

    expect(mockedStorage.get).toHaveBeenCalledTimes(1);
  });

  it('allows retry after a failed load', async () => {
    mockedStorage.get
      .mockRejectedValueOnce(new Error('fail'))
      .mockResolvedValueOnce([makeArticle(1)]);
    const store = makeStore();

    await store.dispatch(loadFavourites());
    expect(stateOf(store).status).toBe('failed');

    await store.dispatch(loadFavourites());
    expect(stateOf(store).status).toBe('succeeded');
    expect(mockedStorage.get).toHaveBeenCalledTimes(2);
  });
});

describe('addFavourite', () => {
  it('adds an article after storage succeeds', async () => {
    mockedStorage.save.mockResolvedValue(undefined);
    const store = makeStore();

    await store.dispatch(addFavourite(ARTICLE));

    expect(mockedStorage.save).toHaveBeenCalledWith(ARTICLE);
    expect(stateOf(store).articles).toEqual([ARTICLE]);
    expect(stateOf(store).pendingMutations).toBe(0);
  });

  it('does not duplicate an article with the same id', async () => {
    mockedStorage.get.mockResolvedValue([ARTICLE]);
    mockedStorage.save.mockResolvedValue(undefined);
    const store = makeStore();
    await store.dispatch(loadFavourites());

    await store.dispatch(addFavourite(ARTICLE));

    expect(stateOf(store).articles).toHaveLength(1);
  });

  it('replaces stale article data when re-adding the same id', async () => {
    mockedStorage.get.mockResolvedValue([ARTICLE]);
    mockedStorage.save.mockResolvedValue(undefined);
    const store = makeStore();
    await store.dispatch(loadFavourites());

    const updated = { ...ARTICLE, title: 'Updated Title' };
    await store.dispatch(addFavourite(updated));

    expect(stateOf(store).articles).toHaveLength(1);
    expect(stateOf(store).articles[0].title).toBe('Updated Title');
  });

  it('keeps state unchanged and records error on storage failure', async () => {
    mockedStorage.save.mockRejectedValue(new Error('write failed'));
    const store = makeStore();

    await store.dispatch(addFavourite(ARTICLE));

    const state = stateOf(store);
    expect(state.articles).toEqual([]);
    expect(state.error).toBe('write failed');
    expect(state.pendingMutations).toBe(0);
  });
});

describe('removeFavourite', () => {
  it('removes an article by id after storage succeeds', async () => {
    mockedStorage.get.mockResolvedValue([makeArticle(1), makeArticle(2)]);
    mockedStorage.remove.mockResolvedValue(undefined);
    const store = makeStore();
    await store.dispatch(loadFavourites());

    await store.dispatch(removeFavourite(1));

    expect(mockedStorage.remove).toHaveBeenCalledWith(1);
    expect(stateOf(store).articles.map(a => a.id)).toEqual([2]);
  });

  it('keeps state unchanged on storage failure', async () => {
    mockedStorage.get.mockResolvedValue([makeArticle(1)]);
    mockedStorage.remove.mockRejectedValue(new Error('remove failed'));
    const store = makeStore();
    await store.dispatch(loadFavourites());

    await store.dispatch(removeFavourite(1));

    expect(stateOf(store).articles).toHaveLength(1);
    expect(stateOf(store).error).toBe('remove failed');
  });
});

describe('clearAllFavourites', () => {
  it('clears articles after storage succeeds', async () => {
    mockedStorage.get.mockResolvedValue([makeArticle(1)]);
    mockedStorage.clear.mockResolvedValue(undefined);
    const store = makeStore();
    await store.dispatch(loadFavourites());

    await store.dispatch(clearAllFavourites());

    expect(mockedStorage.clear).toHaveBeenCalled();
    expect(stateOf(store).articles).toEqual([]);
  });

  it('keeps articles on storage failure', async () => {
    mockedStorage.get.mockResolvedValue([makeArticle(1)]);
    mockedStorage.clear.mockRejectedValue(new Error('clear failed'));
    const store = makeStore();
    await store.dispatch(loadFavourites());

    await store.dispatch(clearAllFavourites());

    expect(stateOf(store).articles).toHaveLength(1);
    expect(stateOf(store).error).toBe('clear failed');
  });
});

describe('concurrent operation protection', () => {
  it('serializes mutations so storage writes cannot race', async () => {
    const resolvers: Array<() => void> = [];
    mockedStorage.save.mockImplementation(
      () =>
        new Promise<void>(resolve => {
          resolvers.push(resolve);
        }),
    );
    const store = makeStore();

    const first = store.dispatch(addFavourite(makeArticle(1)));
    const second = store.dispatch(addFavourite(makeArticle(2)));

    // Second mutation is skipped while the first is in flight.
    expect(mockedStorage.save).toHaveBeenCalledTimes(1);
    expect(stateOf(store).pendingMutations).toBe(1);

    resolvers[0]();
    await first;
    await second;

    expect(stateOf(store).pendingMutations).toBe(0);
    expect(stateOf(store).articles.map(a => a.id)).toEqual([1]);
  });

  it('blocks load while a mutation is pending', async () => {
    mockedStorage.save.mockImplementation(() => new Promise(() => {}));
    const store = makeStore();

    // Fire-and-forget: the pending thunk must stay in flight while load
    // is attempted, so its promise is intentionally not awaited.
    store.dispatch(addFavourite(ARTICLE));
    await store.dispatch(loadFavourites());

    // load was skipped by the condition guard
    expect(mockedStorage.get).not.toHaveBeenCalled();
    expect(stateOf(store).status).not.toBe('succeeded');
  });
});

describe('selectors', () => {
  it('selects articles, count, status by id, status, error and init flag', async () => {
    mockedStorage.get.mockResolvedValue([makeArticle(1), makeArticle(2)]);
    const store = makeStore();
    await store.dispatch(loadFavourites());

    const state = store.getState();
    expect(selectFavouriteArticles(state)).toHaveLength(2);
    expect(selectFavouriteCount(state)).toBe(2);
    expect(selectIsFavourite(1)(state)).toBe(true);
    expect(selectIsFavourite(9)(state)).toBe(false);
    expect(selectFavouritesStatus(state)).toBe('succeeded');
    expect(selectFavouritesError(state)).toBeNull();
    expect(selectFavouritesInitialized(state)).toBe(true);
  });
});
