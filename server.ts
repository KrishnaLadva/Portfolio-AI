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
import { BLOG_ARTICLES } from './src/data/blogData.ts';
import type { BlogCommentStatus } from './src/types/blog.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const commentsStore = createBlogCommentsStore();
const ALLOWED_BLOG_SLUGS = new Set(BLOG_ARTICLES.map((a) => a.slug));

app.use(express.json({ limit: '1mb' }));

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

app.post('/api/contact', (req, res) => {
  const { name, email, collaborationType, message } = req.body ?? {};
  if (
    typeof name !== 'string' ||
    name.trim().length < 2 ||
    typeof email !== 'string' ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
    typeof collaborationType !== 'string' ||
    !collaborationType.trim() ||
    typeof message !== 'string' ||
    message.trim().length < 10
  ) {
    res.status(400).json({ error: 'Please complete all required fields with valid information.' });
    return;
  }

  res.json({
    ok: true,
    referenceId: `KL-${Date.now().toString(36).toUpperCase()}`,
    receivedAt: new Date().toISOString(),
  });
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

  let useViteMiddleware = !isProd;

  if (isProd && !fs.existsSync(indexHtmlPath)) {
    try {
      const { build } = await import('vite');
      await build();
    } catch (buildError) {
      console.warn('Production auto-build failed, falling back to Vite middleware:', buildError);
      useViteMiddleware = true;
    }
  }

  if (!useViteMiddleware && fs.existsSync(indexHtmlPath)) {
    app.use(express.static(distPath));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(indexHtmlPath);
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
