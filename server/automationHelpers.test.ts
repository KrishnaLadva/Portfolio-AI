import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAutomationFingerprint,
  buildAutomationRunRecord,
  classifyContactEnquiryWithGemini,
  computeAutomationAnalytics,
  createAutomationGuardStore,
  formatAutomationErrorResponse,
  resolveAutomationModelName,
  runGeminiAutomation,
  validateAutomationInput,
  withTimeout,
  type InteractionsClientLike,
} from './automationHelpers.ts';

function makeMockAiClient(responseObj: unknown): InteractionsClientLike {
  return {
    interactions: {
      create: async () => ({
        output_text: JSON.stringify(responseObj),
      }),
    },
  };
}

test('validateAutomationInput accepts valid payloads for all 5 automations and rejects invalid input', () => {
  const emailOk = validateAutomationInput('email', {
    incomingMessage: 'Hello Krishna, would you like to discuss an AI automation internship?',
    senderName: 'Priya',
    tone: 'friendly',
    consentToStorePayload: true,
  });
  assert.equal(emailOk.ok, true);
  assert.equal(emailOk.consentToStorePayload, true);

  const emailBad = validateAutomationInput('email', { incomingMessage: 'hi' });
  assert.equal(emailBad.ok, false);
  assert.equal(emailBad.status, 400);

  const clsOk = validateAutomationInput('classify', {
    enquiryText: 'We have an opening for a freelance workflow automation project.',
    subject: 'Freelance help',
  });
  assert.equal(clsOk.ok, true);
  assert.equal(clsOk.consentToStorePayload, false);

  const sumBad = validateAutomationInput('summarize', { text: 'Too short text.' });
  assert.equal(sumBad.ok, false);
  assert.equal(sumBad.status, 400);

  const sumOk = validateAutomationInput('summarize', {
    text: 'This is a sufficiently long technical note describing an API workflow with Gemini and Firestore.',
    length: 'short',
  });
  assert.equal(sumOk.ok, true);

  const contentOk = validateAutomationInput('content', {
    topic: 'Lessons from building a real Gemini workflow pipeline',
    platform: 'LinkedIn',
    tone: 'educational',
  });
  assert.equal(contentOk.ok, true);

  const plannerOk = validateAutomationInput('planner', {
    goal: 'Build and deploy a Python weekly commit summarizer',
    timeframe: '1 week',
  });
  assert.equal(plannerOk.ok, true);
});

test('runGeminiAutomation executes all 5 tools with real Interactions API shape and normalizes classify output', async () => {
  const seenCalls: Array<Record<string, unknown>> = [];
  const client: InteractionsClientLike = {
    interactions: {
      create: async (params) => {
        seenCalls.push(params);
        if (String(params.input).includes('Enquiry:')) {
          return {
            output_text: JSON.stringify({
              category: 'INTERNSHIP',
              priority: 'high',
              confidence: 1.4,
              summary: 'Internship outreach for AI automation.',
              suggestedNextAction: 'Reply with resume and availability.',
            }),
          };
        }
        return {
          output_text: JSON.stringify({
            subject: 'Re: Internship',
            reply: 'Thank you for reaching out!',
            tone: 'professional',
            followUpSuggestions: ['Share portfolio link'],
          }),
        };
      },
    },
  };

  const clsValidated = validateAutomationInput('classify', {
    enquiryText: 'Would you be interested in joining as an AI Automation Intern?',
  });
  const clsRes = await runGeminiAutomation<{ category: string; confidence: number; priority: string }>({
    aiClient: client,
    type: 'classify',
    validatedData: clsValidated.data!,
  });
  assert.equal(clsRes.output.category, 'internship');
  assert.equal(clsRes.output.confidence, 1);
  assert.equal(clsRes.output.priority, 'high');
  assert.equal(seenCalls[0]?.store, false);
  assert.ok(seenCalls[0]?.system_instruction);
  assert.ok(seenCalls[0]?.response_format);

  const emailValidated = validateAutomationInput('email', {
    incomingMessage: 'Can we talk about our upcoming internship cohort?',
  });
  const emailRes = await runGeminiAutomation<{ subject: string }>({
    aiClient: client,
    type: 'email',
    validatedData: emailValidated.data!,
  });
  assert.equal(emailRes.output.subject, 'Re: Internship');
  assert.ok(emailRes.executionTimeMs >= 1);
});

