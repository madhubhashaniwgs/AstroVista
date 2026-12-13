import { fetchArticleById } from './articleDetailsApi';
import { HomeFeedApiError } from '../../home-feed/api/homeFeedApi';
import type { Article } from '../../home-feed/types';

const ARTICLE: Article = {
  id: 41117,
  title: 'NASA’s EXCITE Balloon Mission Ready for Antarctic Flight',
  authors: [{ name: 'NASA' }],
  url: 'https://example.com/article',
  image_url: 'https://example.com/image.jpg',
  news_site: 'NASA',
  summary: 'A summary.',
  published_at: '2026-12-09T15:37:07Z',
  updated_at: '2026-12-09T15:37:07Z',
  featured: true,
  launches: [],
  events: [],
};

function mockFetchResponse(
  body: unknown,
  init?: { ok?: boolean; status?: number; jsonThrows?: boolean },
) {
  const ok = init?.ok ?? true;
  const status = init?.status ?? (ok ? 200 : 500);
  (globalThis.fetch as jest.Mock).mockResolvedValue({
    ok,
    status,
    json: init?.jsonThrows
      ? jest.fn().mockRejectedValue(new Error('bad json'))
      : jest.fn().mockResolvedValue(body),
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  globalThis.fetch = jest.fn();
});

describe('fetchArticleById', () => {
  it('requests the article endpoint and returns the parsed article', async () => {
    mockFetchResponse(ARTICLE);

    const result = await fetchArticleById(41117);

    expect(globalThis.fetch).toHaveBeenCalledWith(
      'https://api.spaceflightnewsapi.net/v4/articles/41117/',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(result.id).toBe(41117);
    expect(result.title).toBe(ARTICLE.title);
  });

  it('surfaces a 404 for an unknown article id as http_error', async () => {
    mockFetchResponse({ detail: 'Not found.' }, { ok: false, status: 404 });

    await expect(fetchArticleById(999999)).rejects.toMatchObject({
      name: 'HomeFeedApiError',
      code: 'http_error',
      status: 404,
    });
  });

  it('throws http_error on server errors even with a non-JSON body', async () => {
    mockFetchResponse('oops', {
      ok: false,
      status: 503,
      jsonThrows: true,
    });

    await expect(fetchArticleById(1)).rejects.toMatchObject({
      code: 'http_error',
      status: 503,
    });
  });

  it('throws network_error when fetch rejects', async () => {
    (globalThis.fetch as jest.Mock).mockRejectedValue(new Error('offline'));

    await expect(fetchArticleById(1)).rejects.toMatchObject({
      code: 'network_error',
    });
  });

  it('throws network_error on abort/timeout', async () => {
    const abortError = new Error('aborted');
    abortError.name = 'AbortError';
    (globalThis.fetch as jest.Mock).mockRejectedValue(abortError);

    await expect(fetchArticleById(1)).rejects.toMatchObject({
      code: 'network_error',
    });
  });

  it('throws invalid_response when the body is not valid JSON', async () => {
    mockFetchResponse(null, { jsonThrows: true });

    await expect(fetchArticleById(1)).rejects.toMatchObject({
      code: 'invalid_response',
    });
  });

  it('throws invalid_response for malformed article data', async () => {
    mockFetchResponse({ id: 'not-a-number', title: 42 });

    await expect(fetchArticleById(1)).rejects.toMatchObject({
      code: 'invalid_response',
    });
  });

  it('exposes a HomeFeedApiError instance', async () => {
    mockFetchResponse({ detail: 'Not found.' }, { ok: false, status: 404 });

    await expect(fetchArticleById(999999)).rejects.toBeInstanceOf(
      HomeFeedApiError,
    );
  });
});
