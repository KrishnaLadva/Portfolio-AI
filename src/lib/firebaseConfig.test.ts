import assert from 'node:assert/strict';
import test from 'node:test';
import bundledConfig from '../../firebase-applet-config.json' with { type: 'json' };
import { resolveServerFirebaseTarget } from '../../server/firebaseAdmin.ts';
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

test('resolveFirebaseConfigurationFromEnv normalizes "Default" DB ID and rejects partial fallback or project mismatches', () => {
  const normalizedDefault = resolveFirebaseConfigurationFromEnv({
    VITE_FIREBASE_API_KEY: 'AIzaTestKey123',
    VITE_FIREBASE_AUTH_DOMAIN: 'portfolioai-e12a6.firebaseapp.com',
    VITE_FIREBASE_PROJECT_ID: 'portfolioai-e12a6',
    VITE_FIREBASE_STORAGE_BUCKET: 'portfolioai-e12a6.firebasestorage.app',
    VITE_FIREBASE_MESSAGING_SENDER_ID: '716204662971',
    VITE_FIREBASE_APP_ID: '1:716204662971:web:986ab6a13ce0d335ce099e',
    VITE_FIREBASE_DATABASE_ID: 'Default',
  });
  assert.equal(normalizedDefault.diagnostics.isValid, true);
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

  // Partial env vars fall back safely to bundled config with valid configuration and warnings
  const partialEnv = resolveFirebaseConfigurationFromEnv({
    VITE_FIREBASE_PROJECT_ID: 'portfolioai-e12a6',
  });
  assert.equal(partialEnv.diagnostics.configSource, 'mixed');
  assert.equal(partialEnv.diagnostics.isValid, true);
  assert.equal(partialEnv.config.authDomain, bundledConfig.authDomain);
  assert.equal(partialEnv.diagnostics.configWarnings.length, 1);

  // Mismatched authDomain across projects must fail validation
  const mismatchedProject = resolveFirebaseConfigurationFromEnv({
    VITE_FIREBASE_API_KEY: 'AIzaTestKey123',
    VITE_FIREBASE_AUTH_DOMAIN: 'balmy-figure-h40px.firebaseapp.com',
    VITE_FIREBASE_PROJECT_ID: 'portfolioai-e12a6',
    VITE_FIREBASE_STORAGE_BUCKET: 'portfolioai-e12a6.firebasestorage.app',
    VITE_FIREBASE_MESSAGING_SENDER_ID: '716204662971',
    VITE_FIREBASE_APP_ID: '1:716204662971:web:986ab6a13ce0d335ce099e',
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
    FIREBASE_PROJECT_ID: 'portfolioai-e12a6',
    FIREBASE_DATABASE_ID: 'Default',
  });
  assert.equal(customTarget.projectId, 'portfolioai-e12a6');
  assert.equal(customTarget.databaseId, '(default)');
});

test('KL Studio client and server select the same project from complete web settings', () => {
  const env = {
    VITE_FIREBASE_API_KEY: 'test-web-key',
    VITE_FIREBASE_AUTH_DOMAIN: 'portfoliokl09.firebaseapp.com',
    VITE_FIREBASE_PROJECT_ID: 'portfoliokl09',
    VITE_FIREBASE_STORAGE_BUCKET: 'portfoliokl09.firebasestorage.app',
    VITE_FIREBASE_MESSAGING_SENDER_ID: '604759683221',
    VITE_FIREBASE_APP_ID: '1:604759683221:web:test',
  };
  const { config, diagnostics } = resolveFirebaseConfigurationFromEnv(env);
  assert.equal(diagnostics.configSource, 'env');
  assert.equal(diagnostics.isValid, true);
  assert.equal(config.apiKey, env.VITE_FIREBASE_API_KEY);
  assert.equal(config.projectId, env.VITE_FIREBASE_PROJECT_ID);
  assert.deepEqual(resolveServerFirebaseTarget(env), {
    projectId: config.projectId,
    databaseId: config.firestoreDatabaseId,
  });
});

test('testConnection reaches Cloud Firestore without offline or config failure', async () => {
  const report = await testConnection();
  assert.equal(report.reachable, true, `Expected reachable Firestore, got: ${report.message}`);
  assert.equal(report.ok, true);
  assert.notEqual(report.status, 'offline-or-misconfigured');
});
