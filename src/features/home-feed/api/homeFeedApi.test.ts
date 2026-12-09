import { fetchLatestArticles, HomeFeedApiError } from './homeFeedApi';

const ARTICLES_RESPONSE = {
  count: 1,
  next: null,
  previous: null,
  results: [
    {
      id: 1,
      title: 'Test',
      authors: [],
      url: 'https://example.com',
      image_url: null,
      news_site: 'Test',
      summary: 's',
      published_at: '2026-12-01T00:00:00Z',
      updated_at: '2026-12-01T00:00:00Z',
      featured: false,
      launches: [],
      events: [],
    },
  ],
};

function mockFetchResponse(
  body: unknown,
  init?: { ok?: boolean; status?: number },
) {
  const ok = init?.ok ?? true;
  const status = init?.status ?? (ok ? 200 : 500);
  (globalThis.fetch as jest.Mock).mockResolvedValue({
    ok,
    status,
    json: jest.fn().mockResolvedValue(body),
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  globalThis.fetch = jest.fn();
});

describe('fetchLatestArticles', () => {
  it('requests the first page and returns parsed articles', async () => {
    mockFetchResponse(ARTICLES_RESPONSE);

    const result = await fetchLatestArticles();

    expect(globalThis.fetch).toHaveBeenCalledWith(
      'https://api.spaceflightnewsapi.net/v4/articles/?limit=10&offset=0',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(result.results).toHaveLength(1);
    expect(result.results[0].id).toBe(1);
  });

  it('passes limit and offset parameters for pagination', async () => {
    mockFetchResponse(ARTICLES_RESPONSE);

    await fetchLatestArticles({ limit: 10, offset: 20 });

    expect(globalThis.fetch).toHaveBeenCalledWith(
      'https://api.spaceflightnewsapi.net/v4/articles/?limit=10&offset=20',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it('throws http_error on non-OK responses', async () => {
    mockFetchResponse({ message: 'Server error' }, { ok: false, status: 503 });

    await expect(fetchLatestArticles()).rejects.toMatchObject({
      name: 'HomeFeedApiError',
      code: 'http_error',
      status: 503,
    });
  });

  it('throws network_error when fetch rejects', async () => {
    (globalThis.fetch as jest.Mock).mockRejectedValue(new Error('offline'));

    await expect(fetchLatestArticles()).rejects.toBeInstanceOf(
      HomeFeedApiError,
    );
    await expect(fetchLatestArticles()).rejects.toMatchObject({
      code: 'network_error',
    });
  });

  it('throws invalid_response when the body is not JSON', async () => {
    (globalThis.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      status: 200,
      json: jest.fn().mockRejectedValue(new Error('bad json')),
    });

    await expect(fetchLatestArticles()).rejects.toMatchObject({
      code: 'invalid_response',
    });
  });

  it('throws http_error even when the error body is not JSON', async () => {
    (globalThis.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 502,
      json: jest.fn().mockRejectedValue(new Error('bad json')),
    });

    await expect(fetchLatestArticles()).rejects.toMatchObject({
      code: 'http_error',
      status: 502,
    });
  });

  it('throws invalid_response when an article is missing required fields', async () => {
    mockFetchResponse({
      count: 1,
      next: null,
      previous: null,
      results: [{ id: 1, title: 'Missing fields' }],
    });

    await expect(fetchLatestArticles()).rejects.toMatchObject({
      code: 'invalid_response',
    });
  });

  it('throws network_error on timeout (abort)', async () => {
    const abortError = new Error('aborted');
    abortError.name = 'AbortError';
    (globalThis.fetch as jest.Mock).mockRejectedValue(abortError);

    await expect(fetchLatestArticles()).rejects.toMatchObject({
      code: 'network_error',
    });
  });

  it('throws invalid_response when results is missing', async () => {
    mockFetchResponse({ count: 0 });

    await expect(fetchLatestArticles()).rejects.toMatchObject({
      code: 'invalid_response',
    });
  });
});
