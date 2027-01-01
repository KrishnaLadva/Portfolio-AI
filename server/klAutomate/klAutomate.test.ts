import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsvSafely } from './csvSafeParser.ts';
import {
  dispatchConfirmedN8nWebhook,
  getIntegrationsStatus,
  isValidConfiguredWebhookUrl,
  sendConfirmedResendEmail,
} from './integrations.ts';
import { KL_TOOL_IDS } from '../../src/config/klAutomateTools.ts';
import { resolveKLAutomateModelName, runKLToolWithGemini, validateKLToolInput } from './toolSpecs.ts';
import { evaluateSafeCondition, executeWorkflowDAG, validateWorkflowGraph } from './workflowEngine.ts';
import type { InteractionsClientLike } from '../automationHelpers.ts';
import {
  classifyAuthVerificationError,
  getAuthFailurePayload,
  resolveServerFirebaseTarget,
  resolveTokenVerifierProjectId,
} from '../firebaseAdmin.ts';
import { shouldRetryWithFreshToken } from '../../src/lib/authenticatedFetch.ts';

test('parseCsvSafely handles quoted fields, numeric stats, and rejects invalid inputs', () => {
  const validCsv = [
    'id,category,hours,note',
    '1,internship,6,"Quick, polite reply"',
    '2,job,12,"Follow up"',
    '3,internship,18,',
  ].join('\n');

  const res = parseCsvSafely(validCsv);
  assert.equal(res.ok, true);
  if (!res.ok) return;
  assert.equal(res.data.rowCount, 3);
  assert.equal(res.data.columnCount, 4);

  const hoursCol = res.data.columns.find((c) => c.name === 'hours');
  assert.ok(hoursCol);
  assert.equal(hoursCol.min, 6);
  assert.equal(hoursCol.max, 18);
  assert.equal(hoursCol.mean, 12);

  const noteCol = res.data.columns.find((c) => c.name === 'note');
  assert.ok(noteCol);
  assert.equal(noteCol.emptyCount, 1);

  assert.equal(parseCsvSafely('').ok, false);
  assert.equal(parseCsvSafely('only_header\n').ok, false);
  assert.equal(parseCsvSafely('a,b\n"unclosed,2').ok, false);
  assert.equal(parseCsvSafely('a,b\n' + 'x'.repeat(210_000)).ok, false);
  const capped = parseCsvSafely('a,b\n' + '1,2\n'.repeat(1200));
  assert.equal(capped.ok, true);
  if (capped.ok) {
    assert.equal(capped.data.truncatedRows, true);
    assert.equal(capped.data.rowCount, 1000);
  }
});

test('validateKLToolInput validates all 12 tools for both valid and empty payloads', () => {
  assert.equal(KL_TOOL_IDS.length, 12);

  const validSamples: Record<(typeof KL_TOOL_IDS)[number], Record<string, unknown>> = {
    'email-assistant': { sourceEmail: 'Hello, can we schedule a quick call next week?' },
    'resume-analyzer': {
      targetRole: 'AI Automation Intern',
      resumeText: 'BCA graduate with hands-on experience building TypeScript, Express, Firebase, and Gemini workflows.',
    },
    'interview-coach': { role: 'AI Software Engineer' },
    'document-summarizer': {
      documentText: 'This specification defines a modular backend router with validation, timeouts, abort handling, and safe CSV parsing.',
    },
    'workflow-builder-ai': { goal: 'Classify incoming emails and draft a reply when priority is high.' },
    'meeting-assistant': { transcript: 'Krishna will finish API routes by Thursday and Maya will verify tests.' },
    'research-assistant': { question: 'Compare n8n vs Express APIs for small portfolio automations' },
    'code-explainer': { code: 'const sum = (a: number, b: number) => a + b;' },
    'task-planner': { goal: 'Ship a reliable portfolio AI tools hub in one week.' },
    'prompt-optimizer': { rawPrompt: 'summarize this text and make it clear' },
    'csv-data-analyzer': { csvText: 'name,score\nalpha,10\nbeta,20' },
    'enquiry-classifier': { enquiryText: 'We would love to hire you for a summer internship.' },
  };

  for (const id of KL_TOOL_IDS) {
    assert.equal(validateKLToolInput(id, {}).ok, false, `Expected empty payload rejected for ${id}`);
    assert.equal(validateKLToolInput(id, validSamples[id]).ok, true, `Expected valid payload accepted for ${id}`);
  }
});

