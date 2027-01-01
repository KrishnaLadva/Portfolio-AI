import crypto from 'node:crypto';
import express from 'express';
import type { GoogleGenAI } from '@google/genai';
import { FieldValue } from 'firebase-admin/firestore';
import { KL_AUTOMATE_TOOLS } from '../../src/config/klAutomateTools.ts';
import {
  DEFAULT_AUTOMATION_RATE_LIMIT_MAX,
  DEFAULT_AUTOMATION_TIMEOUT_MS,
  createAutomationGuardStore,
  formatAutomationErrorResponse,
} from '../automationHelpers.ts';
import {
  checkServerIsAdmin,
  getAuthFailurePayload,
  getServerFirestore,
  isFirestoreIamInCooldown,
  isFirebaseIamOrCredentialError,
  markFirestoreIamUnavailable,
  verifyOptionalBearerToken,
  withFirestoreTimeout,
} from '../firebaseAdmin.ts';
import {
  dispatchConfirmedN8nWebhook,
  getIntegrationsStatus,
  sendConfirmedResendEmail,
} from './integrations.ts';
import { logTiming } from './timingLogger.ts';
import {
  isKLToolId,
  resolveKLAutomateModelName,
  runKLToolWithGemini,
  validateKLToolInput,
} from './toolSpecs.ts';
import { executeWorkflowDAG, validateWorkflowGraph, type WorkflowEdge, type WorkflowNode } from './workflowEngine.ts';

