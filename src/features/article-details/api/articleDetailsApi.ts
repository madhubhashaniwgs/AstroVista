import type { Article } from '../../home-feed/types';
import { HomeFeedApiError, isValidArticle } from '../../home-feed/api/homeFeedApi';

const API_BASE_URL = 'https://api.spaceflightnewsapi.net/v4';
const REQUEST_TIMEOUT_MS = 15_000;

/**
 * Fetches a single article by ID from Spaceflight News API v4:
 * GET /v4/articles/{id}/
 *
 * Reuses the home-feed API error type and runtime article validation so
 * HTTP, network, timeout and malformed-response handling stays consistent
 * across features. The timeout stays active until the response body has
 * been fully read, and HTTP status is checked before parsing so error
 * bodies can't mask an HTTP failure as an invalid_response.
 * Throws HomeFeedApiError on HTTP errors, network failures, timeouts,
 * or malformed responses.
 */
export async function fetchArticleById(id: number): Promise<Article> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}/articles/${id}/`, {
        signal: controller.signal,
      });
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

    if (!isValidArticle(data)) {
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