test('runKLToolWithGemini returns structured JSON, handles missing key (503), and honours AbortSignal (499)', async () => {
  const validated = validateKLToolInput('enquiry-classifier', {
    enquiryText: 'Hiring for a Junior AI Automation Engineer role.',
  });
  assert.equal(validated.ok, true);
  if (!validated.ok) return;

  await assert.rejects(
    () => runKLToolWithGemini({ aiClient: null, validated: validated.data }),
    (err: { status?: number; code?: string }) => err.status === 503 && err.code === 'MISSING_API_KEY',
  );

  const abortedController = new AbortController();
  abortedController.abort();
  const fakeClient: InteractionsClientLike = {
    interactions: {
      create: async () => ({
        output_text: JSON.stringify({
          category: 'job',
          priority: 'high',
          confidence: 0.92,
          summary: 'Job outreach for Junior AI Automation Engineer.',
          suggestedNextAction: 'Reply with resume and availability.',
        }),
      }),
    },
  };

  await assert.rejects(
    () => runKLToolWithGemini({ aiClient: fakeClient, validated: validated.data, signal: abortedController.signal }),
    (err: { status?: number; code?: string }) => err.status === 499 && err.code === 'CANCELLED',
  );

  const okRes = await runKLToolWithGemini({ aiClient: fakeClient, validated: validated.data });
  assert.equal(okRes.output.category, 'job');
  assert.equal(okRes.output.confidence, 0.92);
});

test('workflow validation and DAG execution enforce cycle detection, safe conditions, and external confirmation', async () => {
  const cyclic = validateWorkflowGraph(
    [
      { id: 'a', type: 'manual_trigger', label: 'Start', x: 0, y: 0, config: {} },
      { id: 'b', type: 'ai_processing', label: 'AI', x: 100, y: 0, config: {} },
    ],
    [
      { id: 'e1', source: 'a', target: 'b' },
      { id: 'e2', source: 'b', target: 'a' },
    ],
  );
  assert.equal(cyclic.valid, false);
  assert.ok(cyclic.errors.some((e) => e.toLowerCase().includes('cycle')));

  assert.equal(evaluateSafeCondition('Internship enquiry from Pune', 'contains', 'internship'), true);
  assert.equal(evaluateSafeCondition('General chat', 'contains', 'internship'), false);
  assert.equal(evaluateSafeCondition('Hello', 'min_length', '10'), false);

  const fakeClient: InteractionsClientLike = {
    interactions: {
      create: async () => ({ output_text: 'Classified as internship lead.' }),
    },
  };

  const outcome = await executeWorkflowDAG({
    nodes: [
      { id: 'n1', type: 'manual_trigger', label: 'Start', x: 0, y: 0, config: {} },
      { id: 'n2', type: 'ai_processing', label: 'Classify', x: 100, y: 0, config: { prompt: 'Classify' } },
      { id: 'n3', type: 'condition', label: 'Is Internship', x: 200, y: 0, config: { operator: 'contains', value: 'internship' } },
      { id: 'n4', type: 'email', label: 'Send Reply', x: 300, y: 0, config: { to: 'test@example.com', subject: 'Hi' } },
      { id: 'n5', type: 'firebase', label: 'Save Log', x: 300, y: 100, config: {} },
      { id: 'n6', type: 'output', label: 'Done', x: 400, y: 0, config: {} },
    ],
    edges: [
      { id: 'e1', source: 'n1', target: 'n2' },
      { id: 'e2', source: 'n2', target: 'n3' },
      { id: 'e3', source: 'n3', target: 'n4' },
      { id: 'e4', source: 'n3', target: 'n5' },
      { id: 'e5', source: 'n2', target: 'n6' },
    ],
    initialInput: 'Hi, we have an internship opening.',
    aiClient: fakeClient,
    adminDb: null,
    userId: 'uid_test',
    confirmedExternalActions: false,
    consentToStorePayload: false,
  });

  assert.equal(outcome.validation.valid, true);
  assert.equal(outcome.traces.find((t) => t.nodeId === 'n4')?.status, 'requires_confirmation');
  assert.equal(outcome.traces.find((t) => t.nodeId === 'n5')?.status, 'requires_confirmation');
  assert.equal(outcome.traces.find((t) => t.nodeId === 'n6')?.status, 'success');
});

