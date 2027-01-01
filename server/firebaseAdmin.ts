import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { applicationDefault, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface BundledAppletConfig {
  projectId?: string;
  firestoreDatabaseId?: string;
}

function readBundledFirebaseConfig(): BundledAppletConfig {
  try {
    const configPath = path.resolve(__dirname, '..', 'firebase-applet-config.json');
    const raw = fs.readFileSync(configPath, 'utf8');
    return JSON.parse(raw) as BundledAppletConfig;
  } catch {
    return {};
  }
}

export function resolveServerFirebaseTarget(
  env: Record<string, string | undefined> = process.env,
  bundled: BundledAppletConfig = readBundledFirebaseConfig(),
): { projectId: string; databaseId: string } {
  const envProjectId = (env.FIREBASE_PROJECT_ID || env.VITE_FIREBASE_PROJECT_ID || '').trim();
  const projectId = envProjectId || (bundled.projectId || '').trim();

  const rawDbId = envProjectId
    ? (env.FIREBASE_DATABASE_ID || env.VITE_FIREBASE_DATABASE_ID || '(default)').trim()
    : (bundled.firestoreDatabaseId || '(default)').trim();

  const databaseId =
    /^\(?default\)?$/i.test(rawDbId) || /^G-[A-Z0-9]+$/i.test(rawDbId)
      ? '(default)'
      : rawDbId || '(default)';

  return { projectId, databaseId };
}

export function getFirebaseAdminApp(): App | null {
  const { projectId } = resolveServerFirebaseTarget();
  if (!projectId || projectId === 'remixed-project-id') {
    return null;
  }

  const defaultApp = getApps().find((a) => a.name === '[DEFAULT]');
  if (defaultApp) {
    return defaultApp;
  }

  return initializeApp({
    credential: applicationDefault(),
    projectId,
  });
}

export function getServerFirestore(): Firestore | null {
  const app = getFirebaseAdminApp();
  if (!app) return null;
  const { databaseId } = resolveServerFirebaseTarget();
  return databaseId && databaseId !== '(default)'
    ? getFirestore(app, databaseId)
    : getFirestore(app);
}

const TOKEN_VERIFIER_APP_NAME = 'kl-token-verifier';
const AUTH_VERIFY_TIMEOUT_MS = 4000;
const FIRESTORE_IAM_COOLDOWN_MS = 5 * 60 * 1000;
let firestoreIamBlockedUntil = 0;

export function markFirestoreIamUnavailable(nowMs = Date.now()): void {
  firestoreIamBlockedUntil = nowMs + FIRESTORE_IAM_COOLDOWN_MS;
}

export function isFirestoreIamInCooldown(nowMs = Date.now()): boolean {
  return firestoreIamBlockedUntil > nowMs;
}

export async function withFirestoreTimeout<T>(
  operation: Promise<T>,
  timeoutMs = 2500,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      operation,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          const err = new Error('Firestore operation timed out.') as Error & { status?: number; code?: string };
          err.status = 503;
          err.code = 'FIRESTORE_TIMEOUT';
          reject(err);
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export type AuthVerificationErrorCode =
  | 'AUTH_REQUIRED'
  | 'EMPTY_TOKEN'
  | 'TOKEN_EXPIRED'
  | 'TOKEN_REVOKED'
  | 'AUTH_PROJECT_MISMATCH'
  | 'AUTH_INVALID'
  | 'AUTH_CONFIG_ERROR'
  | 'AUTH_VERIFY_TIMEOUT';

export interface AuthVerificationResult {
  provided: boolean;
  valid: boolean;
  decoded?: DecodedIdToken;
  durationMs?: number;
  status?: 401 | 503;
  errorCode?: AuthVerificationErrorCode;
  error?: string;
  expectedProjectId?: string;
}

export function resolveTokenVerifierProjectId(
  env: Record<string, string | undefined> = process.env,
  bundled: BundledAppletConfig = readBundledFirebaseConfig(),
): string {
  const { projectId } = resolveServerFirebaseTarget(env, bundled);
  if (!projectId || projectId === 'remixed-project-id') {
    return '';
  }
  return projectId;
}

export function getTokenVerifierApp(): App | null {
  const projectId = resolveTokenVerifierProjectId();
  if (!projectId) {
    return null;
  }

  const existingDefault = getApps().find((a) => a.name === '[DEFAULT]');
  if (existingDefault && existingDefault.options.projectId === projectId) {
    return existingDefault;
  }

  const scopedAppName = `${TOKEN_VERIFIER_APP_NAME}:${projectId}`;
  const existingVerifier = getApps().find((a) => a.name === scopedAppName);
  if (existingVerifier) {
    return existingVerifier;
  }

  // Firebase Auth ID token verification only requires projectId and Google's public JWKS (no IAM/ADC needed).
  return initializeApp({ projectId }, scopedAppName);
}

export function classifyAuthVerificationError(
  err: unknown,
  _expectedProjectId?: string,
): { status: 401 | 503; errorCode: AuthVerificationErrorCode; error: string } {
  const rawCode =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code: unknown }).code).toLowerCase()
      : '';
  const rawMsg = (
    err instanceof Error
      ? err.message
      : err && typeof err === 'object' && 'message' in err
        ? String((err as { message: unknown }).message)
        : String(err ?? '')
  ).toLowerCase();

  if (
    rawCode === 'no_auth_project' ||
    rawCode === 'auth_config_error' ||
    rawMsg.includes('no_auth_project') ||
    rawMsg.includes('unable to detect a project') ||
    rawMsg.includes('missing project')
  ) {
    return {
      status: 503,
      errorCode: 'AUTH_CONFIG_ERROR',
      error: 'Server authentication is not properly configured. Please try again later.',
    };
  }

  if (
    rawCode === 'auth_verify_timeout' ||
    rawCode === 'etimedout' ||
    rawCode === 'econnreset' ||
    rawCode === 'enotfound' ||
    rawMsg.includes('auth_verify_timeout') ||
    rawMsg.includes('error while making request') ||
    rawMsg.includes('public key') ||
    rawMsg.includes('certificate') ||
    rawMsg.includes('jwks') ||
    rawMsg.includes('econnreset') ||
    rawMsg.includes('etimedout') ||
    rawMsg.includes('enotfound') ||
    rawMsg.includes('network timeout')
  ) {
    return {
      status: 503,
      errorCode: 'AUTH_VERIFY_TIMEOUT',
      error: 'Authentication verification service is temporarily unreachable. Please retry in a moment.',
    };
  }

  if (rawCode === 'auth/id-token-expired' || rawMsg.includes('id token has expired') || rawMsg.includes('token expired')) {
    return {
      status: 401,
      errorCode: 'TOKEN_EXPIRED',
      error: 'Your sign-in session has expired. Please refresh or sign in again.',
    };
  }

  if (rawCode === 'auth/id-token-revoked' || rawMsg.includes('revoked')) {
    return {
      status: 401,
      errorCode: 'TOKEN_REVOKED',
      error: 'Your sign-in session has been revoked. Please sign in again.',
    };
  }

  if (
    rawMsg.includes('incorrect "aud"') ||
    rawMsg.includes('incorrect "iss"') ||
    rawMsg.includes('"aud" claim') ||
    rawMsg.includes('"iss" claim') ||
    rawMsg.includes('audience') ||
    rawMsg.includes('issuer') ||
    rawMsg.includes('different firebase project')
  ) {
    return {
      status: 401,
      errorCode: 'AUTH_PROJECT_MISMATCH',
      error: 'Your sign-in token does not match this app’s Firebase project. Please sign out and sign in again.',
    };
  }

  return {
    status: 401,
    errorCode: 'AUTH_INVALID',
    error: 'Your sign-in session could not be verified. Please sign in again.',
  };
}

