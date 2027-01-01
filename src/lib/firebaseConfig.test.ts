import assert from 'node:assert/strict';
import test from 'node:test';
import bundledConfig from '../../firebase-applet-config.json' with { type: 'json' };
import { resolveServerFirebaseTarget } from '../../server/firebaseAdmin.ts';
import {
  auth,
  classifyFirestoreRestProbeResponse,
  db,
  firebaseConfigDiagnostics,
  isMeasurementIdMistakenForDatabaseId,
  isTransientFirestoreOfflineError,
  resolveFirebaseConfigurationFromEnv,
  resolvedFirebaseConfig,
  testConnection,
} from './firebase.ts';

test('src/lib/firebase resolves valid Firebase configuration with fallback', () => {
  assert.equal(firebaseConfigDiagnostics.isValid, true);
  assert.deepEqual(firebaseConfigDiagnostics.configErrors, []);
  assert.ok(resolvedFirebaseConfig.apiKey.length > 0);
  assert.ok(resolvedFirebaseConfig.projectId.length > 0);
  assert.ok(resolvedFirebaseConfig.authDomain.length > 0);
  assert.ok(resolvedFirebaseConfig.appId.length > 0);
  assert.ok(resolvedFirebaseConfig.firestoreDatabaseId.length > 0);
  assert.ok(auth);
  assert.ok(db);
});

test('resolveFirebaseConfigurationFromEnv honors custom VITE_FIREBASE_* env (including portfoliokl09) and normalizes G-... measurement ID', () => {
  assert.equal(isMeasurementIdMistakenForDatabaseId('G-KCX1KWSJ2X'), true);
  assert.equal(isMeasurementIdMistakenForDatabaseId('(default)'), false);

  const klResult = resolveFirebaseConfigurationFromEnv({
    VITE_FIREBASE_API_KEY: 'AIzaTestKey123',
    VITE_FIREBASE_AUTH_DOMAIN: 'portfoliokl09.firebaseapp.com',
    VITE_FIREBASE_PROJECT_ID: 'portfoliokl09',
    VITE_FIREBASE_STORAGE_BUCKET: 'portfoliokl09.firebasestorage.app',
    VITE_FIREBASE_MESSAGING_SENDER_ID: '123456789012',
    VITE_FIREBASE_APP_ID: '1:123456789012:web:abcdef123456',
    VITE_FIREBASE_DATABASE_ID: '(default)',
  });

  assert.equal(klResult.diagnostics.configSource, 'env');
  assert.equal(klResult.diagnostics.isValid, true);
  assert.equal(klResult.config.projectId, 'portfoliokl09');
  assert.equal(klResult.config.firestoreDatabaseId, '(default)');

  const result = resolveFirebaseConfigurationFromEnv({
    VITE_FIREBASE_API_KEY: 'AIzaTestKey123',
    VITE_FIREBASE_AUTH_DOMAIN: 'portfolioai-e12a6.firebaseapp.com',
    VITE_FIREBASE_PROJECT_ID: 'portfolioai-e12a6',
    VITE_FIREBASE_STORAGE_BUCKET: 'portfolioai-e12a6.firebasestorage.app',
    VITE_FIREBASE_MESSAGING_SENDER_ID: '716204662971',
    VITE_FIREBASE_APP_ID: '1:716204662971:web:986ab6a13ce0d335ce099e',
    VITE_FIREBASE_DATABASE_ID: 'G-KCX1KWSJ2X',
  });

  assert.equal(result.diagnostics.configSource, 'env');
  assert.equal(result.diagnostics.isValid, true);
  assert.equal(result.config.projectId, 'portfolioai-e12a6');
  assert.equal(result.config.firestoreDatabaseId, '(default)');
  assert.equal(result.diagnostics.configWarnings.length, 1);
  assert.match(result.diagnostics.configWarnings[0], /Google Analytics Measurement ID/);
});

