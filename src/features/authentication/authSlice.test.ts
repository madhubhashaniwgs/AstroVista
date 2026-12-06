import { configureStore } from '@reduxjs/toolkit';

import authReducer, {
  clearAuthError,
  loginUser,
  logoutUser,
  restoreSession,
  type AuthState,
} from './authSlice';
import {
  AuthApiError,
  getCurrentUser,
  login,
} from './api/authApi';
import {
  clearTokens,
  getTokens,
  saveTokens,
} from './storage/tokenStorage';
import type { AuthTokens, LoginResponse } from './types';

jest.mock('./api/authApi', () => ({
  ...jest.requireActual('./api/authApi'),
  login: jest.fn(),
  getCurrentUser: jest.fn(),
}));

jest.mock('./storage/tokenStorage', () => ({
  saveTokens: jest.fn(),
  getTokens: jest.fn(),
  clearTokens: jest.fn(),
}));

const mockedLogin = login as jest.MockedFunction<typeof login>;
const mockedGetCurrentUser = getCurrentUser as jest.MockedFunction<
  typeof getCurrentUser
>;
const mockedSaveTokens = saveTokens as jest.MockedFunction<
  typeof saveTokens
>;
const mockedGetTokens = getTokens as jest.MockedFunction<typeof getTokens>;
const mockedClearTokens = clearTokens as jest.MockedFunction<
  typeof clearTokens
>;

const LOGIN_RESPONSE: LoginResponse = {
  id: 1,
  username: 'emilys',
  email: 'emily.johnson@x.dummyjson.com',
  firstName: 'Emily',
  lastName: 'Johnson',
  image: 'https://dummyjson.com/icon/emilys/128',
  accessToken: 'test-access-token',
  refreshToken: 'test-refresh-token',
};

function makeStore() {
  return configureStore({ reducer: { auth: authReducer } });
}

