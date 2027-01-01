import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Link2,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  Send,
  ShieldAlert,
  Webhook,
} from 'lucide-react';
import { useFirebase } from '../../contexts/FirebaseContext';
import { authenticatedFetch } from '../../lib/authenticatedFetch';

interface IntegrationDescriptor {
  id: 'gmail' | 'google_sheets' | 'google_calendar' | 'google_drive' | 'resend' | 'n8n';
  name: string;
  category: string;
  status: 'configured' | 'connect_account' | 'setup_required';
  authType: 'oauth_2' | 'server_api_key' | 'server_webhook';
  description: string;
  capabilities: string[];
  requiredEnvVars: string[];
  oauthScopes?: string[];
  requiresConfirmationBeforeAction: boolean;
  setupInstructions: string;
}

interface KLIntegrationsPanelProps {
  onOpenAuth?: () => void;
}

const STATUS_BADGE: Record<IntegrationDescriptor['status'], { label: string; bg: string; text: string }> = {
  configured: { label: 'Configured', bg: 'bg-[#c9ecd8]', text: 'text-[#14532d]' },
  connect_account: { label: 'Connect account', bg: 'bg-[#fff19e]', text: 'text-[#29212b]' },
  setup_required: { label: 'Setup required', bg: 'bg-[#f6b7cb]/75', text: 'text-[#5b1838]' },
};

