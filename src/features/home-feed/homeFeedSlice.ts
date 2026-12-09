import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import { fetchLatestArticles } from './api/homeFeedApi';
import type { Article, ArticlesResponse } from './types';

export type HomeFeedStatus = 'idle' | 'loading' | 'succeeded' | 'failed';
export type PaginationStatus = 'idle' | 'loading' | 'failed';

export interface HomeFeedState {
  status: HomeFeedStatus;
  articles: Article[];
  error: string | null;
  isRefreshing: boolean;
  hasMore: boolean;
  /**
   * API records consumed so far — the offset for the next page request.
   * Tracked independently of `articles.length` because `mergeArticles`
   * drops duplicate IDs, so the displayed count can be lower than the
   * number of records the API has already returned.
   */
  nextOffset: number;
  paginationStatus: PaginationStatus;
  paginationError: string | null;
}

interface FeedPage {
  results: Article[];
  hasMore: boolean;
}

const initialState: HomeFeedState = {
  status: 'idle',
  articles: [],
  error: null,
  isRefreshing: false,
  hasMore: false,
  nextOffset: 0,
  paginationStatus: 'idle',
  paginationError: null,
};

function toFeedPage(response: ArticlesResponse): FeedPage {
  return { results: response.results, hasMore: response.next !== null };
}

function toErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

/** Shared fulfilled-state update for the initial load and refresh. */
function applyFirstPage(
  state: HomeFeedState,
  page: FeedPage,
): void {
  state.status = 'succeeded';
  state.articles = page.results;
  state.hasMore = page.hasMore;
  // First page was requested at offset 0, so the next request starts
  // after the records it returned — not after deduplication.
  state.nextOffset = page.results.length;
  state.error = null;
  state.isRefreshing = false;
  state.paginationStatus = 'idle';
  state.paginationError = null;
}

/**
 * Loads the first page of latest articles (offset 0). A `condition` guard
 * prevents duplicate in-flight or already-completed initial loads;
 * dispatching again after a failure is allowed so Retry works.
 */
export const fetchHomeFeed = createAsyncThunk<
  FeedPage,
  void,
  { rejectValue: string; state: { homeFeed: HomeFeedState } }
>(
  'homeFeed/fetchLatest',
  async (_, { rejectWithValue }) => {
    try {
      return toFeedPage(await fetchLatestArticles());
    } catch (error) {
      return rejectWithValue(toErrorMessage(error, 'Failed to load articles.'));
    }
  },
  {
    condition: (_, { getState }) => {
      const { status, isRefreshing } = getState().homeFeed;
      return status !== 'loading' && status !== 'succeeded' && !isRefreshing;
    },
  },
);

/**
 * Pull-to-refresh: replaces the feed with a fresh first page. Blocked
 * while the initial load or a page fetch is in flight so the two cannot
 * corrupt each other's state.
 */
export const refreshHomeFeed = createAsyncThunk<
  FeedPage,
  void,
  { rejectValue: string; state: { homeFeed: HomeFeedState } }
>(
  'homeFeed/refresh',
  async (_, { rejectWithValue }) => {
    try {
      return toFeedPage(await fetchLatestArticles());
    } catch (error) {
      return rejectWithValue(toErrorMessage(error, 'Failed to refresh.'));
    }
  },
  {
    condition: (_, { getState }) => {
      const { status, isRefreshing, paginationStatus } =
        getState().homeFeed;
      return (
        status === 'succeeded' &&
        !isRefreshing &&
        paginationStatus !== 'loading'
      );
    },
  },
);

/**
 * Fetches the next page (offset = number of loaded articles) and appends
 * it, deduplicated by article ID. Skipped when the feed is exhausted,
 * a page is already loading, or a refresh is in progress.
 */
export const fetchNextPage = createAsyncThunk<
  FeedPage,
  void,
  { rejectValue: string; state: { homeFeed: HomeFeedState } }
>(
  'homeFeed/fetchNextPage',
  async (_, { getState, rejectWithValue }) => {
    try {
      const offset = getState().homeFeed.nextOffset;
      return toFeedPage(
        await fetchLatestArticles({ limit: 10, offset }),
      );
    } catch (error) {
      return rejectWithValue(
        toErrorMessage(error, 'Failed to load more articles.'),
      );
    }
  },
  {
    condition: (_, { getState }) => {
      const { status, hasMore, isRefreshing, paginationStatus } =
        getState().homeFeed;
      return (
        status === 'succeeded' &&
        hasMore &&
        !isRefreshing &&
        paginationStatus !== 'loading'
      );
    },
  },
);

function mergeArticles(
  existing: Article[],
  incoming: Article[],
): Article[] {
  const seen = new Set(existing.map(article => article.id));
  const merged = [...existing];
  for (const article of incoming) {
    if (!seen.has(article.id)) {
      seen.add(article.id);
      merged.push(article);
    }
  }
  return merged;
}

const homeFeedSlice = createSlice({
  name: 'homeFeed',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      // Initial load
      .addCase(fetchHomeFeed.pending, state => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchHomeFeed.fulfilled, (state, action) => {
        applyFirstPage(state, action.payload);
      })
      .addCase(fetchHomeFeed.rejected, (state, action) => {
        state.status = 'failed';
        // Keep existing articles so a failed request does not blank
        // content the user is already viewing.
        state.error = action.payload ?? 'Failed to load articles.';
      })
      // Pull-to-refresh
      .addCase(refreshHomeFeed.pending, state => {
        state.isRefreshing = true;
        state.error = null;
      })
      .addCase(refreshHomeFeed.fulfilled, (state, action) => {
        applyFirstPage(state, action.payload);
      })
      .addCase(refreshHomeFeed.rejected, (state, action) => {
        state.isRefreshing = false;
        // Articles are preserved; surface the failure via error state
        // without dropping the visible feed.
        state.error = action.payload ?? 'Failed to refresh.';
      })
      // Pagination
      .addCase(fetchNextPage.pending, state => {
        state.paginationStatus = 'loading';
        state.paginationError = null;
      })
      .addCase(fetchNextPage.fulfilled, (state, action) => {
        state.articles = mergeArticles(
          state.articles,
          action.payload.results,
        );
        // Advance by API records returned, not by newly-added articles,
        // so duplicates cannot cause the same page to be requested twice.
        state.nextOffset += action.payload.results.length;
        state.hasMore = action.payload.hasMore;
        state.paginationStatus = 'idle';
        state.paginationError = null;
        // A successful page load also clears any earlier refresh error
        // so the inline footer message does not go stale.
        state.error = null;
      })
      .addCase(fetchNextPage.rejected, (state, action) => {
        state.paginationStatus = 'failed';
        state.paginationError =
          action.payload ?? 'Failed to load more articles.';
      });
  },
});

export default homeFeedSlice.reducer;
