import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  where,
} from 'firebase/firestore';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  History,
  Loader2,
  Play,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { getKLToolById, type KLToolId } from '../../config/klAutomateTools';
import { useFirebase } from '../../contexts/FirebaseContext';
import { authenticatedFetch } from '../../lib/authenticatedFetch';
import { db } from '../../lib/firebase';
import KLToolIcon from './KLToolIcon';

export interface KLHistoryRun {
  runId: string;
  automationType: string;
  executionStatus: 'success' | 'error';
  executionTime: number;
  consentToStorePayload: boolean;
  inputText?: string;
  outputPayload?: string;
  errorMessage?: string;
  createdAt: string;
}

interface KLRunHistoryPanelProps {
  onReplayTool: (toolId: KLToolId, replayValues: Record<string, string>) => void;
  onOpenAuth: () => void;
}

function parseReplayValues(rawInputText?: string): Record<string, string> | null {
  if (!rawInputText || !rawInputText.trim()) return null;
  try {
    const parsed = JSON.parse(rawInputText) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const result: Record<string, string> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        result[key] = String(value);
      }
    }
    return Object.keys(result).length > 0 ? result : null;
  } catch {
    return null;
  }
}

function prettyPayload(raw?: string): string {
  if (!raw) return '';
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

export default function KLRunHistoryPanel({ onReplayTool, onOpenAuth }: KLRunHistoryPanelProps) {
  const { user, authReady } = useFirebase();
  const [runs, setRuns] = useState<KLHistoryRun[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'success' | 'error'>('all');
  const [toolFilter, setToolFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedRunId, setExpandedRunId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [sourceLabel, setSourceLabel] = useState<'api' | 'firestore' | null>(null);

  const loadHistory = useCallback(async () => {
    if (!authReady) return;
    if (!user) {
      setRuns([]);
      setError(null);
      setSourceLabel(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const resp = await authenticatedFetch(
        '/api/kl-automate/history',
        {},
        { user, requireAuth: true },
      );
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        code?: string;
        runs?: KLHistoryRun[];
        error?: string;
      };

      if (resp.ok && Array.isArray(data.runs)) {
        setRuns(data.runs);
        setSourceLabel('api');
        return;
      }

      if (resp.status === 503 && data.code === 'backend-firestore-unavailable') {
        const snap = await getDocs(
          query(collection(db, 'automation_runs'), where('userId', '==', user.uid), limit(60)),
        );
        const clientRuns: KLHistoryRun[] = snap.docs
          .map((d) => {
            const docData = d.data() as Record<string, unknown>;
            const rawCreated = docData.createdAt as { toDate?: () => Date } | string | undefined;
            let createdAt = '';
            if (typeof rawCreated === 'string') createdAt = rawCreated;
            else if (rawCreated && typeof rawCreated.toDate === 'function') {
              try {
                createdAt = rawCreated.toDate().toISOString();
              } catch {
                createdAt = '';
              }
            }
            const consent = docData.consentToStorePayload === true;
            return {
              runId: String(docData.runId || d.id),
              automationType: String(docData.automationType || 'unknown'),
              executionStatus: (docData.executionStatus === 'error' ? 'error' : 'success') as 'success' | 'error',
              executionTime: Number(docData.executionTime || 0),
              consentToStorePayload: consent,
              inputText: consent && typeof docData.inputText === 'string' ? docData.inputText : undefined,
              outputPayload: consent && typeof docData.outputPayload === 'string' ? docData.outputPayload : undefined,
              errorMessage: typeof docData.errorMessage === 'string' ? docData.errorMessage : undefined,
              createdAt,
            };
          })
          .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
          .slice(0, 50);

        setRuns(clientRuns);
        setSourceLabel('firestore');
        return;
      }

      setError(data.error || 'Could not load your run history.');
    } catch {
      setError('Unable to reach your run history right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [authReady, user]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  async function handleDeleteRun(runId: string) {
    if (!user) return;
    setDeletingId(runId);
    setNotice(null);

    try {
      const resp = await authenticatedFetch(
        `/api/kl-automate/history/${encodeURIComponent(runId)}`,
        { method: 'DELETE' },
        { user, requireAuth: true },
      );
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        code?: string;
        error?: string;
      };

      if (resp.ok && data.ok) {
        setRuns((prev) => prev.filter((r) => r.runId !== runId));
        setConfirmDeleteId(null);
        setNotice({ ok: true, text: 'Run deleted from your history.' });
        return;
      }

      if (resp.status === 503 && data.code === 'backend-firestore-unavailable') {
        await deleteDoc(doc(db, 'automation_runs', runId));
        setRuns((prev) => prev.filter((r) => r.runId !== runId));
        setConfirmDeleteId(null);
        setNotice({ ok: true, text: 'Run deleted from your history.' });
        return;
      }

      setNotice({ ok: false, text: data.error || 'Unable to delete this run record.' });
    } catch {
      setNotice({ ok: false, text: 'Failed to delete run record. Please retry.' });
    } finally {
      setDeletingId(null);
    }
  }

  const availableToolTypes = useMemo(() => {
    const unique = new Set(runs.map((r) => r.automationType));
    return [...unique].sort();
  }, [runs]);

  const filteredRuns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return runs.filter((run) => {
      if (statusFilter !== 'all' && run.executionStatus !== statusFilter) return false;
      if (toolFilter !== 'all' && run.automationType !== toolFilter) return false;
      if (!q) return true;
      const tool = getKLToolById(run.automationType);
      return (
        run.automationType.toLowerCase().includes(q) ||
        (tool?.name.toLowerCase().includes(q) ?? false) ||
        run.runId.toLowerCase().includes(q) ||
        (run.inputText?.toLowerCase().includes(q) ?? false) ||
        (run.outputPayload?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [runs, statusFilter, toolFilter, searchQuery]);

  if (!user) {
    return (
      <div className="rounded-2xl border-2 border-[#29212b] bg-white p-8 text-center shadow-[4px_4px_0_#29212b]">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl border-2 border-[#29212b] bg-[#bbdafa] shadow-[2px_2px_0_#29212b]">
          <History className="h-6 w-6 text-[#29212b]" aria-hidden="true" />
        </span>
        <h2 className="mt-4 font-editorial text-2xl font-semibold text-[#29212b]">
          Sign in to View Your Run History
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-[#524656]">
          Your execution records stay strictly private to your account. Input and output payloads are only stored when you opt in with the consent checkbox.
        </p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="mt-5 inline-flex items-center justify-center rounded-lg border-2 border-[#29212b] bg-[#fff19e] px-5 py-2.5 text-sm font-bold text-[#29212b] shadow-[3px_3px_0_#29212b] transition-transform hover:-translate-y-0.5 hover:bg-[#f6b7cb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7e2853]"
        >
          Sign In / Create Account
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header Card */}
      <div className="flex flex-col gap-3 rounded-2xl border-2 border-[#29212b] bg-white p-5 shadow-[4px_4px_0_#29212b] sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#7e2853]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Private to Your Account
          </p>
          <h2 className="mt-1 font-editorial text-2xl font-semibold text-[#29212b]">
            Personal Run History
          </h2>
          <p className="mt-0.5 text-xs text-[#524656]">
            Showing your latest {runs.length} runs{sourceLabel === 'firestore' ? ' (direct Firestore rules)' : ''}. Replay saved tool inputs or permanently delete entries.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadHistory()}
          disabled={loading}
          className="inline-flex min-h-10 items-center justify-center gap-1.5 self-start rounded-lg border border-[#29212b] bg-[#fff19e] px-4 py-2 text-xs font-bold text-[#29212b] shadow-[2px_2px_0_#29212b] hover:bg-[#f6b7cb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7e2853] disabled:opacity-60 sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          Refresh History
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border-2 border-[#29212b] bg-[#fffaf0] p-4 shadow-[3px_3px_0_#29212b] md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#524656]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tool name, run ID, or saved snippet..."
            aria-label="Search run history"
            className="min-h-10 w-full rounded-lg border border-[#29212b] bg-white py-2 pr-3 pl-9 text-sm text-[#29212b] placeholder:text-[#7c6e80] focus:outline-2 focus:outline-[#7e2853]"
          />
        </div>

        <div className="md:col-span-4">
          <label htmlFor="kl-history-tool-filter" className="sr-only">
            Filter by tool
          </label>
          <select
            id="kl-history-tool-filter"
            value={toolFilter}
            onChange={(e) => setToolFilter(e.target.value)}
            className="min-h-10 w-full rounded-lg border border-[#29212b] bg-white px-3 py-2 text-sm text-[#29212b] focus:outline-2 focus:outline-[#7e2853]"
          >
            <option value="all">All tools ({runs.length})</option>
            {availableToolTypes.map((type) => {
              const def = getKLToolById(type);
              return (
                <option key={type} value={type}>
                  {def ? def.name : type}
                </option>
              );
            })}
          </select>
        </div>

        <div className="flex items-center gap-1.5 md:col-span-3" role="group" aria-label="Filter by run status">
          {(['all', 'success', 'error'] as const).map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusFilter(status)}
                className={`min-h-10 flex-1 rounded-lg border border-[#29212b] px-2 text-xs font-bold capitalize transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7e2853] ${
                  active ? 'bg-[#7e2853] text-white' : 'bg-white text-[#29212b] hover:bg-[#fff19e]'
                }`}
              >
                {status}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live status feedback */}
      {notice && (
        <div
          role="status"
          aria-live="polite"
          className={`flex items-start gap-2 rounded-xl border p-3 text-xs font-semibold ${
            notice.ok
              ? 'border-[#166534] bg-[#dcfce7] text-[#14532d]'
              : 'border-[#b91c1c] bg-[#fef2f2] text-[#7f1d1d]'
          }`}
        >
          {notice.ok ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-[#b91c1c] bg-[#fef2f2] p-4 text-xs font-semibold text-[#7f1d1d]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {loading && runs.length === 0 ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#29212b]/20 bg-white py-12 text-sm text-[#524656]">
          <Loader2 className="h-5 w-5 animate-spin text-[#7e2853]" aria-hidden="true" />
          <span>Loading your execution history…</span>
        </div>
      ) : filteredRuns.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-[#29212b]/30 bg-white px-6 py-12 text-center">
          <p className="font-editorial text-xl font-semibold text-[#29212b]">
            {runs.length === 0 ? 'No runs recorded yet.' : 'No runs match these filters.'}
          </p>
          <p className="mt-1 text-sm text-[#524656]">
            {runs.length === 0
              ? 'Execute any tool in KL Automate or Automation Lab to see your private run log appear here.'
              : 'Clear your search query or switch filters back to All.'}
          </p>
        </div>
      ) : (
        <ul className="space-y-3" aria-label="Execution history list">
          {filteredRuns.map((run) => {
            const toolDef = getKLToolById(run.automationType);
            const replayValues = toolDef ? parseReplayValues(run.inputText) : null;
            const expanded = expandedRunId === run.runId;
            const confirmingDelete = confirmDeleteId === run.runId;
            const hasPayload = Boolean(run.inputText || run.outputPayload || run.errorMessage);

            return (
              <li
                key={run.runId}
                className="rounded-2xl border-2 border-[#29212b] bg-white p-4 shadow-[3px_3px_0_#29212b]"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      style={{ backgroundColor: toolDef?.accentColor || '#e5e7eb' }}
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[#29212b] shadow-[2px_2px_0_#29212b]"
                    >
                      {toolDef ? (
                        <KLToolIcon icon={toolDef.icon} className="h-4 w-4 text-[#7e2853]" />
                      ) : (
                        <History className="h-4 w-4 text-[#29212b]" aria-hidden="true" />
                      )}
                    </span>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate font-editorial text-lg font-semibold text-[#29212b]">
                          {toolDef ? toolDef.name : run.automationType}
                        </h3>
                        <span
                          className={`rounded border border-[#29212b] px-2 py-0.5 text-[10px] font-bold uppercase ${
                            run.executionStatus === 'success'
                              ? 'bg-[#c9ecd8] text-[#14532d]'
                              : 'bg-[#fecaca] text-[#7f1d1d]'
                          }`}
                        >
                          {run.executionStatus}
                        </span>
                        <span className="rounded border border-[#29212b]/25 bg-[#fffaf0] px-2 py-0.5 text-[10px] font-semibold text-[#524656]">
                          {run.consentToStorePayload ? 'Payload saved' : 'Metadata only'}
                        </span>
                      </div>

                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#524656]">
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {run.executionTime} ms
                        </span>
                        <span>{run.createdAt ? new Date(run.createdAt).toLocaleString() : '—'}</span>
                        <span className="truncate font-mono text-[10px] text-[#7c6e80]">{run.runId}</span>
                      </p>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                    {toolDef && replayValues && (
                      <button
                        type="button"
                        onClick={() => onReplayTool(toolDef.id, replayValues)}
                        className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[#29212b] bg-[#fff19e] px-3 py-1.5 text-xs font-bold text-[#29212b] shadow-[2px_2px_0_#29212b] hover:bg-[#f6b7cb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7e2853]"
                      >
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        Replay
                      </button>
                    )}

                    {hasPayload && (
                      <button
                        type="button"
                        aria-expanded={expanded}
                        onClick={() => setExpandedRunId((prev) => (prev === run.runId ? null : run.runId))}
                        className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[#29212b] bg-[#fffaf0] px-3 py-1.5 text-xs font-bold text-[#29212b] hover:bg-[#bbdafa] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7e2853]"
                      >
                        {expanded ? (
                          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {expanded ? 'Hide' : 'Details'}
                      </button>
                    )}

                    {!confirmingDelete ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(run.runId)}
                        aria-label={`Delete run ${run.runId}`}
                        className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[#b91c1c] bg-white px-2.5 py-1.5 text-xs font-bold text-[#991b1b] hover:bg-[#fef2f2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7e2853]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="sm:hidden">Delete</span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={deletingId === run.runId}
                          onClick={() => void handleDeleteRun(run.runId)}
                          className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[#b91c1c] bg-[#b91c1c] px-2.5 py-1.5 text-xs font-bold text-white hover:bg-[#991b1b] disabled:opacity-60"
                        >
                          {deletingId === run.runId ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            'Confirm'
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="inline-flex min-h-9 items-center rounded-lg border border-[#29212b] bg-white px-2.5 py-1.5 text-xs font-bold text-[#29212b]"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Expandable Payload */}
                {expanded && hasPayload && (
                  <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#29212b]/15 pt-3 lg:grid-cols-2">
                    {run.inputText && (
                      <div className="rounded-xl border border-[#29212b]/20 bg-[#fffaf0] p-3">
                        <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-[#7e2853]">
                          Saved Input
                        </p>
                        <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words font-mono text-[11px] text-[#29212b]">
                          {prettyPayload(run.inputText)}
                        </pre>
                      </div>
                    )}
                    {run.outputPayload && (
                      <div className="rounded-xl border border-[#29212b]/20 bg-[#c9ecd8]/30 p-3">
                        <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-[#14532d]">
                          Saved Output
                        </p>
                        <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words font-mono text-[11px] text-[#29212b]">
                          {prettyPayload(run.outputPayload)}
                        </pre>
                      </div>
                    )}
                    {run.errorMessage && (
                      <div className="rounded-xl border border-[#b91c1c]/40 bg-[#fef2f2] p-3 lg:col-span-2">
                        <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-[#991b1b]">
                          Error Message
                        </p>
                        <p className="text-xs text-[#7f1d1d]">{run.errorMessage}</p>
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
