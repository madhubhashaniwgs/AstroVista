import type {
  ApiErrorResponse,
  AuthApiErrorCode,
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

async function postJson<TResponse>(
  path: string,
  body: unknown,
  options?: { invalidCredentialsOnAuthError?: boolean },
): Promise<TResponse> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${DUMMYJSON_BASE_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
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

    // DummyJSON returns 400/401 with "Invalid credentials" for bad logins.
    // Only the login endpoint may produce invalid_credentials; other
    // endpoints (e.g. registration) surface these as generic http_error.
    if (
      options?.invalidCredentialsOnAuthError &&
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
