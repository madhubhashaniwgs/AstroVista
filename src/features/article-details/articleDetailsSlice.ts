import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import { fetchArticleById } from './api/articleDetailsApi';
import type { Article } from '../home-feed/types';

export type ArticleDetailsStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

export interface ArticleDetailsState {
  /** The article currently displayed, or null while loading/failed. */
  article: Article | null;
  status: ArticleDetailsStatus;
  error: string | null;
  /**
   * ID of the article the current status/article belongs to — the last
   * *requested* ID. Used to discard out-of-order responses so a slower
   * earlier request can never overwrite a newer one, and to clear stale
   * article data when navigating to a different article.
   */
  articleId: number | null;
}

const initialState: ArticleDetailsState = {
  article: null,
  status: 'idle',
  error: null,
  articleId: null,
};

function toErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

/**
 * Fetches a single article by ID. A `condition` guard prevents a duplicate
 * in-flight request for the same ID; requests for a different ID are allowed
 * so navigating between articles works. Out-of-order responses are ignored
 * in the reducers via the articleId check, and `pending` clears the
 * previous article so stale data is never displayed.
 */
export const fetchArticleDetails = createAsyncThunk<
  Article,
  number,
  {
    rejectValue: string;
    state: { articleDetails: ArticleDetailsState };
  }
>(
  'articleDetails/fetch',
  async (id, { rejectWithValue }) => {
    try {
      return await fetchArticleById(id);
    } catch (error) {
      return rejectWithValue(
        toErrorMessage(error, 'Failed to load article.'),
      );
    }
  },
  {
    condition: (id, { getState }) => {
      const { status, articleId } = getState().articleDetails;
      // Block only a duplicate in-flight request for the same article.
      return !(status === 'loading' && articleId === id);
    },
  },
);

const articleDetailsSlice = createSlice({
  name: 'articleDetails',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchArticleDetails.pending, (state, action) => {
        state.status = 'loading';
        state.error = null;
        state.articleId = action.meta.arg;
        // Clear any previously displayed article so navigating to a
        // different ID never shows stale content.
        state.article = null;
      })
      .addCase(fetchArticleDetails.fulfilled, (state, action) => {
        // Ignore responses for an ID that is no longer the requested one
        // (a newer request started while this one was in flight).
        if (action.meta.arg !== state.articleId) {
          return;
        }
        state.status = 'succeeded';
        state.article = action.payload;
        state.error = null;
      })
      .addCase(fetchArticleDetails.rejected, (state, action) => {
        if (action.meta.arg !== state.articleId) {
          return;
        }
        state.status = 'failed';
        state.error = action.payload ?? 'Failed to load article.';
      });
  },
});

export default articleDetailsSlice.reducer;
