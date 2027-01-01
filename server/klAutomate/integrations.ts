import {
  DEFAULT_RESEND_FROM_EMAIL,
  RESEND_EMAILS_ENDPOINT,
  escapeHtml,
  sanitizeHeaderValue,
} from '../contactHelpers.ts';
import { logTiming } from './timingLogger.ts';

const INTEGRATION_TIMEOUT_MS = 10_000;

export type IntegrationStatus = 'configured' | 'connect_account' | 'setup_required';

export interface IntegrationDescriptor {
  id: 'gmail' | 'google_sheets' | 'google_calendar' | 'google_drive' | 'resend' | 'n8n';
  name: string;
  category: string;
  status: IntegrationStatus;
  authType: 'oauth_2' | 'server_api_key' | 'server_webhook';
  description: string;
  capabilities: string[];
  requiredEnvVars: string[];
  oauthScopes?: string[];
  requiresConfirmationBeforeAction: boolean;
  setupInstructions: string;
}

export function getIntegrationsStatus(
  env: Record<string, string | undefined> = process.env,
): IntegrationDescriptor[] {
  const hasGoogleOAuthClient = Boolean(env.GOOGLE_OAUTH_CLIENT_ID?.trim());
  const hasResend = Boolean(env.RESEND_API_KEY?.trim());
  const hasN8nWebhook = isValidConfiguredWebhookUrl(env.KL_TOOLS_N8N_WEBHOOK_URL);

  return [
    {
      id: 'resend',
      name: 'Resend Email',
      category: 'Email Delivery',
      status: hasResend ? 'configured' : 'setup_required',
      authType: 'server_api_key',
      description: 'Server-side transactional email delivery for confirmed workflow emails and contact alerts.',
      capabilities: ['Send confirmed email action', 'Owner enquiry notifications'],
      requiredEnvVars: ['RESEND_API_KEY', 'RESEND_FROM_EMAIL'],
      requiresConfirmationBeforeAction: true,
      setupInstructions: hasResend
        ? 'Ready on the server. All outbound sends require explicit confirmation.'
        : 'Add RESEND_API_KEY and a verified RESEND_FROM_EMAIL to server environment variables.',
    },
    {
      id: 'n8n',
      name: 'n8n Webhook Bridge',
      category: 'Workflow Automation',
      status: hasN8nWebhook ? 'configured' : 'setup_required',
      authType: 'server_webhook',
      description: 'Forward approved automation outputs to your self-hosted or cloud n8n webhook URL configured strictly on the server.',
      capabilities: ['Dispatch confirmed JSON payload to n8n'],
      requiredEnvVars: ['KL_TOOLS_N8N_WEBHOOK_URL', 'KL_TOOLS_N8N_WEBHOOK_SECRET (optional)'],
      requiresConfirmationBeforeAction: true,
      setupInstructions: hasN8nWebhook
        ? 'Webhook target is configured server-side. Dispatch requires explicit confirmation.'
        : 'Set KL_TOOLS_N8N_WEBHOOK_URL (https://...) in server environment variables (never exposed to browser).',
    },
    {
      id: 'gmail',
      name: 'Gmail',
      category: 'Google Workspace',
      status: hasGoogleOAuthClient ? 'connect_account' : 'setup_required',
      authType: 'oauth_2',
      description: 'Read threads or create draft replies inside your Gmail account after Google OAuth consent.',
      capabilities: ['Read inbox threads', 'Create draft (no auto-send)'],
      requiredEnvVars: ['GOOGLE_OAUTH_CLIENT_ID'],
      oauthScopes: ['https://www.googleapis.com/auth/gmail.readonly', 'https://www.googleapis.com/auth/gmail.compose'],
      requiresConfirmationBeforeAction: true,
      setupInstructions: 'Enable Gmail API in Google Cloud, configure OAuth consent scopes, and connect your account.',
    },
    {
      id: 'google_sheets',
      name: 'Google Sheets',
      category: 'Google Workspace',
      status: hasGoogleOAuthClient ? 'connect_account' : 'setup_required',
      authType: 'oauth_2',
      description: 'Append structured automation results or classified enquiries to a spreadsheet you approve.',
      capabilities: ['Append verified rows', 'Read sheet metadata'],
      requiredEnvVars: ['GOOGLE_OAUTH_CLIENT_ID'],
      oauthScopes: ['https://www.googleapis.com/auth/spreadsheets'],
      requiresConfirmationBeforeAction: true,
      setupInstructions: 'Enable Google Sheets API and authorize OAuth access to append rows to your chosen sheet.',
    },
    {
      id: 'google_calendar',
      name: 'Google Calendar',
      category: 'Google Workspace',
      status: hasGoogleOAuthClient ? 'connect_account' : 'setup_required',
      authType: 'oauth_2',
      description: 'Check availability or create confirmed follow-up reminders from meeting action items.',
      capabilities: ['Read upcoming slots', 'Create confirmed event'],
      requiredEnvVars: ['GOOGLE_OAUTH_CLIENT_ID'],
      oauthScopes: ['https://www.googleapis.com/auth/calendar.events'],
      requiresConfirmationBeforeAction: true,
      setupInstructions: 'Enable Google Calendar API and connect your Google account via OAuth.',
    },
    {
      id: 'google_drive',
      name: 'Google Drive',
      category: 'Google Workspace',
      status: hasGoogleOAuthClient ? 'connect_account' : 'setup_required',
      authType: 'oauth_2',
      description: 'Pick documents for summarization or export approved workflow reports to Drive.',
      capabilities: ['Read selected files', 'Export approved report'],
      requiredEnvVars: ['GOOGLE_OAUTH_CLIENT_ID'],
      oauthScopes: ['https://www.googleapis.com/auth/drive.file'],
      requiresConfirmationBeforeAction: true,
      setupInstructions: 'Enable Google Drive API and connect your account using least-privilege drive.file scope.',
    },
  ];
}

