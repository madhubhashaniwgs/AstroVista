import * as Keychain from 'react-native-keychain';

import {
  clearTokens,
  getTokens,
  saveTokens,
  TokenStorageError,
} from './tokenStorage';
import type { AuthTokens } from '../types';

jest.mock('react-native-keychain', () => ({
  ACCESSIBLE: {
    AFTER_FIRST_UNLOCK: 'AccessibleAfterFirstUnlock',
  },
  setGenericPassword: jest.fn(),
  getGenericPassword: jest.fn(),
  resetGenericPassword: jest.fn(),
}));

const mockedKeychain = Keychain as jest.Mocked<typeof Keychain>;

const TOKENS: AuthTokens = {
  accessToken: 'test-access-token',
  refreshToken: 'test-refresh-token',
};

const SERVICE = 'com.astrovista.auth';

beforeEach(() => {
  jest.clearAllMocks();
});

describe('saveTokens', () => {
  it('stores both tokens as a JSON payload under the auth service', async () => {
    mockedKeychain.setGenericPassword.mockResolvedValue({
      service: SERVICE,
      storage: 'test',
    } as never);

    await saveTokens(TOKENS);

    expect(mockedKeychain.setGenericPassword).toHaveBeenCalledWith(
      'auth_tokens',
      JSON.stringify(TOKENS),
      expect.objectContaining({
        service: SERVICE,
        accessible: 'AccessibleAfterFirstUnlock',
      }),
    );
  });

  it('rejects empty or whitespace-only token values', async () => {
    await expect(
      saveTokens({ accessToken: '', refreshToken: 'valid' }),
    ).rejects.toBeInstanceOf(TokenStorageError);
    await expect(
      saveTokens({ accessToken: '   ', refreshToken: 'valid' }),
    ).rejects.toBeInstanceOf(TokenStorageError);
    await expect(
      saveTokens({ accessToken: 'valid', refreshToken: '' }),
    ).rejects.toBeInstanceOf(TokenStorageError);
    await expect(
      saveTokens({ accessToken: 'valid', refreshToken: '\n\t ' }),
    ).rejects.toBeInstanceOf(TokenStorageError);

    expect(mockedKeychain.setGenericPassword).not.toHaveBeenCalled();
  });

  it('throws TokenStorageError when Keychain returns false', async () => {
    mockedKeychain.setGenericPassword.mockResolvedValue(false);

    await expect(saveTokens(TOKENS)).rejects.toBeInstanceOf(
      TokenStorageError,
    );
  });

  it('wraps native rejections in TokenStorageError', async () => {
    mockedKeychain.setGenericPassword.mockRejectedValue(new Error('keystore'));

    await expect(saveTokens(TOKENS)).rejects.toBeInstanceOf(
      TokenStorageError,
    );
  });
});

describe('getTokens', () => {
  it('returns null when no credentials exist', async () => {
    mockedKeychain.getGenericPassword.mockResolvedValue(false);

    await expect(getTokens()).resolves.toBeNull();
    expect(mockedKeychain.getGenericPassword).toHaveBeenCalledWith({
      service: SERVICE,
    });
  });

  it('returns the stored token pair', async () => {
    mockedKeychain.getGenericPassword.mockResolvedValue({
      service: SERVICE,
      username: 'auth_tokens',
      password: JSON.stringify(TOKENS),
      storage: 'test',
    } as never);

    await expect(getTokens()).resolves.toEqual(TOKENS);
  });

  it('clears corrupt entries and returns null', async () => {
    mockedKeychain.getGenericPassword.mockResolvedValue({
      service: SERVICE,
      username: 'auth_tokens',
      password: 'not-json',
      storage: 'test',
    } as never);
    mockedKeychain.resetGenericPassword.mockResolvedValue(true);

    await expect(getTokens()).resolves.toBeNull();
    expect(mockedKeychain.resetGenericPassword).toHaveBeenCalledWith({
      service: SERVICE,
    });
  });

  it('returns null for well-formed JSON with missing token fields', async () => {
    mockedKeychain.getGenericPassword.mockResolvedValue({
      service: SERVICE,
      username: 'auth_tokens',
      password: JSON.stringify({ accessToken: 'only-one' }),
      storage: 'test',
    } as never);
    mockedKeychain.resetGenericPassword.mockResolvedValue(true);

    await expect(getTokens()).resolves.toBeNull();
  });

  it('clears entries containing empty token values and returns null', async () => {
    mockedKeychain.getGenericPassword.mockResolvedValue({
      service: SERVICE,
      username: 'auth_tokens',
      password: JSON.stringify({
        accessToken: 'valid',
        refreshToken: '   ',
      }),
      storage: 'test',
    } as never);
    mockedKeychain.resetGenericPassword.mockResolvedValue(true);

    await expect(getTokens()).resolves.toBeNull();
    expect(mockedKeychain.resetGenericPassword).toHaveBeenCalledWith({
      service: SERVICE,
    });
  });

  it('wraps native rejections in TokenStorageError', async () => {
    mockedKeychain.getGenericPassword.mockRejectedValue(new Error('locked'));

    await expect(getTokens()).rejects.toBeInstanceOf(TokenStorageError);
  });
});

describe('clearTokens', () => {
  it('resets the generic password for the auth service', async () => {
    mockedKeychain.resetGenericPassword.mockResolvedValue(true);

    await clearTokens();

    expect(mockedKeychain.resetGenericPassword).toHaveBeenCalledWith({
      service: SERVICE,
    });
  });

  it('wraps native rejections in TokenStorageError', async () => {
    mockedKeychain.resetGenericPassword.mockRejectedValue(new Error('fail'));

    await expect(clearTokens()).rejects.toBeInstanceOf(TokenStorageError);
  });
});
