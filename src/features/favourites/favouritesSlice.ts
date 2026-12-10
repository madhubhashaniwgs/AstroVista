import {
  createAsyncThunk,
  createSlice,
  isAnyOf,
} from '@reduxjs/toolkit';

import {
  clearFavourites,
  getFavouriteArticles,
  removeFavouriteArticle,
  saveFavouriteArticle,
} from './storage/favouriteStorage';
import type { Article } from '../home-feed/types';

export type FavouritesStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

export interface FavouritesState {
  articles: Article[];
  status: FavouritesStatus;
  error: string | null;
  /** True once persisted favourites have been loaded from storage. */
  initialized: boolean;
  /**
   * Number of add/remove/clear mutations currently in flight. Mutations
   * are serialized (condition guard) because each one performs a
   * read-modify-write on AsyncStorage — concurrent mutations could
   * otherwise lose writes.
   */
  pendingMutations: number;
}

const initialState: FavouritesState = {
  articles: [],
  status: 'idle',
  error: null,
  initialized: false,
  pendingMutations: 0,
};

function toErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

type FavouritesThunkState = { favourites: FavouritesState };

/**
 * Loads persisted favourites on app start. Runs at most once: skipped when
 * already initialized, already loading, or while a mutation is in flight
 * (a mutation's storage write must not be overwritten by a stale load).
 */
export const loadFavourites = createAsyncThunk<
  Article[],
  void,
  { rejectValue: string; state: FavouritesThunkState }
>(
  'favourites/load',
  async (_, { rejectWithValue }) => {
    try {
      return await getFavouriteArticles();
    } catch (error) {
      return rejectWithValue(
        toErrorMessage(error, 'Failed to load favourites.'),
      );
    }
  },
  {
    condition: (_, { getState }) => {
      const { status, initialized, pendingMutations } =
        getState().favourites;
      return (
        !initialized && status !== 'loading' && pendingMutations === 0
      );
    },
  },
);

/**
 * Saves an article as a favourite. Redux state updates only after the
 * storage write succeeds; a storage failure leaves existing favourites
 * untouched and records the error.
 */
export const addFavourite = createAsyncThunk<
  Article,
  Article,
  { rejectValue: string; state: FavouritesThunkState }
>(
  'favourites/add',
  async (article, { rejectWithValue }) => {
    try {
      await saveFavouriteArticle(article);
      return article;
    } catch (error) {
      return rejectWithValue(
        toErrorMessage(error, 'Failed to save favourite.'),
      );
    }
  },
  {
    condition: (_, { getState }) => {
      const { status, pendingMutations } = getState().favourites;
      return status !== 'loading' && pendingMutations === 0;
    },
  },
);

/** Removes a favourite by article ID after the storage delete succeeds. */
export const removeFavourite = createAsyncThunk<
  number,
  number,
  { rejectValue: string; state: FavouritesThunkState }
>(
  'favourites/remove',
  async (id, { rejectWithValue }) => {
    try {
      await removeFavouriteArticle(id);
      return id;
    } catch (error) {
      return rejectWithValue(
        toErrorMessage(error, 'Failed to remove favourite.'),
      );
    }
  },
  {
    condition: (_, { getState }) => {
      const { status, pendingMutations } = getState().favourites;
      return status !== 'loading' && pendingMutations === 0;
    },
  },
);

/** Clears all favourites after the storage clear succeeds. */
export const clearAllFavourites = createAsyncThunk<
  void,
  void,
  { rejectValue: string; state: FavouritesThunkState }
>(
  'favourites/clear',
  async (_, { rejectWithValue }) => {
    try {
      await clearFavourites();
    } catch (error) {
      return rejectWithValue(
        toErrorMessage(error, 'Failed to clear favourites.'),
      );
    }
  },
  {
    condition: (_, { getState }) => {
      const { status, pendingMutations } = getState().favourites;
      return status !== 'loading' && pendingMutations === 0;
    },
  },
);

const favouritesSlice = createSlice({
  name: 'favourites',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      // Load persisted favourites
      .addCase(loadFavourites.pending, state => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(loadFavourites.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.articles = action.payload;
        state.initialized = true;
        state.error = null;
      })
      .addCase(loadFavourites.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? 'Failed to load favourites.';
      })
      // Add favourite
      .addCase(addFavourite.pending, state => {
        state.pendingMutations += 1;
      })
      .addCase(addFavourite.fulfilled, (state, action) => {
        const index = state.articles.findIndex(
          article => article.id === action.payload.id,
        );
        if (index === -1) {
          state.articles.push(action.payload);
        } else {
          // Storage replaces same-id entries; mirror that so Redux never
          // keeps stale article data after a re-add.
          state.articles[index] = action.payload;
        }
        state.error = null;
      })
      .addCase(addFavourite.rejected, (state, action) => {
        state.error = action.payload ?? 'Failed to save favourite.';
      })
      // Remove favourite
      .addCase(removeFavourite.pending, state => {
        state.pendingMutations += 1;
      })
      .addCase(removeFavourite.fulfilled, (state, action) => {
        state.articles = state.articles.filter(
          article => article.id !== action.payload,
        );
        state.error = null;
      })
      .addCase(removeFavourite.rejected, (state, action) => {
        state.error = action.payload ?? 'Failed to remove favourite.';
      })
      // Clear all favourites
      .addCase(clearAllFavourites.pending, state => {
        state.pendingMutations += 1;
      })
      .addCase(clearAllFavourites.fulfilled, state => {
        state.articles = [];
        state.error = null;
      })
      .addCase(clearAllFavourites.rejected, (state, action) => {
        state.error = action.payload ?? 'Failed to clear favourites.';
      })
      // Mutation bookkeeping — settled runs for both outcomes.
      .addMatcher(
        isAnyOf(
          addFavourite.fulfilled,
          addFavourite.rejected,
          removeFavourite.fulfilled,
          removeFavourite.rejected,
          clearAllFavourites.fulfilled,
          clearAllFavourites.rejected,
        ),
        state => {
          state.pendingMutations = Math.max(0, state.pendingMutations - 1);
        },
      );
  },
});

export default favouritesSlice.reducer;

interface FavouritesSliceState {
  favourites: FavouritesState;
}

export const selectFavouriteArticles = (state: FavouritesSliceState) =>
  state.favourites.articles;

export const selectIsFavourite =
  (id: number) => (state: FavouritesSliceState) =>
    state.favourites.articles.some(article => article.id === id);

export const selectFavouriteCount = (state: FavouritesSliceState) =>
  state.favourites.articles.length;

export const selectFavouritesStatus = (state: FavouritesSliceState) =>
  state.favourites.status;

export const selectFavouritesError = (state: FavouritesSliceState) =>
  state.favourites.error;

export const selectFavouritesInitialized = (
  state: FavouritesSliceState,
) => state.favourites.initialized;