export default function KLIntegrationsPanel({ onOpenAuth }: KLIntegrationsPanelProps) {
  const { user } = useFirebase();
  const [integrations, setIntegrations] = useState<IntegrationDescriptor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Confirmed Resend test send state
  const [emailTo, setEmailTo] = useState('');
  const [emailSubject, setEmailSubject] = useState('KL Automate Test Notification');
  const [emailBody, setEmailBody] = useState('');
  const [emailConfirmed, setEmailConfirmed] = useState(false);
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailResult, setEmailResult] = useState<{ ok: boolean; text: string } | null>(null);

  // Confirmed n8n webhook dispatch state
  const [webhookMessage, setWebhookMessage] = useState('');
  const [webhookConfirmed, setWebhookConfirmed] = useState(false);
  const [webhookBusy, setWebhookBusy] = useState(false);
  const [webhookResult, setWebhookResult] = useState<{ ok: boolean; text: string } | null>(null);

  const loadIntegrations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch('/api/kl-automate/integrations');
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        integrations?: IntegrationDescriptor[];
        error?: string;
      };
      if (!resp.ok || !Array.isArray(data.integrations)) {
        setError(data.error || 'Could not load integration status.');
        return;
      }
      setIntegrations(data.integrations);
    } catch {
      setError('Unable to reach server integrations endpoint.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadIntegrations();
  }, [loadIntegrations]);

  async function handleSendEmail(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !emailConfirmed) return;
    setEmailBusy(true);
    setEmailResult(null);
    try {
      const resp = await authenticatedFetch(
        '/api/kl-automate/integrations/execute-email',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: emailTo,
            subject: emailSubject,
            body: emailBody,
            confirmed: true,
          }),
        },
        { user, requireAuth: true },
      );
      const data = (await resp.json().catch(() => ({}))) as { ok?: boolean; messageId?: string; error?: string };
      if (resp.ok && data.ok) {
        setEmailResult({ ok: true, text: `Email sent via Resend (ID: ${data.messageId ?? 'accepted'}).` });
        setEmailConfirmed(false);
        setEmailBody('');
      } else {
        setEmailResult({ ok: false, text: data.error || 'Failed to send email.' });
      }
    } catch {
      setEmailResult({ ok: false, text: 'Network error while contacting server email route.' });
    } finally {
      setEmailBusy(false);
    }
  }

  async function handleDispatchWebhook(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !webhookConfirmed) return;
    setWebhookBusy(true);
    setWebhookResult(null);
    try {
      const resp = await authenticatedFetch(
        '/api/kl-automate/integrations/n8n-webhook',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            payload: { source: 'kl-automate-hub', message: webhookMessage },
            confirmed: true,
          }),
        },
        { user, requireAuth: true },
      );
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        statusCode?: number;
        responsePreview?: string;
        error?: string;
      };
      if (resp.ok && data.ok) {
        setWebhookResult({
          ok: true,
          text: `n8n webhook accepted (HTTP ${data.statusCode ?? 200}): ${data.responsePreview ?? 'OK'}`,
        });
        setWebhookConfirmed(false);
        setWebhookMessage('');
      } else {
        setWebhookResult({ ok: false, text: data.error || 'Webhook dispatch failed.' });
      }
    } catch {
      setWebhookResult({ ok: false, text: 'Network error while dispatching n8n webhook.' });
    } finally {
      setWebhookBusy(false);
    }
  }

  const resendReady = integrations.some((i) => i.id === 'resend' && i.status === 'configured');
  const n8nReady = integrations.some((i) => i.id === 'n8n' && i.status === 'configured');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#29212b] bg-white p-5 shadow-[4px_4px_0_#29212b]">
        <div>
          <h2 className="font-editorial text-2xl font-semibold text-[#29212b]">Connected Apps & Integrations</h2>
          <p className="mt-1 text-sm text-[#524656]">
            Live server-verified status for Resend, n8n, and Google Workspace OAuth connectors. No credentials are stored in the browser.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadIntegrations()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#29212b] bg-[#fff19e] px-3.5 py-2 text-xs font-bold text-[#29212b] shadow-[2px_2px_0_#29212b] hover:bg-[#f6b7cb] disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          Check Status
        </button>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-[#b91c1c] bg-[#fef2f2] p-4 text-xs font-semibold text-[#7f1d1d]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {loading && integrations.length === 0 ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#29212b]/20 bg-white py-12 text-sm text-[#524656]">
          <Loader2 className="h-5 w-5 animate-spin text-[#7e2853]" aria-hidden="true" />
          <span>Checking server integration status…</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {integrations.map((item) => {
            const badge = STATUS_BADGE[item.status];
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border-2 border-[#29212b] bg-white p-5 shadow-[4px_4px_0_#29212b]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#7e2853]">
                        {item.category}
                      </span>
                      <h3 className="mt-0.5 font-editorial text-xl font-semibold text-[#29212b]">{item.name}</h3>
                    </div>
                    <span
                      className={`shrink-0 rounded-md border border-[#29212b] px-2 py-0.5 text-[11px] font-bold ${badge.bg} ${badge.text}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#524656]">{item.description}</p>

                  <div className="mt-3">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-[#29212b]">Capabilities</p>
                    <ul className="mt-1 space-y-1 text-xs text-[#433747]">
                      {item.capabilities.map((cap) => (
                        <li key={cap} className="flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#166534]" aria-hidden="true" />
                          <span>{cap}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-4 space-y-2 border-t border-[#29212b]/15 pt-3">
                  <p className="text-[11px] text-[#524656]">{item.setupInstructions}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {item.requiredEnvVars.map((envVar) => (
                      <code
                        key={envVar}
                        className="rounded border border-[#29212b]/25 bg-[#fffaf0] px-1.5 py-0.5 text-[10px] font-semibold text-[#29212b]"
                      >
                        {envVar}
                      </code>
                    ))}
                  </div>
                  {item.oauthScopes && item.oauthScopes.length > 0 && (
                    <p className="text-[10px] text-[#524656]">
                      <Lock className="mr-1 inline h-3 w-3" aria-hidden="true" />
                      OAuth scopes required ({item.oauthScopes.length}) — explicit confirmation before any write action.
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Confirmation-Gated Live Actions */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <form
          onSubmit={(e) => void handleSendEmail(e)}
          className="rounded-2xl border-2 border-[#29212b] bg-[#fffaf0] p-5 shadow-[4px_4px_0_#29212b]"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 font-editorial text-xl font-semibold text-[#29212b]">
              <Mail className="h-5 w-5 text-[#7e2853]" aria-hidden="true" />
              Confirmed Email Dispatch (Resend)
            </h3>
            <span className={`rounded border border-[#29212b] px-2 py-0.5 text-[10px] font-bold ${resendReady ? 'bg-[#c9ecd8]' : 'bg-[#f6b7cb]/70'}`}>
              {resendReady ? 'Ready' : 'Setup required'}
            </span>
          </div>
          <p className="mt-1 text-xs text-[#524656]">
            Sign-in and explicit confirmation checkbox are strictly required before sending any email.
          </p>

          <div className="mt-4 space-y-3">
            <div>
              <label htmlFor="kl-email-to" className="block text-xs font-bold text-[#29212b]">
                Recipient email
              </label>
              <input
                id="kl-email-to"
                type="email"
                required
                value={emailTo}
                onChange={(e) => setEmailTo(e.target.value)}
                placeholder="you@example.com"
                className="mt-1 w-full rounded-lg border border-[#29212b] bg-white px-3 py-2 text-sm text-[#29212b] focus:outline-2 focus:outline-[#7e2853]"
              />
            </div>
            <div>
              <label htmlFor="kl-email-subject" className="block text-xs font-bold text-[#29212b]">
                Subject
              </label>
              <input
                id="kl-email-subject"
                type="text"
                required
                value={emailSubject}
                onChange={(e) => setEmailSubject(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#29212b] bg-white px-3 py-2 text-sm text-[#29212b] focus:outline-2 focus:outline-[#7e2853]"
              />
            </div>
            <div>
              <label htmlFor="kl-email-body" className="block text-xs font-bold text-[#29212b]">
                Message body
              </label>
              <textarea
                id="kl-email-body"
                required
                rows={3}
                value={emailBody}
                onChange={(e) => setEmailBody(e.target.value)}
                placeholder="Write the message to deliver via Resend..."
                className="mt-1 w-full rounded-lg border border-[#29212b] bg-white px-3 py-2 text-sm text-[#29212b] focus:outline-2 focus:outline-[#7e2853]"
              />
            </div>
            <label className="flex items-start gap-2 rounded-lg border border-[#29212b]/25 bg-white p-2.5 text-xs text-[#29212b]">
              <input
                type="checkbox"
                checked={emailConfirmed}
                onChange={(e) => setEmailConfirmed(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#7e2853]"
              />
              <span>
                I confirm I want to send this real email to <strong>{emailTo || 'the recipient'}</strong> right now.
              </span>
            </label>

            {emailResult && (
              <div
                role="status"
                className={`rounded-lg border p-2.5 text-xs font-semibold ${
                  emailResult.ok ? 'border-[#166534] bg-[#dcfce7] text-[#14532d]' : 'border-[#b91c1c] bg-[#fef2f2] text-[#7f1d1d]'
                }`}
              >
                {emailResult.text}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {!user ? (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#29212b] bg-[#fff19e] px-4 py-2 text-xs font-bold text-[#29212b] shadow-[2px_2px_0_#29212b]"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign in to send
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!resendReady || !emailConfirmed || emailBusy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#29212b] bg-[#7e2853] px-4 py-2 text-xs font-bold text-white shadow-[2px_2px_0_#29212b] hover:bg-[#621f40] disabled:opacity-50"
                >
                  {emailBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                  Send Confirmed Email
                </button>
              )}
            </div>
          </div>
        </form>

        <form
          onSubmit={(e) => void handleDispatchWebhook(e)}
          className="rounded-2xl border-2 border-[#29212b] bg-[#fffaf0] p-5 shadow-[4px_4px_0_#29212b]"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 font-editorial text-xl font-semibold text-[#29212b]">
              <Webhook className="h-5 w-5 text-[#7e2853]" aria-hidden="true" />
              Confirmed n8n Webhook Dispatch
            </h3>
            <span className={`rounded border border-[#29212b] px-2 py-0.5 text-[10px] font-bold ${n8nReady ? 'bg-[#c9ecd8]' : 'bg-[#f6b7cb]/70'}`}>
              {n8nReady ? 'Ready' : 'Setup required'}
            </span>
          </div>
          <p className="mt-1 text-xs text-[#524656]">
            Target URL is read strictly from server <code>N8N_WEBHOOK_URL</code> to prevent SSRF and protect secrets.
          </p>

          <div className="mt-4 space-y-3">
            <div>
              <label htmlFor="kl-n8n-msg" className="block text-xs font-bold text-[#29212b]">
                JSON payload message
              </label>
              <textarea
                id="kl-n8n-msg"
                required
                rows={4}
                value={webhookMessage}
                onChange={(e) => setWebhookMessage(e.target.value)}
                placeholder="Describe the event payload to forward to your n8n workflow..."
                className="mt-1 w-full rounded-lg border border-[#29212b] bg-white px-3 py-2 text-sm text-[#29212b] focus:outline-2 focus:outline-[#7e2853]"
              />
            </div>

            <div className="flex items-start gap-2 rounded-lg border border-[#29212b]/20 bg-white/80 p-2.5 text-[11px] text-[#524656]">
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7e2853]" aria-hidden="true" />
              <span>
                Cloud metadata endpoints are blocked. Optional <code>N8N_WEBHOOK_SECRET</code> is forwarded as{' '}
                <code>X-KL-Webhook-Secret</code>.
              </span>
            </div>

            <label className="flex items-start gap-2 rounded-lg border border-[#29212b]/25 bg-white p-2.5 text-xs text-[#29212b]">
              <input
                type="checkbox"
                checked={webhookConfirmed}
                onChange={(e) => setWebhookConfirmed(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#7e2853]"
              />
              <span>I confirm dispatching this payload to the server-configured n8n webhook.</span>
            </label>

            {webhookResult && (
              <div
                role="status"
                className={`rounded-lg border p-2.5 text-xs font-semibold ${
                  webhookResult.ok ? 'border-[#166534] bg-[#dcfce7] text-[#14532d]' : 'border-[#b91c1c] bg-[#fef2f2] text-[#7f1d1d]'
                }`}
              >
                {webhookResult.text}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {!user ? (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#29212b] bg-[#fff19e] px-4 py-2 text-xs font-bold text-[#29212b] shadow-[2px_2px_0_#29212b]"
                >
                  <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign in to dispatch
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!n8nReady || !webhookConfirmed || webhookBusy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#29212b] bg-[#7e2853] px-4 py-2 text-xs font-bold text-white shadow-[2px_2px_0_#29212b] hover:bg-[#621f40] disabled:opacity-50"
                >
                  {webhookBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                  Dispatch Confirmed Payload
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