function authState(store: ReturnType<typeof makeStore>): AuthState {
  return store.getState().auth;
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('loginUser thunk', () => {
  it('saves tokens and stores the user on success', async () => {
    mockedLogin.mockResolvedValue(LOGIN_RESPONSE);
    mockedSaveTokens.mockResolvedValue(undefined);
    const store = makeStore();

    await store.dispatch(
      loginUser({ username: 'emilys', password: 'emilyspass' }),
    );

    expect(mockedLogin).toHaveBeenCalledWith({
      username: 'emilys',
      password: 'emilyspass',
    });
    expect(mockedSaveTokens).toHaveBeenCalledWith({
      accessToken: 'test-access-token',
      refreshToken: 'test-refresh-token',
    });

    const state = authState(store);
    expect(state.status).toBe('authenticated');
    expect(state.user).toEqual({
      id: 1,
      username: 'emilys',
      email: 'emily.johnson@x.dummyjson.com',
      firstName: 'Emily',
      lastName: 'Johnson',
      image: 'https://dummyjson.com/icon/emilys/128',
    });
    expect(state.error).toBeNull();
  });

  it('sets loading status while pending', async () => {
    let resolveLogin: (value: LoginResponse) => void = () => {};
    mockedLogin.mockImplementation(
      () =>
        new Promise<LoginResponse>(resolve => {
          resolveLogin = resolve;
        }),
    );
    mockedSaveTokens.mockResolvedValue(undefined);
    const store = makeStore();

    const promise = store.dispatch(
      loginUser({ username: 'emilys', password: 'emilyspass' }),
    );

    expect(authState(store).status).toBe('loading');

    resolveLogin(LOGIN_RESPONSE);
    await promise;
    expect(authState(store).status).toBe('authenticated');
  });

  it('ignores a second dispatch while a login is already pending', async () => {
    let resolveLogin: (value: LoginResponse) => void = () => {};
    mockedLogin.mockImplementation(
      () =>
        new Promise<LoginResponse>(resolve => {
          resolveLogin = resolve;
        }),
    );
    mockedSaveTokens.mockResolvedValue(undefined);
    const store = makeStore();

    const first = store.dispatch(
      loginUser({ username: 'emilys', password: 'emilyspass' }),
    );
    const second = store.dispatch(
      loginUser({ username: 'emilys', password: 'emilyspass' }),
    );

    expect(authState(store).status).toBe('loading');
    expect(mockedLogin).toHaveBeenCalledTimes(1);

    resolveLogin(LOGIN_RESPONSE);
    await Promise.all([first, second]);

    expect(mockedLogin).toHaveBeenCalledTimes(1);
    const state = authState(store);
    expect(state.status).toBe('authenticated');
    expect(state.user?.username).toBe('emilys');
    expect(state.error).toBeNull();
  });

  it('stores the API error message on invalid credentials', async () => {
    mockedLogin.mockRejectedValue(
      new Error('Invalid username or password.'),
    );
    const store = makeStore();

    await store.dispatch(
      loginUser({ username: 'bad', password: 'bad' }),
    );

    const state = authState(store);
    expect(state.status).toBe('unauthenticated');
    expect(state.user).toBeNull();
    expect(state.error).toBe('Invalid username or password.');
    expect(mockedSaveTokens).not.toHaveBeenCalled();
  });

  it('fails without storing tokens when token persistence fails', async () => {
    mockedLogin.mockResolvedValue(LOGIN_RESPONSE);
    mockedSaveTokens.mockRejectedValue(new Error('keystore unavailable'));
    const store = makeStore();

    await store.dispatch(
      loginUser({ username: 'emilys', password: 'emilyspass' }),
    );

    const state = authState(store);
    expect(state.status).toBe('unauthenticated');
    expect(state.user).toBeNull();
    expect(state.error).toBe('keystore unavailable');
  });
});

const STORED_TOKENS: AuthTokens = {
  accessToken: 'stored-access-token',
  refreshToken: 'stored-refresh-token',
};

const ME_RESPONSE = {
  id: 1,
  username: 'emilys',
  email: 'emily.johnson@x.dummyjson.com',
  firstName: 'Emily',
  lastName: 'Johnson',
  image: 'https://dummyjson.com/icon/emilys/128',
};

describe('restoreSession thunk', () => {
  it('restores the user when stored tokens are valid', async () => {
    mockedGetTokens.mockResolvedValue(STORED_TOKENS);
    mockedGetCurrentUser.mockResolvedValue(ME_RESPONSE);
    const store = makeStore();

    await store.dispatch(restoreSession());

    expect(mockedGetTokens).toHaveBeenCalled();
    expect(mockedGetCurrentUser).toHaveBeenCalledWith(
      'stored-access-token',
    );
    const state = authState(store);
    expect(state.status).toBe('authenticated');
    expect(state.user?.username).toBe('emilys');
    expect(state.error).toBeNull();
    expect(mockedClearTokens).not.toHaveBeenCalled();
  });

  it('resolves unauthenticated when no tokens are stored', async () => {
    mockedGetTokens.mockResolvedValue(null);
    const store = makeStore();

    await store.dispatch(restoreSession());

    const state = authState(store);
    expect(state.status).toBe('unauthenticated');
    expect(state.user).toBeNull();
    expect(mockedGetCurrentUser).not.toHaveBeenCalled();
  });

  it('clears invalid/expired tokens and resolves unauthenticated', async () => {
    mockedGetTokens.mockResolvedValue(STORED_TOKENS);
    mockedGetCurrentUser.mockRejectedValue(
      new AuthApiError('invalid_credentials', 'Invalid/Expired Token!', 401),
    );
    mockedClearTokens.mockResolvedValue(undefined);
    const store = makeStore();

    await store.dispatch(restoreSession());

    expect(mockedClearTokens).toHaveBeenCalled();
    const state = authState(store);
    expect(state.status).toBe('unauthenticated');
    expect(state.user).toBeNull();
  });

  it('rejects observably and stays unauthenticated when token clearing fails', async () => {
    mockedGetTokens.mockResolvedValue(STORED_TOKENS);
    mockedGetCurrentUser.mockRejectedValue(
      new AuthApiError('invalid_credentials', 'Invalid/Expired Token!', 401),
    );
    mockedClearTokens.mockRejectedValue(new Error('keystore locked'));
    const store = makeStore();

    const result = await store.dispatch(restoreSession());

    expect(result.type).toBe('auth/restoreSession/rejected');
    expect(mockedClearTokens).toHaveBeenCalled();
    const state = authState(store);
    expect(state.status).toBe('unauthenticated');
    expect(state.user).toBeNull();
    expect(state.error).toBe(
      'Your session has expired and the stored credentials could not be removed.',
    );
  });

  it('keeps stored tokens on network failure but stays unauthenticated', async () => {
    mockedGetTokens.mockResolvedValue(STORED_TOKENS);
    mockedGetCurrentUser.mockRejectedValue(
      new AuthApiError('network_error', 'Network request failed.'),
    );
    const store = makeStore();

    await store.dispatch(restoreSession());

    expect(mockedClearTokens).not.toHaveBeenCalled();
    expect(authState(store).status).toBe('unauthenticated');
  });

  it('enters restoring status while the check is pending', async () => {
    let resolveTokens: (value: AuthTokens | null) => void = () => {};
    mockedGetTokens.mockImplementation(
      () =>
        new Promise<AuthTokens | null>(resolve => {
          resolveTokens = resolve;
        }),
    );
    const store = makeStore();

    const promise = store.dispatch(restoreSession());

    expect(authState(store).status).toBe('restoring');

    resolveTokens(null);
    await promise;
    expect(authState(store).status).toBe('unauthenticated');
  });
});

describe('logoutUser thunk', () => {
  it('clears stored tokens and resets auth state', async () => {
    mockedClearTokens.mockResolvedValue(undefined);
    const store = makeStore();
    store.dispatch({
      type: 'auth/login/fulfilled',
      payload: {
        id: 1,
        username: 'emilys',
        email: 'e@x.com',
        firstName: 'Emily',
        lastName: 'Johnson',
      },
    });
    expect(authState(store).status).toBe('authenticated');

    await store.dispatch(logoutUser());

    expect(mockedClearTokens).toHaveBeenCalled();
    const state = authState(store);
    expect(state.status).toBe('unauthenticated');
    expect(state.user).toBeNull();
    expect(state.error).toBeNull();
  });

  it('rejects with a safe error and still resets auth state when deletion fails', async () => {
    mockedClearTokens.mockRejectedValue(
      new Error('Failed to clear authentication tokens.'),
    );
    const store = makeStore();
    store.dispatch({
      type: 'auth/login/fulfilled',
      payload: {
        id: 1,
        username: 'emilys',
        email: 'e@x.com',
        firstName: 'Emily',
        lastName: 'Johnson',
      },
    });

    const result = await store.dispatch(logoutUser());

    // The failure is observable to the caller via the rejected action.
    expect(result.type).toBe('auth/logout/rejected');
    expect(result.payload).toBe(
      'Failed to clear authentication tokens.',
    );

    // Redux still clears the session — the app is never left authenticated.
    const state = authState(store);
    expect(state.status).toBe('unauthenticated');
    expect(state.user).toBeNull();
    // The storage failure is preserved in state for a future logout UI.
    expect(state.error).toBe('Failed to clear authentication tokens.');
  });
});

describe('clearAuthError', () => {
  it('clears a stored error without changing status', () => {
    const store = makeStore();
    store.dispatch({
      type: 'auth/login/rejected',
      payload: 'some error',
    });

    expect(authState(store).error).toBe('some error');

    store.dispatch(clearAuthError());

    expect(authState(store).error).toBeNull();
    expect(authState(store).status).toBe('unauthenticated');
  });
});
