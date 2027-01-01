import type { User } from 'firebase/auth';
import { auth } from './firebase';

const RETRIABLE_AUTH_CODES = new Set([
  'TOKEN_EXPIRED',
  'TOKEN_REVOKED',
  'AUTH_INVALID',
  'EMPTY_TOKEN',
]);

export interface AuthenticatedFetchOptions {
  user?: User | null;
  requireAuth?: boolean;
  tokenTimeoutMs?: number;
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, message: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(message)), timeoutMs);
    }),
  ]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

export async function waitForAuthStateReady(timeoutMs = 5000): Promise<void> {
  const readyFn = (auth as { authStateReady?: () => Promise<void> }).authStateReady;
  if (typeof readyFn !== 'function') {
    return;
  }
  await withTimeout(readyFn.call(auth), timeoutMs, 'Timed out waiting for Firebase authentication.');
}

async function fetchUserToken(
  user: User,
  forceRefresh: boolean,
  timeoutMs: number,
): Promise<string> {
  const token = await withTimeout(
    user.getIdToken(forceRefresh),
    timeoutMs,
    'Timed out retrieving Firebase ID token.',
  );
  if (!token || !token.trim()) {
    throw new Error('Firebase returned an empty ID token.');
  }
  return token;
}

export function shouldRetryWithFreshToken(status: number, errorCode?: string | null): boolean {
  if (status !== 401) return false;
  if (!errorCode) return false;
  return RETRIABLE_AUTH_CODES.has(errorCode);
}

/**
 * Waits for Firebase Auth initialization, attaches Authorization: Bearer <idToken>,
 * and on a retriable 401 (expired/revoked/invalid token) refreshes the ID token and
 * retries the request exactly once.
 */
export async function authenticatedFetch(
  input: RequestInfo | URL,
  init: RequestInit = {},
  options: AuthenticatedFetchOptions = {},
): Promise<Response> {
  const tokenTimeoutMs = options.tokenTimeoutMs ?? 6000;

  try {
    await waitForAuthStateReady(tokenTimeoutMs);
  } catch {
    if (options.requireAuth && !auth.currentUser && !options.user) {
      return new Response(
        JSON.stringify({
          ok: false,
          code: 'AUTH_NOT_READY',
          error: 'Authentication is still initializing. Please try again in a moment.',
        }),
        { status: 401, headers: { 'Content-Type': 'application/json' } },
      );
    }
  }

  const activeUser = auth.currentUser ?? options.user ?? null;

  if (!activeUser) {
    if (options.requireAuth) {
      return new Response(
        JSON.stringify({
          ok: false,
          code: 'AUTH_REQUIRED',
          error: 'Please sign in before continuing.',
        }),
        { status: 401, headers: { 'Content-Type': 'application/json' } },
      );
    }
    return fetch(input, init);
  }

  const headers = new Headers(init.headers);
  let didForceRefresh = false;

  try {
    const token = await fetchUserToken(activeUser, false, tokenTimeoutMs);
    headers.set('Authorization', `Bearer ${token}`);
  } catch {
    try {
      didForceRefresh = true;
      const freshToken = await fetchUserToken(activeUser, true, tokenTimeoutMs);
      headers.set('Authorization', `Bearer ${freshToken}`);
    } catch {
      return new Response(
        JSON.stringify({
          ok: false,
          code: 'AUTH_TOKEN_UNAVAILABLE',
          error: 'Could not retrieve your sign-in session token. Please sign out and sign in again.',
        }),
        { status: 401, headers: { 'Content-Type': 'application/json' } },
      );
    }
  }

  const response = await fetch(input, { ...init, headers });

  if (response.status !== 401 || didForceRefresh || init.signal?.aborted) {
    return response;
  }

  const errorPayload = (await response.clone().json().catch(() => null)) as { code?: unknown } | null;
  const errorCode = typeof errorPayload?.code === 'string' ? errorPayload.code : '';

  if (!shouldRetryWithFreshToken(response.status, errorCode)) {
    return response;
  }

  try {
    const refreshedToken = await fetchUserToken(activeUser, true, tokenTimeoutMs);
    const retryHeaders = new Headers(init.headers);
    retryHeaders.set('Authorization', `Bearer ${refreshedToken}`);
    return await fetch(input, { ...init, headers: retryHeaders });
  } catch {
    return response;
  }
}
