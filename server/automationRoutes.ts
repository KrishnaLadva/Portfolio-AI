import express from 'express';
import type { GoogleGenAI } from '@google/genai';
import { FieldValue } from 'firebase-admin/firestore';
import { createKLAutomateRouter } from './klAutomate/routes.ts';
import {
  buildAutomationFingerprint, buildAutomationRunRecord, computeAutomationAnalytics,
  createAutomationGuardStore, formatAutomationErrorResponse, generateAutomationRunId,
  isAutomationType, runGeminiAutomation, validateAutomationInput,
} from './automationHelpers.ts';
import {
  verifyOptionalBearerToken, getAuthFailurePayload, getServerFirestore,
  checkServerIsAdmin, withFirestoreTimeout,
} from './firebaseAdmin.ts';

export function mountAutomation(app: express.Express, getGeminiClient: () => GoogleGenAI | null) {
  const guard = createAutomationGuardStore({
    rateLimitMax: Math.min(120, Math.max(1, Number(process.env.AUTOMATION_RATE_LIMIT_MAX) || 15)),
  });

  // A visitor's confirmation alone must never authorize use of the owner's connectors.
  const ownerOnly: express.RequestHandler = async (req, res, next) => {
    try {
      const auth = await verifyOptionalBearerToken(req.headers.authorization);
      if (!auth.valid || !auth.decoded?.uid) {
        const failure = getAuthFailurePayload(auth);
        res.status(failure.status).json(failure.body);
        return;
      }
      if (!await checkServerIsAdmin(getServerFirestore(), auth.decoded.uid)) {
        res.status(403).json({ ok: false, error: 'Owner access required.' });
        return;
      }
      next();
    } catch {
      res.status(503).json({ ok: false, error: 'Owner verification unavailable.' });
    }
  };
  app.use('/api/kl-automate/integrations', (req, res, next) =>
    req.method === 'GET' ? next() : ownerOnly(req, res, next));
  app.post('/api/kl-automate/workflows/execute', (req, res, next) => {
    const nodes = req.body?.nodes;
    if (Array.isArray(nodes) && nodes.some(n => n?.type === 'email')) {
      return ownerOnly(req, res, next);
    }
    next();
  });
  app.use('/api/kl-automate', createKLAutomateRouter({ getGeminiClient }));

  app.get('/api/automation/analytics', ownerOnly, async (_req, res) => {
    try {
      const db = getServerFirestore();
      if (!db) throw new Error();
      const [runs, enquiries] = await withFirestoreTimeout(Promise.all([
        db.collection('automation_runs').orderBy('createdAt', 'desc').limit(300).get(),
        db.collection('contact_messages').orderBy('createdAt', 'desc').limit(300).get(),
      ]), 3500);
      res.json({ ok: true, analytics: computeAutomationAnalytics({
        runs: runs.docs.map(d => d.data()), enquiries: enquiries.docs.map(d => d.data()),
      }) });
    } catch {
      res.status(503).json({ ok: false, error: 'Analytics unavailable.' });
    }
  });

  app.get('/api/automation/history', async (req, res) => {
    try {
      const auth = await verifyOptionalBearerToken(req.headers.authorization);
      if (!auth.valid || !auth.decoded?.uid) {
        const failure = getAuthFailurePayload(auth);
        res.status(failure.status).json(failure.body);
        return;
      }
      const db = getServerFirestore();
      if (!db) throw new Error();
      const snap = await withFirestoreTimeout(db.collection('automation_runs')
        .where('userId', '==', auth.decoded.uid).limit(300).get(), 3000);
      const runs = snap.docs.map(d => d.data()).filter(r => isAutomationType(r.automationType))
        .map(r => ({ ...r, createdAt: String(r.createdAtIso || r.createdAt?.toDate?.()?.toISOString() || '') }))
        .sort((a,b) => b.createdAt.localeCompare(a.createdAt)).slice(0,50);
      res.json({ ok: true, runs });
    } catch {
      res.status(503).json({ ok: false, error: 'History unavailable.' });
    }
  });

  app.post('/api/automation/:type', async (req, res) => {
    const type = req.params.type;
    if (!isAutomationType(type)) {
      res.status(404).json({ ok: false, error: 'Unknown automation.' });
      return;
    }
    const controller = new AbortController();
    res.once('close', () => { if (!res.writableEnded) controller.abort(); });
    let lock = '';
    let succeeded = false;
    try {
      const input = validateAutomationInput(type, req.body);
      if (!input.ok || !input.data) {
        res.status(input.status).json({ ok: false, error: input.error });
        return;
      }
      const auth = await verifyOptionalBearerToken(req.headers.authorization);
      if (auth.provided && !auth.valid) {
        const failure = getAuthFailurePayload(auth);
        res.status(failure.status).json(failure.body);
        return;
      }
      const uid = auth.decoded?.uid;
      const key = uid ? 'uid:' + uid : 'ip:' + req.ip;
      const rate = guard.checkRateLimit(key);
      if (!rate.allowed) {
        res.status(429).json({ ok: false, error: 'Rate limit reached.', retryAfterSeconds: rate.retryAfterSeconds });
        return;
      }
      const fingerprint = buildAutomationFingerprint(type, key, JSON.stringify(input.data));
      if (!guard.tryAcquireDuplicateLock(fingerprint).acquired) {
        res.status(409).json({ ok: false, error: 'Duplicate request. Please wait.' });
        return;
      }
      lock = fingerprint;
      const runId = generateAutomationRunId(type);
      const started = Date.now();
      const result = await runGeminiAutomation({
        aiClient: getGeminiClient(), type, validatedData: input.data, signal: controller.signal,
        timeoutMs: Math.max(3000, Math.min(25000, Number(process.env.AUTOMATION_TIMEOUT_MS) || 25000)),
      }).then(value => ({ value }), error => ({ failure: formatAutomationErrorResponse(error) }));
      succeeded = 'value' in result;
      const createdAt = new Date().toISOString();
      const executionTime = Date.now() - started;
      let historySaved = false;
      if (uid) {
        try {
          const db = getServerFirestore();
          if (db) {
            const record = buildAutomationRunRecord({
              runId, type, userId: uid, executionTimeMs: executionTime, nowIso: createdAt,
              executionStatus: succeeded ? 'success' : 'error',
              consentToStorePayload: input.consentToStorePayload,
              inputText: input.rawInputSummary, output: 'value' in result ? result.value.output : undefined,
            });
            await withFirestoreTimeout(db.collection('automation_runs').doc(runId)
              .set({ ...record, createdAt: FieldValue.serverTimestamp() }), 2000);
            historySaved = true;
          }
        } catch { console.warn('Automation history unavailable', runId); }
      }
      if ('failure' in result) {
        res.status(result.failure.status).json({ ok: false, ...result.failure });
        return;
      }
      res.json({ ok: true, runId, automationType: type, executionTime, createdAt, historySaved,
        output: result.value.output, model: result.value.model });
    } catch {
      res.status(500).json({ ok: false, error: 'Unable to process automation.' });
    } finally {
      if (lock) guard.releaseDuplicateLock(lock, succeeded);
    }
  });
}
