import * as Keychain from 'react-native-keychain';

import type { AuthTokens } from '../types';

/**
 * Secure token storage backed by the platform keystore:
 * iOS Keychain / Android Keystore (AES-GCM via EncryptedSharedPreferences).
 * Tokens are never written to AsyncStorage, MMKV, or plain files.
 */

const KEYCHAIN_SERVICE = 'com.astrovista.auth';
const KEYCHAIN_USERNAME = 'auth_tokens';

/** Error thrown when a Keychain operation fails. Never contains token data. */
export class TokenStorageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TokenStorageError';
  }
}

function serializeTokens(tokens: AuthTokens): string {
  return JSON.stringify({
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  });
}

function parseTokens(raw: string): AuthTokens | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      typeof (parsed as AuthTokens).accessToken === 'string' &&
      (parsed as AuthTokens).accessToken.trim().length > 0 &&
      typeof (parsed as AuthTokens).refreshToken === 'string' &&
      (parsed as AuthTokens).refreshToken.trim().length > 0
    ) {
      return parsed as AuthTokens;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Persists both tokens as a single Keychain generic-password entry.
 * The JSON payload is stored in the password field; the username field is
 * a fixed marker so the entry is identifiable without exposing secrets.
 */
export async function saveTokens(tokens: AuthTokens): Promise<void> {
  if (
    tokens.accessToken.trim().length === 0 ||
    tokens.refreshToken.trim().length === 0
  ) {
    throw new TokenStorageError(
      'Cannot save empty authentication tokens.',
    );
  }

  let result: false | Keychain.Result;
  try {
    result = await Keychain.setGenericPassword(
      KEYCHAIN_USERNAME,
      serializeTokens(tokens),
      {
        service: KEYCHAIN_SERVICE,
        // Tokens must remain readable for authenticated API calls while the
        // app is backgrounded; AFTER_FIRST_UNLOCK is the Keychain default
        // and the correct accessibility class for session tokens.
        accessible: Keychain.ACCESSIBLE.AFTER_FIRST_UNLOCK,
      },
    );
  } catch {
    throw new TokenStorageError('Failed to save authentication tokens.');
  }

  if (!result) {
    throw new TokenStorageError('Failed to save authentication tokens.');
  }
}

/**
 * Returns the stored token pair, or null when no credentials exist.
 * Corrupt or malformed entries are cleared and reported as absent.
 */
export async function getTokens(): Promise<AuthTokens | null> {
  let credentials: false | Keychain.UserCredentials;
  try {
    credentials = await Keychain.getGenericPassword({
      service: KEYCHAIN_SERVICE,
    });
  } catch {
    throw new TokenStorageError('Failed to read authentication tokens.');
  }

  if (!credentials) {
    return null;
  }

  const tokens = parseTokens(credentials.password);
  if (!tokens) {
    // Stored data is unreadable — remove it so callers see a clean state.
    await clearTokens();
    return null;
  }

  return tokens;
}

/** Removes the stored credential entry (e.g. on logout). */
export async function clearTokens(): Promise<void> {
  try {
    await Keychain.resetGenericPassword({ service: KEYCHAIN_SERVICE });
  } catch {
    throw new TokenStorageError('Failed to clear authentication tokens.');
  }
}
