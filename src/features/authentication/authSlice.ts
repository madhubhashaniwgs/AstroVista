import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import { AuthApiError, getCurrentUser, login } from './api/authApi';
import {
  clearTokens,
  getTokens,
  saveTokens,
} from './storage/tokenStorage';
import type {
  AuthenticatedUser,
  LoginRequest,
} from './types';

export type AuthStatus =
  | 'restoring'
  | 'unauthenticated'
  | 'loading'
  | 'authenticated';

export interface AuthState {
  status: AuthStatus;
  user: AuthenticatedUser | null;
  error: string | null;
}

const initialState: AuthState = {
  status: 'restoring',
  user: null,
  error: null,
};

function toAuthenticatedUser(response: {
  id: number;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  image?: string;
}): AuthenticatedUser {
  return {
    id: response.id,
    username: response.username,
    email: response.email,
    firstName: response.firstName,
    lastName: response.lastName,
    image: response.image,
  };
}

function isInvalidTokenError(error: unknown): boolean {
  return (
    error instanceof AuthApiError &&
    (error.code === 'invalid_credentials' ||
      error.status === 401 ||
      error.status === 403)
  );
}

/**
 * Authenticates against the DummyJSON API, persists the returned tokens in
 * the platform keystore via tokenStorage, and exposes the user profile to
 * Redux state. Rejects with a display-safe message string.
 */
export const loginUser = createAsyncThunk<
  AuthenticatedUser,
  LoginRequest,
  { rejectValue: string; state: { auth: AuthState } }
>(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    try {
      const response = await login(credentials);

      await saveTokens({
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
      });

      return toAuthenticatedUser(response);
    } catch (error) {
      if (error instanceof Error) {
        return rejectWithValue(error.message);
      }
      return rejectWithValue('Login failed. Please try again.');
    }
  },
  {
    // Prevent concurrent logins: a second dispatch while a request is
    // in-flight is aborted before the payload creator runs, so it cannot
    // overwrite the pending or final auth state.
    condition: (_, { getState }) => getState().auth.status !== 'loading',
  },
);

/**
 * Restores a persisted session on app start. Reads tokens from the
 * platform keystore and validates the access token against GET /auth/me.
 * Resolves to the user profile when the session is valid, or null when
 * tokens are missing, invalid/expired (which are cleared), or the check
 * cannot complete (e.g. offline — tokens are kept for the next launch).
 */
export const restoreSession = createAsyncThunk<
  AuthenticatedUser | null,
  void,
  { rejectValue: string; state: { auth: AuthState } }
>('auth/restoreSession', async (_, { rejectWithValue }) => {
  try {
    const tokens = await getTokens();
    if (!tokens) {
      return null;
    }

    try {
      const user = await getCurrentUser(tokens.accessToken);
      return toAuthenticatedUser(user);
    } catch (error) {
      if (isInvalidTokenError(error)) {
        // Token rejected by the server — remove it so the next launch
        // does not repeat the failed check. If secure deletion fails the
        // thunk rejects so the failure is observable; the stale token may
        // still be valid and is left untouched.
        try {
          await clearTokens();
        } catch {
          return rejectWithValue(
            'Your session has expired and the stored credentials could not be removed.',
          );
        }
      }
      // Network/parse/unexpected failures keep stored tokens but still
      // resolve unauthenticated for this session.
      return null;
    }
  } catch {
    return rejectWithValue('Session check failed.');
  }
});

/**
 * Ends the local session: removes stored tokens and resets auth state.
 * If secure token deletion fails the thunk rejects with a display-safe
 * message so a logout UI can warn the user — but the rejected reducer
 * still clears the user and marks the session unauthenticated, so the
 * app never remains logged in after logout.
 */
export const logoutUser = createAsyncThunk<
  void,
  void,
  { rejectValue: string; state: { auth: AuthState } }
>('auth/logout', async (_, { rejectWithValue }) => {
  try {
    await clearTokens();
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'Failed to securely remove stored credentials.';
    return rejectWithValue(message);
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearAuthError: state => {
      state.error = null;
    },
  },
  extraReducers: builder => {
    builder
      .addCase(loginUser.pending, state => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.status = 'authenticated';
        state.user = action.payload;
        state.error = null;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.status = 'unauthenticated';
        state.error = action.payload ?? 'Login failed. Please try again.';
      })
      .addCase(restoreSession.pending, state => {
        state.status = 'restoring';
        state.error = null;
      })
      .addCase(restoreSession.fulfilled, (state, action) => {
        if (action.payload) {
          state.status = 'authenticated';
          state.user = action.payload;
        } else {
          state.status = 'unauthenticated';
          state.user = null;
        }
        state.error = null;
      })
      .addCase(restoreSession.rejected, (state, action) => {
        state.status = 'unauthenticated';
        state.user = null;
        // Preserve the failure reason (e.g. stored credentials could not
        // be removed) so the UI can surface it.
        state.error = action.payload ?? null;
      })
      .addCase(logoutUser.fulfilled, state => {
        state.status = 'unauthenticated';
        state.user = null;
        state.error = null;
      })
      .addCase(logoutUser.rejected, (state, action) => {
        // Even if secure token deletion fails, never leave the app
        // showing an authenticated user after logout. The rejection
        // payload preserves the storage failure for the UI.
        state.status = 'unauthenticated';
        state.user = null;
        state.error = action.payload ?? 'Logout failed.';
      });
  },
});

export const { clearAuthError } = authSlice.actions;
export default authSlice.reducer;
