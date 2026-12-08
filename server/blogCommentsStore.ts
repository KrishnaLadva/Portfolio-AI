import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  BlogComment,
  BlogCommentChallenge,
  BlogCommentStatus,
  BlogModerationCounts,
} from '../src/types/blog.ts';

interface ModerationAuthRecord {
  salt: string;
  hash: string;
  claimedAt: string;
}

interface PersistedCommentsFile {
  comments: BlogComment[];
  moderationAuth: ModerationAuthRecord | null;
}

export interface CommentReceipt {
  id: string;
  receipt: string;
}

export interface BlogCommentsStoreOptions {
  filePath?: string;
  sessionSecret?: string;
  getEnvPasscode?: () => string;
}

interface RateBucketEntry {
  count: number;
  resetAt: number;
}

const DEFAULT_STORE_PATH = path.resolve(process.cwd(), '.data', 'blog-comments.json');
const CHALLENGE_TTL_MS = 15 * 60 * 1000;
const MOD_TOKEN_TTL_MS = 2 * 60 * 60 * 1000;

function sanitizeText(value: string): string {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
}

export function createBlogCommentsStore(options: BlogCommentsStoreOptions = {}) {
  const storePath = options.filePath ?? DEFAULT_STORE_PATH;
  const sessionSecret =
    options.sessionSecret ??
    (process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex'));
  const getEnvPasscode =
    options.getEnvPasscode ?? (() => (process.env.BLOG_MOD_PASSCODE ?? '').trim());

  const rateBuckets = new Map<string, RateBucketEntry>();

  function readStore(): PersistedCommentsFile {
    try {
      if (!fs.existsSync(storePath)) {
        return { comments: [], moderationAuth: null };
      }
      const raw = fs.readFileSync(storePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<PersistedCommentsFile>;
      return {
        comments: Array.isArray(parsed.comments) ? parsed.comments : [],
        moderationAuth:
          parsed.moderationAuth &&
          typeof parsed.moderationAuth.salt === 'string' &&
          typeof parsed.moderationAuth.hash === 'string'
            ? parsed.moderationAuth
            : null,
      };
    } catch {
      return { comments: [], moderationAuth: null };
    }
  }

  function writeStore(data: PersistedCommentsFile): void {
    const dir = path.dirname(storePath);
    fs.mkdirSync(dir, { recursive: true });
    const tempPath = `${storePath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tempPath, storePath);
  }

  function signPayload(payloadB64: string): string {
    return crypto.createHmac('sha256', sessionSecret).update(payloadB64).digest('base64url');
  }

  function safeCompareStrings(a: string, b: string): boolean {
    const digestA = crypto.createHash('sha256').update(a).digest();
    const digestB = crypto.createHash('sha256').update(b).digest();
    return crypto.timingSafeEqual(digestA, digestB);
  }

  function createSignedToken(payload: Record<string, unknown>): string {
    const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const sig = signPayload(encoded);
    return `${encoded}.${sig}`;
  }

  function verifySignedToken<T extends Record<string, unknown>>(token: string): T | null {
    if (typeof token !== 'string' || !token.includes('.')) return null;
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    const expectedSig = signPayload(encoded);
    if (!safeCompareStrings(sig, expectedSig)) return null;
    try {
      const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as T;
      return parsed;
    } catch {
      return null;
    }
  }

  function createChallenge(): BlogCommentChallenge {
    const a = crypto.randomInt(2, 10);
    const b = crypto.randomInt(2, 10);
    const answerHash = crypto
      .createHmac('sha256', sessionSecret)
      .update(`challenge:${a + b}`)
      .digest('hex');
    const challengeToken = createSignedToken({
      type: 'comment_challenge',
      answerHash,
      exp: Date.now() + CHALLENGE_TTL_MS,
    });
    return {
      prompt: `What is ${a} + ${b}?`,
      challengeToken,
    };
  }

  function verifyChallenge(challengeToken: string, answer: string): boolean {
    const parsed = verifySignedToken<{ type?: string; answerHash?: string; exp?: number }>(
      challengeToken,
    );
    if (!parsed || parsed.type !== 'comment_challenge') return false;
    if (typeof parsed.exp !== 'number' || Date.now() > parsed.exp) return false;
    if (typeof parsed.answerHash !== 'string') return false;

    const cleanAnswer = answer.trim();
    if (!/^-?\d+$/.test(cleanAnswer)) return false;

    const candidateHash = crypto
      .createHmac('sha256', sessionSecret)
      .update(`challenge:${Number(cleanAnswer)}`)
      .digest('hex');

    return safeCompareStrings(candidateHash, parsed.answerHash);
  }

  function createReceiptToken(commentId: string): string {
    return crypto
      .createHmac('sha256', sessionSecret)
      .update(`receipt:${commentId}`)
      .digest('base64url');
  }

  function verifyReceiptToken(commentId: string, receipt: string): boolean {
    if (typeof receipt !== 'string' || !receipt) return false;
    return safeCompareStrings(receipt, createReceiptToken(commentId));
  }

  function checkRateLimit(
    bucket: string,
    ip: string,
    maxRequests: number,
    windowMs: number,
  ): { allowed: boolean; retryAfterSeconds: number } {
    const now = Date.now();
    const key = `${bucket}:${ip || 'unknown'}`;
    const existing = rateBuckets.get(key);
    if (!existing || now >= existing.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return { allowed: true, retryAfterSeconds: 0 };
    }
    if (existing.count >= maxRequests) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
      };
    }
    existing.count += 1;
    rateBuckets.set(key, existing);
    return { allowed: true, retryAfterSeconds: 0 };
  }

  function getModerationStatus(): { passcodeConfigured: boolean; mode: 'env' | 'claimed' | 'unclaimed' } {
    if (getEnvPasscode()) {
      return { passcodeConfigured: true, mode: 'env' };
    }
    const store = readStore();
    if (store.moderationAuth) {
      return { passcodeConfigured: true, mode: 'claimed' };
    }
    return { passcodeConfigured: false, mode: 'unclaimed' };
  }

  function issueModeratorToken(): string {
    return createSignedToken({
      type: 'blog_mod_session',
      exp: Date.now() + MOD_TOKEN_TTL_MS,
    });
  }

  function verifyModeratorBearer(authHeader: string | undefined): boolean {
    if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
    const token = authHeader.slice('Bearer '.length).trim();
    const parsed = verifySignedToken<{ type?: string; exp?: number }>(token);
    if (!parsed || parsed.type !== 'blog_mod_session') return false;
    if (typeof parsed.exp !== 'number' || Date.now() > parsed.exp) return false;
    return true;
  }

  function setupModerationPasscode(passcode: string): {
    ok: boolean;
    status: number;
    error?: string;
    token?: string;
  } {
    if (getEnvPasscode()) {
      return {
        ok: false,
        status: 409,
        error: 'Moderator passcode is already configured via environment secrets.',
      };
    }
    const store = readStore();
    if (store.moderationAuth) {
      return {
        ok: false,
        status: 409,
        error: 'Moderator passcode has already been set. Please unlock with your passcode.',
      };
    }
    const trimmed = passcode.trim();
    if (trimmed.length < 6 || trimmed.length > 100) {
      return {
        ok: false,
        status: 400,
        error: 'Passcode must be between 6 and 100 characters.',
      };
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(trimmed, salt, 64).toString('hex');
    store.moderationAuth = {
      salt,
      hash,
      claimedAt: new Date().toISOString(),
    };
    writeStore(store);

    return { ok: true, status: 201, token: issueModeratorToken() };
  }

  function verifyModerationPasscode(passcode: string): {
    ok: boolean;
    status: number;
    error?: string;
    token?: string;
  } {
    const trimmed = passcode.trim();
    if (!trimmed) {
      return { ok: false, status: 400, error: 'Please enter the moderator passcode.' };
    }

    const envPasscode = getEnvPasscode();
    if (envPasscode) {
      if (!safeCompareStrings(trimmed, envPasscode)) {
        return { ok: false, status: 401, error: 'Incorrect moderator passcode.' };
      }
      return { ok: true, status: 200, token: issueModeratorToken() };
    }

    const store = readStore();
    if (!store.moderationAuth) {
      return {
        ok: false,
        status: 400,
        error: 'No moderator passcode has been set yet.',
      };
    }

    const derived = crypto.scryptSync(trimmed, store.moderationAuth.salt, 64).toString('hex');
    if (!safeCompareStrings(derived, store.moderationAuth.hash)) {
      return { ok: false, status: 401, error: 'Incorrect moderator passcode.' };
    }

    return { ok: true, status: 200, token: issueModeratorToken() };
  }

  function listCommentsForViewer(params: {
    slug: string;
    isModerator: boolean;
    ownReceipts?: CommentReceipt[];
  }): { comments: BlogComment[]; counts: BlogModerationCounts } {
    const store = readStore();
    const articleComments = store.comments
      .filter((c) => c.slug === params.slug)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const counts: BlogModerationCounts = {
      approved: articleComments.filter((c) => c.status === 'approved').length,
      pending: articleComments.filter((c) => c.status === 'pending').length,
      hidden: articleComments.filter((c) => c.status === 'hidden').length,
    };

    if (params.isModerator) {
      return { comments: articleComments, counts };
    }

    const validOwnIds = new Set(
      (params.ownReceipts ?? [])
        .filter((r) => r && typeof r.id === 'string' && typeof r.receipt === 'string')
        .filter((r) => verifyReceiptToken(r.id, r.receipt))
        .map((r) => r.id),
    );

    const visibleComments = articleComments
      .filter((c) => c.status === 'approved' || (c.status === 'pending' && validOwnIds.has(c.id)))
      .map((c) => (validOwnIds.has(c.id) ? { ...c, isOwnSubmission: true } : c));

    return { comments: visibleComments, counts };
  }

  function addComment(input: {
    slug: string;
    authorName: string;
    authorRole: string;
    message: string;
  }): { comment: BlogComment; receipt: string } {
    const store = readStore();
    const comment: BlogComment = {
      id: `cmt_${crypto.randomUUID()}`,
      slug: sanitizeText(input.slug),
      authorName: sanitizeText(input.authorName),
      authorRole: sanitizeText(input.authorRole),
      message: sanitizeText(input.message),
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    store.comments.unshift(comment);
    writeStore(store);

    return {
      comment: { ...comment, isOwnSubmission: true },
      receipt: createReceiptToken(comment.id),
    };
  }

  function moderateComment(
    id: string,
    status: BlogCommentStatus,
  ): { ok: boolean; comment?: BlogComment } {
    const store = readStore();
    const target = store.comments.find((c) => c.id === id);
    if (!target) {
      return { ok: false };
    }
    target.status = status;
    target.moderatedAt = new Date().toISOString();
    writeStore(store);
    return { ok: true, comment: target };
  }

  function deleteComment(id: string): boolean {
    const store = readStore();
    const initialLength = store.comments.length;
    store.comments = store.comments.filter((c) => c.id !== id);
    if (store.comments.length === initialLength) {
      return false;
    }
    writeStore(store);
    return true;
  }

  return {
    createChallenge,
    verifyChallenge,
    checkRateLimit,
    getModerationStatus,
    verifyModeratorBearer,
    setupModerationPasscode,
    verifyModerationPasscode,
    listCommentsForViewer,
    addComment,
    moderateComment,
    deleteComment,
  };
}
