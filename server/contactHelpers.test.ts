import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_OWNER_NOTIFICATION_EMAIL,
  buildOwnerNotificationEmailContent,
  createContactGuardStore,
  escapeHtml,
  generateEnquiryReferenceId,
  sanitizeHeaderValue,
  sendOwnerEnquiryNotification,
  validateContactSubmission,
} from './contactHelpers.ts';

test('validateContactSubmission enforces all 8 fields, URL safety, honeypot, and timing guard', () => {
  // Valid full payload
  const okRes = validateContactSubmission(
    {
      fullName: 'Priya Sharma',
      email: 'priya@acme.ai',
      company: 'Acme AI',
      designation: 'Engineering Manager',
      linkedinUrl: 'https://www.linkedin.com/in/priya-sharma/',
      purpose: 'AI/ML Project',
      subject: 'LLM Workflow Architecture',
      message: 'We would love to collaborate on a practical Gemini + TypeScript prototype.',
      website: '',
      formStartedAt: Date.now() - 5000,
    },
    { nowMs: Date.now() },
  );
  assert.equal(okRes.ok, true);
  assert.equal(okRes.data?.purpose, 'AI/ML Project');

  // Honeypot rejection
  const botRes = validateContactSubmission({
    fullName: 'Bot User',
    email: 'bot@spam.test',
    purpose: 'General Enquiry',
    subject: 'Automated message',
    message: 'Spam payload with automated fields populated.',
    website: 'https://spam-link.example',
  });
  assert.equal(botRes.ok, false);
  assert.equal(botRes.status, 400);

  // Too-fast submission timing check
  const now = 1_700_000_000_000;
  const fastRes = validateContactSubmission(
    {
      fullName: 'Fast User',
      email: 'fast@example.com',
      purpose: 'Networking',
      subject: 'Hello there',
      message: 'Sending this way faster than any human could type.',
      formStartedAt: now - 300,
    },
    { nowMs: now },
  );
  assert.equal(fastRes.ok, false);

  // Reject invalid LinkedIn protocol (javascript:)
  const badUrlRes = validateContactSubmission({
    fullName: 'Priya Sharma',
    email: 'priya@acme.ai',
    linkedinUrl: 'javascript:alert(1)',
    purpose: 'Job Opportunity',
    subject: 'Frontend Engineer Role',
    message: 'Interested in discussing a software developer role with our team.',
  });
  assert.equal(badUrlRes.ok, false);
  assert.ok(badUrlRes.fieldErrors?.linkedinUrl);

  // Reject unrecognized purpose
  const badPurposeRes = validateContactSubmission({
    fullName: 'Priya Sharma',
    email: 'priya@acme.ai',
    purpose: 'Unknown Hacked Option',
    subject: 'Hello',
    message: 'This should reject invalid dropdown values cleanly.',
  });
  assert.equal(badPurposeRes.ok, false);
  assert.ok(badPurposeRes.fieldErrors?.purpose);
});

test('contact guard enforces IP rate limits and duplicate submission suppression', () => {
  const store = createContactGuardStore({
    rateLimitMax: 2,
    rateLimitWindowMs: 60_000,
    duplicateWindowMs: 60_000,
  });

  const baseTime = 1_700_000_000_000;
  assert.equal(store.checkRateLimit('1.2.3.4', baseTime).allowed, true);
  assert.equal(store.checkRateLimit('1.2.3.4', baseTime + 100).allowed, true);
  const third = store.checkRateLimit('1.2.3.4', baseTime + 200);
  assert.equal(third.allowed, false);
  assert.ok(third.retryAfterSeconds >= 1);

  const valid = validateContactSubmission({
    fullName: 'Rohan Patel',
    email: 'rohan@dev.in',
    purpose: 'Software Development',
    subject: 'React TypeScript Contract',
    message: 'Looking for help building a customer portal in React and Firebase.',
    clientSubmissionId: 'sub-123',
  }).data!;

  assert.equal(store.checkDuplicate(valid, baseTime).duplicate, false);
  store.recordSubmission(valid, 'ENQ-20261217-TEST01', baseTime);
  const dup = store.checkDuplicate(valid, baseTime + 5000);
  assert.equal(dup.duplicate, true);
  assert.equal(dup.existingReferenceId, 'ENQ-20261217-TEST01');
});

test('email builder escapes HTML, strips CRLF, and distinguishes Google-verified vs Guest identities', () => {
  assert.equal(sanitizeHeaderValue('Hello\r\nBcc: evil@attacker.com'), 'Hello Bcc: evil@attacker.com');
  assert.equal(escapeHtml('<script>alert("xss")</script>'), '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');

  const input = validateContactSubmission({
    fullName: '<b>Visitor</b>',
    email: 'visitor@company.com',
    company: 'Test & Co',
    designation: 'CTO',
    linkedinUrl: 'https://www.linkedin.com/in/test/',
    purpose: 'Technical Collaboration',
    subject: 'API <Review>',
    message: 'Hello Krishna,\nLet us build <something> awesome.',
  }).data!;

  const guestEmail = buildOwnerNotificationEmailContent({
    referenceId: 'ENQ-20261217-GUEST1',
    input,
    sender: {
      isVerifiedSender: false,
      identityType: 'guest_unverified',
      senderUid: '',
      verifiedAccountEmail: '',
    },
    submittedAtIso: '2026-12-17T10:00:00.000Z',
  });
  assert.ok(!guestEmail.html.includes('<script>'));
  assert.ok(guestEmail.html.includes('&lt;b&gt;Visitor&lt;/b&gt;'));
  assert.ok(guestEmail.html.includes('Guest Submission'));
  assert.ok(!guestEmail.subject.includes('\n'));

  const verifiedEmail = buildOwnerNotificationEmailContent({
    referenceId: 'ENQ-20261217-VERIF1',
    input,
    sender: {
      isVerifiedSender: true,
      identityType: 'google_verified',
      senderUid: 'uid-999',
      verifiedAccountEmail: 'verified.google@gmail.com',
    },
    submittedAtIso: '2026-12-17T10:00:00.000Z',
  });
  assert.ok(verifiedEmail.html.includes('Verified Google Account (verified.google@gmail.com)'));
});

