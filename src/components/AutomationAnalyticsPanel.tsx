import { useCallback, useEffect, useState } from 'react';
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import {
  Activity,
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  RefreshCw,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import { authenticatedFetch } from '../lib/authenticatedFetch';
import { db } from '../lib/firebase';

interface AnalyticsSummary {
  totalRuns: number;
  successfulRuns: number;
  failedRuns: number;
  avgExecutionTimeMs: number;
  byType: Record<string, number>;
  recentActivity: Array<{
    runId: string;
    automationType: string;
    executionStatus: 'success' | 'error';
    executionTime: number;
    createdAt: string;
    hasStoredPayload: boolean;
  }>;
  enquiryCategories: Record<string, number>;
  emailNotificationCounts: {
    sent: number;
    failed: number;
    pending: number;
    not_configured: number;
    skipped: number;
  };
  totalEnquiries: number;
  aiTriagedEnquiries: number;
}

interface KLAdminAnalytics {
  toolPopularity: Array<{ toolId: string; count: number }>;
  errorReports: Array<{
    errorId: string;
    toolId: string;
    statusCode: number;
    code: string;
    message: string;
    createdAt: string;
  }>;
  totalTrackedRuns: number;
}

function summarizeFromDocs(
  runs: Array<Record<string, unknown>>,
  enquiries: Array<Record<string, unknown>>,
): AnalyticsSummary {
  const byType: Record<string, number> = {
    email: 0,
    classify: 0,
    summarize: 0,
    content: 0,
    planner: 0,
  };
  let successfulRuns = 0;
  let failedRuns = 0;
  let totalDuration = 0;
  let durationCount = 0;

  const recentActivity = runs
    .map((data) => {
      const t = String(data.automationType || 'email');
      if (t in byType) byType[t] += 1;
      const status: 'success' | 'error' = data.executionStatus === 'error' ? 'error' : 'success';
      if (status === 'success') successfulRuns += 1;
      else failedRuns += 1;
      const execMs = typeof data.executionTime === 'number' ? Math.max(0, Math.round(data.executionTime)) : 0;
      if (execMs > 0) {
        totalDuration += execMs;
        durationCount += 1;
      }

      let createdAt = '';
      const rawCreated = data.createdAt as { toDate?: () => Date } | string | undefined;
      if (typeof rawCreated === 'string') createdAt = rawCreated;
      else if (rawCreated && typeof rawCreated.toDate === 'function') {
        try {
          createdAt = rawCreated.toDate().toISOString();
        } catch {
          createdAt = '';
        }
      }

      return {
        runId: String(data.runId || ''),
        automationType: t,
        executionStatus: status,
        executionTime: execMs,
        createdAt,
        hasStoredPayload: Boolean(data.inputText || data.outputPayload),
      };
    })
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
    .slice(0, 20);

  const enquiryCategories: Record<string, number> = {};
  const emailNotificationCounts = {
    sent: 0,
    failed: 0,
    pending: 0,
    not_configured: 0,
    skipped: 0,
  };
  let aiTriagedEnquiries = 0;

  for (const enq of enquiries) {
    const aiCat = typeof enq.aiCategory === 'string' ? enq.aiCategory.trim().toLowerCase() : '';
    if (aiCat) {
      aiTriagedEnquiries += 1;
      enquiryCategories[aiCat] = (enquiryCategories[aiCat] ?? 0) + 1;
    } else if (typeof enq.purpose === 'string' && enq.purpose.trim()) {
      const key = `unclassified:${enq.purpose.trim()}`;
      enquiryCategories[key] = (enquiryCategories[key] ?? 0) + 1;
    }

    const ns = enq.emailNotificationStatus;
    if (ns === 'sent') emailNotificationCounts.sent += 1;
    else if (ns === 'failed') emailNotificationCounts.failed += 1;
    else if (ns === 'pending') emailNotificationCounts.pending += 1;
    else if (ns === 'not_configured') emailNotificationCounts.not_configured += 1;
    else if (ns === 'skipped') emailNotificationCounts.skipped += 1;
  }

  return {
    totalRuns: runs.length,
    successfulRuns,
    failedRuns,
    avgExecutionTimeMs: durationCount > 0 ? Math.round(totalDuration / durationCount) : 0,
    byType,
    recentActivity,
    enquiryCategories,
    emailNotificationCounts,
    totalEnquiries: enquiries.length,
    aiTriagedEnquiries,
  };
}

export default function AutomationAnalyticsPanel() {
  const { user, isAdmin, authReady } = useFirebase();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sourceLabel, setSourceLabel] = useState<'server_api' | 'firestore_rules' | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [klAnalytics, setKlAnalytics] = useState<KLAdminAnalytics | null>(null);

  const loadAnalytics = useCallback(async () => {
    if (!authReady || !user || !isAdmin) return;
    setLoading(true);
    setError(null);

    try {
      const [resp, klResp] = await Promise.all([
        authenticatedFetch('/api/automation/analytics', {}, { user, requireAuth: true }),
        authenticatedFetch('/api/kl-automate/admin/analytics', {}, { user, requireAuth: true }).catch(() => null),
      ]);

      if (klResp && klResp.ok) {
        const klData = (await klResp.json().catch(() => ({}))) as {
          ok?: boolean;
          toolPopularity?: KLAdminAnalytics['toolPopularity'];
          errorReports?: KLAdminAnalytics['errorReports'];
          totalTrackedRuns?: number;
        };
        if (klData.ok) {
          setKlAnalytics({
            toolPopularity: Array.isArray(klData.toolPopularity) ? klData.toolPopularity : [],
            errorReports: Array.isArray(klData.errorReports) ? klData.errorReports : [],
            totalTrackedRuns: Number(klData.totalTrackedRuns ?? 0),
          });
        }
      }

      const payload = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        code?: string;
        analytics?: AnalyticsSummary;
        error?: string;
      };

      if (resp.ok && payload.analytics) {
        setAnalytics(payload.analytics);
        setSourceLabel('server_api');
        return;
      }

      if (resp.status === 401 || resp.status === 403) {
        setError(payload.error || 'Admin access is required to view automation analytics.');
        return;
      }

      // Fallback to client Firestore read strictly governed by firestore.rules isAdmin()
      if (resp.status === 503 && payload.code === 'backend-firestore-unavailable') {
        const [runsSnap, enquiriesSnap] = await Promise.all([
          getDocs(query(collection(db, 'automation_runs'), orderBy('createdAt', 'desc'), limit(300))),
          getDocs(query(collection(db, 'contact_messages'), orderBy('createdAt', 'desc'), limit(300))),
        ]);
        const summary = summarizeFromDocs(
          runsSnap.docs.map((d) => d.data() as Record<string, unknown>),
          enquiriesSnap.docs.map((d) => d.data() as Record<string, unknown>),
        );
        setAnalytics(summary);
        setSourceLabel('firestore_rules');
        return;
      }

      setError(payload.error || 'Unable to load automation analytics right now.');
    } catch {
      setError('Could not retrieve live analytics data. Verify Firestore rules include automation_runs and retry.');
    } finally {
      setLoading(false);
    }
  }, [authReady, user, isAdmin]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  if (!isAdmin) {
    return (
      <div className="paper-card bg-white p-6 text-center text-sm text-[#7f1d1d]">
        Admin privileges are required to access Automation Analytics.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="paper-card bg-white p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#29212b]/15 pb-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#7e2853]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Admin Only · Live Telemetry
            </p>
            <h2 className="mt-1 font-editorial text-2xl font-semibold text-[#29212b]">
              Automation Analytics
            </h2>
            <p className="mt-0.5 text-xs text-[#524656]">
              Real metrics aggregated from <code>automation_runs</code> and <code>contact_messages</code>
              {sourceLabel === 'server_api' && ' via verified backend API'}
              {sourceLabel === 'firestore_rules' && ' via authorized admin Firestore rules'}.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadAnalytics()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#29212b] bg-[#fff19e] px-3.5 py-2 text-xs font-bold text-[#29212b] shadow-[2px_2px_0_#29212b] hover:bg-[#f6b7cb] disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Refresh Data
          </button>
        </div>

        {loading && !analytics && (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#524656]">
            <Loader2 className="h-5 w-5 animate-spin text-[#7e2853]" aria-hidden="true" />
            <span>Loading real automation metrics…</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-[#b91c1c] bg-[#fef2f2] p-4 text-xs font-semibold text-[#7f1d1d]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {analytics && (
          <div className="mt-6 space-y-6">
            {/* KPI Row */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div className="rounded-xl border-2 border-[#29212b] bg-[#fff19e]/65 p-4 shadow-[3px_3px_0_#29212b]">
                <div className="flex items-center justify-between text-xs font-bold text-[#524656]">
                  <span>Total Runs</span>
                  <Activity className="h-4 w-4 text-[#7e2853]" aria-hidden="true" />
                </div>
                <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#29212b]">
                  {analytics.totalRuns}
                </p>
              </div>
              <div className="rounded-xl border-2 border-[#29212b] bg-[#c9ecd8]/80 p-4 shadow-[3px_3px_0_#29212b]">
                <div className="flex items-center justify-between text-xs font-bold text-[#524656]">
                  <span>Successful</span>
                  <CheckCircle2 className="h-4 w-4 text-[#166534]" aria-hidden="true" />
                </div>
                <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#29212b]">
                  {analytics.successfulRuns}
                </p>
              </div>
              <div className="rounded-xl border-2 border-[#29212b] bg-[#f6b7cb]/65 p-4 shadow-[3px_3px_0_#29212b]">
                <div className="flex items-center justify-between text-xs font-bold text-[#524656]">
                  <span>Failed</span>
                  <AlertCircle className="h-4 w-4 text-[#991b1b]" aria-hidden="true" />
                </div>
                <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#29212b]">
                  {analytics.failedRuns}
                </p>
              </div>
              <div className="rounded-xl border-2 border-[#29212b] bg-[#dfd1fa]/70 p-4 shadow-[3px_3px_0_#29212b]">
                <div className="flex items-center justify-between text-xs font-bold text-[#524656]">
                  <span>Avg Duration</span>
                  <Clock className="h-4 w-4 text-[#5b3579]" aria-hidden="true" />
                </div>
                <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#29212b]">
                  {analytics.avgExecutionTimeMs} <span className="text-sm font-semibold">ms</span>
                </p>
              </div>
            </div>

            {/* Breakdown Row */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <div className="rounded-xl border border-[#29212b] bg-[#fffaf0] p-4">
                <h3 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-[#29212b]">
                  <BarChart3 className="h-4 w-4 text-[#7e2853]" aria-hidden="true" />
                  Runs by Tool
                </h3>
                <ul className="space-y-1.5 text-xs">
                  {Object.entries(analytics.byType).map(([tool, count]) => (
                    <li key={tool} className="flex items-center justify-between">
                      <span className="font-semibold uppercase text-[#433747]">{tool}</span>
                      <span className="rounded border border-[#29212b]/40 bg-white px-2 py-0.5 font-mono font-bold tabular-nums">
                        {count}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-[#29212b] bg-[#fffaf0] p-4">
                <h3 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-[#29212b]">
                  <Tag className="h-4 w-4 text-[#7e2853]" aria-hidden="true" />
                  Enquiry Categories ({analytics.totalEnquiries})
                </h3>
                {Object.keys(analytics.enquiryCategories).length === 0 ? (
                  <p className="text-xs text-[#524656]">No enquiries recorded yet.</p>
                ) : (
                  <ul className="space-y-1.5 text-xs">
                    {Object.entries(analytics.enquiryCategories)
                      .sort((a, b) => b[1] - a[1])
                      .map(([cat, count]) => (
                        <li key={cat} className="flex items-center justify-between gap-2">
                          <span className="truncate font-medium text-[#433747]">{cat}</span>
                          <span className="rounded border border-[#29212b]/40 bg-white px-2 py-0.5 font-mono font-bold tabular-nums">
                            {count}
                          </span>
                        </li>
                      ))}
                  </ul>
                )}
                <p className="mt-3 text-[11px] text-[#524656]">
                  AI-triaged (with visitor consent): <strong>{analytics.aiTriagedEnquiries}</strong>
                </p>
              </div>

              <div className="rounded-xl border border-[#29212b] bg-[#fffaf0] p-4">
                <h3 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-[#29212b]">
                  <Mail className="h-4 w-4 text-[#7e2853]" aria-hidden="true" />
                  Email Notification Status
                </h3>
                <ul className="space-y-1.5 text-xs">
                  {Object.entries(analytics.emailNotificationCounts).map(([status, count]) => (
                    <li key={status} className="flex items-center justify-between">
                      <span className="font-medium capitalize text-[#433747]">
                        {status.replace(/_/g, ' ')}
                      </span>
                      <span className="rounded border border-[#29212b]/40 bg-white px-2 py-0.5 font-mono font-bold tabular-nums">
                        {count}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Recent Activity Table */}
            <div>
              <h3 className="mb-2.5 text-sm font-bold text-[#29212b]">Recent Automation Activity</h3>
              {analytics.recentActivity.length === 0 ? (
                <p className="rounded-lg border border-dashed border-[#29212b]/30 bg-[#fffaf0] p-4 text-xs text-[#524656]">
                  No automation runs have been logged yet.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-[#29212b]">
                  <table className="w-full min-w-[540px] border-collapse bg-white text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#29212b] bg-[#fffaf0] text-[#524656]">
                        <th className="px-3 py-2 font-bold">Run ID</th>
                        <th className="px-3 py-2 font-bold">Tool</th>
                        <th className="px-3 py-2 font-bold">Status</th>
                        <th className="px-3 py-2 font-bold">Duration</th>
                        <th className="px-3 py-2 font-bold">Stored Payload</th>
                        <th className="px-3 py-2 font-bold">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#29212b]/15">
                      {analytics.recentActivity.map((run) => (
                        <tr key={run.runId}>
                          <td className="px-3 py-2 font-mono text-[11px]">{run.runId}</td>
                          <td className="px-3 py-2 font-semibold uppercase">{run.automationType}</td>
                          <td className="px-3 py-2">
                            <span
                              className={`rounded border border-[#29212b] px-2 py-0.5 font-bold ${
                                run.executionStatus === 'success' ? 'bg-[#c9ecd8]' : 'bg-[#fecaca]'
                              }`}
                            >
                              {run.executionStatus}
                            </span>
                          </td>
                          <td className="px-3 py-2 tabular-nums">{run.executionTime} ms</td>
                          <td className="px-3 py-2">{run.hasStoredPayload ? 'Yes' : 'Metadata only'}</td>
                          <td className="px-3 py-2 text-[#524656]">
                            {run.createdAt ? new Date(run.createdAt).toLocaleString() : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* KL Automate Tool Popularity & API Error Reports */}
            {klAnalytics && (
              <div className="grid grid-cols-1 gap-5 border-t border-[#29212b]/15 pt-5 lg:grid-cols-12">
                <div className="rounded-xl border border-[#29212b] bg-[#fffaf0] p-4 lg:col-span-5">
                  <h3 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-[#29212b]">
                    <BarChart3 className="h-4 w-4 text-[#7e2853]" aria-hidden="true" />
                    KL Automate Tool Popularity ({klAnalytics.totalTrackedRuns})
                  </h3>
                  {klAnalytics.toolPopularity.length === 0 ? (
                    <p className="text-xs text-[#524656]">No KL Automate runs tracked yet.</p>
                  ) : (
                    <ul className="space-y-2 text-xs">
                      {klAnalytics.toolPopularity.slice(0, 12).map((item) => {
                        const maxCount = Math.max(1, klAnalytics.toolPopularity[0]?.count ?? 1);
                        const pct = Math.max(6, Math.round((item.count / maxCount) * 100));
                        return (
                          <li key={item.toolId} className="space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate font-semibold text-[#29212b]">{item.toolId}</span>
                              <span className="font-mono font-bold tabular-nums text-[#7e2853]">{item.count}</span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full border border-[#29212b]/25 bg-white">
                              <div className="h-full bg-[#f6b7cb]" style={{ width: `${pct}%` }} />
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                <div className="rounded-xl border border-[#29212b] bg-[#fffaf0] p-4 lg:col-span-7">
                  <h3 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-[#29212b]">
                    <AlertCircle className="h-4 w-4 text-[#991b1b]" aria-hidden="true" />
                    Sanitized API Error Reports ({klAnalytics.errorReports.length})
                  </h3>
                  {klAnalytics.errorReports.length === 0 ? (
                    <p className="text-xs text-[#524656]">No API errors recorded. Nice and clean!</p>
                  ) : (
                    <div className="overflow-x-auto rounded-lg border border-[#29212b]/30 bg-white">
                      <table className="w-full min-w-[460px] border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-[#29212b]/20 bg-[#fffaf0] text-[#524656]">
                            <th className="px-2.5 py-1.5 font-bold">Tool</th>
                            <th className="px-2.5 py-1.5 font-bold">Status</th>
                            <th className="px-2.5 py-1.5 font-bold">Code</th>
                            <th className="px-2.5 py-1.5 font-bold">Message</th>
                            <th className="px-2.5 py-1.5 font-bold">Time</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#29212b]/10">
                          {klAnalytics.errorReports.slice(0, 15).map((err) => (
                            <tr key={err.errorId}>
                              <td className="px-2.5 py-1.5 font-mono text-[11px]">{err.toolId}</td>
                              <td className="px-2.5 py-1.5 font-bold text-[#991b1b]">{err.statusCode}</td>
                              <td className="px-2.5 py-1.5 font-mono text-[10px]">{err.code}</td>
                              <td className="max-w-[200px] truncate px-2.5 py-1.5 text-[#433747]" title={err.message}>
                                {err.message}
                              </td>
                              <td className="px-2.5 py-1.5 text-[10px] text-[#524656]">
                                {err.createdAt ? new Date(err.createdAt).toLocaleString() : '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
