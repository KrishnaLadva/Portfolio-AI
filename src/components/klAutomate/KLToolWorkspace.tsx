import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Clock,
  Copy,
  Download,
  Eraser,
  Loader2,
  Play,
  RefreshCw,
  Square,
  Star,
  Upload,
  Workflow,
} from 'lucide-react';
import type { KLToolDefinition } from '../../config/klAutomateTools';
import { useFirebase } from '../../contexts/FirebaseContext';
import { authenticatedFetch } from '../../lib/authenticatedFetch';
import KLToolIcon from './KLToolIcon';

export interface GeneratedWorkflowBlueprint {
  workflowName: string;
  description: string;
  nodes: Array<{ id: string; type: string; label: string; configPrompt: string }>;
  edges: Array<{ source: string; target: string }>;
  notes?: string[];
}

interface KLToolWorkspaceProps {
  tool: KLToolDefinition;
  isFavorite: boolean;
  defaultConsentToSave: boolean;
  initialReplayValues?: Record<string, string> | null;
  onReplayConsumed?: () => void;
  onToggleFavorite: () => void;
  onBack: () => void;
  onLoadWorkflowIntoCanvas: (blueprint: GeneratedWorkflowBlueprint) => void;
}

interface RunResponse {
  ok?: boolean;
  runId?: string;
  executionTime?: number;
  model?: string;
  historySaved?: boolean;
  output?: Record<string, unknown>;
  error?: string;
  code?: string;
}

const REQUEST_TIMEOUT_MS = 45_000;

function buildInitialValues(tool: KLToolDefinition): Record<string, string> {
  const initial: Record<string, string> = {};
  for (const field of tool.fields) {
    initial[field.key] = field.type === 'select' && field.options?.[0] ? field.options[0] : '';
  }
  return initial;
}

function formatOutputAsMarkdown(tool: KLToolDefinition, output: Record<string, unknown>): string {
  const lines: string[] = [`# ${tool.name} Output`, ''];
  for (const [k, v] of Object.entries(output)) {
    if (k === 'csvProfile') continue;
    lines.push(`## ${k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase())}`);
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
      lines.push(String(v));
    } else if (Array.isArray(v)) {
      for (const item of v) {
        if (typeof item === 'string') lines.push(`- ${item}`);
        else lines.push(`- \`${JSON.stringify(item)}\``);
      }
    } else if (v && typeof v === 'object') {
      lines.push('```json', JSON.stringify(v, null, 2), '```');
    }
    lines.push('');
  }
  return lines.join('\n');
}

function renderStructuredValue(value: unknown) {
  if (typeof value === 'string') {
    return <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#29212b]">{value}</p>;
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return <span className="font-mono text-sm font-bold text-[#7e2853]">{String(value)}</span>;
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return <p className="text-xs text-[#524656]">None noted.</p>;
    return (
      <ul className="space-y-2 text-sm text-[#29212b]">
        {value.map((item, idx) => (
          <li key={idx} className="rounded-lg border border-[#29212b]/15 bg-[#fffaf0] px-3 py-2">
            {typeof item === 'string' ? (
              <span>{item}</span>
            ) : item && typeof item === 'object' ? (
              <div className="space-y-1 text-xs">
                {Object.entries(item as Record<string, unknown>).map(([subKey, subVal]) => (
                  <p key={subKey}>
                    <span className="font-bold capitalize text-[#7e2853]">
                      {subKey.replace(/([A-Z])/g, ' $1')}:
                    </span>{' '}
                    <span className="text-[#29212b]">{typeof subVal === 'string' || typeof subVal === 'number' ? String(subVal) : JSON.stringify(subVal)}</span>
                  </p>
                ))}
              </div>
            ) : (
              <span>{String(item)}</span>
            )}
          </li>
        ))}
      </ul>
    );
  }
  if (value && typeof value === 'object') {
    return (
      <pre className="overflow-x-auto rounded-lg border border-[#29212b]/20 bg-[#fffaf0] p-3 font-mono text-xs text-[#29212b]">
        {JSON.stringify(value, null, 2)}
      </pre>
    );
  }
  return null;
}

