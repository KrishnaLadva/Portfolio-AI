import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  type Firestore,
} from 'firebase/firestore';
import bundledConfig from '../../firebase-applet-config.json';

export type ViteEnvMap = Record<string, string | undefined>;

function getImportMetaEnv(): ViteEnvMap {
  return (import.meta as unknown as { env?: ViteEnvMap }).env ?? {};
}

const REQUIRED_VITE_FIREBASE_KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
] as const;

export type FirebaseConfigSource = 'env' | 'mixed' | 'applet-config-fallback';

export interface FirebaseConfigDiagnostics {
  configSource: FirebaseConfigSource;
  presentEnvKeys: string[];
  missingEnvKeys: string[];
  configWarnings: string[];
  configErrors: string[];
  isValid: boolean;
  projectId: string;
  authDomain: string;
  firestoreDatabaseId: string;
}

export interface FirebaseConnectionReport {
  ok: boolean;
  reachable: boolean;
  status:
    | 'connected'
    | 'reachable-permission-check'
    | 'database-not-found'
    | 'offline-or-misconfigured'
    | 'error';
  message: string;
  checkedAt: string;
  latencyMs: number;
  diagnostics: FirebaseConfigDiagnostics;
}

function readEnvString(env: ViteEnvMap, ...keys: string[]): { value: string; matchedKey: string | null } {
  for (const key of keys) {
    const raw = env[key];
    if (typeof raw === 'string' && raw.trim().length > 0) {
      return { value: raw.trim(), matchedKey: key };
    }
  }
  return { value: '', matchedKey: null };
}

export function isMeasurementIdMistakenForDatabaseId(value: string): boolean {
  return /^G-[A-Z0-9]+$/i.test(value.trim());
}

