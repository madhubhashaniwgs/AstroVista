import { configureStore } from '@reduxjs/toolkit';

import authReducer, {
  clearAuthError,
  loginUser,
  type AuthState,
} from './authSlice';
import { login } from './api/authApi';
import { saveTokens } from './storage/tokenStorage';
import type { LoginResponse } from './types';

jest.mock('./api/authApi', () => ({
  login: jest.fn(),
}));

jest.mock('./storage/tokenStorage', () => ({
  saveTokens: jest.fn(),
}));

const mockedLogin = login as jest.MockedFunction<typeof login>;
const mockedSaveTokens = saveTokens as jest.MockedFunction<
  typeof saveTokens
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
