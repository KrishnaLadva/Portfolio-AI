import assert from 'node:assert/strict';
import test from 'node:test';
import {
  auth,
  db,
  firebaseConfigDiagnostics,
  isMeasurementIdMistakenForDatabaseId,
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

test('resolveFirebaseConfigurationFromEnv honors custom VITE_FIREBASE_* env and normalizes G-... measurement ID', () => {
  assert.equal(isMeasurementIdMistakenForDatabaseId('G-KCX1KWSJ2X'), true);
  assert.equal(isMeasurementIdMistakenForDatabaseId('(default)'), false);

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

test('testConnection reaches Cloud Firestore without offline or config failure', async () => {
  const report = await testConnection();
  assert.equal(report.reachable, true, `Expected reachable Firestore, got: ${report.message}`);
  assert.equal(report.ok, true);
  assert.notEqual(report.status, 'offline-or-misconfigured');
});