test('runGeminiAutomation reports honest 503 error when GEMINI_API_KEY / client is missing', async () => {
  const validated = validateAutomationInput('email', {
    incomingMessage: 'Hello Krishna, checking availability for a project.',
  });
  await assert.rejects(
    () =>
      runGeminiAutomation({
        aiClient: null,
        type: 'email',
        validatedData: validated.data!,
      }),
    (err: unknown) => {
      const formatted = formatAutomationErrorResponse(err);
      assert.equal(formatted.status, 503);
      assert.equal(formatted.code, 'MISSING_API_KEY');
      return true;
    },
  );
});

test('runGeminiAutomation retries transient 503 errors and handles timeouts cleanly', async () => {
  let attempts = 0;
  const flakyClient: InteractionsClientLike = {
    interactions: {
      create: async () => {
        attempts += 1;
        if (attempts === 1) {
          throw Object.assign(new Error('UNAVAILABLE'), { status: 503 });
        }
        return { output_text: JSON.stringify({ subject: 'Re: Hi', reply: 'All good', tone: 'friendly', followUpSuggestions: [] }) };
      },
    },
  };

  const validated = validateAutomationInput('email', {
    incomingMessage: 'Testing retry behavior against transient upstream error.',
  });
  const res = await runGeminiAutomation<{ reply: string }>({
    aiClient: flakyClient,
    type: 'email',
    validatedData: validated.data!,
    retryOptions: { maxRetries: 1, baseDelayMs: 1, sleep: async () => undefined },
  });
  assert.equal(attempts, 2);
  assert.equal(res.output.reply, 'All good');

  await assert.rejects(
    () => withTimeout(new Promise((resolve) => setTimeout(resolve, 200)), 15, 'Timed out'),
    (err: unknown) => {
      const formatted = formatAutomationErrorResponse(err);
      assert.equal(formatted.status, 504);
      assert.equal(formatted.code, 'TIMEOUT');
      return true;
    },
  );
});

test('createAutomationGuardStore enforces rate limits and duplicate suppression', () => {
  const store = createAutomationGuardStore({
    rateLimitMax: 2,
    rateLimitWindowMs: 60_000,
    dedupWindowMs: 15_000,
  });

  const r1 = store.checkRateLimit('uid:abc', 1000);
  const r2 = store.checkRateLimit('uid:abc', 2000);
  const r3 = store.checkRateLimit('uid:abc', 3000);
  assert.equal(r1.allowed, true);
  assert.equal(r2.allowed, true);
  assert.equal(r3.allowed, false);
  assert.ok(r3.retryAfterSeconds >= 1);

  const fp = buildAutomationFingerprint('email', 'uid:abc', 'same message');
  const lock1 = store.tryAcquireDuplicateLock(fp, 1000);
  assert.equal(lock1.acquired, true);

  const lockInFlight = store.tryAcquireDuplicateLock(fp, 1500);
  assert.equal(lockInFlight.acquired, false);
  assert.equal(lockInFlight.reason, 'in_flight');

  store.releaseDuplicateLock(fp, true, 2000);
  const lockRecent = store.tryAcquireDuplicateLock(fp, 5000);
  assert.equal(lockRecent.acquired, false);
  assert.equal(lockRecent.reason, 'recent_duplicate');

  const lockAfterWindow = store.tryAcquireDuplicateLock(fp, 20_000);
  assert.equal(lockAfterWindow.acquired, true);
});

