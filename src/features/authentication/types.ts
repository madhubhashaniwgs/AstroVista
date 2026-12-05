/**
 * Authentication types for the DummyJSON-backed API layer.
 *
 * NOTE: DummyJSON is a public mock API. Its "login" returns a demo user
 * object plus a token, and "register" (/users/add) simulates creation —
 * it does NOT persist a real account you can later log in with.
 */

/** Credentials sent to POST /auth/login. */
export interface LoginRequest {
  username: string;
  password: string;
}

/** Profile fields shared by DummyJSON user payloads. */
export interface AuthenticatedUser {
  id: number;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  image?: string;
}

/** Successful response from POST /auth/login. */
export interface LoginResponse extends AuthenticatedUser {
  accessToken: string;
  refreshToken: string;
}

/**
 * Payload sent to POST /users/add to simulate registration.
 * DummyJSON only requires username, email, and password; the remaining
 * fields are optional profile data echoed back in the response.
 */
export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  age?: number;
  gender?: 'male' | 'female' | 'other';
  phone?: string;
}

/**
 * Response from POST /users/add. DummyJSON returns the created user
 * object — it does not return tokens and does not guarantee the account
 * can be used with /auth/login.
 */
export interface RegisterResponse extends AuthenticatedUser {
  age?: number;
  gender?: string;
  phone?: string;
}

/** Error body shape returned by DummyJSON on failure. */
export interface ApiErrorResponse {
  message?: string;
  error?: string;
  statusCode?: number;
}

/** Token pair persisted by the secure token storage service. */
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

/** Machine-readable failure categories produced by the auth API layer. */
export type AuthApiErrorCode =
  | 'invalid_credentials'
  | 'http_error'
  | 'network_error'
  | 'invalid_response';
