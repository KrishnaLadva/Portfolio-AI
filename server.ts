import { mountAutomation } from './server/automationRoutes.ts';
import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import { createServer } from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { createBlogCommentsStore } from './server/blogCommentsStore.ts';
import type { CommentReceipt } from './server/blogCommentsStore.ts';
import {
  parseGeminiErrorDetails,
  parseGeminiJsonPayload,
  withGeminiRetry,
} from './server/geminiHelpers.ts';
import { fetchGitHubActivityData } from './server/githubHelpers.ts';
import type { GitHubActivityPayload } from './src/types/github.ts';
import { BLOG_ARTICLES } from './src/data/blogData.ts';
import type { BlogCommentStatus } from './src/types/blog.ts';
import { FieldValue } from 'firebase-admin/firestore';
import {
  EXACT_VISITOR_CONFIRMATION_MESSAGE,
  createContactGuardStore,
  generateDeterministicDocId,
  generateEnquiryReferenceId,
  sendOwnerEnquiryNotification,
  validateContactSubmission,
  type VerifiedSenderContext,
} from './server/contactHelpers.ts';
import {
  getFirebaseAdminApp,
  getServerFirestore,
  isFirebaseIamOrCredentialError,
  verifyOptionalBearerToken,
} from './server/firebaseAdmin.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const commentsStore = createBlogCommentsStore();
const contactGuard = createContactGuardStore();
const ALLOWED_BLOG_SLUGS = new Set(BLOG_ARTICLES.map((a) => a.slug));
const GITHUB_USERNAME = 'KrishnaLadva';
const GITHUB_CACHE_TTL_MS = 10 * 60 * 1000;
let githubActivityCache: { expiresAt: number; payload: GitHubActivityPayload } | null = null;

app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));
mountAutomation(app, () => {
  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === "MY_GEMINI_API_KEY") return null;
  return getGeminiClient();
});

function getClientIp(req: express.Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function handleGeminiError(res: express.Response, error: unknown) {
  const parsed = parseGeminiErrorDetails(error);
  res.status(parsed.status).json({ error: parsed.message });
}

app.post('/api/ai/search', async (req, res) => {
  try {
    const { query, projects } = req.body ?? {};
    if (typeof query !== 'string' || !query.trim()) {
      res.status(400).json({ error: 'Search query is required.' });
      return;
    }
    if (!Array.isArray(projects)) {
      res.status(400).json({ error: 'Projects list is required.' });
      return;
    }

    const ai = getGeminiClient();
    const projectSummary = projects.map((p: Record<string, unknown>) => ({
      id: p.id,
      title: p.title,
      category: p.category,
      nature: p.nature,
      shortDescription: p.shortDescription,
      toolsUsed: p.toolsUsed,
      tags: p.tags,
    }));

    const response = await withGeminiRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Visitor search query: "${query.trim()}"\n\nPortfolio projects:\n${JSON.stringify(projectSummary, null, 2)}`,
        config: {
          systemInstruction:
            'You are a portfolio discovery engine for Krishna Ladva. Rank the matching project IDs from most relevant to least relevant for the visitor query, and write a brief, factual 1-sentence discovery insight referencing only real details from the provided projects. Never invent metrics or employers.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              matchedIds: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Ordered array of matching project IDs (most relevant first). Empty array if none match.',
              },
              discoveryNote: {
                type: Type.STRING,
                description: 'Concise 1-sentence factual explanation of why these boards match.',
              },
            },
            required: ['matchedIds', 'discoveryNote'],
          },
        },
      }),
    );

    const parsed = parseGeminiJsonPayload<{ matchedIds?: unknown; discoveryNote?: unknown }>(
      response.text,
    );
    res.json({
      matchedIds: Array.isArray(parsed.matchedIds) ? parsed.matchedIds : [],
      discoveryNote: typeof parsed.discoveryNote === 'string' ? parsed.discoveryNote : '',
    });
  } catch (error) {
    handleGeminiError(res, error);
  }
});

app.post('/api/ai/assistant', async (req, res) => {
  try {
    const { question, history, contextPrompt } = req.body ?? {};
    if (typeof question !== 'string' || !question.trim()) {
      res.status(400).json({ error: 'Question is required.' });
      return;
    }

    const ai = getGeminiClient();
    const historyText = Array.isArray(history)
      ? history
          .slice(-6)
          .map((m: { role?: string; content?: string }) => `${m.role === 'user' ? 'Visitor' : 'Assistant'}: ${m.content ?? ''}`)
          .join('\n')
      : '';

    const prompt = historyText
      ? `Recent conversation:\n${historyText}\n\nNew visitor question: ${question.trim()}`
      : `Visitor question: ${question.trim()}`;

    const response = await withGeminiRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            typeof contextPrompt === 'string' && contextPrompt.trim()
              ? contextPrompt
              : 'You are a helpful portfolio assistant for Krishna Ladva. Only state factual details provided.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      }),
    );

    res.json({ reply: response.text ?? 'I could not generate a response right now.' });
  } catch (error) {
    handleGeminiError(res, error);
  }
});

app.post('/api/ai/discover', async (req, res) => {
  try {
    const { roleFocus, contextPrompt } = req.body ?? {};
    if (typeof roleFocus !== 'string' || !roleFocus.trim()) {
      res.status(400).json({ error: 'Role focus is required.' });
      return;
    }

    const ai = getGeminiClient();
    const response = await withGeminiRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Explain concisely how Krishna Ladva's actual skills, BCA background, software and AI projects, learning journey, and previous creative foundation align with this role focus: "${roleFocus.trim()}".`,
        config: {
          systemInstruction:
            (typeof contextPrompt === 'string' ? contextPrompt : '') +
            '\nReturn structured JSON with a 2-sentence headline summary, 3 concrete factual alignment points, and 2 recommended portfolio project IDs from the provided list.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              alignmentPoints: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              recommendedProjectIds: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['summary', 'alignmentPoints', 'recommendedProjectIds'],
          },
        },
      }),
    );

    const parsed = parseGeminiJsonPayload(response.text);
    res.json(parsed);
  } catch (error) {
    handleGeminiError(res, error);
  }
});

