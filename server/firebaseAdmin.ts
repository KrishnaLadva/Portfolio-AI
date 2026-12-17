import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { applicationDefault, getApp, getApps, initializeApp, type App } from 'firebase-admin/app';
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

  if (getApps().length > 0) {
    return getApp();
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

export async function verifyOptionalBearerToken(
  authorizationHeader: string | undefined,
): Promise<{ provided: boolean; valid: boolean; decoded?: DecodedIdToken }> {
  const raw = typeof authorizationHeader === 'string' ? authorizationHeader.trim() : '';
  if (!raw.toLowerCase().startsWith('bearer ')) {
    return { provided: false, valid: false };
  }

  const token = raw.slice(7).trim();
  if (!token) {
    return { provided: true, valid: false };
  }

  const app = getFirebaseAdminApp();
  if (!app) {
    return { provided: true, valid: false };
  }

  try {
    const decoded = await getAuth(app).verifyIdToken(token);
    return { provided: true, valid: true, decoded };
  } catch {
    return { provided: true, valid: false };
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
    msg.includes('permission_denied') ||
    msg.includes('missing or insufficient permissions') ||
    msg.includes('could not load the default credentials') ||
    msg.includes('unable to detect a project id') ||
    msg.includes('metadata server')
  );
}