function getClientIp(req: express.Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function getSafeFirestore() {
  try {
    return getServerFirestore();
  } catch {
    return null;
  }
}

export function createKLAutomateRouter(deps: {
  getGeminiClient: () => GoogleGenAI | null;
}) {
  const router = express.Router();
  const parsedRate = Number(process.env.AUTOMATION_RATE_LIMIT_MAX);
  const guard = createAutomationGuardStore({
    rateLimitMax: Number.isFinite(parsedRate) && parsedRate > 0 ? Math.min(120, Math.floor(parsedRate)) : DEFAULT_AUTOMATION_RATE_LIMIT_MAX,
  });
  const parsedTimeout = Number(process.env.AUTOMATION_TIMEOUT_MS);
  // Keep total server wall-clock budget <= 25s so client (45s) and gateway (~60s) always receive JSON errors first.
  const timeoutMs =
    Number.isFinite(parsedTimeout) && parsedTimeout >= 3000
      ? Math.min(25_000, Math.floor(parsedTimeout))
      : Math.min(25_000, DEFAULT_AUTOMATION_TIMEOUT_MS);

  // In-memory recent error ring buffer (sanitized, no prompts/keys) so admin analytics can report recent API errors even if Firestore IAM is unavailable.
  const recentMemoryErrors: Array<{
    errorId: string;
    toolId: string;
    statusCode: number;
    code: string;
    message: string;
    createdAt: string;
  }> = [];

  async function recordErrorReport(params: {
    toolId: string;
    statusCode: number;
    code?: string;
    message: string;
  }) {
    const errorId = `err_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const safeCode = (params.code || `HTTP_${params.statusCode}`).slice(0, 40);
    const safeMessage = params.message.replace(/\0/g, '').slice(0, 260);
    const createdAt = new Date().toISOString();

    recentMemoryErrors.unshift({
      errorId,
      toolId: params.toolId.slice(0, 50),
      statusCode: params.statusCode,
      code: safeCode,
      message: safeMessage,
      createdAt,
    });
    if (recentMemoryErrors.length > 50) recentMemoryErrors.pop();

    if (isFirestoreIamInCooldown()) return;
    const adminDb = getSafeFirestore();
    if (!adminDb) return;
    const startedAt = Date.now();
    try {
      await withFirestoreTimeout(
        adminDb
          .collection('kl_error_reports')
          .doc(errorId)
          .set({
            errorId,
            toolId: params.toolId.slice(0, 50),
            statusCode: params.statusCode,
            code: safeCode,
            message: safeMessage,
            createdAt: FieldValue.serverTimestamp(),
          }),
        1500,
      );
      logTiming({ phase: 'firebase.errorReport', route: params.toolId, durationMs: Date.now() - startedAt, status: 'ok' });
    } catch (err) {
      if (isFirebaseIamOrCredentialError(err)) markFirestoreIamUnavailable();
      logTiming({ phase: 'firebase.errorReport', route: params.toolId, durationMs: Date.now() - startedAt, status: 'skipped', code: isFirebaseIamOrCredentialError(err) ? 'IAM_DENIED' : 'WRITE_ERR' });
    }
  }

  async function persistRunSafely(params: {
    runId: string;
    userId: string;
    automationType: string;
    executionStatus: 'success' | 'error';
    executionTimeMs: number;
    consentToStorePayload: boolean;
    inputText?: string;
    output?: unknown;
    errorMessage?: string;
    reqId?: string;
  }): Promise<boolean> {
    if (!params.userId) return false;
    if (isFirestoreIamInCooldown()) {
      logTiming({ reqId: params.reqId, route: params.automationType, phase: 'firebase.persistRun', durationMs: 0, status: 'skipped', code: 'IAM_COOLDOWN' });
      return false;
    }
    const adminDb = getSafeFirestore();
    if (!adminDb) return false;
    const startedAt = Date.now();
    try {
      const payload: Record<string, unknown> = {
        runId: params.runId.slice(0, 120),
        userId: params.userId.slice(0, 128),
        automationType: params.automationType.slice(0, 40),
        executionStatus: params.executionStatus,
        executionTime: Math.max(0, Math.round(params.executionTimeMs)),
        consentToStorePayload: params.consentToStorePayload,
        createdAt: FieldValue.serverTimestamp(),
      };
      if (params.consentToStorePayload) {
        if (params.inputText) payload.inputText = params.inputText.slice(0, 4000);
        if (params.output !== undefined) {
          const serialized = typeof params.output === 'string' ? params.output : JSON.stringify(params.output);
          payload.outputPayload = serialized.slice(0, 8000);
        }
      }
      if (params.executionStatus === 'error' && params.errorMessage) {
        payload.errorMessage = params.errorMessage.slice(0, 300);
      }
      await withFirestoreTimeout(
        adminDb.collection('automation_runs').doc(params.runId).set(payload),
        1500,
      );
      logTiming({ reqId: params.reqId, route: params.automationType, phase: 'firebase.persistRun', durationMs: Date.now() - startedAt, status: 'ok' });
      return true;
    } catch (err) {
      const iam = isFirebaseIamOrCredentialError(err);
      if (iam) markFirestoreIamUnavailable();
      logTiming({ reqId: params.reqId, route: params.automationType, phase: 'firebase.persistRun', durationMs: Date.now() - startedAt, status: 'skipped', code: iam ? 'IAM_DENIED' : 'WRITE_ERR' });
      return false;
    }
  }

  // 1. Tool catalog & readiness
  router.get('/tools', (_req, res) => {
    const geminiConfigured = Boolean(deps.getGeminiClient());
    const configuredEnvModel = (process.env.GEMINI_AUTOMATION_MODEL || process.env.GEMINI_MODEL || '').trim() || null;
    res.json({
      ok: true,
      model: resolveKLAutomateModelName(),
      configuredEnvModel,
      geminiConfigured,
      timeoutMs,
      tools: KL_AUTOMATE_TOOLS,
    });
  });

  // 2. Execute any of the 12 Gemini AI tools (supports AbortController cancellation)
  router.post('/tools/:toolId', async (req, res) => {
    const rawToolId = String(req.params.toolId || '').trim();
    if (!isKLToolId(rawToolId)) {
      res.status(404).json({ ok: false, error: `Unknown tool "${rawToolId}".` });
      return;
    }

    const reqId = `req_${Date.now().toString(36)}_${crypto.randomBytes(2).toString('hex')}`;
    const routeStartedAt = Date.now();
    const authCheck = await verifyOptionalBearerToken(req.headers.authorization);
    if (authCheck.provided) {
      logTiming({ reqId, route: rawToolId, phase: 'auth.verify', durationMs: authCheck.durationMs ?? 0, status: authCheck.valid ? 'ok' : 'invalid', code: authCheck.errorCode });
    }
    if (authCheck.provided && !authCheck.valid) {
      const failure = getAuthFailurePayload(authCheck);
      res.status(failure.status).json(failure.body);
      return;
    }

    const userId = authCheck.valid && authCheck.decoded?.uid ? authCheck.decoded.uid : '';
    const requesterKey = userId ? `uid:${userId}` : `ip:${getClientIp(req)}`;
    const rate = guard.checkRateLimit(requesterKey);
    if (!rate.allowed) {
      res.status(429).json({
        ok: false,
        code: 'RATE_LIMITED',
        error: `Rate limit reached. Please wait ${rate.retryAfterSeconds}s before trying again.`,
        retryAfterSeconds: rate.retryAfterSeconds,
      });
      return;
    }

    const validation = validateKLToolInput(rawToolId, req.body);
    if (!validation.ok) {
      res.status(validation.status).json({ ok: false, code: 'INVALID_INPUT', error: validation.error });
      return;
    }

    const abortController = new AbortController();
    const handleClientClose = () => {
      if (!res.writableEnded) abortController.abort();
    };
    res.on('close', handleClientClose);

    const runId = `kla_${rawToolId.replace(/-/g, '_')}_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const startedAt = Date.now();

    try {
      const result = await runKLToolWithGemini({
        aiClient: deps.getGeminiClient(),
        validated: validation.data,
        signal: abortController.signal,
        timeoutMs,
        reqId,
      });

      const historySaved = await persistRunSafely({
        runId,
        userId,
        automationType: rawToolId,
        executionStatus: 'success',
        executionTimeMs: result.executionTimeMs,
        consentToStorePayload: validation.data.consentToStorePayload,
        inputText: validation.data.rawInputForStorage,
        output: result.output,
        reqId,
      });

      logTiming({ reqId, route: rawToolId, phase: 'http.total', durationMs: Date.now() - routeStartedAt, status: 200, model: result.model });

      if (!res.headersSent) {
        res.status(200).json({
          ok: true,
          runId,
          toolId: rawToolId,
          executionStatus: 'success',
          executionTime: result.executionTimeMs,
          model: result.model,
          primaryModel: result.primaryModel,
          fallbackUsed: result.fallbackUsed,
          ...(result.fallbackReason ? { fallbackReason: result.fallbackReason } : {}),
          historySaved,
          createdAt: new Date().toISOString(),
          output: result.output,
        });
      }
    } catch (error) {
      const elapsed = Math.max(1, Date.now() - startedAt);
      const errObj = error as { code?: string; status?: number; message?: string };
      if (errObj?.code === 'CANCELLED' || abortController.signal.aborted) {
        logTiming({ reqId, route: rawToolId, phase: 'http.total', durationMs: Date.now() - routeStartedAt, status: 499, code: 'CANCELLED' });
        if (!res.headersSent) {
          res.status(499).json({ ok: false, code: 'CANCELLED', error: 'Request cancelled.' });
        }
        return;
      }

      const formatted = formatAutomationErrorResponse(error);
      // Fire-and-forget telemetry writes so error responses are never delayed by optional Firestore IAM errors.
      void recordErrorReport({
        toolId: rawToolId,
        statusCode: formatted.status,
        code: formatted.code,
        message: formatted.error,
      });
      if (userId) {
        void persistRunSafely({
          runId,
          userId,
          automationType: rawToolId,
          executionStatus: 'error',
          executionTimeMs: elapsed,
          consentToStorePayload: validation.data.consentToStorePayload,
          inputText: validation.data.rawInputForStorage,
          errorMessage: formatted.error,
          reqId,
        });
      }

      logTiming({ reqId, route: rawToolId, phase: 'http.total', durationMs: Date.now() - routeStartedAt, status: formatted.status, code: formatted.code });

      if (!res.headersSent) {
        res.status(formatted.status).json({
          ok: false,
          runId,
          toolId: rawToolId,
          executionStatus: 'error',
          executionTime: elapsed,
          code: formatted.code,
          error: formatted.error,
        });
      }
    } finally {
      res.off('close', handleClientClose);
    }
  });

  // 3. External Integrations (honest status + confirmation-gated actions)
  router.get('/integrations', (_req, res) => {
    res.json({ ok: true, integrations: getIntegrationsStatus() });
  });

  router.post('/integrations/execute-email', async (req, res) => {
    const authCheck = await verifyOptionalBearerToken(req.headers.authorization);
    if (!authCheck.provided || !authCheck.valid || !authCheck.decoded?.uid) {
      const failure = getAuthFailurePayload(authCheck, 'Please sign in before sending confirmed emails.');
      res.status(failure.status).json(failure.body);
      return;
    }
    const { to, subject, body, confirmed } = (req.body ?? {}) as Record<string, unknown>;
    const result = await sendConfirmedResendEmail({
      to: String(to ?? ''),
      subject: String(subject ?? ''),
      body: String(body ?? ''),
      confirmed: confirmed === true,
      senderUid: authCheck.decoded.uid,
    });
    if (!result.ok) {
      await recordErrorReport({ toolId: 'integration:resend', statusCode: result.status, message: result.error });
      res.status(result.status).json({ ok: false, error: result.error });
      return;
    }
    res.json({ ok: true, messageId: result.messageId });
  });

  router.post('/integrations/n8n-webhook', async (req, res) => {
    const authCheck = await verifyOptionalBearerToken(req.headers.authorization);
    if (!authCheck.provided || !authCheck.valid || !authCheck.decoded?.uid) {
      const failure = getAuthFailurePayload(authCheck, 'Please sign in before dispatching to n8n.');
      res.status(failure.status).json(failure.body);
      return;
    }
    const { payload, confirmed } = (req.body ?? {}) as Record<string, unknown>;
    const safePayload =
      payload && typeof payload === 'object' && !Array.isArray(payload)
        ? (payload as Record<string, unknown>)
        : { message: String(payload ?? '') };
    const result = await dispatchConfirmedN8nWebhook({
      payload: { ...safePayload, triggeredBy: authCheck.decoded.uid, triggeredAt: new Date().toISOString() },
      confirmed: confirmed === true,
    });
    if (!result.ok) {
      await recordErrorReport({ toolId: 'integration:n8n', statusCode: result.status, message: result.error });
      res.status(result.status).json({ ok: false, error: result.error });
      return;
    }
    res.json({ ok: true, statusCode: result.statusCode, responsePreview: result.responsePreview });
  });

  // 4. Workflow Builder validation & real execution
  router.post('/workflows/validate', (req, res) => {
    const { nodes, edges } = (req.body ?? {}) as { nodes?: unknown; edges?: unknown };
    const result = validateWorkflowGraph(nodes, edges);
    res.status(result.valid ? 200 : 400).json({ ok: result.valid, validation: result });
  });

  router.post('/workflows/execute', async (req, res) => {
    const authCheck = await verifyOptionalBearerToken(req.headers.authorization);
    if (authCheck.provided && !authCheck.valid) {
      const failure = getAuthFailurePayload(authCheck);
      res.status(failure.status).json(failure.body);
      return;
    }

    const userId = authCheck.valid && authCheck.decoded?.uid ? authCheck.decoded.uid : '';
    const rate = guard.checkRateLimit(userId ? `uid:${userId}` : `ip:${getClientIp(req)}`);
    if (!rate.allowed) {
      res.status(429).json({
        ok: false,
        error: `Rate limit reached. Please wait ${rate.retryAfterSeconds}s before running again.`,
      });
      return;
    }

    const { nodes, edges, initialInput, confirmedExternalActions, consentToStorePayload } = (req.body ?? {}) as {
      nodes?: WorkflowNode[];
      edges?: WorkflowEdge[];
      initialInput?: string;
      confirmedExternalActions?: boolean;
      consentToStorePayload?: boolean;
    };

    const abortController = new AbortController();
    const handleWorkflowClose = () => {
      if (!res.writableEnded) abortController.abort();
    };
    res.on('close', handleWorkflowClose);

    let outcome: Awaited<ReturnType<typeof executeWorkflowDAG>>;
    try {
      outcome = await executeWorkflowDAG({
        nodes: Array.isArray(nodes) ? nodes : [],
        edges: Array.isArray(edges) ? edges : [],
        initialInput: typeof initialInput === 'string' ? initialInput.slice(0, 8000) : '',
        aiClient: deps.getGeminiClient(),
        adminDb: getSafeFirestore(),
        userId,
        confirmedExternalActions: confirmedExternalActions === true,
        consentToStorePayload: consentToStorePayload === true,
        signal: abortController.signal,
      });
    } catch (error) {
      const formatted = formatAutomationErrorResponse(error);
      await recordErrorReport({
        toolId: 'workflow',
        statusCode: formatted.status,
        code: formatted.code,
        message: formatted.error,
      });
      if (!res.headersSent) {
        res.status(abortController.signal.aborted ? 499 : formatted.status).json({
          ok: false,
          code: abortController.signal.aborted ? 'CANCELLED' : formatted.code,
          error: abortController.signal.aborted ? 'Workflow cancelled.' : formatted.error,
        });
      }
      return;
    } finally {
      res.off('close', handleWorkflowClose);
    }

    if (userId) {
      await persistRunSafely({
        runId: `klwf_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
        userId,
        automationType: 'workflow',
        executionStatus: outcome.ok ? 'success' : 'error',
        executionTimeMs: outcome.totalDurationMs,
        consentToStorePayload: consentToStorePayload === true,
        output: consentToStorePayload === true ? outcome.finalOutput : undefined,
        errorMessage: outcome.ok ? undefined : outcome.validation.errors[0] || 'Workflow step failed',
      });
    }

    if (!res.headersSent) {
      res.status(outcome.validation.valid ? 200 : 400).json(outcome);
    }
  });

  // 5. User-scoped Saved Workflows (Firestore: kl_workflows)
  router.get('/workflows', async (req, res) => {
    const authCheck = await verifyOptionalBearerToken(req.headers.authorization);
    if (!authCheck.provided || !authCheck.valid || !authCheck.decoded?.uid) {
      const failure = getAuthFailurePayload(authCheck, 'Authentication required to load saved workflows.');
      res.status(failure.status).json({ ...failure.body, workflows: [] });
      return;
    }
    const adminDb = getSafeFirestore();
    if (!adminDb) {
      res.status(503).json({ ok: false, code: 'backend-firestore-unavailable', error: 'Database unavailable.', workflows: [] });
      return;
    }
    try {
      const snap = await withFirestoreTimeout(
        adminDb
          .collection('kl_workflows')
          .where('userId', '==', authCheck.decoded.uid)
          .limit(30)
          .get(),
        3000,
      );
      const workflows = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name || 'Untitled Workflow'),
          description: String(data.description || ''),
          nodes: Array.isArray(data.nodes) ? data.nodes : [],
          edges: Array.isArray(data.edges) ? data.edges : [],
          updatedAt:
            data.updatedAt && typeof data.updatedAt.toDate === 'function'
              ? data.updatedAt.toDate().toISOString()
              : '',
        };
      });
      res.json({ ok: true, workflows });
    } catch (err) {
      if (isFirebaseIamOrCredentialError(err)) {
        markFirestoreIamUnavailable();
        res.status(503).json({ ok: false, code: 'backend-firestore-unavailable', error: 'Database unavailable.', workflows: [] });
        return;
      }
      res.status(500).json({ ok: false, error: 'Failed to load workflows.', workflows: [] });
    }
  });

  router.post('/workflows', async (req, res) => {
    const authCheck = await verifyOptionalBearerToken(req.headers.authorization);
    if (!authCheck.provided || !authCheck.valid || !authCheck.decoded?.uid) {
      const failure = getAuthFailurePayload(authCheck, 'Sign in required to save workflows.');
      res.status(failure.status).json(failure.body);
      return;
    }
    const { id, name, description, nodes, edges } = (req.body ?? {}) as Record<string, unknown>;
    const cleanName = typeof name === 'string' ? name.trim().slice(0, 100) : '';
    if (cleanName.length < 2) {
      res.status(400).json({ ok: false, error: 'Workflow name must be at least 2 characters.' });
      return;
    }
    const validation = validateWorkflowGraph(nodes, edges);
    if (!validation.valid) {
      res.status(400).json({ ok: false, error: validation.errors[0] || 'Invalid workflow graph.' });
      return;
    }

    const adminDb = getSafeFirestore();
    if (!adminDb) {
      res.status(503).json({ ok: false, code: 'backend-firestore-unavailable', error: 'Database unavailable.' });
      return;
    }

    const workflowId =
      typeof id === 'string' && /^[a-zA-Z0-9_-]{4,80}$/.test(id)
        ? id
        : `wf_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;

    try {
      const ref = adminDb.collection('kl_workflows').doc(workflowId);
      const existing = await withFirestoreTimeout(ref.get(), 3000);
      if (existing.exists && existing.data()?.userId !== authCheck.decoded.uid) {
        res.status(403).json({ ok: false, error: 'You cannot overwrite another user workflow.' });
        return;
      }
      await withFirestoreTimeout(
        ref.set({
          id: workflowId,
          userId: authCheck.decoded.uid,
          name: cleanName,
          description: typeof description === 'string' ? description.trim().slice(0, 400) : '',
          nodes,
          edges,
          ...(existing.exists ? {} : { createdAt: FieldValue.serverTimestamp() }),
          updatedAt: FieldValue.serverTimestamp(),
        }, { merge: true }),
        3000,
      );
      res.status(existing.exists ? 200 : 201).json({ ok: true, id: workflowId });
    } catch (err) {
      if (isFirebaseIamOrCredentialError(err)) {
        markFirestoreIamUnavailable();
        res.status(503).json({ ok: false, code: 'backend-firestore-unavailable', error: 'Database permissions unavailable.' });
        return;
      }
      res.status(500).json({ ok: false, error: 'Failed to save workflow.' });
    }
  });

  router.delete('/workflows/:id', async (req, res) => {
    const authCheck = await verifyOptionalBearerToken(req.headers.authorization);
    if (!authCheck.provided || !authCheck.valid || !authCheck.decoded?.uid) {
      const failure = getAuthFailurePayload(authCheck, 'Sign in required.');
      res.status(failure.status).json(failure.body);
      return;
    }
    const wfId = String(req.params.id || '').trim();
    if (!/^[a-zA-Z0-9_-]{4,80}$/.test(wfId)) {
      res.status(400).json({ ok: false, error: 'Invalid workflow ID.' });
      return;
    }
    const adminDb = getSafeFirestore();
    if (!adminDb) {
      res.status(503).json({ ok: false, code: 'backend-firestore-unavailable', error: 'Database unavailable.' });
      return;
    }
    try {
      const ref = adminDb.collection('kl_workflows').doc(wfId);
      const snap = await withFirestoreTimeout(ref.get(), 3000);
      if (!snap.exists) {
        res.status(404).json({ ok: false, error: 'Workflow not found.' });
        return;
      }
      if (snap.data()?.userId !== authCheck.decoded.uid) {
        res.status(403).json({ ok: false, error: 'You can only delete your own workflows.' });
        return;
      }
      await withFirestoreTimeout(ref.delete(), 3000);
      res.json({ ok: true });
    } catch (err) {
      if (isFirebaseIamOrCredentialError(err)) {
        markFirestoreIamUnavailable();
        res.status(503).json({ ok: false, code: 'backend-firestore-unavailable', error: 'Database permissions unavailable.' });
        return;
      }
      res.status(500).json({ ok: false, error: 'Failed to delete workflow.' });
    }
  });

  // 6. User Preferences & Favourite Tools (Firestore: kl_user_preferences)
  router.get('/preferences', async (req, res) => {
    const authCheck = await verifyOptionalBearerToken(req.headers.authorization);
    if (authCheck.provided) {
      logTiming({ route: 'GET /preferences', phase: 'auth.verify', durationMs: authCheck.durationMs ?? 0, status: authCheck.valid ? 'ok' : 'invalid', code: authCheck.errorCode });
    }
    if (!authCheck.provided || !authCheck.valid || !authCheck.decoded?.uid) {
      const failure = getAuthFailurePayload(authCheck, 'Sign in required.');
      res.status(failure.status).json(failure.body);
      return;
    }
    if (isFirestoreIamInCooldown()) {
      res.status(503).json({
        ok: false,
        code: 'backend-firestore-unavailable',
        error: 'Cloud preferences storage is unavailable in this environment. Browser preferences remain active.',
      });
      return;
    }
    const adminDb = getSafeFirestore();
    if (!adminDb) {
      res.status(503).json({ ok: false, code: 'backend-firestore-unavailable', error: 'Database unavailable.' });
      return;
    }
    const startedAt = Date.now();
    try {
      const snap = await withFirestoreTimeout(
        adminDb.collection('kl_user_preferences').doc(authCheck.decoded.uid).get(),
        3000,
      );
      logTiming({ route: 'GET /preferences', phase: 'firebase.get', durationMs: Date.now() - startedAt, status: 200 });
      const data = snap.exists ? snap.data() ?? {} : {};
      res.json({
        ok: true,
        preferences: {
          favoriteToolIds: Array.isArray(data.favoriteToolIds)
            ? data.favoriteToolIds.filter((x): x is string => typeof x === 'string' && isKLToolId(x))
            : [],
          defaultConsentToSave: data.defaultConsentToSave === true,
          defaultTone: typeof data.defaultTone === 'string' ? data.defaultTone : 'professional',
        },
      });
    } catch (err) {
      const iam = isFirebaseIamOrCredentialError(err);
      if (iam) markFirestoreIamUnavailable();
      logTiming({ route: 'GET /preferences', phase: 'firebase.get', durationMs: Date.now() - startedAt, status: iam ? 503 : 500, code: iam ? 'IAM_DENIED' : 'READ_ERR' });
      if (iam) {
        res.status(503).json({
          ok: false,
          code: 'backend-firestore-unavailable',
          error: 'Server Firestore permissions are unavailable in this environment. Using local browser preferences.',
        });
        return;
      }
      res.status(500).json({ ok: false, code: 'PREFERENCES_LOAD_FAILED', error: 'Failed to load preferences.' });
    }
  });

  router.put('/preferences', async (req, res) => {
    const authCheck = await verifyOptionalBearerToken(req.headers.authorization);
    if (authCheck.provided) {
      logTiming({ route: 'PUT /preferences', phase: 'auth.verify', durationMs: authCheck.durationMs ?? 0, status: authCheck.valid ? 'ok' : 'invalid', code: authCheck.errorCode });
    }
    if (!authCheck.provided || !authCheck.valid || !authCheck.decoded?.uid) {
      const failure = getAuthFailurePayload(authCheck, 'Sign in required.');
      res.status(failure.status).json(failure.body);
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const rawFavs = Array.isArray(body.favoriteToolIds) ? body.favoriteToolIds : [];
    const favoriteToolIds = [...new Set(rawFavs.filter((x): x is string => typeof x === 'string' && isKLToolId(x)))].slice(0, 12);
    const defaultConsentToSave = body.defaultConsentToSave === true;
    const defaultTone = typeof body.defaultTone === 'string' ? body.defaultTone.slice(0, 30) : 'professional';

    if (isFirestoreIamInCooldown()) {
      res.status(503).json({
        ok: false,
        code: 'backend-firestore-unavailable',
        error: 'Cloud preferences storage is unavailable in this environment. Saved locally instead.',
      });
      return;
    }
    const adminDb = getSafeFirestore();
    if (!adminDb) {
      res.status(503).json({ ok: false, code: 'backend-firestore-unavailable', error: 'Database unavailable.' });
      return;
    }
    const startedAt = Date.now();
    try {
      await withFirestoreTimeout(
        adminDb.collection('kl_user_preferences').doc(authCheck.decoded.uid).set({
          userId: authCheck.decoded.uid,
          favoriteToolIds,
          defaultConsentToSave,
          defaultTone,
          updatedAt: FieldValue.serverTimestamp(),
        }),
        3000,
      );
      logTiming({ route: 'PUT /preferences', phase: 'firebase.set', durationMs: Date.now() - startedAt, status: 200 });
      res.json({ ok: true, preferences: { favoriteToolIds, defaultConsentToSave, defaultTone } });
    } catch (err) {
      const iam = isFirebaseIamOrCredentialError(err);
      if (iam) markFirestoreIamUnavailable();
      logTiming({ route: 'PUT /preferences', phase: 'firebase.set', durationMs: Date.now() - startedAt, status: iam ? 503 : 500, code: iam ? 'IAM_DENIED' : 'WRITE_ERR' });
      if (iam) {
        res.status(503).json({
          ok: false,
          code: 'backend-firestore-unavailable',
          error: 'Server Firestore permissions are unavailable in this environment. Preferences remain saved in your browser.',
        });
        return;
      }
      res.status(500).json({ ok: false, code: 'PREFERENCES_SAVE_FAILED', error: 'Failed to save preferences.' });
    }
  });

  // 7. Admin-Only Extended Analytics + Tool Popularity + API Error Reports
  router.get('/admin/analytics', async (req, res) => {
    const authCheck = await verifyOptionalBearerToken(req.headers.authorization);
    if (!authCheck.provided || !authCheck.valid || !authCheck.decoded?.uid) {
      const failure = getAuthFailurePayload(authCheck, 'Authentication required.');
      res.status(failure.status).json(failure.body);
      return;
    }
    const adminDb = getSafeFirestore();
    if (!adminDb) {
      res.status(503).json({ ok: false, code: 'backend-firestore-unavailable', error: 'Database unavailable.' });
      return;
    }
    const isAdmin = await checkServerIsAdmin(adminDb, authCheck.decoded.uid);
    if (!isAdmin) {
      res.status(403).json({ ok: false, error: 'Admin privileges required.' });
      return;
    }

    try {
      const [runsSnap, errorsSnap] = await Promise.all([
        withFirestoreTimeout(adminDb.collection('automation_runs').orderBy('createdAt', 'desc').limit(300).get(), 3000),
        withFirestoreTimeout(adminDb.collection('kl_error_reports').orderBy('createdAt', 'desc').limit(40).get(), 3000).catch(() => null),
      ]);

      const toolCounts: Record<string, number> = {};
      for (const docSnap of runsSnap.docs) {
        const t = String(docSnap.data().automationType || 'unknown');
        toolCounts[t] = (toolCounts[t] ?? 0) + 1;
      }
      const toolPopularity = Object.entries(toolCounts)
        .map(([toolId, count]) => ({ toolId, count }))
        .sort((a, b) => b.count - a.count);

      const errorReports = errorsSnap
        ? errorsSnap.docs.map((d) => {
            const data = d.data();
            return {
              errorId: String(data.errorId || d.id),
              toolId: String(data.toolId || 'unknown'),
              statusCode: Number(data.statusCode || 500),
              code: String(data.code || 'ERROR'),
              message: String(data.message || ''),
              createdAt:
                data.createdAt && typeof data.createdAt.toDate === 'function'
                  ? data.createdAt.toDate().toISOString()
                  : '',
            };
          })
        : recentMemoryErrors;

      res.json({
        ok: true,
        toolPopularity,
        errorReports,
        totalTrackedRuns: runsSnap.size,
      });
    } catch (err) {
      if (isFirebaseIamOrCredentialError(err)) {
        markFirestoreIamUnavailable();
        res.status(503).json({ ok: false, code: 'backend-firestore-unavailable', error: 'Database permissions unavailable.' });
        return;
      }
      res.status(500).json({ ok: false, error: 'Failed to load KL Automate analytics.' });
    }
  });

  // 8. Owner-scoped Personal Run History (Firestore: automation_runs)
  router.get('/history', async (req, res) => {
    const authCheck = await verifyOptionalBearerToken(req.headers.authorization);
    if (!authCheck.provided || !authCheck.valid || !authCheck.decoded?.uid) {
      const failure = getAuthFailurePayload(authCheck, 'Sign in required to view your run history.');
      res.status(failure.status).json({ ...failure.body, runs: [] });
      return;
    }

    const adminDb = getSafeFirestore();
    if (!adminDb) {
      res.status(503).json({
        ok: false,
        code: 'backend-firestore-unavailable',
        error: 'Server history database access is unavailable in this environment.',
        runs: [],
      });
      return;
    }

    try {
      // Query strictly by userId without composite-index dependency, then sort newest first in JS.
      const snap = await adminDb
        .collection('automation_runs')
        .where('userId', '==', authCheck.decoded.uid)
        .limit(80)
        .get();

      const runs = snap.docs
        .map((docSnap) => {
          const data = docSnap.data();
          let createdAt = '';
          if (data.createdAt && typeof data.createdAt.toDate === 'function') {
            createdAt = data.createdAt.toDate().toISOString();
          } else if (typeof data.createdAt === 'string') {
            createdAt = data.createdAt;
          }
          const consent = data.consentToStorePayload === true;
          return {
            runId: String(data.runId || docSnap.id),
            automationType: String(data.automationType || 'unknown'),
            executionStatus: data.executionStatus === 'error' ? 'error' : 'success',
            executionTime: Number(data.executionTime || 0),
            consentToStorePayload: consent,
            inputText: consent && typeof data.inputText === 'string' ? data.inputText : undefined,
            outputPayload: consent && typeof data.outputPayload === 'string' ? data.outputPayload : undefined,
            errorMessage: typeof data.errorMessage === 'string' ? data.errorMessage : undefined,
            createdAt,
          };
        })
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
        .slice(0, 50);

      res.json({ ok: true, runs });
    } catch (err) {
      if (isFirebaseIamOrCredentialError(err)) {
        res.status(503).json({
          ok: false,
          code: 'backend-firestore-unavailable',
          error: 'Server history permissions are unavailable in this environment.',
          runs: [],
        });
        return;
      }
      res.status(500).json({ ok: false, error: 'Failed to load run history.', runs: [] });
    }
  });

  router.delete('/history/:runId', async (req, res) => {
    const authCheck = await verifyOptionalBearerToken(req.headers.authorization);
    if (!authCheck.provided || !authCheck.valid || !authCheck.decoded?.uid) {
      const failure = getAuthFailurePayload(authCheck, 'Sign in required to delete run history.');
      res.status(failure.status).json(failure.body);
      return;
    }

    const runId = String(req.params.runId || '').trim();
    if (!/^[a-zA-Z0-9_-]{3,128}$/.test(runId)) {
      res.status(400).json({ ok: false, error: 'Invalid run ID.' });
      return;
    }

    const adminDb = getSafeFirestore();
    if (!adminDb) {
      res.status(503).json({
        ok: false,
        code: 'backend-firestore-unavailable',
        error: 'Server history database access is unavailable.',
      });
      return;
    }

    try {
      const ref = adminDb.collection('automation_runs').doc(runId);
      const snap = await ref.get();
      if (!snap.exists) {
        res.status(404).json({ ok: false, error: 'History record not found.' });
        return;
      }
      if (snap.data()?.userId !== authCheck.decoded.uid) {
        res.status(403).json({ ok: false, error: 'You can only delete your own run history.' });
        return;
      }
      await ref.delete();
      res.json({ ok: true, deletedRunId: runId });
    } catch (err) {
      if (isFirebaseIamOrCredentialError(err)) {
        res.status(503).json({
          ok: false,
          code: 'backend-firestore-unavailable',
          error: 'Server history permissions are unavailable.',
        });
        return;
      }
      res.status(500).json({ ok: false, error: 'Failed to delete run history record.' });
    }
  });

  return router;
}