function contactErrorCode(error: unknown): string {
  const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
  return /^[a-z0-9_/-]{1,50}$/i.test(code) ? code : 'unknown';
}

// Express 4 does not automatically forward rejected async handlers.
function contactRoute(handler: (req: express.Request, res: express.Response) => Promise<void>): express.RequestHandler {
  return (req, res, next) => {
    return handler(req, res).catch((error: unknown) => {
      console.error('Contact: request failed', req.path, contactErrorCode(error));
      if (res.headersSent) return next(error);
      res.status(503).json({
        ok: false,
        error: 'Unable to confirm submission. Please email krishnaladva25@gmail.com directly.',
      });
    });
  };
}

// Optional, best-effort delivery audit. Never forward visitor content or tokens.
async function auditEnquiry(referenceId: string, storage: 'server' | 'client' | 'email-only', emailStatus: string) {
  const endpoint = process.env.N8N_WEBHOOK_URL?.trim();
  const secret = process.env.N8N_WEBHOOK_SECRET?.trim();
  if (!endpoint || !secret) return;
  try {
    const url = new URL(endpoint);
    if (url.protocol !== 'https:' || url.pathname !== '/webhook/kl-smart-enquiry') {
      console.warn('n8n: expected HTTPS production webhook for kl-smart-enquiry');
      return;
    }
    const response = await fetch(url, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(5000),
      headers: { 'Content-Type': 'application/json', 'X-Webhook-Secret': secret },
      body: JSON.stringify({ event: 'contact.received', referenceId, storage, emailStatus }),
    });
    if (!response.ok) {
      console.warn('n8n webhook failed', referenceId, response.status);
      return;
    }
    const result = await response.json() as { referenceId?: string; review?: boolean };
    if (result.referenceId !== referenceId || typeof result.review !== 'boolean') {
      console.warn('Unexpected n8n response', referenceId);
      return;
    }
    console.info('n8n enquiry', referenceId, result.review ? 'review required' : 'ok');
  } catch {
    console.warn('n8n unavailable or invalid response', referenceId);
  }
}