test('integrations status is honest and blocks unconfirmed actions and SSRF metadata hosts', async () => {
  const emptyStatus = getIntegrationsStatus({});
  assert.equal(emptyStatus.every((i) => i.status === 'setup_required'), true);

  const partialStatus = getIntegrationsStatus({
    RESEND_API_KEY: 're_test',
    KL_TOOLS_N8N_WEBHOOK_URL: 'https://n8n.example.com/webhook/abc',
    GOOGLE_OAUTH_CLIENT_ID: 'client-id.apps.googleusercontent.com',
  });
  assert.equal(partialStatus.find((i) => i.id === 'resend')?.status, 'configured');
  assert.equal(partialStatus.find((i) => i.id === 'n8n')?.status, 'configured');
  assert.equal(partialStatus.find((i) => i.id === 'gmail')?.status, 'connect_account');

  assert.equal(isValidConfiguredWebhookUrl('http://169.254.169.254/latest/meta-data'), false);
  assert.equal(isValidConfiguredWebhookUrl('http://metadata.google.internal/computeMetadata/v1/'), false);
  assert.equal(isValidConfiguredWebhookUrl('ftp://example.com/hook'), false);

  const unconfirmedEmail = await sendConfirmedResendEmail({
    to: 'a@example.com',
    subject: 'Test',
    body: 'Hello world',
    confirmed: false,
    senderUid: 'u1',
  });
  assert.equal(unconfirmedEmail.ok, false);
  if (!unconfirmedEmail.ok) assert.equal(unconfirmedEmail.status, 400);

  const unconfirmedWebhook = await dispatchConfirmedN8nWebhook({
    payload: { hello: 'world' },
    confirmed: false,
  });
  assert.equal(unconfirmedWebhook.ok, false);
  if (!unconfirmedWebhook.ok) assert.equal(unconfirmedWebhook.status, 400);
});

test('resolveKLAutomateModelName unifies slow/unstable models onto fast gemini-3.5-flash-lite', () => {
  assert.equal(resolveKLAutomateModelName({}), 'gemini-3.5-flash-lite');
  assert.equal(
    resolveKLAutomateModelName({ GEMINI_AUTOMATION_MODEL: 'gemini-4-hydrogen' }),
    'gemini-3.5-flash-lite',
  );
  assert.equal(
    resolveKLAutomateModelName({ KL_AUTOMATE_MODEL: 'gemini-3.8-flash' }),
    'gemini-3.5-flash-lite',
  );
  assert.equal(
    resolveKLAutomateModelName({
      GEMINI_AUTOMATION_MODEL: 'gemini-4-hydrogen',
      KL_AUTOMATE_MODEL: 'gemini-4-hydrogen',
    }),
    'gemini-3.5-flash-lite',
  );
  assert.equal(
    resolveKLAutomateModelName({ GEMINI_AUTOMATION_MODEL: 'gemini-2.5-flash-lite' }),
    'gemini-2.5-flash-lite',
  );
  assert.equal(
    resolveKLAutomateModelName({
      GEMINI_AUTOMATION_MODEL: 'gemini-4-hydrogen',
      KL_AUTOMATE_MODEL: 'gemini-2.5-flash-lite',
    }),
    'gemini-2.5-flash-lite',
  );
});

test('runKLToolWithGemini passes maxRetries:0 + signal and falls back to gemini-3.5-flash-lite on 503', async () => {
  const validated = validateKLToolInput('email-assistant', {
    sourceEmail: 'Hi Krishna, are you free for an interview next Tuesday?',
  });
  assert.equal(validated.ok, true);
  if (!validated.ok) return;

  const calls: Array<{ model: unknown; maxRetries: unknown; hasSignal: boolean }> = [];
  const client: InteractionsClientLike = {
    interactions: {
      create: async (params, options) => {
        calls.push({
          model: params.model,
          maxRetries: options?.maxRetries,
          hasSignal: Boolean(options?.signal),
        });
        if (params.model === 'gemini-3.8-flash') {
          const err = new Error('503 high demand') as Error & { status?: number };
          err.status = 503;
          throw err;
        }
        return {
          output_text: JSON.stringify({
            subject: 'Re: Interview availability',
            emailBody: 'Thank you for reaching out. I am available next Tuesday.',
            tone: 'professional',
            checklistBeforeSending: ['Confirm exact time slot'],
          }),
        };
      },
    },
  };

  const res = await runKLToolWithGemini({
    aiClient: client,
    validated: validated.data,
    model: 'gemini-3.8-flash',
    timeoutMs: 15_000,
  });

  assert.equal(calls.length, 2);
  assert.equal(calls[0].model, 'gemini-3.8-flash');
  assert.equal(calls[0].maxRetries, 0);
  assert.equal(calls[0].hasSignal, true);
  assert.equal(calls[1].model, 'gemini-3.5-flash-lite');
  assert.equal(calls[1].maxRetries, 0);
  assert.equal(res.fallbackUsed, true);
  assert.equal(res.model, 'gemini-3.5-flash-lite');
  assert.equal(res.primaryModel, 'gemini-3.8-flash');
});