export function normalizeFirestoreDatabaseId(rawValue: string): {
  value: string;
  warning: string | null;
} {
  const trimmed = rawValue.trim().replace(/^["']|["']$/g, '').trim();
  if (!trimmed) {
    return { value: '(default)', warning: null };
  }
  if (isMeasurementIdMistakenForDatabaseId(trimmed)) {
    return {
      value: '(default)',
      warning: `VITE_FIREBASE_DATABASE_ID ("${trimmed}") looks like a Google Analytics Measurement ID (G-...), not a Firestore database ID. Using "(default)".`,
    };
  }
  if (/^\(?default\)?$/i.test(trimmed)) {
    return {
      value: '(default)',
      warning:
        trimmed === '(default)'
          ? null
          : `VITE_FIREBASE_DATABASE_ID ("${trimmed}") normalized to "(default)".`,
    };
  }
  return { value: trimmed, warning: null };
}

export function resolveFirebaseConfigurationFromEnv(env: ViteEnvMap = getImportMetaEnv()): {
  config: {
    apiKey: string;
    authDomain: string;
    projectId: string;
    storageBucket: string;
    messagingSenderId: string;
    appId: string;
    firestoreDatabaseId: string;
  };
  diagnostics: FirebaseConfigDiagnostics;
} {
  const apiKeyRes = readEnvString(env, 'VITE_FIREBASE_API_KEY');
  const authDomainRes = readEnvString(env, 'VITE_FIREBASE_AUTH_DOMAIN');
  const projectIdRes = readEnvString(env, 'VITE_FIREBASE_PROJECT_ID');
  const storageBucketRes = readEnvString(env, 'VITE_FIREBASE_STORAGE_BUCKET');
  const messagingSenderIdRes = readEnvString(env, 'VITE_FIREBASE_MESSAGING_SENDER_ID');
  const appIdRes = readEnvString(env, 'VITE_FIREBASE_APP_ID');
  const databaseIdRes = readEnvString(
    env,
    'VITE_FIREBASE_DATABASE_ID',
    'VITE_FIREBASE_FIRESTORE_DATABASE_ID',
  );

  const presentEnvKeys: string[] = [];
  const missingEnvKeys: string[] = [];
  const configWarnings: string[] = [];
  const configErrors: string[] = [];

  const envMapCheck: Array<[string, string | null]> = [
    ['VITE_FIREBASE_API_KEY', apiKeyRes.matchedKey],
    ['VITE_FIREBASE_AUTH_DOMAIN', authDomainRes.matchedKey],
    ['VITE_FIREBASE_PROJECT_ID', projectIdRes.matchedKey],
    ['VITE_FIREBASE_STORAGE_BUCKET', storageBucketRes.matchedKey],
    ['VITE_FIREBASE_MESSAGING_SENDER_ID', messagingSenderIdRes.matchedKey],
    ['VITE_FIREBASE_APP_ID', appIdRes.matchedKey],
  ];

  for (const [canonicalKey, matchedKey] of envMapCheck) {
    if (matchedKey) {
      presentEnvKeys.push(matchedKey);
    } else {
      missingEnvKeys.push(canonicalKey);
    }
  }
  if (databaseIdRes.matchedKey) {
    presentEnvKeys.push(databaseIdRes.matchedKey);
  }

  const hasAnyEnvConfig =
    Boolean(apiKeyRes.value) ||
    Boolean(authDomainRes.value) ||
    Boolean(projectIdRes.value) ||
    Boolean(storageBucketRes.value) ||
    Boolean(messagingSenderIdRes.value) ||
    Boolean(appIdRes.value);

  // Never mix partial VITE_FIREBASE_* values with firebase-applet-config.json (balmy-figure-h40px).
  const dbNormalization = normalizeFirestoreDatabaseId(databaseIdRes.value);
  if (hasAnyEnvConfig && dbNormalization.warning) {
    configWarnings.push(dbNormalization.warning);
  } else if (!hasAnyEnvConfig && databaseIdRes.value) {
    configWarnings.push(
      `Ignoring ${databaseIdRes.matchedKey ?? 'VITE_FIREBASE_DATABASE_ID'} ("${databaseIdRes.value}") because VITE_FIREBASE_PROJECT_ID / API key env vars are unset; using bundled firebase-applet-config.json database.`,
    );
  }

  const config = hasAnyEnvConfig
    ? {
        apiKey: apiKeyRes.value,
        authDomain: authDomainRes.value,
        projectId: projectIdRes.value,
        storageBucket: storageBucketRes.value,
        messagingSenderId: messagingSenderIdRes.value,
        appId: appIdRes.value,
        firestoreDatabaseId: dbNormalization.value,
      }
    : {
        apiKey: bundledConfig.apiKey || '',
        authDomain: bundledConfig.authDomain || '',
        projectId: bundledConfig.projectId || '',
        storageBucket: bundledConfig.storageBucket || '',
        messagingSenderId: bundledConfig.messagingSenderId || '',
        appId: bundledConfig.appId || '',
        firestoreDatabaseId: bundledConfig.firestoreDatabaseId || '(default)',
      };

  if (!config.apiKey) configErrors.push('Missing Firebase apiKey (VITE_FIREBASE_API_KEY).');
  if (!config.authDomain) configErrors.push('Missing Firebase authDomain (VITE_FIREBASE_AUTH_DOMAIN).');
  if (!config.projectId) configErrors.push('Missing Firebase projectId (VITE_FIREBASE_PROJECT_ID).');
  if (!config.appId) configErrors.push('Missing Firebase appId (VITE_FIREBASE_APP_ID).');
  if (!config.firestoreDatabaseId) {
    configErrors.push('Missing Firestore databaseId (VITE_FIREBASE_DATABASE_ID).');
  }

  if (
    config.projectId &&
    config.authDomain.endsWith('.firebaseapp.com') &&
    config.authDomain !== `${config.projectId}.firebaseapp.com`
  ) {
    configErrors.push(
      `Firebase authDomain ("${config.authDomain}") does not match projectId ("${config.projectId}").`,
    );
  }

  if (
    config.projectId &&
    config.storageBucket.endsWith('.firebasestorage.app') &&
    config.storageBucket !== `${config.projectId}.firebasestorage.app`
  ) {
    configErrors.push(
      `Firebase storageBucket ("${config.storageBucket}") does not match projectId ("${config.projectId}").`,
    );
  }

  let configSource: FirebaseConfigSource = 'applet-config-fallback';
  const requiredPresentCount = REQUIRED_VITE_FIREBASE_KEYS.filter((key) =>
    presentEnvKeys.includes(key),
  ).length;
  if (requiredPresentCount === REQUIRED_VITE_FIREBASE_KEYS.length) {
    configSource = 'env';
  } else if (hasAnyEnvConfig) {
    configSource = 'mixed';
  } else if (typeof window !== 'undefined' && config.projectId === 'balmy-figure-h40px') {
    configWarnings.push(
      'VITE_FIREBASE_* environment variables are absent; currently falling back to firebase-applet-config.json (balmy-figure-h40px).',
    );
  }

  return {
    config,
    diagnostics: {
      configSource,
      presentEnvKeys,
      missingEnvKeys,
      configWarnings,
      configErrors,
      isValid: configErrors.length === 0,
      projectId: config.projectId,
      authDomain: config.authDomain,
      firestoreDatabaseId: config.firestoreDatabaseId,
    },
  };
}

const resolved = resolveFirebaseConfigurationFromEnv();

export const resolvedFirebaseConfig = resolved.config;
export const firebaseConfigDiagnostics: FirebaseConfigDiagnostics = resolved.diagnostics;

if (firebaseConfigDiagnostics.configWarnings.length > 0) {
  console.warn(
    'Firebase configuration warning:',
    firebaseConfigDiagnostics.configWarnings.join(' | '),
  );
}

if (!firebaseConfigDiagnostics.isValid) {
  console.error(
    'Firebase configuration errors detected:',
    firebaseConfigDiagnostics.configErrors.join(' | '),
  );
}

export const firebaseApp: FirebaseApp =
  getApps().length > 0 ? getApp() : initializeApp(resolvedFirebaseConfig);

export const db: Firestore = getFirestore(
  firebaseApp,
  resolvedFirebaseConfig.firestoreDatabaseId,
);
export const auth: Auth = getAuth(firebaseApp);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Persistent login session across browser tabs and page reloads
void setPersistence(auth, browserLocalPersistence).catch((error) => {
  console.warn('Could not configure local auth persistence:', error);
});

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function extractFriendlyFirestoreMessage(error: unknown, fallback = 'Firestore request could not be completed.'): string {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as { error?: unknown };
      if (typeof parsed.error === 'string' && parsed.error.trim()) {
        return parsed.error.trim();
      }
    } catch {
      // Fall through to raw trimmed string
    }
  }
  return trimmed;
}