app.post('/api/contact', contactRoute(async (req, res) => {
  const rate = contactGuard.checkRateLimit(getClientIp(req));
  if (!rate.allowed) {
    res.status(429).json({
      error: `Too many enquiries sent recently. Please wait ${rate.retryAfterSeconds}s before trying again.`,
      retryAfterSeconds: rate.retryAfterSeconds,
    });
    return;
  }

  const validation = validateContactSubmission(req.body);
  if (!validation.ok || !validation.data) {
    res.status(validation.status).json({
      error: validation.error || 'Please complete all required fields with valid information.',
      fieldErrors: validation.fieldErrors ?? {},
    });
    return;
  }

  const authCheck = await verifyOptionalBearerToken(req.headers.authorization);
  if (authCheck.provided && !authCheck.valid) {
    res.status(401).json({
      error:
        'Your sign-in session could not be verified or has expired. Please refresh, sign out to send as a guest, or sign in again.',
    });
    return;
  }

  const sender: VerifiedSenderContext =
    authCheck.valid && authCheck.decoded?.email_verified
      ? {
          isVerifiedSender: true,
          identityType: 'google_verified',
          senderUid: authCheck.decoded.uid,
          verifiedAccountEmail: authCheck.decoded.email ?? '',
        }
      : {
          isVerifiedSender: false,
          identityType: 'guest_unverified',
          senderUid: '',
          verifiedAccountEmail: '',
        };

  const dup = contactGuard.checkDuplicate(validation.data);
  if (dup.duplicate) {
    res.status(409).json({
      error: `A very similar enquiry was already received moments ago (Reference: ${dup.existingReferenceId}).`,
      referenceId: dup.existingReferenceId,
    });
    return;
  }

  const referenceId = generateEnquiryReferenceId();
  const docId = generateDeterministicDocId(referenceId);
  const submittedAtIso = new Date().toISOString();
  const input = validation.data;

  // A guest cannot use the authenticated client-write fallback. Keep
  // validated enquiries deliverable by email even during a storage outage.
  const sendEmailOnly = async () => {
    const result = await sendOwnerEnquiryNotification({
      referenceId, input, sender, submittedAtIso, sentKeyCache: contactGuard.sentEmailCache,
    });
    if (result.status !== 'sent') {
      console.warn('Contact storage and email unavailable', referenceId, result.status);
      res.status(503).json({
        ok: false, saved: false,
        error: 'Unable to submit your enquiry. Please email krishnaladva25@gmail.com directly.',
      });
      return;
    }
    void auditEnquiry(referenceId, 'email-only', result.status);
    console.info('Contact: email accepted without Firestore', referenceId);
    contactGuard.recordSubmission(input, referenceId);
    res.status(202).json({
      ok: true, saved: false, emailOnly: true, referenceId,
      identityType: sender.identityType, isVerifiedSender: sender.isVerifiedSender,
      emailNotification: { status: result.status },
    });
  };

  // Creating an Admin SDK instance alone does not establish that this
  // host has usable credentials. Check before starting a Firestore RPC.
  let adminDb: ReturnType<typeof getServerFirestore> = null;
  try {
    const credential = getFirebaseAdminApp()?.options.credential;
    if (credential) {
      await credential.getAccessToken();
      adminDb = getServerFirestore();
    }
  } catch (error) {
    console.warn('Contact: server credentials unavailable', referenceId, contactErrorCode(error));
  }
  if (!adminDb) {
    if (!sender.isVerifiedSender) return sendEmailOnly();
    res.status(200).json({
      ok: false, saved: false, needsVerifiedClientWrite: true, docId, referenceId,
      identityType: sender.identityType, isVerifiedSender: true,
      verifiedAccountEmail: sender.verifiedAccountEmail,
    });
    return;
  }

  const docRef = adminDb.collection('contact_messages').doc(docId);
  try {
    await docRef.set({
      senderUid: sender.senderUid,
      senderName: input.fullName,
      senderEmail: input.email,
      collaborationType: input.purpose,
      purpose: input.purpose,
      subject: input.subject,
      company: input.company,
      designation: input.designation,
      linkedinUrl: input.linkedinUrl,
      referenceId,
      identityType: sender.identityType,
      isVerifiedSender: sender.isVerifiedSender,
      verifiedAccountEmail: sender.verifiedAccountEmail,
      isImportant: false,
      submissionSource: 'backend_api',
      emailNotificationStatus: 'pending',
      message: input.message,
      status: 'new',
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  } catch (error) {
    console.warn('Contact: Firestore write failed', referenceId, contactErrorCode(error));
    if (!sender.isVerifiedSender || !isFirebaseIamOrCredentialError(error)) {
      return sendEmailOnly();
    }
    res.status(200).json({
      ok: false, saved: false, needsVerifiedClientWrite: true, docId, referenceId,
      identityType: sender.identityType, isVerifiedSender: true,
      verifiedAccountEmail: sender.verifiedAccountEmail,
    });
    return;
  }

  contactGuard.recordSubmission(input, referenceId);

  const emailRes = await sendOwnerEnquiryNotification({
    referenceId,
    input,
    sender,
    submittedAtIso,
    sentKeyCache: contactGuard.sentEmailCache,
  });

  void auditEnquiry(referenceId, 'server', emailRes.status);
  console.info("Contact: saved, email status", referenceId, emailRes.status);
  await docRef
    .update({
      emailNotificationStatus: emailRes.status,
      ...(emailRes.messageId ? { emailNotificationId: emailRes.messageId } : {}),
      ...(emailRes.error ? { emailNotificationError: emailRes.error.slice(0, 290) } : {}),
    })
    .catch(() => undefined);

  res.status(201).json({
    ok: true,
    saved: true,
    id: docId,
    referenceId,
    confirmationMessage: EXACT_VISITOR_CONFIRMATION_MESSAGE,
    identityType: sender.identityType,
    isVerifiedSender: sender.isVerifiedSender,
    verifiedAccountEmail: sender.verifiedAccountEmail,
    receivedAt: submittedAtIso,
    emailNotification: {
      status: emailRes.status,
      messageId: emailRes.messageId,
      error: emailRes.error,
    },
  });
}));

app.post('/api/contact/notify', contactRoute(async (req, res) => {
  const authCheck = await verifyOptionalBearerToken(req.headers.authorization);
  if (!authCheck.provided || !authCheck.valid || !authCheck.decoded?.email_verified) {
    res.status(401).json({ error: 'Verified sign-in session is required.' });
    return;
  }

  const validation = validateContactSubmission(req.body);
  if (!validation.ok || !validation.data) {
    res.status(validation.status).json({
      error: validation.error || 'Invalid enquiry payload.',
      fieldErrors: validation.fieldErrors ?? {},
    });
    return;
  }

  const rawRef = typeof req.body?.referenceId === 'string' ? req.body.referenceId.trim() : '';
  const referenceId = /^ENQ-[A-Z0-9-]{4,32}$/.test(rawRef)
    ? rawRef
    : generateEnquiryReferenceId();

  contactGuard.recordSubmission(validation.data, referenceId);

  const sender: VerifiedSenderContext = {
    isVerifiedSender: true,
    identityType: 'google_verified',
    senderUid: authCheck.decoded.uid,
    verifiedAccountEmail: authCheck.decoded.email ?? '',
  };

  const emailRes = await sendOwnerEnquiryNotification({
    referenceId,
    input: validation.data,
    sender,
    submittedAtIso: new Date().toISOString(),
    sentKeyCache: contactGuard.sentEmailCache,
  });

  void auditEnquiry(referenceId, 'client', emailRes.status);
  console.info("Contact: verified email status", referenceId, emailRes.status);
  res.json({
    ok: true,
    referenceId,
    emailNotification: {
      status: emailRes.status,
      messageId: emailRes.messageId,
      error: emailRes.error,
    },
  });
}));

app.get('/api/github/activity', async (req, res) => {
  const forceRefresh = req.query.refresh === '1';
  const now = Date.now();
  if (!forceRefresh && githubActivityCache && githubActivityCache.expiresAt > now) {
    res.json(githubActivityCache.payload);
    return;
  }

  const payload = await fetchGitHubActivityData({
    username: GITHUB_USERNAME,
    token: process.env.GITHUB_TOKEN,
  });

  if (payload.status !== 'unavailable') {
    githubActivityCache = {
      expiresAt: now + GITHUB_CACHE_TTL_MS,
      payload,
    };
  }

  res.json(payload);
});

app.get('/api/blog/challenge', (_req, res) => {
  res.json(commentsStore.createChallenge());
});

app.get('/api/blog/moderation/status', (_req, res) => {
  res.json(commentsStore.getModerationStatus());
});

app.post('/api/blog/moderation/setup', (req, res) => {
  const rate = commentsStore.checkRateLimit('mod_setup', getClientIp(req), 8, 10 * 60 * 1000);
  if (!rate.allowed) {
    res.status(429).json({
      error: `Too many setup attempts. Please wait ${rate.retryAfterSeconds}s and try again.`,
    });
    return;
  }

  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
  const result = commentsStore.setupModerationPasscode(passcode);
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }

  res.status(result.status).json({
    ok: true,
    token: result.token,
    mode: 'claimed',
  });
});

app.post('/api/blog/moderation/login', (req, res) => {
  const rate = commentsStore.checkRateLimit('mod_login', getClientIp(req), 8, 10 * 60 * 1000);
  if (!rate.allowed) {
    res.status(429).json({
      error: `Too many passcode attempts. Please wait ${rate.retryAfterSeconds}s and try again.`,
    });
    return;
  }

  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
  const result = commentsStore.verifyModerationPasscode(passcode);
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }

  res.status(result.status).json({
    ok: true,
    token: result.token,
  });
});

