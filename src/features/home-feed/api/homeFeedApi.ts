import type { Article, ArticlesResponse } from '../types';

const API_BASE_URL = 'https://api.spaceflightnewsapi.net/v4';
const REQUEST_TIMEOUT_MS = 15_000;
const PAGE_LIMIT = 10;
const PAGE_OFFSET = 0;

export interface FetchArticlesOptions {
  limit?: number;
  offset?: number;
}

export type HomeFeedApiErrorCode =
  | 'http_error'
  | 'network_error'
  | 'invalid_response';

/** Typed error thrown by the home feed API layer. */
export class HomeFeedApiError extends Error {
  readonly code: HomeFeedApiErrorCode;
  readonly status?: number;

  constructor(code: HomeFeedApiErrorCode, message: string, status?: number) {
    super(message);
    this.name = 'HomeFeedApiError';
    this.code = code;
    this.status = status;
  }
}

export function isValidArticle(value: unknown): value is Article {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const article = value as Record<string, unknown>;
  return (
    typeof article.id === 'number' &&
    typeof article.title === 'string' &&
    typeof article.url === 'string' &&
    typeof article.news_site === 'string' &&
    typeof article.summary === 'string' &&
    typeof article.published_at === 'string' &&
    (article.image_url === null || typeof article.image_url === 'string')
  );
}

function isValidArticlesResponse(value: unknown): value is ArticlesResponse {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const body = value as Record<string, unknown>;
  return (
    Array.isArray(body.results) &&
    body.results.every(isValidArticle) &&
    typeof body.count === 'number'
  );
}

/**
 * Fetches the latest articles from Spaceflight News API v4.
 * The timeout stays active until the response body has been fully read.
 * HTTP status is checked before the error body is inspected, so server
 * failures always surface as http_error even when the body is not JSON.
 * Throws HomeFeedApiError on HTTP errors, network failures, timeouts,
 * or malformed responses.
 */
export async function fetchLatestArticles(
  options: FetchArticlesOptions = {},
): Promise<ArticlesResponse> {
  const limit = options.limit ?? PAGE_LIMIT;
  const offset = options.offset ?? PAGE_OFFSET;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    let response: Response;
    try {
      response = await fetch(
        `${API_BASE_URL}/articles/?limit=${limit}&offset=${offset}`,
        { signal: controller.signal },
      );
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new HomeFeedApiError(
          'network_error',
          'The request timed out. Check your connection and try again.',
        );
      }
      throw new HomeFeedApiError(
        'network_error',
        'Network request failed. Check your connection and try again.',
      );
    }

    // Check status before parsing so error bodies can't mask an HTTP
    // failure as an invalid_response.
    if (!response.ok) {
      throw new HomeFeedApiError(
        'http_error',
        `Request failed with status ${response.status}.`,
        response.status,
      );
    }

    let data: unknown;
    try {
      data = await response.json();
    } catch {
      throw new HomeFeedApiError(
        'invalid_response',
        'The server returned an unreadable response.',
        response.status,
      );
    }

    if (!isValidArticlesResponse(data)) {
      throw new HomeFeedApiError(
        'invalid_response',
        'The server returned an unexpected response format.',
        response.status,
      );
    }

    return data;
  } finally {
    // The timeout covers the entire request including body parsing.
    clearTimeout(timeoutId);
  }
}
