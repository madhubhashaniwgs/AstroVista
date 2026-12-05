import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import { login } from './api/authApi';
import { saveTokens } from './storage/tokenStorage';
import type { AuthenticatedUser, LoginRequest } from './types';

export type AuthStatus = 'unauthenticated' | 'loading' | 'authenticated';

export interface AuthState {
  status: AuthStatus;
  user: AuthenticatedUser | null;
  error: string | null;
}

const initialState: AuthState = {
  status: 'unauthenticated',
  user: null,
  error: null,
};

/**
 * Authenticates against the DummyJSON API, persists the returned tokens in
 * the platform keystore via tokenStorage, and exposes the user profile to
 * Redux state. Rejects with a display-safe message string.
 */
export const loginUser = createAsyncThunk<
  AuthenticatedUser,
  LoginRequest,
  { rejectValue: string; state: { auth: AuthState } }
>('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const response = await login(credentials);

    await saveTokens({
      accessToken: response.accessToken,
      refreshToken: response.refreshToken,
    });

    return {
      id: response.id,
      username: response.username,
      email: response.email,
      firstName: response.firstName,
      lastName: response.lastName,
      image: response.image,
    };
  } catch (error) {
    if (error instanceof Error) {
      return rejectWithValue(error.message);
    }
    return rejectWithValue('Login failed. Please try again.');
  }
}, {
  // Prevent concurrent logins: a second dispatch while a request is
  // in-flight is aborted before the payload creator runs, so it cannot
  // overwrite the pending or final auth state.
  condition: (_, { getState }) => getState().auth.status !== 'loading',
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
        state.error =
          action.payload ?? 'Login failed. Please try again.';
      });
  },
});

export const { clearAuthError } = authSlice.actions;
export default authSlice.reducer;