export function getAuthFailurePayload(
  authCheck: AuthVerificationResult,
  missingAuthMessage = 'Sign in required.',
): { status: 401 | 503; body: { ok: false; code: AuthVerificationErrorCode; error: string } } {
  if (!authCheck.provided) {
    return {
      status: 401,
      body: {
        ok: false,
        code: 'AUTH_REQUIRED',
        error: missingAuthMessage,
      },
    };
  }
  return {
    status: authCheck.status ?? 401,
    body: {
      ok: false,
      code: authCheck.errorCode ?? 'AUTH_INVALID',
      error: authCheck.error ?? 'Your sign-in session could not be verified. Please sign in again.',
    },
  };
}

export async function verifyOptionalBearerToken(
  authorizationHeader: string | undefined,
): Promise<AuthVerificationResult> {
  const raw = typeof authorizationHeader === 'string' ? authorizationHeader.trim() : '';
  if (!raw.toLowerCase().startsWith('bearer ')) {
    return { provided: false, valid: false, durationMs: 0 };
  }

  const token = raw.slice(7).trim();
  if (!token) {
    return {
      provided: true,
      valid: false,
      durationMs: 0,
      status: 401,
      errorCode: 'EMPTY_TOKEN',
      error: 'Authorization token is empty. Please sign in again.',
    };
  }

  const expectedProjectId = resolveTokenVerifierProjectId();
  const app = getTokenVerifierApp();
  if (!app || !expectedProjectId) {
    return {
      provided: true,
      valid: false,
      durationMs: 0,
      status: 503,
      errorCode: 'AUTH_CONFIG_ERROR',
      error: 'Server authentication is not configured with a valid Firebase project ID.',
    };
  }

  const startedAt = Date.now();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const decoded = await Promise.race([
      getAuth(app).verifyIdToken(token),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          const err = new Error('AUTH_VERIFY_TIMEOUT') as Error & { code?: string };
          err.code = 'AUTH_VERIFY_TIMEOUT';
          reject(err);
        }, AUTH_VERIFY_TIMEOUT_MS);
      }),
    ]);
    return {
      provided: true,
      valid: true,
      decoded,
      durationMs: Date.now() - startedAt,
      expectedProjectId,
    };
  } catch (err) {
    const classified = classifyAuthVerificationError(err, expectedProjectId);
    return {
      provided: true,
      valid: false,
      durationMs: Date.now() - startedAt,
      expectedProjectId,
      status: classified.status,
      errorCode: classified.errorCode,
      error: classified.error,
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function checkServerIsAdmin(
  db: Firestore | null,
  uid: string,
): Promise<boolean> {
  if (!db || !uid) return false;
  try {
    const adminSnap = await withFirestoreTimeout(db.collection('admins').doc(uid).get(), 2500);
    if (!adminSnap.exists) return false;
    const data = adminSnap.data();
    return Boolean(data && data.role === 'admin' && data.active === true);
  } catch (err) {
    if (isFirebaseIamOrCredentialError(err)) {
      markFirestoreIamUnavailable();
    }
    return false;
  }
}

export function isFirebaseIamOrCredentialError(error: unknown): boolean {
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
  const msg = (error instanceof Error ? error.message : String(error ?? '')).toLowerCase();
  return (
    code === '7' ||
    code === 'permission-denied' ||
    code === 'unauthenticated' ||
    code === 'FIRESTORE_TIMEOUT' ||
    msg.includes('permission_denied') ||
    msg.includes('missing or insufficient permissions') ||
    msg.includes('could not load the default credentials') ||
    msg.includes('unable to detect a project id') ||
    msg.includes('metadata server')
  );
}