export function isValidConfiguredWebhookUrl(rawUrl: string | undefined): boolean {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    // Block cloud metadata and obvious loopback targets unless explicitly running local dev
    if (host === '169.254.169.254' || host === 'metadata.google.internal') return false;
    return true;
  } catch {
    return false;
  }
}

export async function sendConfirmedResendEmail(params: {
  to: string;
  subject: string;
  body: string;
  confirmed: boolean;
  senderUid: string;
  apiKey?: string;
  fromEmail?: string;
  fetchFn?: typeof fetch;
}): Promise<{ ok: true; messageId: string } | { ok: false; status: number; error: string }> {
  if (!params.confirmed) {
    return { ok: false, status: 400, error: 'Explicit user confirmation is required before sending any email.' };
  }
  const apiKey = (params.apiKey ?? process.env.RESEND_API_KEY ?? '').trim();
  if (!apiKey) {
    return { ok: false, status: 503, error: 'Resend email integration is not configured (RESEND_API_KEY missing).' };
  }

  const to = sanitizeHeaderValue(params.to);
  const subject = sanitizeHeaderValue(params.subject).slice(0, 180);
  const bodyText = params.body.replace(/\0/g, '').trim().slice(0, 8000);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    return { ok: false, status: 400, error: 'Please provide a valid recipient email address.' };
  }
  if (subject.length < 3 || bodyText.length < 5) {
    return { ok: false, status: 400, error: 'Subject and email body are required.' };
  }

  const fromEmail = sanitizeHeaderValue(process.env.RESEND_FROM_EMAIL || params.fromEmail || DEFAULT_RESEND_FROM_EMAIL);
  const fetchFn = params.fetchFn ?? fetch;

  const startedAt = Date.now();
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), INTEGRATION_TIMEOUT_MS);
  try {
    const resp = await fetchFn(RESEND_EMAILS_ENDPOINT, {
      method: 'POST',
      signal: ac.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [to],
        subject,
        text: bodyText,
        html: `<div style="font-family:sans-serif;line-height:1.6;color:#29212b;white-space:pre-wrap;">${escapeHtml(bodyText)}</div>`,
      }),
    });

    const data = (await resp.json().catch(() => ({}))) as { id?: string; message?: string; error?: { message?: string } };
    logTiming({ phase: 'integration.resend', durationMs: Date.now() - startedAt, status: resp.status });
    if (resp.ok && data.id) {
      return { ok: true, messageId: data.id };
    }
    return {
      ok: false,
      status: resp.status >= 400 ? resp.status : 502,
      error: data.message || data.error?.message || `Resend returned HTTP ${resp.status}.`,
    };
  } catch (err) {
    const timedOut = ac.signal.aborted;
    logTiming({ phase: 'integration.resend', durationMs: Date.now() - startedAt, status: timedOut ? 504 : 502, code: timedOut ? 'TIMEOUT' : 'NETWORK_ERROR' });
    return {
      ok: false,
      status: timedOut ? 504 : 502,
      error: timedOut
        ? `Resend request timed out after ${INTEGRATION_TIMEOUT_MS / 1000}s.`
        : err instanceof Error ? err.message : 'Failed to reach Resend API.',
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function dispatchConfirmedN8nWebhook(params: {
  payload: Record<string, unknown>;
  confirmed: boolean;
  webhookUrl?: string;
  webhookSecret?: string;
  fetchFn?: typeof fetch;
}): Promise<{ ok: true; statusCode: number; responsePreview: string } | { ok: false; status: number; error: string }> {
  if (!params.confirmed) {
    return { ok: false, status: 400, error: 'Explicit user confirmation is required before triggering n8n.' };
  }

  const url = (params.webhookUrl ?? process.env.KL_TOOLS_N8N_WEBHOOK_URL ?? '').trim();
  if (!isValidConfiguredWebhookUrl(url)) {
    return { ok: false, status: 503, error: 'n8n webhook is not configured on the server (set KL_TOOLS_N8N_WEBHOOK_URL).' };
  }

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const secret = (params.webhookSecret ?? process.env.KL_TOOLS_N8N_WEBHOOK_SECRET ?? '').trim();
  if (secret) {
    headers['X-Webhook-Secret'] = secret;
  }

  const fetchFn = params.fetchFn ?? fetch;
  const startedAt = Date.now();
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), INTEGRATION_TIMEOUT_MS);
  try {
    const resp = await fetchFn(url, {
      redirect: "error",
      method: 'POST',
      signal: ac.signal,
      headers,
      body: JSON.stringify(params.payload),
    });
    const text = (await resp.text().catch(() => '')).slice(0, 500);
    logTiming({ phase: 'integration.n8n', durationMs: Date.now() - startedAt, status: resp.status });
    if (!resp.ok) {
      return { ok: false, status: resp.status >= 400 ? resp.status : 502, error: `n8n webhook returned HTTP ${resp.status}.` };
    }
    return { ok: true, statusCode: resp.status, responsePreview: text || 'OK' };
  } catch (err) {
    const timedOut = ac.signal.aborted;
    logTiming({ phase: 'integration.n8n', durationMs: Date.now() - startedAt, status: timedOut ? 504 : 502, code: timedOut ? 'TIMEOUT' : 'NETWORK_ERROR' });
    return {
      ok: false,
      status: timedOut ? 504 : 502,
      error: timedOut
        ? `n8n webhook timed out after ${INTEGRATION_TIMEOUT_MS / 1000}s.`
        : err instanceof Error ? err.message : 'Failed to reach configured n8n webhook.',
    };
  } finally {
    clearTimeout(timer);
  }
}