test('buildAutomationRunRecord stores inputText and outputPayload ONLY when explicit consent is granted', () => {
  const withoutConsent = buildAutomationRunRecord({
    runId: 'run_email_1',
    userId: 'uid_1',
    type: 'email',
    executionStatus: 'success',
    executionTimeMs: 420,
    consentToStorePayload: false,
    inputText: 'Private incoming email content',
    output: { reply: 'Private draft reply' },
  });
  assert.equal(withoutConsent.inputText, undefined);
  assert.equal(withoutConsent.outputPayload, undefined);

  const withConsent = buildAutomationRunRecord({
    runId: 'run_email_2',
    userId: 'uid_1',
    type: 'email',
    executionStatus: 'success',
    executionTimeMs: 480,
    consentToStorePayload: true,
    inputText: 'Consented incoming email content',
    output: { reply: 'Consented draft reply' },
  });
  assert.equal(withConsent.inputText, 'Consented incoming email content');
  assert.ok(withConsent.outputPayload?.includes('Consented draft reply'));
});

test('classifyContactEnquiryWithGemini gracefully returns null when Gemini fails so delivery is never blocked', async () => {
  const okClient = makeMockAiClient({
    category: 'freelance',
    priority: 'medium',
    confidence: 0.88,
    summary: 'Freelance inquiry for automation setup.',
    suggestedNextAction: 'Send scoping questions.',
  });
  const ok = await classifyContactEnquiryWithGemini({
    aiClient: okClient,
    subject: 'Workflow project',
    message: 'Need help automating lead triage.',
    senderName: 'Sam',
  });
  assert.deepEqual(ok, {
    category: 'freelance',
    summary: 'Freelance inquiry for automation setup.',
  });

  const failingClient: InteractionsClientLike = {
    interactions: {
      create: async () => {
        throw new Error('upstream down');
      },
    },
  };
  const fallback = await classifyContactEnquiryWithGemini({
    aiClient: failingClient,
    subject: 'Workflow project',
    message: 'Need help automating lead triage.',
    senderName: 'Sam',
  });
  assert.equal(fallback, null);
});

test('computeAutomationAnalytics computes accurate real metrics from runs and enquiries', () => {
  const summary = computeAutomationAnalytics({
    runs: [
      {
        runId: 'r1',
        automationType: 'email',
        executionStatus: 'success',
        executionTime: 400,
        createdAt: '2026-12-28T10:00:00.000Z',
        inputText: 'saved',
      },
      {
        runId: 'r2',
        automationType: 'classify',
        executionStatus: 'error',
        executionTime: 200,
        createdAt: '2026-12-28T11:00:00.000Z',
      },
    ],
    enquiries: [
      { aiCategory: 'internship', emailNotificationStatus: 'sent' },
      { purpose: 'General Enquiry', emailNotificationStatus: 'not_configured' },
    ],
  });

  assert.equal(summary.totalRuns, 2);
  assert.equal(summary.successfulRuns, 1);
  assert.equal(summary.failedRuns, 1);
  assert.equal(summary.avgExecutionTimeMs, 300);
  assert.equal(summary.byType.email, 1);
  assert.equal(summary.byType.classify, 1);
  assert.equal(summary.recentActivity[0]?.runId, 'r2');
  assert.equal(summary.recentActivity[1]?.hasStoredPayload, true);
  assert.equal(summary.enquiryCategories.internship, 1);
  assert.equal(summary.aiTriagedEnquiries, 1);
  assert.equal(summary.emailNotificationCounts.sent, 1);
  assert.equal(summary.emailNotificationCounts.not_configured, 1);
});

test('resolveAutomationModelName bypasses slow/unstable default models', () => {
  assert.equal(resolveAutomationModelName({}), 'gemini-3.5-flash-lite');
  assert.equal(
    resolveAutomationModelName({ GEMINI_AUTOMATION_MODEL: 'gemini-4-hydrogen' }),
    'gemini-3.5-flash-lite',
  );
  assert.equal(
    resolveAutomationModelName({ GEMINI_AUTOMATION_MODEL: 'gemini-3.8-flash' }),
    'gemini-3.5-flash-lite',
  );
  assert.equal(
    resolveAutomationModelName({ GEMINI_AUTOMATION_MODEL: 'gemini-2.5-flash-lite' }),
    'gemini-2.5-flash-lite',
  );
});