export function logFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): string {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  return JSON.stringify(errInfo);
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const serialized = logFirestoreError(error, operationType, path);
  throw new Error(serialized);
}

async function probeFirestoreRestFailure(params: {
  projectId: string;
  databaseId: string;
  apiKey: string;
}): Promise<{ kind: 'service-denied' | 'database-not-found' | 'unknown'; detail: string }> {
  const { projectId, databaseId, apiKey } = params;
  if (typeof fetch !== 'function' || !projectId || !databaseId || !apiKey) {
    return { kind: 'unknown', detail: '' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(databaseId)}/documents/test/connection`;
    const res = await fetch(url, {
      method: 'GET',
      headers: { 'x-goog-api-key': apiKey },
      signal: controller.signal,
    });
    const text = await res.text().catch(() => '');
    const lower = text.toLowerCase();

    if (res.status === 404 || lower.includes('not_found') || lower.includes('does not exist')) {
      return {
        kind: 'database-not-found',
        detail: `Firestore database "${databaseId}" was not found on project "${projectId}".`,
      };
    }

    if (
      res.status === 403 &&
      (lower.includes('access_denied') || lower.includes('permission denied on the service'))
    ) {
      return {
        kind: 'service-denied',
        detail: `Cloud Firestore API (firestore.googleapis.com) returned ACCESS_DENIED for project "${projectId}" (database "${databaseId}"). Enable Cloud Firestore in Firebase Console or check VITE_FIREBASE_* environment variables.`,
      };
    }

    return { kind: 'unknown', detail: '' };
  } catch {
    return { kind: 'unknown', detail: '' };
  } finally {
    clearTimeout(timer);
  }
}

export async function testConnection(): Promise<FirebaseConnectionReport> {
  const startedAt = Date.now();
  const checkedAt = new Date().toISOString();

  if (!firebaseConfigDiagnostics.isValid) {
    return {
      ok: false,
      reachable: false,
      status: 'offline-or-misconfigured',
      message: firebaseConfigDiagnostics.configErrors.join(' '),
      checkedAt,
      latencyMs: Date.now() - startedAt,
      diagnostics: firebaseConfigDiagnostics,
    };
  }

  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return {
      ok: true,
      reachable: true,
      status: 'connected',
      message: `Connected cleanly to Cloud Firestore (${resolvedFirebaseConfig.projectId} / ${resolvedFirebaseConfig.firestoreDatabaseId}).`,
      checkedAt,
      latencyMs: Date.now() - startedAt,
      diagnostics: firebaseConfigDiagnostics,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const code =
      error && typeof error === 'object' && 'code' in error
        ? String((error as { code: unknown }).code)
        : '';

    if (code === 'not-found' || message.toLowerCase().includes('not_found')) {
      return {
        ok: false,
        reachable: true,
        status: 'database-not-found',
        message: `Firestore database "${resolvedFirebaseConfig.firestoreDatabaseId}" was not found on project "${resolvedFirebaseConfig.projectId}". Create Cloud Firestore in Firebase Console or check VITE_FIREBASE_DATABASE_ID.`,
        checkedAt,
        latencyMs: Date.now() - startedAt,
        diagnostics: firebaseConfigDiagnostics,
      };
    }

    if (message.includes('the client is offline') || code === 'unavailable') {
      const probe = await probeFirestoreRestFailure({
        projectId: resolvedFirebaseConfig.projectId,
        databaseId: resolvedFirebaseConfig.firestoreDatabaseId,
        apiKey: resolvedFirebaseConfig.apiKey,
      });
      const detail =
        probe.detail ||
        `Client could not reach Cloud Firestore server for project "${resolvedFirebaseConfig.projectId}" (database "${resolvedFirebaseConfig.firestoreDatabaseId}").`;
      console.error('Please check your Firebase configuration.', `${message} (${detail})`);
      return {
        ok: false,
        reachable: probe.kind === 'database-not-found',
        status: probe.kind === 'database-not-found' ? 'database-not-found' : 'offline-or-misconfigured',
        message: detail,
        checkedAt,
        latencyMs: Date.now() - startedAt,
        diagnostics: firebaseConfigDiagnostics,
      };
    }

    if (
      code === 'permission-denied' ||
      message.toLowerCase().includes('missing or insufficient permissions')
    ) {
      return {
        ok: true,
        reachable: true,
        status: 'reachable-permission-check',
        message:
          'Cloud Firestore endpoint reachable; security rules actively enforced on unauthenticated read.',
        checkedAt,
        latencyMs: Date.now() - startedAt,
        diagnostics: firebaseConfigDiagnostics,
      };
    }

    return {
      ok: false,
      reachable: false,
      status: 'error',
      message,
      checkedAt,
      latencyMs: Date.now() - startedAt,
      diagnostics: firebaseConfigDiagnostics,
    };
  }
}

export async function signInWithGooglePopup(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signUpWithEmailPassword(params: {
  displayName: string;
  email: string;
  password: string;
}): Promise<User> {
  const credential = await createUserWithEmailAndPassword(
    auth,
    params.email.trim(),
    params.password,
  );
  if (params.displayName.trim()) {
    await updateProfile(credential.user, {
      displayName: params.displayName.trim().slice(0, 80),
    });
  }
  await sendEmailVerification(credential.user);
  return credential.user;
}

export async function signInWithEmailPassword(params: {
  email: string;
  password: string;
}): Promise<User> {
  const credential = await signInWithEmailAndPassword(
    auth,
    params.email.trim(),
    params.password,
  );
  return credential.user;
}

export async function sendPasswordResetForEmail(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function sendVerificationEmailToCurrentUser(): Promise<void> {
  if (!auth.currentUser) {
    throw new Error('No signed-in user found.');
  }
  await sendEmailVerification(auth.currentUser);
}

export async function reloadCurrentAuthUser(): Promise<User | null> {
  if (!auth.currentUser) return null;
  await auth.currentUser.reload();
  await auth.currentUser.getIdToken(true);
  return auth.currentUser;
}

export async function signOutFirebaseUser(): Promise<void> {
  await signOut(auth);
}

export function getFirebaseConsoleQuotaUrl(): string {
  return `https://console.firebase.google.com/project/${resolvedFirebaseConfig.projectId}/firestore/databases/${resolvedFirebaseConfig.firestoreDatabaseId}/data?openUpgradeDialog=true`;
}