test('resolveTokenVerifierProjectId prioritizes runtime env (portfoliokl09) over bundled fallback', () => {
  const bundledFallback = { projectId: 'balmy-figure-h40px', firestoreDatabaseId: 'ai-studio-db' };

  assert.equal(
    resolveTokenVerifierProjectId({ FIREBASE_PROJECT_ID: 'portfoliokl09' }, bundledFallback),
    'portfoliokl09',
  );
  assert.equal(
    resolveTokenVerifierProjectId({ VITE_FIREBASE_PROJECT_ID: 'portfoliokl09' }, bundledFallback),
    'portfoliokl09',
  );
  assert.equal(
    resolveTokenVerifierProjectId({}, bundledFallback),
    'balmy-figure-h40px',
  );
  assert.equal(
    resolveTokenVerifierProjectId({ FIREBASE_PROJECT_ID: 'remixed-project-id' }, bundledFallback),
    '',
  );

  const serverTarget = resolveServerFirebaseTarget({ VITE_FIREBASE_PROJECT_ID: 'portfoliokl09' }, bundledFallback);
  const verifierProject = resolveTokenVerifierProjectId({ VITE_FIREBASE_PROJECT_ID: 'portfoliokl09' }, bundledFallback);
  assert.equal(serverTarget.projectId, verifierProject);
  assert.equal(verifierProject, 'portfoliokl09');
});

test('classifyAuthVerificationError and getAuthFailurePayload separate 401 token errors from 503 server errors', () => {
  assert.deepEqual(getAuthFailurePayload({ provided: false, valid: false }, 'Sign in required.'), {
    status: 401,
    body: { ok: false, code: 'AUTH_REQUIRED', error: 'Sign in required.' },
  });

  const expired = classifyAuthVerificationError({ code: 'auth/id-token-expired', message: 'Firebase ID token has expired.' });
  assert.equal(expired.status, 401);
  assert.equal(expired.errorCode, 'TOKEN_EXPIRED');

  const revoked = classifyAuthVerificationError({ code: 'auth/id-token-revoked', message: 'Token has been revoked.' });
  assert.equal(revoked.status, 401);
  assert.equal(revoked.errorCode, 'TOKEN_REVOKED');

  const mismatch = classifyAuthVerificationError({
    code: 'auth/argument-error',
    message: 'Firebase ID token has incorrect "aud" (audience) claim. Expected "balmy-figure-h40px" but got "portfoliokl09".',
  });
  assert.equal(mismatch.status, 401);
  assert.equal(mismatch.errorCode, 'AUTH_PROJECT_MISMATCH');

  const invalid = classifyAuthVerificationError({ code: 'auth/argument-error', message: 'Decoding Firebase ID token failed.' });
  assert.equal(invalid.status, 401);
  assert.equal(invalid.errorCode, 'AUTH_INVALID');

  const configErr = classifyAuthVerificationError({ code: 'NO_AUTH_PROJECT', message: 'Unable to detect a project ID.' });
  assert.equal(configErr.status, 503);
  assert.equal(configErr.errorCode, 'AUTH_CONFIG_ERROR');

  const timeoutErr = classifyAuthVerificationError(Object.assign(new Error('AUTH_VERIFY_TIMEOUT'), { code: 'AUTH_VERIFY_TIMEOUT' }));
  assert.equal(timeoutErr.status, 503);
  assert.equal(timeoutErr.errorCode, 'AUTH_VERIFY_TIMEOUT');

  const jwksNetErr = classifyAuthVerificationError(new Error('Error while making request: ECONNRESET fetching public key'));
  assert.equal(jwksNetErr.status, 503);
  assert.equal(jwksNetErr.errorCode, 'AUTH_VERIFY_TIMEOUT');

  // Verify frontend retry rules only retry refreshable 401 token errors
  assert.equal(shouldRetryWithFreshToken(401, 'TOKEN_EXPIRED'), true);
  assert.equal(shouldRetryWithFreshToken(401, 'AUTH_INVALID'), true);
  assert.equal(shouldRetryWithFreshToken(401, 'TOKEN_REVOKED'), true);
  assert.equal(shouldRetryWithFreshToken(401, 'AUTH_PROJECT_MISMATCH'), false);
  assert.equal(shouldRetryWithFreshToken(401, 'AUTH_REQUIRED'), false);
  assert.equal(shouldRetryWithFreshToken(503, 'AUTH_CONFIG_ERROR'), false);
  assert.equal(shouldRetryWithFreshToken(503, 'AUTH_VERIFY_TIMEOUT'), false);
});

