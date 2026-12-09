import { configureStore } from '@reduxjs/toolkit';

import homeFeedReducer, {
  fetchHomeFeed,
  fetchNextPage,
  refreshHomeFeed,
} from './homeFeedSlice';
import { fetchLatestArticles } from './api/homeFeedApi';
import type { Article, ArticlesResponse } from './types';

jest.mock('./api/homeFeedApi', () => ({
  fetchLatestArticles: jest.fn(),
}));

const mockedFetch = fetchLatestArticles as jest.MockedFunction<
  typeof fetchLatestArticles
>;

function makeStore() {
  return configureStore({ reducer: { homeFeed: homeFeedReducer } });
}

const ARTICLES: Article[] = [
  {
    id: 1,
    title: 'Test Article',
    authors: [],
    url: 'https://example.com/1',
    image_url: null,
    news_site: 'Test Site',
    summary: 'Summary',
    published_at: '2026-12-01T00:00:00Z',
    updated_at: '2026-12-01T00:00:00Z',
    featured: false,
    launches: [],
    events: [],
  },
];

function makeResponse(
  results: Article[],
  next: string | null = null,
): ArticlesResponse {
  return { count: results.length, next, previous: null, results };
}

function makeArticles(prefix: string, count: number): Article[] {
  // Unique id range per prefix so pages don't accidentally collide.
  const base = prefix.charCodeAt(0) * 1000;
  return Array.from({ length: count }, (_, i) => ({
    ...ARTICLES[0],
    id: base + i,
    title: `${prefix} Article ${i}`,
  }));
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('fetchHomeFeed thunk', () => {
  it('stores articles on success', async () => {
    mockedFetch.mockResolvedValue(makeResponse(ARTICLES));
    const store = makeStore();

    await store.dispatch(fetchHomeFeed());

    const state = store.getState().homeFeed;
    expect(state.status).toBe('succeeded');
    expect(state.articles).toEqual(ARTICLES);
    expect(state.error).toBeNull();
  });

  it('stores the error message on failure', async () => {
    mockedFetch.mockRejectedValue(new Error('Network request failed.'));
    const store = makeStore();

    await store.dispatch(fetchHomeFeed());

    const state = store.getState().homeFeed;
    expect(state.status).toBe('failed');
    expect(state.articles).toEqual([]);
    expect(state.error).toBe('Network request failed.');
  });

  it('preserves existing articles when a later request fails', async () => {
    mockedFetch.mockResolvedValue(makeResponse(ARTICLES));
    const store = makeStore();

    await store.dispatch(fetchHomeFeed());
    expect(store.getState().homeFeed.status).toBe('succeeded');

    // Simulate a subsequent request failing (e.g. a future refresh path)
    // by dispatching the thunk's rejected action directly.
    store.dispatch({
      type: fetchHomeFeed.rejected.type,
      payload: 'Request failed with status 500.',
    });

    const state = store.getState().homeFeed;
    expect(state.status).toBe('failed');
    expect(state.articles).toEqual(ARTICLES);
    expect(state.error).toBe('Request failed with status 500.');
  });

  it('prevents duplicate requests while loading or after success', async () => {
    let resolveFetch: (value: ArticlesResponse) => void = () => {};
    mockedFetch.mockImplementation(
      () =>
        new Promise<ArticlesResponse>(resolve => {
          resolveFetch = resolve;
        }),
    );
    const store = makeStore();

    const first = store.dispatch(fetchHomeFeed());
    const second = store.dispatch(fetchHomeFeed());

    expect(mockedFetch).toHaveBeenCalledTimes(1);

    resolveFetch(makeResponse([]));
    await Promise.all([first, second]);

    // A dispatch after success is also skipped.
    await store.dispatch(fetchHomeFeed());
    expect(mockedFetch).toHaveBeenCalledTimes(1);
    expect(store.getState().homeFeed.status).toBe('succeeded');
  });

  it('allows a retry after failure', async () => {
    mockedFetch
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValueOnce(makeResponse([]));
    const store = makeStore();

    await store.dispatch(fetchHomeFeed());
    expect(store.getState().homeFeed.status).toBe('failed');

    await store.dispatch(fetchHomeFeed());
    expect(mockedFetch).toHaveBeenCalledTimes(2);
    expect(store.getState().homeFeed.status).toBe('succeeded');
  });
});

describe('pagination', () => {
  const NEXT_URL = 'https://api.spaceflightnewsapi.net/v4/articles/?limit=10&offset=10';

  async function loadFirstPage(store: ReturnType<typeof makeStore>) {
    mockedFetch.mockResolvedValueOnce(
      makeResponse(makeArticles('a', 10), NEXT_URL),
    );
    await store.dispatch(fetchHomeFeed());
  }

  it('appends the next page using the loaded count as offset', async () => {
    const store = makeStore();
    await loadFirstPage(store);

    const page2 = makeArticles('b', 10);
    mockedFetch.mockResolvedValueOnce(makeResponse(page2, null));
    await store.dispatch(fetchNextPage());

    expect(mockedFetch).toHaveBeenLastCalledWith({ limit: 10, offset: 10 });
    const state = store.getState().homeFeed;
    expect(state.articles).toHaveLength(20);
    expect(state.hasMore).toBe(false);
    expect(state.paginationStatus).toBe('idle');
  });

  it('deduplicates articles by id across pages', async () => {
    const store = makeStore();
    const firstPage = makeArticles('a', 10);
    mockedFetch.mockResolvedValueOnce(makeResponse(firstPage, NEXT_URL));
    await store.dispatch(fetchHomeFeed());

    // Page 2 overlaps page 1 by one article id.
    const overlap = [firstPage[0], ...makeArticles('b', 9)];
    mockedFetch.mockResolvedValueOnce(makeResponse(overlap, null));
    await store.dispatch(fetchNextPage());

    const ids = store.getState().homeFeed.articles.map(a => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(store.getState().homeFeed.articles).toHaveLength(19);
  });

  it('does not fetch when there are no more pages', async () => {
    const store = makeStore();
    mockedFetch.mockResolvedValueOnce(makeResponse(makeArticles('a', 10), null));
    await store.dispatch(fetchHomeFeed());

    await store.dispatch(fetchNextPage());

    expect(mockedFetch).toHaveBeenCalledTimes(1);
    expect(store.getState().homeFeed.paginationStatus).toBe('idle');
  });

  it('prevents concurrent page requests', async () => {
    const store = makeStore();
    await loadFirstPage(store);

    let resolvePage: (value: ArticlesResponse) => void = () => {};
    mockedFetch.mockImplementationOnce(
      () =>
        new Promise<ArticlesResponse>(resolve => {
          resolvePage = resolve;
        }),
    );

    const first = store.dispatch(fetchNextPage());
    const second = store.dispatch(fetchNextPage());

    expect(mockedFetch).toHaveBeenCalledTimes(2); // 1 initial + 1 page
    resolvePage(makeResponse([], null));
    await Promise.all([first, second]);
  });

  it('preserves articles and exposes an error when a page fails', async () => {
    const store = makeStore();
    await loadFirstPage(store);

    mockedFetch.mockRejectedValueOnce(new Error('page failed'));
    await store.dispatch(fetchNextPage());

    const state = store.getState().homeFeed;
    expect(state.articles).toHaveLength(10);
    expect(state.paginationStatus).toBe('failed');
    expect(state.paginationError).toBe('page failed');
  });
});

describe('refreshHomeFeed', () => {
  it('replaces the feed with a fresh first page', async () => {
    const store = makeStore();
    mockedFetch
      .mockResolvedValueOnce(
        makeResponse(makeArticles('old', 10), 'next'),
      )
      .mockResolvedValueOnce(makeResponse(makeArticles('mid', 10), null))
      .mockResolvedValueOnce(
        makeResponse(makeArticles('new', 10), null),
      );
    await store.dispatch(fetchHomeFeed());
    await store.dispatch(fetchNextPage());
    expect(store.getState().homeFeed.articles).toHaveLength(20);
    await store.dispatch(refreshHomeFeed());

    const state = store.getState().homeFeed;
    expect(state.articles).toHaveLength(10);
    expect(state.articles[0].title).toBe('new Article 0');
    expect(state.hasMore).toBe(false);
    expect(state.isRefreshing).toBe(false);
    expect(state.paginationStatus).toBe('idle');
  });

  it('keeps articles and resets refreshing on failure', async () => {
    const store = makeStore();
    mockedFetch.mockResolvedValueOnce(
      makeResponse(makeArticles('a', 10), null),
    );
    await store.dispatch(fetchHomeFeed());

    mockedFetch.mockRejectedValueOnce(new Error('refresh failed'));
    await store.dispatch(refreshHomeFeed());

    const state = store.getState().homeFeed;
    expect(state.articles).toHaveLength(10);
    expect(state.isRefreshing).toBe(false);
    expect(state.status).toBe('succeeded');
    expect(state.error).toBe('refresh failed');
  });

  it('is blocked while a page fetch is in flight', async () => {
    const store = makeStore();
    mockedFetch.mockResolvedValueOnce(
      makeResponse(makeArticles('a', 10), 'next'),
    );
    await store.dispatch(fetchHomeFeed());

    mockedFetch.mockImplementationOnce(() => new Promise(() => {}));
    store.dispatch(fetchNextPage());

    await store.dispatch(refreshHomeFeed());
    // refresh was skipped: fetchLatestArticles still called only twice
    // (initial + pending page)
    expect(mockedFetch).toHaveBeenCalledTimes(2);
    expect(store.getState().homeFeed.isRefreshing).toBe(false);
  });
});

describe('nextOffset tracking', () => {
  const NEXT_URL = 'https://api.spaceflightnewsapi.net/v4/articles/?limit=10&offset=10';

  it('advances the offset by API records even when a page is all duplicates', async () => {
    const store = makeStore();
    const firstPage = makeArticles('a', 10);
    mockedFetch
      .mockResolvedValueOnce(makeResponse(firstPage, NEXT_URL))
      // Page 2 returns 10 records, all duplicate IDs of page 1.
      .mockResolvedValueOnce(makeResponse(firstPage, NEXT_URL))
      .mockResolvedValueOnce(makeResponse(makeArticles('b', 10), null));

    await store.dispatch(fetchHomeFeed());
    await store.dispatch(fetchNextPage());
    expect(store.getState().homeFeed.articles).toHaveLength(10);

    await store.dispatch(fetchNextPage());

    // Consumed 20 API records even though only 10 unique articles exist.
    expect(mockedFetch).toHaveBeenLastCalledWith({ limit: 10, offset: 20 });
    expect(store.getState().homeFeed.articles).toHaveLength(20);
  });

  it('retries a failed page request with the same offset', async () => {
    const store = makeStore();
    mockedFetch
      .mockResolvedValueOnce(
        makeResponse(makeArticles('a', 10), NEXT_URL),
      )
      .mockRejectedValueOnce(new Error('page failed'))
      .mockResolvedValueOnce(makeResponse(makeArticles('b', 10), null));

    await store.dispatch(fetchHomeFeed());
    await store.dispatch(fetchNextPage());
    await store.dispatch(fetchNextPage()); // retry after failure

    expect(mockedFetch).toHaveBeenCalledTimes(3);
    expect(mockedFetch).toHaveBeenNthCalledWith(2, { limit: 10, offset: 10 });
    expect(mockedFetch).toHaveBeenNthCalledWith(3, { limit: 10, offset: 10 });
    expect(store.getState().homeFeed.nextOffset).toBe(20);
  });

  it('resets the offset to the refreshed first page size', async () => {
    const store = makeStore();
    mockedFetch
      .mockResolvedValueOnce(
        makeResponse(makeArticles('old', 10), NEXT_URL),
      )
      .mockResolvedValueOnce(
        makeResponse(makeArticles('mid', 10), NEXT_URL),
      )
      .mockResolvedValueOnce(
        makeResponse(makeArticles('new', 10), NEXT_URL),
      )
      .mockResolvedValueOnce(makeResponse(makeArticles('b', 10), null));

    await store.dispatch(fetchHomeFeed());
    await store.dispatch(fetchNextPage());
    expect(store.getState().homeFeed.nextOffset).toBe(20);

    await store.dispatch(refreshHomeFeed());
    expect(store.getState().homeFeed.nextOffset).toBe(10);

    await store.dispatch(fetchNextPage());
    expect(mockedFetch).toHaveBeenLastCalledWith({ limit: 10, offset: 10 });
  });
});