export default function KLToolWorkspace({
  tool,
  isFavorite,
  defaultConsentToSave,
  initialReplayValues,
  onReplayConsumed,
  onToggleFavorite,
  onBack,
  onLoadWorkflowIntoCanvas,
}: KLToolWorkspaceProps) {
  const { user } = useFirebase();
  const [values, setValues] = useState<Record<string, string>>(() => buildInitialValues(tool));
  const [consentToSave, setConsentToSave] = useState(defaultConsentToSave);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RunResponse | null>(null);
  const [copied, setCopied] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [replayBanner, setReplayBanner] = useState(false);

  useEffect(() => {
    setValues(buildInitialValues(tool));
    setUploadError(null);
    setUploadedFileName(null);
    setError(null);
    setResult(null);
    setCopied(false);
    setReplayBanner(false);
    abortRef.current?.abort();
    abortRef.current = null;
    setRunning(false);
  }, [tool]);

  useEffect(() => {
    if (!initialReplayValues) return;
    setValues((prev) => ({ ...prev, ...initialReplayValues }));
    setReplayBanner(true);
    setError(null);
    onReplayConsumed?.();
  }, [initialReplayValues, onReplayConsumed]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  function handleFieldChange(key: string, nextVal: string) {
    setValues((prev) => ({ ...prev, [key]: nextVal }));
  }

  function handleLoadExample(exampleValues: Record<string, string>) {
    setValues({ ...buildInitialValues(tool), ...exampleValues });
    setError(null);
    setUploadError(null);
    setUploadedFileName(null);
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !tool.upload) return;
    setUploadError(null);
    if (file.size > tool.upload.maxBytes) {
      setUploadError(`File exceeds limit (${Math.round(tool.upload.maxBytes / 1000)} KB max).`);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      if (!content.trim()) {
        setUploadError('The selected file appears empty or unreadable as text.');
        return;
      }
      handleFieldChange(tool.upload!.targetFieldKey, content);
      setUploadedFileName(file.name);
    };
    reader.onerror = () => {
      setUploadError('Failed to read file locally. Please try pasting plain text instead.');
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  async function handleRun() {
    setError(null);
    setRunning(true);
    setCopied(false);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort('timeout');
    }, REQUEST_TIMEOUT_MS);

    try {
      const resp = await authenticatedFetch(
        `/api/kl-automate/tools/${tool.id}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            ...values,
            consentToStorePayload: consentToSave,
          }),
        },
        { user },
      );

      const contentType = resp.headers.get('content-type') || '';
      const isJson = contentType.includes('application/json');
      const data = (isJson ? await resp.json().catch(() => ({})) : {}) as RunResponse;
      if (!resp.ok || !data.ok) {
        if (!isJson && (resp.status === 502 || resp.status === 503 || resp.status === 504)) {
          setError(`The API gateway returned HTTP ${resp.status} while processing. Please retry in a moment.`);
        } else {
          setError(data.error || `Tool execution failed (HTTP ${resp.status}).`);
        }
        return;
      }
      setResult(data);
    } catch (err) {
      const errName = typeof err === 'object' && err !== null ? (err as { name?: string }).name : undefined;
      const isAborted = controller.signal.aborted || errName === 'AbortError' || err === 'timeout';
      if (isAborted) {
        setError(
          timedOut || err === 'timeout'
            ? 'The request timed out after 45 seconds. The AI service took too long to respond — please retry.'
            : 'Execution stopped by user.',
        );
      } else {
        setError('Could not reach the KL Automate API server. Please check your connection or retry.');
      }
    } finally {
      window.clearTimeout(timeoutId);
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setRunning(false);
    }
  }

  function handleStop() {
    abortRef.current?.abort();
  }

  function handleClear() {
    abortRef.current?.abort();
    setValues(buildInitialValues(tool));
    setUploadedFileName(null);
    setUploadError(null);
    setError(null);
    setResult(null);
    setCopied(false);
  }

  async function handleCopy() {
    if (!result?.output) return;
    const text = formatOutputAsMarkdown(tool, result.output);
    await navigator.clipboard.writeText(text).catch(() => undefined);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  function handleDownload(format: 'json' | 'md') {
    if (!result?.output) return;
    const content =
      format === 'json'
        ? JSON.stringify(result.output, null, 2)
        : formatOutputAsMarkdown(tool, result.output);
    const blob = new Blob([content], { type: format === 'json' ? 'application/json' : 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kl-automate-${tool.id}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const csvProfile =
    result?.output && typeof result.output.csvProfile === 'object' && result.output.csvProfile
      ? (result.output.csvProfile as {
          rowCount: number;
          columnCount: number;
          columns: Array<{
            name: string;
            emptyCount: number;
            uniqueCount: number;
            numericCount: number;
            min?: number;
            max?: number;
            mean?: number;
          }>;
        })
      : null;

  const isWorkflowBlueprint =
    tool.id === 'workflow-builder-ai' &&
    result?.output &&
    Array.isArray(result.output.nodes) &&
    Array.isArray(result.output.edges);

  return (
    <div className="space-y-6">
      {/* Header card */}
      <div
        style={{ backgroundColor: tool.accentColor }}
        className="rounded-2xl border-2 border-[#29212b] p-5 shadow-[5px_5px_0_#29212b] sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-2">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#29212b] bg-white px-2.5 py-1 text-xs font-bold text-[#29212b] hover:bg-[#fffaf0]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              All AI Tools
            </button>
            <div className="flex items-center gap-3 pt-1">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border-2 border-[#29212b] bg-white shadow-[2px_2px_0_#29212b]">
                <KLToolIcon icon={tool.icon} className="h-5 w-5 text-[#7e2853]" />
              </span>
              <div>
                <span className="rounded border border-[#29212b] bg-white/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#29212b]">
                  {tool.category}
                </span>
                <h2 className="mt-1 font-editorial text-2xl font-semibold text-[#29212b] sm:text-3xl">
                  {tool.name}
                </h2>
              </div>
            </div>
            <p className="max-w-2xl text-sm text-[#3c3040]">{tool.description}</p>
          </div>

          <button
            type="button"
            onClick={onToggleFavorite}
            aria-label={isFavorite ? 'Remove from favourites' : 'Add to favourites'}
            className={`inline-flex items-center gap-1.5 rounded-lg border border-[#29212b] px-3 py-2 text-xs font-bold shadow-[2px_2px_0_#29212b] ${
              isFavorite ? 'bg-[#7e2853] text-white' : 'bg-white text-[#29212b] hover:bg-[#fffaf0]'
            }`}
          >
            <Star className={`h-3.5 w-3.5 ${isFavorite ? 'fill-current' : ''}`} aria-hidden="true" />
            {isFavorite ? 'Saved' : 'Favourite'}
          </button>
        </div>

        {tool.examples.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#29212b]/20 pt-3">
            <span className="text-[11px] font-bold uppercase tracking-wide text-[#29212b]">Example prompts:</span>
            {tool.examples.map((ex) => (
              <button
                key={ex.label}
                type="button"
                onClick={() => handleLoadExample(ex.values)}
                className="rounded-md border border-[#29212b] bg-white px-2.5 py-1 text-xs font-semibold text-[#29212b] hover:bg-[#fffaf0]"
              >
                {ex.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Split: Inputs + Real Output */}
      {replayBanner && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-[#7e2853]/40 bg-[#fff19e]/75 px-4 py-2.5 text-xs font-semibold text-[#29212b]"
        >
          Loaded saved inputs from your Run History — review them below and click <strong>Run</strong> to replay with Gemini.
        </div>
      )}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border-2 border-[#29212b] bg-white p-5 shadow-[4px_4px_0_#29212b] lg:col-span-5">
          <h3 className="font-editorial text-xl font-semibold text-[#29212b]">Inputs</h3>

          {tool.upload && (
            <div className="mt-3 rounded-xl border border-dashed border-[#29212b]/50 bg-[#fffaf0] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[#29212b]">{tool.upload.label}</p>
                  <p className="text-[11px] text-[#524656]">{tool.upload.helperText}</p>
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#29212b] bg-[#fff19e] px-3 py-1.5 text-xs font-bold text-[#29212b] hover:bg-[#f6b7cb]"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  Choose file
                </button>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept={tool.upload.accept}
                onChange={handleFileUpload}
                className="hidden"
              />
              {uploadedFileName && (
                <p className="mt-2 text-xs font-semibold text-[#166534]">Loaded: {uploadedFileName}</p>
              )}
              {uploadError && (
                <p role="alert" className="mt-2 text-xs font-semibold text-[#b91c1c]">
                  {uploadError}
                </p>
              )}
            </div>
          )}

          <div className="mt-4 space-y-4">
            {tool.fields.map((field) => (
              <div key={field.key}>
                <label htmlFor={`kl-field-${field.key}`} className="block text-xs font-bold text-[#29212b]">
                  {field.label} {field.required && <span className="text-[#7e2853]">*</span>}
                </label>
                {field.type === 'select' ? (
                  <select
                    id={`kl-field-${field.key}`}
                    value={values[field.key] ?? ''}
                    onChange={(e) => handleFieldChange(field.key, e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#29212b] bg-[#fffaf0] px-3 py-2 text-sm text-[#29212b] focus:outline-2 focus:outline-[#7e2853]"
                  >
                    {(field.options ?? []).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : field.type === 'textarea' ? (
                  <textarea
                    id={`kl-field-${field.key}`}
                    rows={field.rows ?? 5}
                    maxLength={field.maxLength}
                    value={values[field.key] ?? ''}
                    onChange={(e) => handleFieldChange(field.key, e.target.value)}
                    placeholder={field.placeholder}
                    className="mt-1 w-full rounded-lg border border-[#29212b] bg-[#fffaf0] px-3 py-2 text-sm text-[#29212b] placeholder:text-[#7c6e80] focus:outline-2 focus:outline-[#7e2853]"
                  />
                ) : (
                  <input
                    id={`kl-field-${field.key}`}
                    type="text"
                    maxLength={field.maxLength}
                    value={values[field.key] ?? ''}
                    onChange={(e) => handleFieldChange(field.key, e.target.value)}
                    placeholder={field.placeholder}
                    className="mt-1 w-full rounded-lg border border-[#29212b] bg-[#fffaf0] px-3 py-2 text-sm text-[#29212b] placeholder:text-[#7c6e80] focus:outline-2 focus:outline-[#7e2853]"
                  />
                )}
              </div>
            ))}

            <label className="flex items-start gap-2 rounded-lg border border-[#29212b]/20 bg-[#fffaf0] p-2.5 text-xs text-[#433747]">
              <input
                type="checkbox"
                checked={consentToSave}
                onChange={(e) => setConsentToSave(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#7e2853]"
              />
              <span>
                Save input &amp; output to my private execution history{' '}
                {!user && <em className="text-[#7e2853]">(sign in required for cloud history)</em>}.
              </span>
            </label>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {!running ? (
                <button
                  type="button"
                  onClick={() => void handleRun()}
                  className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border-2 border-[#29212b] bg-[#7e2853] px-4 py-2 text-sm font-bold text-white shadow-[3px_3px_0_#29212b] hover:bg-[#621f40] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7e2853] sm:flex-initial"
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  Run
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStop}
                  className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border-2 border-[#29212b] bg-[#fecaca] px-4 py-2 text-sm font-bold text-[#7f1d1d] shadow-[3px_3px_0_#29212b] hover:bg-[#fca5a5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7e2853] sm:flex-initial"
                >
                  <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                  Stop
                </button>
              )}

              {result && !running && (
                <button
                  type="button"
                  onClick={() => void handleRun()}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#29212b] bg-[#fff19e] px-3 py-2 text-xs font-bold text-[#29212b] shadow-[2px_2px_0_#29212b] hover:bg-[#f6b7cb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7e2853]"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Regenerate
                </button>
              )}

              <button
                type="button"
                onClick={handleClear}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#29212b] bg-white px-3 py-2 text-xs font-bold text-[#29212b] hover:bg-[#fffaf0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7e2853]"
              >
                <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                Clear
              </button>
            </div>
          </div>
        </div>

        {/* Output Panel */}
        <div
          aria-busy={running}
          className="flex flex-col rounded-2xl border-2 border-[#29212b] bg-white p-5 shadow-[4px_4px_0_#29212b] lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#29212b]/15 pb-3">
            <div>
              <h3 className="font-editorial text-xl font-semibold text-[#29212b]">Output</h3>
              {result && (
                <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] font-medium text-[#524656]">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {result.executionTime} ms
                  </span>
                  {result.model && <span>Model: {result.model}</span>}
                  {result.historySaved ? (
                    <span className="font-bold text-[#166534]">Saved to history</span>
                  ) : user ? (
                    <span className="text-[#7c6e80]">History not saved (result ready)</span>
                  ) : null}
                </p>
              )}
            </div>

            {result?.output && (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="inline-flex items-center gap-1 rounded-md border border-[#29212b] bg-[#fffaf0] px-2.5 py-1.5 text-xs font-bold text-[#29212b] hover:bg-[#fff19e]"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-[#166534]" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDownload('md')}
                  className="inline-flex items-center gap-1 rounded-md border border-[#29212b] bg-[#fffaf0] px-2.5 py-1.5 text-xs font-bold text-[#29212b] hover:bg-[#c9ecd8]"
                >
                  <Download className="h-3.5 w-3.5" />
                  .md
                </button>
                <button
                  type="button"
                  onClick={() => handleDownload('json')}
                  className="inline-flex items-center gap-1 rounded-md border border-[#29212b] bg-[#fffaf0] px-2.5 py-1.5 text-xs font-bold text-[#29212b] hover:bg-[#bbdafa]"
                >
                  <Download className="h-3.5 w-3.5" />
                  .json
                </button>
              </div>
            )}
          </div>

          <div className="mt-4 flex-1">
            {running && (
              <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-[#29212b]/30 bg-[#fffaf0] py-14 text-center">
                <Loader2 className="h-7 w-7 animate-spin text-[#7e2853]" aria-hidden="true" />
                <div>
                  <p className="text-sm font-bold text-[#29212b]">Processing with Gemini server-side…</p>
                  <p className="text-xs text-[#524656]">Click Stop anytime to cancel the live request.</p>
                </div>
              </div>
            )}

            {!running && error && (
              <div role="alert" className="rounded-xl border border-[#b91c1c] bg-[#fef2f2] p-4 text-sm text-[#7f1d1d]">
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleRun()}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#7f1d1d] bg-white px-3 py-1.5 text-xs font-bold text-[#7f1d1d] hover:bg-[#fee2e2]"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Retry
                </button>
              </div>
            )}

            {!running && !error && !result && (
              <div className="rounded-xl border border-dashed border-[#29212b]/25 bg-[#fffaf0] px-4 py-12 text-center text-sm text-[#524656]">
                Enter your inputs or load an example prompt, then click <strong>Run</strong> to execute real server-side Gemini processing.
              </div>
            )}

            {!running && result?.output && (
              <div className="space-y-4">
                {isWorkflowBlueprint && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[#29212b] bg-[#dfd1fa]/65 p-3.5">
                    <p className="text-xs font-bold text-[#29212b]">
                      Blueprint ready — load these nodes straight into the interactive Workflow Canvas!
                    </p>
                    <button
                      type="button"
                      onClick={() => onLoadWorkflowIntoCanvas(result.output as unknown as GeneratedWorkflowBlueprint)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#29212b] bg-[#7e2853] px-3 py-1.5 text-xs font-bold text-white shadow-[2px_2px_0_#29212b] hover:bg-[#621f40]"
                    >
                      <Workflow className="h-3.5 w-3.5" aria-hidden="true" />
                      Load into Workflow Canvas
                    </button>
                  </div>
                )}

                {csvProfile && (
                  <div className="rounded-xl border border-[#29212b] bg-[#fffaf0] p-3.5">
                    <p className="text-xs font-bold text-[#29212b]">
                      Deterministic CSV Profile ({csvProfile.rowCount} rows × {csvProfile.columnCount} columns)
                    </p>
                    <div className="mt-2 overflow-x-auto">
                      <table className="w-full min-w-[460px] border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-[#29212b]/30 text-[#524656]">
                            <th className="py-1.5 pr-3 font-bold">Column</th>
                            <th className="py-1.5 pr-3 font-bold">Nulls</th>
                            <th className="py-1.5 pr-3 font-bold">Unique</th>
                            <th className="py-1.5 pr-3 font-bold">Min</th>
                            <th className="py-1.5 pr-3 font-bold">Max</th>
                            <th className="py-1.5 font-bold">Mean</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#29212b]/10 font-mono">
                          {csvProfile.columns.map((col) => (
                            <tr key={col.name}>
                              <td className="py-1.5 pr-3 font-sans font-semibold text-[#29212b]">{col.name}</td>
                              <td className="py-1.5 pr-3 tabular-nums">{col.emptyCount}</td>
                              <td className="py-1.5 pr-3 tabular-nums">{col.uniqueCount}</td>
                              <td className="py-1.5 pr-3 tabular-nums">{col.min ?? '—'}</td>
                              <td className="py-1.5 pr-3 tabular-nums">{col.max ?? '—'}</td>
                              <td className="py-1.5 tabular-nums">{col.mean !== undefined ? Number(col.mean.toFixed(2)) : '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {Object.entries(result.output)
                  .filter(([key]) => key !== 'csvProfile')
                  .map(([key, val]) => (
                    <section key={key} className="rounded-xl border border-[#29212b]/20 bg-white p-3.5">
                      <h4 className="mb-1.5 text-xs font-bold uppercase tracking-wider text-[#7e2853]">
                        {key.replace(/([A-Z])/g, ' $1')}
                      </h4>
                      {renderStructuredValue(val)}
                    </section>
                  ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