app.post('/api/blog/comments/list', (req, res) => {
  const slug = typeof req.body?.slug === 'string' ? req.body.slug.trim() : '';
  if (!ALLOWED_BLOG_SLUGS.has(slug)) {
    res.status(404).json({ error: 'Article not found.' });
    return;
  }

  const isModerator = commentsStore.verifyModeratorBearer(req.headers.authorization);
  const rawReceipts = Array.isArray(req.body?.receipts) ? req.body.receipts : [];
  const ownReceipts: CommentReceipt[] = rawReceipts
    .slice(0, 50)
    .filter(
      (item: unknown): item is CommentReceipt =>
        Boolean(item) &&
        typeof (item as CommentReceipt).id === 'string' &&
        typeof (item as CommentReceipt).receipt === 'string',
    );

  const data = commentsStore.listCommentsForViewer({
    slug,
    isModerator,
    ownReceipts,
  });

  res.json({
    comments: data.comments,
    counts: data.counts,
    isModerator,
  });
});

app.post('/api/blog/comments', (req, res) => {
  const rate = commentsStore.checkRateLimit('comment_submit', getClientIp(req), 5, 10 * 60 * 1000);
  if (!rate.allowed) {
    res.status(429).json({
      error: `You've submitted several notes recently. Please wait ${rate.retryAfterSeconds}s before posting again.`,
    });
    return;
  }

  const {
    slug,
    authorName,
    authorRole,
    message,
    website,
    challengeToken,
    challengeAnswer,
  } = req.body ?? {};

  const cleanSlug = typeof slug === 'string' ? slug.trim() : '';
  if (!ALLOWED_BLOG_SLUGS.has(cleanSlug)) {
    res.status(404).json({ error: 'Article not found.' });
    return;
  }

  if (typeof website === 'string' && website.trim().length > 0) {
    res.status(400).json({ error: 'Automated submissions are not accepted.' });
    return;
  }

  if (
    typeof challengeToken !== 'string' ||
    typeof challengeAnswer !== 'string' ||
    !commentsStore.verifyChallenge(challengeToken, challengeAnswer)
  ) {
    res.status(400).json({
      error: 'Human verification check did not match or expired. Please try the refreshed question.',
    });
    return;
  }

  const cleanName = typeof authorName === 'string' ? authorName.trim() : '';
  const cleanRole = typeof authorRole === 'string' ? authorRole.trim() : '';
  const cleanMessage = typeof message === 'string' ? message.trim() : '';

  if (cleanName.length < 2 || cleanName.length > 60) {
    res.status(400).json({ error: 'Name must be between 2 and 60 characters.' });
    return;
  }
  if (cleanRole.length > 60) {
    res.status(400).json({ error: 'Role or note must be 60 characters or fewer.' });
    return;
  }
  if (cleanMessage.length < 8 || cleanMessage.length > 1000) {
    res.status(400).json({ error: 'Feedback must be between 8 and 1,000 characters.' });
    return;
  }

  const created = commentsStore.addComment({
    slug: cleanSlug,
    authorName: cleanName,
    authorRole: cleanRole,
    message: cleanMessage,
  });

  res.status(201).json({
    comment: created.comment,
    receipt: created.receipt,
    moderationNotice:
      'Note saved! It is marked Pending review and visible only to you until approved by Krishna.',
  });
});