test('sendOwnerEnquiryNotification retries transient 5xx with same Idempotency-Key and deduplicates repeats', async () => {
  const input = validateContactSubmission({
    fullName: 'Meera Shah',
    email: 'meera@startup.io',
    purpose: 'Internship Opportunity',
    subject: 'AI Engineering Intern',
    message: 'We saw your PortfolioAI work and would like to invite you to interview.',
  }).data!;

  const cache = new Map<string, { messageId: string; sentAtMs: number }>();
  const refId = generateEnquiryReferenceId(new Date('2026-12-17T00:00:00Z'));
  assert.match(refId, /^ENQ-20261217-[A-F0-9]{6}$/);

  let callCount = 0;
  const seenHeaders: string[] = [];
  let targetRecipient = '';

  const mockFetch = (async (_url: string | URL | Request, init?: RequestInit) => {
    callCount += 1;
    const headers = (init?.headers ?? {}) as Record<string, string>;
    seenHeaders.push(headers['Idempotency-Key'] ?? '');
    const parsedBody = JSON.parse(String(init?.body ?? '{}')) as { to?: string[] };
    targetRecipient = parsedBody.to?.[0] ?? '';

    if (callCount === 1) {
      return new Response(JSON.stringify({ message: 'Upstream busy' }), { status: 503 });
    }
    return new Response(JSON.stringify({ id: 'resend_msg_42' }), { status: 200 });
  }) as typeof fetch;

  const result = await sendOwnerEnquiryNotification({
    referenceId: refId,
    input,
    sender: {
      isVerifiedSender: false,
      identityType: 'guest_unverified',
      senderUid: '',
      verifiedAccountEmail: '',
    },
    submittedAtIso: '2026-12-17T00:00:00.000Z',
    apiKey: 're_test_key',
    fetchFn: mockFetch,
    sleepFn: async () => undefined,
    sentKeyCache: cache,
  });

  assert.equal(result.status, 'sent');
  assert.equal(result.messageId, 'resend_msg_42');
  assert.equal(result.attempts, 2);
  assert.equal(targetRecipient, DEFAULT_OWNER_NOTIFICATION_EMAIL);
  assert.equal(seenHeaders[0], `enquiry-${refId}`);
  assert.equal(seenHeaders[1], `enquiry-${refId}`);

  // Second call for the same reference ID must be deduplicated without calling fetch
  const second = await sendOwnerEnquiryNotification({
    referenceId: refId,
    input,
    sender: {
      isVerifiedSender: false,
      identityType: 'guest_unverified',
      senderUid: '',
      verifiedAccountEmail: '',
    },
    submittedAtIso: '2026-12-17T00:00:00.000Z',
    apiKey: 're_test_key',
    fetchFn: mockFetch,
    sleepFn: async () => undefined,
    sentKeyCache: cache,
  });
  assert.equal(second.status, 'sent');
  assert.equal(second.deduplicated, true);
  assert.equal(callCount, 2);

  // Missing API key reports not_configured honestly
  const missingKey = await sendOwnerEnquiryNotification({
    referenceId: `${refId}-NOKEY`,
    input,
    sender: {
      isVerifiedSender: false,
      identityType: 'guest_unverified',
      senderUid: '',
      verifiedAccountEmail: '',
    },
    submittedAtIso: '2026-12-17T00:00:00.000Z',
    apiKey: '',
  });
  assert.equal(missingKey.status, 'not_configured');
  assert.equal(missingKey.attempts, 0);
});

test('validateContactSubmission parses aiConsent strictly and escapes AI classification summary in email HTML', () => {
  const resDefault = validateContactSubmission({
    fullName: 'Priya Sharma',
    email: 'priya@example.com',
    purpose: 'Internship Opportunity',
    subject: 'AI Automation Internship',
    message: 'Hi Krishna, we would love to talk about an internship role.',
  });
  assert.equal(resDefault.ok, true);
  assert.equal(resDefault.data?.aiConsent, false);

  const resConsent = validateContactSubmission({
    fullName: 'Priya Sharma',
    email: 'priya@example.com',
    purpose: 'Internship Opportunity',
    subject: 'AI Automation Internship',
    message: 'Hi Krishna, we would love to talk about an internship role.',
    aiConsent: true,
  });
  assert.equal(resConsent.ok, true);
  assert.equal(resConsent.data?.aiConsent, true);

  const email = buildOwnerNotificationEmailContent({
    referenceId: 'ENQ-20261228-TEST01',
    input: resConsent.data!,
    sender: {
      isVerifiedSender: false,
      identityType: 'guest_unverified',
      senderUid: '',
      verifiedAccountEmail: '',
    },
    submittedAtIso: '2026-12-28T10:00:00.000Z',
    aiClassification: {
      category: 'internship',
      summary: 'Applicant inquiry <script>alert(1)</script>',
    },
  });
  assert.ok(email.html.includes('AI Triage Summary'));
  assert.ok(!email.html.includes('<script>'));
  assert.ok(email.html.includes('&lt;script&gt;'));
  assert.ok(email.text.includes('no auto-reply sent'));
});
