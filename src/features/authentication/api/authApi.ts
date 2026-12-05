import type {
  ApiErrorResponse,
  AuthApiErrorCode,
  AuthenticatedUser,
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  RegisterResponse,
} from '../types';

const DUMMYJSON_BASE_URL = 'https://dummyjson.com';
const REQUEST_TIMEOUT_MS = 15_000;

/**
 * Typed error thrown by the auth API layer. `code` lets callers (e.g. a
 * future Redux slice or UI) distinguish invalid credentials from network
 * or server failures without parsing message strings.
 */
export class AuthApiError extends Error {
  readonly code: AuthApiErrorCode;
  readonly status?: number;

  constructor(code: AuthApiErrorCode, message: string, status?: number) {
    super(message);
    this.name = 'AuthApiError';
    this.code = code;
    this.status = status;
  }
}

interface ApiRequestOptions {
  method: 'GET' | 'POST';
  body?: unknown;
  accessToken?: string;
  invalidCredentialsOnAuthError?: boolean;
}

async function requestJson<TResponse>(
  path: string,
  options: ApiRequestOptions,
): Promise<TResponse> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.accessToken) {
    headers.Authorization = `Bearer ${options.accessToken}`;
  }

  let response: Response;
  try {
    response = await fetch(`${DUMMYJSON_BASE_URL}${path}`, {
      method: options.method,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new AuthApiError(
        'network_error',
        'The request timed out. Check your connection and try again.',
      );
    }
    throw new AuthApiError(
      'network_error',
      'Network request failed. Check your connection and try again.',
    );
  } finally {
    clearTimeout(timeoutId);
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new AuthApiError(
      'invalid_response',
      'The server returned an unreadable response.',
      response.status,
    );
  }

  if (!response.ok) {
    const apiError = data as ApiErrorResponse;
    const serverMessage = apiError.message ?? apiError.error;

    // DummyJSON returns 400/401 with "Invalid credentials" for bad logins
    // and 401 "Invalid/Expired Token!" for bad bearer tokens. Only opted-in
    // endpoints may produce invalid_credentials; others surface these as
    // generic http_error.
    if (
      options.invalidCredentialsOnAuthError &&
      (response.status === 401 || response.status === 400)
    ) {
      throw new AuthApiError(
        'invalid_credentials',
        serverMessage ?? 'Invalid username or password.',
        response.status,
      );
    }

    throw new AuthApiError(
      'http_error',
      serverMessage ?? `Request failed with status ${response.status}.`,
      response.status,
    );
  }

  return data as TResponse;
}

async function postJson<TResponse>(
  path: string,
  body: unknown,
  options?: { invalidCredentialsOnAuthError?: boolean },
): Promise<TResponse> {
  return requestJson<TResponse>(path, {
    method: 'POST',
    body,
    invalidCredentialsOnAuthError: options?.invalidCredentialsOnAuthError,
  });
}

/**
 * Authenticates against DummyJSON's demo login endpoint.
 * On success returns the demo user profile plus access/refresh tokens.
 * Throws AuthApiError on invalid credentials, HTTP errors, network
 * failures, timeouts, or malformed responses.
 */
export async function login(
  credentials: LoginRequest,
): Promise<LoginResponse> {
  return postJson<LoginResponse>('/auth/login', credentials, {
    invalidCredentialsOnAuthError: true,
  });
}

/**
 * Fetches the profile for a bearer token via GET /auth/me.
 * Throws AuthApiError with code 'invalid_credentials' on 400/401
 * (invalid or expired token), 'http_error' on other HTTP failures,
 * 'network_error' on connectivity issues, and 'invalid_response' on
 * unparseable bodies.
 */
export async function getCurrentUser(
  accessToken: string,
): Promise<AuthenticatedUser> {
  return requestJson<AuthenticatedUser>('/auth/me', {
    method: 'GET',
    accessToken,
    invalidCredentialsOnAuthError: true,
  });
}

/**
 * Simulates registration via DummyJSON's /users/add endpoint.
 *
 * LIMITATION: this is a mock — DummyJSON does not persist the account and
 * the returned user is not guaranteed to be usable with /auth/login.
 * Treat the result as "registration accepted by the mock", not a real
 * account creation. Throws AuthApiError on failure.
 */
export async function register(
  details: RegisterRequest,
): Promise<RegisterResponse> {
  return postJson<RegisterResponse>('/users/add', details);
}
