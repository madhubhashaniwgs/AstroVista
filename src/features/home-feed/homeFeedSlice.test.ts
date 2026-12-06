import { configureStore } from '@reduxjs/toolkit';

import homeFeedReducer, { fetchHomeFeed } from './homeFeedSlice';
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

function makeResponse(results: Article[]): ArticlesResponse {
  return { count: results.length, next: null, previous: null, results };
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