test('resolveFirebaseConfigurationFromEnv normalizes "Default" DB ID and rejects partial fallback or project mismatches', () => {
  const normalizedDefault = resolveFirebaseConfigurationFromEnv({
    VITE_FIREBASE_API_KEY: 'AIzaTestKey123',
    VITE_FIREBASE_AUTH_DOMAIN: 'portfoliokl09.firebaseapp.com',
    VITE_FIREBASE_PROJECT_ID: 'portfoliokl09',
    VITE_FIREBASE_STORAGE_BUCKET: 'portfoliokl09.firebasestorage.app',
    VITE_FIREBASE_MESSAGING_SENDER_ID: '123456789012',
    VITE_FIREBASE_APP_ID: '1:123456789012:web:abcdef123456',
    VITE_FIREBASE_DATABASE_ID: 'Default',
  });
  assert.equal(normalizedDefault.diagnostics.isValid, true);
  assert.equal(normalizedDefault.config.projectId, 'portfoliokl09');
  assert.equal(normalizedDefault.config.firestoreDatabaseId, '(default)');
  assert.equal(normalizedDefault.diagnostics.configWarnings.length, 1);
  assert.match(normalizedDefault.diagnostics.configWarnings[0], /normalized to "\(default\)"/);

  // Stray VITE_FIREBASE_DATABASE_ID without project env vars must never override bundledConfig.firestoreDatabaseId
  const strayDatabaseId = resolveFirebaseConfigurationFromEnv({
    VITE_FIREBASE_DATABASE_ID: 'Default',
  });
  assert.equal(strayDatabaseId.diagnostics.configSource, 'applet-config-fallback');
  assert.equal(strayDatabaseId.diagnostics.isValid, true);
  assert.equal(strayDatabaseId.config.projectId, bundledConfig.projectId);
  assert.equal(strayDatabaseId.config.firestoreDatabaseId, bundledConfig.firestoreDatabaseId);

  // Partial env vars must NEVER silently fall back to an unrelated Firebase project
  const partialEnv = resolveFirebaseConfigurationFromEnv({
    VITE_FIREBASE_PROJECT_ID: 'portfoliokl09',
  });
  assert.equal(partialEnv.diagnostics.configSource, 'mixed');
  assert.equal(partialEnv.diagnostics.isValid, false);
  assert.equal(partialEnv.config.projectId, 'portfoliokl09');
  assert.equal(partialEnv.config.authDomain, '');
  assert.equal(partialEnv.config.firestoreDatabaseId, '(default)');
  assert.ok(partialEnv.diagnostics.configErrors.some((e) => e.includes('Refusing to silently fall back')));

  // Mismatched authDomain across projects must fail validation
  const mismatchedProject = resolveFirebaseConfigurationFromEnv({
    VITE_FIREBASE_API_KEY: 'AIzaTestKey123',
    VITE_FIREBASE_AUTH_DOMAIN: 'balmy-figure-h40px.firebaseapp.com',
    VITE_FIREBASE_PROJECT_ID: 'portfoliokl09',
    VITE_FIREBASE_STORAGE_BUCKET: 'portfoliokl09.firebasestorage.app',
    VITE_FIREBASE_MESSAGING_SENDER_ID: '123456789012',
    VITE_FIREBASE_APP_ID: '1:123456789012:web:abcdef123456',
    VITE_FIREBASE_DATABASE_ID: '(default)',
  });
  assert.equal(mismatchedProject.diagnostics.isValid, false);
  assert.ok(mismatchedProject.diagnostics.configErrors.some((e) => e.includes('does not match projectId')));
});

test('resolveServerFirebaseTarget keeps bundled database paired with bundled projectId unless env projectId is provided', () => {
  const fallbackTarget = resolveServerFirebaseTarget({
    VITE_FIREBASE_DATABASE_ID: 'Default',
  });
  assert.equal(fallbackTarget.projectId, bundledConfig.projectId);
  assert.equal(fallbackTarget.databaseId, bundledConfig.firestoreDatabaseId);

  const customTarget = resolveServerFirebaseTarget({
    FIREBASE_PROJECT_ID: 'portfoliokl09',
    FIREBASE_DATABASE_ID: 'Default',
  });
  assert.equal(customTarget.projectId, 'portfoliokl09');
  assert.equal(customTarget.databaseId, '(default)');
});

test('classifyFirestoreRestProbeResponse distinguishes reachable PERMISSION_DENIED and missing doc from real misconfigurations', () => {
  const rulesEnforced = classifyFirestoreRestProbeResponse(
    403,
    JSON.stringify({ error: { code: 403, message: 'Missing or insufficient permissions.', status: 'PERMISSION_DENIED' } }),
    'portfoliokl09',
    '(default)',
  );
  assert.equal(rulesEnforced.kind, 'reachable-permission-check');

  const missingDoc = classifyFirestoreRestProbeResponse(
    404,
    JSON.stringify({ error: { code: 404, message: 'Document "projects/portfoliokl09/databases/(default)/documents/test/connection" not found.', status: 'NOT_FOUND' } }),
    'portfoliokl09',
    '(default)',
  );
  assert.equal(missingDoc.kind, 'reachable');

  const missingDb = classifyFirestoreRestProbeResponse(
    404,
    JSON.stringify({ error: { code: 404, message: 'The database (default) does not exist for project portfoliokl09', status: 'NOT_FOUND' } }),
    'portfoliokl09',
    '(default)',
  );
  assert.equal(missingDb.kind, 'database-not-found');

  const serviceDenied = classifyFirestoreRestProbeResponse(
    403,
    JSON.stringify({ error: { code: 403, message: 'Permission denied on the service', status: 'ACCESS_DENIED' } }),
    'portfoliokl09',
    '(default)',
  );
  assert.equal(serviceDenied.kind, 'service-denied');

  const referrerBlocked = classifyFirestoreRestProbeResponse(
    403,
    JSON.stringify({ error: { code: 403, message: 'Requests from referer https://example.com are blocked.', status: 'API_KEY_HTTP_REFERRER_BLOCKED' } }),
    'portfoliokl09',
    '(default)',
  );
  assert.equal(referrerBlocked.kind, 'referrer-blocked');

  const invalidKey = classifyFirestoreRestProbeResponse(
    400,
    JSON.stringify({ error: { code: 400, message: 'API key not valid. Please pass a valid API key.' } }),
    'portfoliokl09',
    '(default)',
  );
  assert.equal(invalidKey.kind, 'invalid-api-key');
});

test('testConnection reaches Cloud Firestore without offline or config failure', async () => {
  const report = await testConnection();
  assert.equal(report.reachable, true, `Expected reachable Firestore, got: ${report.message}`);
  assert.equal(report.ok, true);
  assert.notEqual(report.status, 'offline-or-misconfigured');
});

test('isTransientFirestoreOfflineError distinguishes offline/unavailable blips from permission errors', () => {
  assert.equal(
    isTransientFirestoreOfflineError(new Error('Failed to get document because the client is offline.')),
    true,
  );
  assert.equal(
    isTransientFirestoreOfflineError(Object.assign(new Error('The operation could not be completed'), { code: 'unavailable' })),
    true,
  );
  assert.equal(
    isTransientFirestoreOfflineError(Object.assign(new Error('Missing or insufficient permissions.'), { code: 'permission-denied' })),
    false,
  );
});
