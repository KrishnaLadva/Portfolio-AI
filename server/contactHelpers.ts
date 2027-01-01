import crypto from 'node:crypto';
import {
  ENQUIRY_PURPOSES,
  FIRESTORE_BOUNDS,
  FIRESTORE_PATTERNS,
  type ContactEmailNotificationStatus,
  type EnquiryPurpose,
} from '../src/utils/firebaseSchema.ts';

export const DEFAULT_OWNER_NOTIFICATION_EMAIL = 'krishnaladva25@gmail.com';
export const DEFAULT_RESEND_FROM_EMAIL = 'KL Studio Portfolio <onboarding@resend.dev>';
export const RESEND_EMAILS_ENDPOINT = 'https://api.resend.com/emails';
export const EXACT_VISITOR_CONFIRMATION_MESSAGE =
  "Thank you for reaching out! Your message has landed in my inbox. I'll get back to you soon.";

export interface RawContactSubmissionBody {
  fullName?: unknown;
  name?: unknown;
  email?: unknown;
  company?: unknown;
  designation?: unknown;
  linkedinUrl?: unknown;
  purpose?: unknown;
  collaborationType?: unknown;
  subject?: unknown;
  message?: unknown;
  website?: unknown; // Honeypot field (must remain empty)
  formStartedAt?: unknown;
  clientSubmissionId?: unknown;
  aiConsent?: unknown;
}

export interface ContactAiClassification {
  category: string;
  summary: string;
}

export interface ValidatedContactInput {
  fullName: string;
  email: string;
  company: string;
  designation: string;
  linkedinUrl: string;
  purpose: EnquiryPurpose;
  subject: string;
  message: string;
  clientSubmissionId: string;
  aiConsent: boolean;
}

export interface ContactValidationResult {
  ok: boolean;
  status: number;
  error?: string;
  fieldErrors?: Record<string, string>;
  data?: ValidatedContactInput;
}

export interface VerifiedSenderContext {
  isVerifiedSender: boolean;
  identityType: 'google_verified' | 'guest_unverified';
  senderUid: string;
  verifiedAccountEmail: string;
}

export interface EmailNotificationResult {
  status: ContactEmailNotificationStatus;
  messageId?: string;
  error?: string;
  attempts: number;
  deduplicated?: boolean;
}

export interface SendOwnerEmailParams {
  referenceId: string;
  input: ValidatedContactInput;
  sender: VerifiedSenderContext;
  submittedAtIso: string;
  apiKey?: string;
  fromEmail?: string;
  toEmail?: string;
  fetchFn?: typeof fetch;
  sleepFn?: (ms: number) => Promise<void>;
  sentKeyCache?: Map<string, { messageId: string; sentAtMs: number }>;
  aiClassification?: ContactAiClassification | null;
}

