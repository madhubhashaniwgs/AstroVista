import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import { fetchLatestArticles } from './api/homeFeedApi';
import type { Article } from './types';

export type HomeFeedStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

export interface HomeFeedState {
  status: HomeFeedStatus;
  articles: Article[];
  error: string | null;
}

const initialState: HomeFeedState = {
  status: 'idle',
  articles: [],
  error: null,
};

/**
 * Loads the first page of latest articles. A `condition` guard prevents
 * duplicate in-flight or already-completed initial loads; dispatching
 * again after a failure is allowed so Retry works.
 */
export const fetchHomeFeed = createAsyncThunk<
  Article[],
  void,
  { rejectValue: string; state: { homeFeed: HomeFeedState } }
>(
  'homeFeed/fetchLatest',
  async (_, { rejectWithValue }) => {
    try {
      const response = await fetchLatestArticles();
      return response.results;
    } catch (error) {
      if (error instanceof Error) {
        return rejectWithValue(error.message);
      }
      return rejectWithValue('Failed to load articles.');
    }
  },
  {
    condition: (_, { getState }) => {
      const { status } = getState().homeFeed;
      return status !== 'loading' && status !== 'succeeded';
    },
  },
);

const homeFeedSlice = createSlice({
  name: 'homeFeed',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchHomeFeed.pending, state => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchHomeFeed.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.articles = action.payload;
        state.error = null;
      })
      .addCase(fetchHomeFeed.rejected, (state, action) => {
        state.status = 'failed';
        // Keep existing articles so a failed refresh does not blank
        // content the user is already viewing.
        state.error = action.payload ?? 'Failed to load articles.';
      });
  },
});

export default homeFeedSlice.reducer;