app.patch('/api/blog/comments/:id/moderate', (req, res) => {
  if (!commentsStore.verifyModeratorBearer(req.headers.authorization)) {
    res.status(401).json({ error: 'Moderator authentication required.' });
    return;
  }

  const id = typeof req.params.id === 'string' ? req.params.id.trim() : '';
  const status = req.body?.status as BlogCommentStatus;
  if (!id || !['approved', 'pending', 'hidden'].includes(status)) {
    res.status(400).json({ error: 'Valid comment ID and moderation status are required.' });
    return;
  }

  const result = commentsStore.moderateComment(id, status);
  if (!result.ok) {
    res.status(404).json({ error: 'Comment not found.' });
    return;
  }

  res.json({ ok: true, comment: result.comment });
});

app.delete('/api/blog/comments/:id', (req, res) => {
  if (!commentsStore.verifyModeratorBearer(req.headers.authorization)) {
    res.status(401).json({ error: 'Moderator authentication required.' });
    return;
  }

  const id = typeof req.params.id === 'string' ? req.params.id.trim() : '';
  if (!id) {
    res.status(400).json({ error: 'Comment ID is required.' });
    return;
  }

  const deleted = commentsStore.deleteComment(id);
  if (!deleted) {
    res.status(404).json({ error: 'Comment not found.' });
    return;
  }

  res.json({ ok: true });
});