export function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n\0]+/g, ' ').trim();
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isValidOptionalHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (trimmed.length > FIRESTORE_BOUNDS.urlMax) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function generateEnquiryReferenceId(now = new Date()): string {
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(now.getUTCDate()).padStart(2, '0');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ENQ-${yyyy}${mm}${dd}-${rand}`;
}

export function generateDeterministicDocId(referenceId: string): string {
  const clean = referenceId.replace(/[^a-zA-Z0-9_-]/g, '');
  const entropy = crypto.randomBytes(4).toString('hex');
  return `${clean}_${entropy}`.slice(0, FIRESTORE_BOUNDS.idMax);
}

export function validateContactSubmission(
  body: RawContactSubmissionBody | null | undefined,
  options?: { nowMs?: number; minFillDurationMs?: number },
): ContactValidationResult {
  const raw = body ?? {};

  // 1. Honeypot check
  if (typeof raw.website === 'string' && raw.website.trim().length > 0) {
    return {
      ok: false,
      status: 400,
      error: 'Automated submissions are not accepted.',
    };
  }

  // 2. Minimum form fill timing guard when client supplies formStartedAt
  const nowMs = options?.nowMs ?? Date.now();
  const minFillDurationMs = options?.minFillDurationMs ?? 1200;
  if (typeof raw.formStartedAt === 'number' && Number.isFinite(raw.formStartedAt)) {
    const elapsed = nowMs - raw.formStartedAt;
    if (elapsed >= 0 && elapsed < minFillDurationMs) {
      return {
        ok: false,
        status: 400,
        error: 'Please take a moment to review your details before sending.',
      };
    }
  }

  const fieldErrors: Record<string, string> = {};
  const fullName = sanitizeHeaderValue(
    typeof raw.fullName === 'string'
      ? raw.fullName
      : typeof raw.name === 'string'
        ? raw.name
        : '',
  );
  const email = sanitizeHeaderValue(typeof raw.email === 'string' ? raw.email : '');
  const company = sanitizeHeaderValue(typeof raw.company === 'string' ? raw.company : '');
  const designation = sanitizeHeaderValue(
    typeof raw.designation === 'string' ? raw.designation : '',
  );
  const linkedinUrl = typeof raw.linkedinUrl === 'string' ? raw.linkedinUrl.trim() : '';
  const rawPurpose =
    typeof raw.purpose === 'string'
      ? raw.purpose.trim()
      : typeof raw.collaborationType === 'string'
        ? raw.collaborationType.trim()
        : '';
  const subject = sanitizeHeaderValue(typeof raw.subject === 'string' ? raw.subject : '');
  const message = typeof raw.message === 'string' ? raw.message.trim() : '';
  const clientSubmissionId =
    typeof raw.clientSubmissionId === 'string'
      ? raw.clientSubmissionId.trim().slice(0, 80)
      : '';
  const aiConsent = raw.aiConsent === true;

  if (!fullName || fullName.length < FIRESTORE_BOUNDS.senderNameMin) {
    fieldErrors.fullName = `Full name must be at least ${FIRESTORE_BOUNDS.senderNameMin} characters.`;
  } else if (fullName.length > FIRESTORE_BOUNDS.senderNameMax) {
    fieldErrors.fullName = `Full name must be at most ${FIRESTORE_BOUNDS.senderNameMax} characters.`;
  }

  if (
    !email ||
    email.length < FIRESTORE_BOUNDS.contactEmailMin ||
    email.length > FIRESTORE_BOUNDS.emailMax ||
    !FIRESTORE_PATTERNS.email.test(email)
  ) {
    fieldErrors.email = 'Please enter a valid email address.';
  }

  if (company.length > FIRESTORE_BOUNDS.companyMax) {
    fieldErrors.company = `Company or organization must be at most ${FIRESTORE_BOUNDS.companyMax} characters.`;
  }

  if (designation.length > FIRESTORE_BOUNDS.designationMax) {
    fieldErrors.designation = `Designation must be at most ${FIRESTORE_BOUNDS.designationMax} characters.`;
  }

  if (linkedinUrl && !isValidOptionalHttpUrl(linkedinUrl)) {
    fieldErrors.linkedinUrl = 'Please enter a valid LinkedIn URL starting with https:// or http://.';
  }

  const matchedPurpose = ENQUIRY_PURPOSES.find((item) => item === rawPurpose);
  if (!matchedPurpose) {
    fieldErrors.purpose = 'Please select a valid purpose of contact.';
  }

  if (!subject || subject.length < FIRESTORE_BOUNDS.subjectMin) {
    fieldErrors.subject = `Subject must be at least ${FIRESTORE_BOUNDS.subjectMin} characters.`;
  } else if (subject.length > FIRESTORE_BOUNDS.subjectMax) {
    fieldErrors.subject = `Subject must be at most ${FIRESTORE_BOUNDS.subjectMax} characters.`;
  }

  if (!message || message.length < FIRESTORE_BOUNDS.messageMin) {
    fieldErrors.message = `Message must be at least ${FIRESTORE_BOUNDS.messageMin} characters.`;
  } else if (message.length > FIRESTORE_BOUNDS.messageMax) {
    fieldErrors.message = `Message must be at most ${FIRESTORE_BOUNDS.messageMax} characters.`;
  } else {
    const linkMatches = message.match(/https?:\/\/\S+/gi) ?? [];
    if (linkMatches.length > 5) {
      fieldErrors.message = 'Please limit links in your message to 5 or fewer.';
    }
  }

  if (Object.keys(fieldErrors).length > 0 || !matchedPurpose) {
    const firstError = Object.values(fieldErrors)[0] ?? 'Please complete all required fields.';
    return {
      ok: false,
      status: 400,
      error: firstError,
      fieldErrors,
    };
  }

  return {
    ok: true,
    status: 200,
    data: {
      fullName,
      email,
      company,
      designation,
      linkedinUrl,
      purpose: matchedPurpose,
      subject,
      message,
      clientSubmissionId,
      aiConsent,
    },
  };
}

export function buildSubmissionFingerprint(input: ValidatedContactInput): string {
  const normalized = [
    input.email.toLowerCase(),
    input.purpose,
    input.subject.toLowerCase().replace(/\s+/g, ' '),
    input.message.toLowerCase().replace(/\s+/g, ' '),
  ].join('|');
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

export function createContactGuardStore(options?: {
  rateLimitMax?: number;
  rateLimitWindowMs?: number;
  duplicateWindowMs?: number;
}) {
  const rateLimitMax = options?.rateLimitMax ?? 5;
  const rateLimitWindowMs = options?.rateLimitWindowMs ?? 15 * 60 * 1000;
  const duplicateWindowMs = options?.duplicateWindowMs ?? 10 * 60 * 1000;

  const rateBuckets = new Map<string, number[]>();
  const recentFingerprints = new Map<string, { referenceId: string; expiresAt: number }>();
  const recentClientIds = new Map<string, { referenceId: string; expiresAt: number }>();
  const sentEmailCache = new Map<string, { messageId: string; sentAtMs: number }>();

  function pruneExpired(nowMs: number) {
    for (const [k, entry] of recentFingerprints.entries()) {
      if (entry.expiresAt <= nowMs) recentFingerprints.delete(k);
    }
    for (const [k, entry] of recentClientIds.entries()) {
      if (entry.expiresAt <= nowMs) recentClientIds.delete(k);
    }
    const emailTtlMs = 24 * 60 * 60 * 1000;
    for (const [k, entry] of sentEmailCache.entries()) {
      if (nowMs - entry.sentAtMs > emailTtlMs) sentEmailCache.delete(k);
    }
  }

  return {
    sentEmailCache,

    checkRateLimit(ip: string, nowMs = Date.now()): { allowed: boolean; retryAfterSeconds: number } {
      const cleanIp = ip || 'unknown';
      const existing = (rateBuckets.get(cleanIp) ?? []).filter(
        (ts) => nowMs - ts < rateLimitWindowMs,
      );
      if (existing.length >= rateLimitMax) {
        const oldest = existing[0] ?? nowMs;
        const retryAfterSeconds = Math.max(
          1,
          Math.ceil((oldest + rateLimitWindowMs - nowMs) / 1000),
        );
        rateBuckets.set(cleanIp, existing);
        return { allowed: false, retryAfterSeconds };
      }
      existing.push(nowMs);
      rateBuckets.set(cleanIp, existing);
      return { allowed: true, retryAfterSeconds: 0 };
    },

    checkDuplicate(
      input: ValidatedContactInput,
      nowMs = Date.now(),
    ): { duplicate: boolean; existingReferenceId?: string } {
      pruneExpired(nowMs);
      if (input.clientSubmissionId) {
        const byId = recentClientIds.get(input.clientSubmissionId);
        if (byId && byId.expiresAt > nowMs) {
          return { duplicate: true, existingReferenceId: byId.referenceId };
        }
      }
      const fp = buildSubmissionFingerprint(input);
      const byFp = recentFingerprints.get(fp);
      if (byFp && byFp.expiresAt > nowMs) {
        return { duplicate: true, existingReferenceId: byFp.referenceId };
      }
      return { duplicate: false };
    },

    recordSubmission(input: ValidatedContactInput, referenceId: string, nowMs = Date.now()) {
      const expiresAt = nowMs + duplicateWindowMs;
      const fp = buildSubmissionFingerprint(input);
      recentFingerprints.set(fp, { referenceId, expiresAt });
      if (input.clientSubmissionId) {
        recentClientIds.set(input.clientSubmissionId, { referenceId, expiresAt });
      }
    },
  };
}

export function buildOwnerNotificationEmailContent(params: {
  referenceId: string;
  input: ValidatedContactInput;
  sender: VerifiedSenderContext;
  submittedAtIso: string;
  aiClassification?: ContactAiClassification | null;
}): {
  subject: string;
  html: string;
  text: string;
  replyTo: string;
} {
  const { referenceId, input, sender, submittedAtIso, aiClassification } = params;
  const safeSubject = sanitizeHeaderValue(
    `[KL Studio Enquiry] ${input.purpose}: ${input.subject}`,
  ).slice(0, 180);
  const safeReplyTo = sanitizeHeaderValue(input.email);

  const mailtoSubject = encodeURIComponent(`Re: ${input.subject} [${referenceId}]`);
  const mailtoBody = encodeURIComponent(
    `Hi ${input.fullName},\n\nThank you for reaching out regarding ${input.purpose}!\n\nBest regards,\nKrishna Ladva`,
  );
  const mailtoHref = `mailto:${safeReplyTo}?subject=${mailtoSubject}&body=${mailtoBody}`;

  const identityBadgeText = sender.isVerifiedSender
    ? `Verified Google Account (${sender.verifiedAccountEmail || input.email})`
    : 'Guest Submission (Self-reported email — unverified)';

  const identityBadgeHtml = sender.isVerifiedSender
    ? `<span style="display:inline-block;padding:4px 10px;border-radius:6px;background:#ecfdf5;border:1px solid #047857;color:#065f46;font-size:12px;font-weight:700;">Verified Google Account (${escapeHtml(sender.verifiedAccountEmail || input.email)})</span>`
    : `<span style="display:inline-block;padding:4px 10px;border-radius:6px;background:#fffbeb;border:1px solid #b45309;color:#92400e;font-size:12px;font-weight:700;">Guest Submission · Unverified Self-Reported Email</span>`;

  const optionalRowsHtml = [
    input.company
      ? `<tr><td style="padding:6px 12px 6px 0;color:#524656;font-weight:600;">Company / Org</td><td style="padding:6px 0;color:#29212b;">${escapeHtml(input.company)}</td></tr>`
      : '',
    input.designation
      ? `<tr><td style="padding:6px 12px 6px 0;color:#524656;font-weight:600;">Designation</td><td style="padding:6px 0;color:#29212b;">${escapeHtml(input.designation)}</td></tr>`
      : '',
    input.linkedinUrl
      ? `<tr><td style="padding:6px 12px 6px 0;color:#524656;font-weight:600;">LinkedIn</td><td style="padding:6px 0;"><a href="${escapeHtml(input.linkedinUrl)}" style="color:#7e2853;">${escapeHtml(input.linkedinUrl)}</a></td></tr>`
      : '',
  ]
    .filter(Boolean)
    .join('');

  const aiTriageHtml = aiClassification
    ? `<div style="background:#f3eefc;border:1px solid #29212b;border-radius:10px;padding:14px 16px;margin-bottom:18px;">
        <p style="margin:0 0 6px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#5b3579;">AI Triage Summary (Consent Provided · Draft Only — No Auto-Reply Sent)</p>
        <p style="margin:0 0 4px;font-size:13px;color:#29212b;"><strong>Category:</strong> ${escapeHtml(aiClassification.category)}</p>
        <p style="margin:0;font-size:13px;line-height:1.5;color:#29212b;"><strong>Summary:</strong> ${escapeHtml(aiClassification.summary)}</p>
      </div>`
    : '';

  const html = `
<!DOCTYPE html>
<html>
  <body style="margin:0;padding:24px;background:#fffaf0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#29212b;">
    <div style="max-width:640px;margin:0 auto;background:#ffffff;border:2px solid #29212b;border-radius:14px;padding:24px;">
      <p style="margin:0 0 6px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#7e2853;">
        KL Studio · Portfolio Enquiry
      </p>
      <h1 style="margin:0 0 12px;font-size:22px;line-height:1.25;color:#29212b;">
        ${escapeHtml(input.subject)}
      </h1>
      <div style="margin-bottom:18px;">
        ${identityBadgeHtml}
      </div>

      ${aiTriageHtml}

      <table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:18px;">
        <tr><td style="padding:6px 12px 6px 0;color:#524656;font-weight:600;width:150px;">Reference ID</td><td style="padding:6px 0;font-family:monospace;font-weight:700;">${escapeHtml(referenceId)}</td></tr>
        <tr><td style="padding:6px 12px 6px 0;color:#524656;font-weight:600;">Purpose</td><td style="padding:6px 0;font-weight:700;color:#7e2853;">${escapeHtml(input.purpose)}</td></tr>
        <tr><td style="padding:6px 12px 6px 0;color:#524656;font-weight:600;">Full Name</td><td style="padding:6px 0;">${escapeHtml(input.fullName)}</td></tr>
        <tr><td style="padding:6px 12px 6px 0;color:#524656;font-weight:600;">Contact Email</td><td style="padding:6px 0;"><a href="mailto:${escapeHtml(safeReplyTo)}" style="color:#7e2853;">${escapeHtml(safeReplyTo)}</a></td></tr>
        ${optionalRowsHtml}
        <tr><td style="padding:6px 12px 6px 0;color:#524656;font-weight:600;">Submitted At</td><td style="padding:6px 0;">${escapeHtml(submittedAtIso)}</td></tr>
      </table>

      <div style="background:#fffaf0;border:1px solid #29212b;border-radius:10px;padding:16px;margin-bottom:20px;">
        <p style="margin:0 0 8px;font-size:12px;font-weight:700;text-transform:uppercase;color:#524656;">Message</p>
        <p style="margin:0;white-space:pre-wrap;line-height:1.6;font-size:14px;color:#29212b;">${escapeHtml(input.message)}</p>
      </div>

      <a href="${escapeHtml(mailtoHref)}" style="display:inline-block;padding:11px 18px;border-radius:8px;background:#fff19e;border:2px solid #29212b;color:#29212b;text-decoration:none;font-size:14px;font-weight:700;">
        Reply to ${escapeHtml(input.fullName)}
      </a>
    </div>
  </body>
</html>`.trim();

  const text = [
    `KL Studio Portfolio Enquiry (${referenceId})`,
    `Identity: ${identityBadgeText}`,
    `Purpose: ${input.purpose}`,
    `Subject: ${input.subject}`,
    `From: ${input.fullName} <${safeReplyTo}>`,
    input.company ? `Company: ${input.company}` : '',
    input.designation ? `Designation: ${input.designation}` : '',
    input.linkedinUrl ? `LinkedIn: ${input.linkedinUrl}` : '',
    aiClassification ? `AI Category (with consent): ${aiClassification.category}` : '',
    aiClassification ? `AI Summary (no auto-reply sent): ${aiClassification.summary}` : '',
    `Timestamp: ${submittedAtIso}`,
    '',
    'Message:',
    input.message,
  ]
    .filter(Boolean)
    .join('\n');

  return {
    subject: safeSubject,
    html,
    text,
    replyTo: safeReplyTo,
  };
}

export async function sendOwnerEnquiryNotification(
  params: SendOwnerEmailParams,
): Promise<EmailNotificationResult> {
  const apiKey = (params.apiKey ?? process.env.RESEND_API_KEY ?? '').trim();
  if (!apiKey) {
    return {
      status: 'not_configured',
      error: 'RESEND_API_KEY is not configured in server environment secrets.',
      attempts: 0,
    };
  }

  const cacheKey = `enquiry-${params.referenceId}`;
  const cached = params.sentKeyCache?.get(cacheKey);
  if (cached) {
    return {
      status: 'sent',
      messageId: cached.messageId,
      attempts: 0,
      deduplicated: true,
    };
  }

  const fromEmail = sanitizeHeaderValue(
    params.fromEmail ?? process.env.RESEND_FROM_EMAIL ?? DEFAULT_RESEND_FROM_EMAIL,
  );
  const toEmail = sanitizeHeaderValue(
    params.toEmail ?? process.env.CONTACT_NOTIFICATION_TO ?? DEFAULT_OWNER_NOTIFICATION_EMAIL,
  );

  const fetchFn = params.fetchFn ?? fetch;
  const sleepFn =
    params.sleepFn ?? ((ms: number) => new Promise((resolve) => setTimeout(resolve, ms)));

  const emailContent = buildOwnerNotificationEmailContent({
    referenceId: params.referenceId,
    input: params.input,
    sender: params.sender,
    submittedAtIso: params.submittedAtIso,
    aiClassification: params.aiClassification,
  });

  const maxAttempts = 3;
  let lastError = 'Email delivery failed.';

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await fetchFn(RESEND_EMAILS_ENDPOINT, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'Idempotency-Key': cacheKey,
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [toEmail],
          reply_to: emailContent.replyTo,
          subject: emailContent.subject,
          html: emailContent.html,
          text: emailContent.text,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        id?: string;
        message?: string;
        error?: { message?: string };
      };

      if (response.ok && typeof payload.id === 'string' && payload.id.trim()) {
        params.sentKeyCache?.set(cacheKey, {
          messageId: payload.id,
          sentAtMs: Date.now(),
        });
        return {
          status: 'sent',
          messageId: payload.id,
          attempts: attempt,
        };
      }

      const providerMsg =
        payload.message || payload.error?.message || `Email provider HTTP ${response.status}`;
      lastError = providerMsg.slice(0, 280);

      const isTransient = response.status === 429 || response.status >= 500;
      if (!isTransient || attempt === maxAttempts) {
        return {
          status: 'failed',
          error: lastError,
          attempts: attempt,
        };
      }
    } catch (err) {
      lastError =
        (err instanceof Error ? err.message : 'Network error calling email provider').slice(0, 280);
      if (attempt === maxAttempts) {
        return {
          status: 'failed',
          error: lastError,
          attempts: attempt,
        };
      }
    }

    await sleepFn(250 * attempt);
  }

  return {
    status: 'failed',
    error: lastError,
    attempts: maxAttempts,
  };
}
