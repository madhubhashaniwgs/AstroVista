import { configureStore } from '@reduxjs/toolkit';

import articleDetailsReducer, {
  fetchArticleDetails,
} from './articleDetailsSlice';
import { fetchArticleById } from './api/articleDetailsApi';
import type { Article } from '../home-feed/types';

jest.mock('./api/articleDetailsApi', () => ({
  fetchArticleById: jest.fn(),
}));

const mockedFetch = fetchArticleById as jest.MockedFunction<
  typeof fetchArticleById
>;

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
    reducer: { articleDetails: articleDetailsReducer },
  });
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('fetchArticleDetails', () => {
  it('loads an article successfully', async () => {
    mockedFetch.mockResolvedValue(ARTICLE);
    const store = makeStore();

    await store.dispatch(fetchArticleDetails(1));

    const state = store.getState().articleDetails;
    expect(mockedFetch).toHaveBeenCalledWith(1);
    expect(state.status).toBe('succeeded');
    expect(state.article).toEqual(ARTICLE);
    expect(state.articleId).toBe(1);
    expect(state.error).toBeNull();
  });

  it('sets loading state while pending', async () => {
    let resolveFetch: (value: Article) => void = () => {};
    mockedFetch.mockImplementation(
      () =>
        new Promise<Article>(resolve => {
          resolveFetch = resolve;
        }),
    );
    const store = makeStore();

    const pending = store.dispatch(fetchArticleDetails(1));

    expect(store.getState().articleDetails.status).toBe('loading');
    expect(store.getState().articleDetails.articleId).toBe(1);

    resolveFetch(ARTICLE);
    await pending;
    expect(store.getState().articleDetails.status).toBe('succeeded');
  });

  it('handles failure and allows retry', async () => {
    mockedFetch
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValueOnce(ARTICLE);
    const store = makeStore();

    await store.dispatch(fetchArticleDetails(1));
    let state = store.getState().articleDetails;
    expect(state.status).toBe('failed');
    expect(state.error).toBe('boom');
    expect(state.article).toBeNull();

    await store.dispatch(fetchArticleDetails(1));
    state = store.getState().articleDetails;
    expect(mockedFetch).toHaveBeenCalledTimes(2);
    expect(state.status).toBe('succeeded');
    expect(state.article).toEqual(ARTICLE);
  });

  it('prevents duplicate in-flight requests for the same id', async () => {
    let resolveFetch: (value: Article) => void = () => {};
    mockedFetch.mockImplementation(
      () =>
        new Promise<Article>(resolve => {
          resolveFetch = resolve;
        }),
    );
    const store = makeStore();

    const first = store.dispatch(fetchArticleDetails(1));
    const second = store.dispatch(fetchArticleDetails(1));

    expect(mockedFetch).toHaveBeenCalledTimes(1);

    resolveFetch(ARTICLE);
    await Promise.all([first, second]);
    expect(store.getState().articleDetails.status).toBe('succeeded');
  });

  it('clears stale article data when switching to a different id', async () => {
    const store = makeStore();
    mockedFetch.mockResolvedValueOnce(makeArticle(1));
    await store.dispatch(fetchArticleDetails(1));
    expect(store.getState().articleDetails.article?.id).toBe(1);

    // Second request pending → previous article must not remain visible.
    let resolveFetch: (value: Article) => void = () => {};
    mockedFetch.mockImplementationOnce(
      () =>
        new Promise<Article>(resolve => {
          resolveFetch = resolve;
        }),
    );
    const pending = store.dispatch(fetchArticleDetails(2));

    let state = store.getState().articleDetails;
    expect(state.status).toBe('loading');
    expect(state.article).toBeNull();
    expect(state.articleId).toBe(2);

    resolveFetch(makeArticle(2));
    await pending;
    state = store.getState().articleDetails;
    expect(state.article?.id).toBe(2);
  });

  it('ignores an out-of-order response for a superseded id', async () => {
    const store = makeStore();
    const resolvers: Array<(value: Article) => void> = [];
    mockedFetch.mockImplementation(
      () =>
        new Promise<Article>(resolve => {
          resolvers.push(resolve);
        }),
    );

    // id 1 starts, then id 2 supersedes it.
    const first = store.dispatch(fetchArticleDetails(1));
    const second = store.dispatch(fetchArticleDetails(2));
    expect(mockedFetch).toHaveBeenCalledTimes(2);

    // id 2 resolves first, then the stale id 1 resolves last.
    resolvers[1](makeArticle(2));
    await second;
    resolvers[0](makeArticle(1));
    await first;

    const state = store.getState().articleDetails;
    expect(state.articleId).toBe(2);
    expect(state.article?.id).toBe(2);
    expect(state.status).toBe('succeeded');
  });

  it('ignores an out-of-order failure for a superseded id', async () => {
    const store = makeStore();
    let rejectFirst: (reason: unknown) => void = () => {};
    mockedFetch
      .mockImplementationOnce(
        () =>
          new Promise<Article>((_, reject) => {
            rejectFirst = reject;
          }),
      )
      .mockResolvedValueOnce(makeArticle(2));

    const first = store.dispatch(fetchArticleDetails(1));
    await store.dispatch(fetchArticleDetails(2));

    // Stale id-1 request fails after id-2 already succeeded.
    rejectFirst(new Error('stale failure'));
    await first;

    const state = store.getState().articleDetails;
    expect(state.status).toBe('succeeded');
    expect(state.article?.id).toBe(2);
    expect(state.error).toBeNull();
  });
});