async function startServer() {
  const httpServer = createServer(app);
  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(__dirname, 'dist');
  const indexHtmlPath = path.join(distPath, 'index.html');
  let pendingBuildPromise: Promise<boolean> | null = null;

  async function ensureDistBuilt(): Promise<boolean> {
    if (fs.existsSync(indexHtmlPath)) {
      return true;
    }
    if (!pendingBuildPromise) {
      pendingBuildPromise = (async () => {
        try {
          const { build } = await import('vite');
          await build();
          return fs.existsSync(indexHtmlPath);
        } catch (buildError) {
          console.warn('Production auto-build failed:', buildError);
          return false;
        } finally {
          pendingBuildPromise = null;
        }
      })();
    }
    return pendingBuildPromise;
  }

  let useViteMiddleware = !isProd;

  if (isProd && !fs.existsSync(indexHtmlPath)) {
    const built = await ensureDistBuilt();
    if (!built) {
      console.warn('dist/index.html unavailable after build attempt; falling back to Vite middleware.');
      useViteMiddleware = true;
    }
  }

  if (!useViteMiddleware) {
    app.use(express.static(distPath));
    app.get('*', async (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }

      if (!fs.existsSync(indexHtmlPath)) {
        await ensureDistBuilt();
      }

      if (!fs.existsSync(indexHtmlPath)) {
        res.status(503).type('text/plain').send('Application is preparing. Please refresh shortly.');
        return;
      }

      res.sendFile(indexHtmlPath, async (err) => {
        if (!err || res.headersSent) {
          return;
        }
        if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
          const rebuilt = await ensureDistBuilt();
          if (rebuilt && !res.headersSent) {
            res.sendFile(indexHtmlPath, (retryErr) => {
              if (retryErr && !res.headersSent) {
                next(retryErr);
              }
            });
            return;
          }
          if (!res.headersSent) {
            res.status(503).type('text/plain').send('Application is rebuilding. Please refresh shortly.');
          }
          return;
        }
        next(err);
      });
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer();
