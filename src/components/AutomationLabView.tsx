import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Copy,
  FileText,
  History,
  ListChecks,
  Loader2,
  Mail,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  Tag,
  Trash2,
  Workflow,
  Zap,
  Share2,
  AlertCircle,
} from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import { authenticatedFetch } from '../lib/authenticatedFetch';
import type { AutomationType } from '../utils/firebaseSchema';

const REQUEST_TIMEOUT_MS = 30_000;

interface AutomationLabViewProps {
  onBackToShowcase: () => void;
  onOpenAuth: () => void;
  onOpenKLAutomate?: () => void;
}

interface AutomationToolMeta {
  id: AutomationType;
  label: string;
  shortLabel: string;
  endpoint: string;
  description: string;
  color: string;
  icon: typeof Mail;
  triggerLabel: string;
  actionLabel: string;
}

const TOOLS: readonly AutomationToolMeta[] = [
  {
    id: 'email',
    label: 'AI Email Reply Generator',
    shortLabel: 'Email Reply',
    endpoint: '/api/automation/email',
    description: 'Draft a polite, ready-to-review reply for an incoming message. Never auto-sent.',
    color: '#fff19e',
    icon: Mail,
    triggerLabel: 'Incoming Email',
    actionLabel: 'Draft Reply',
  },
  {
    id: 'classify',
    label: 'Smart Enquiry Classifier',
    shortLabel: 'Enquiry Classifier',
    endpoint: '/api/automation/classify',
    description: 'Categorize an enquiry (job, internship, collaboration, freelance, general) with priority & next step.',
    color: '#f6b7cb',
    icon: Tag,
    triggerLabel: 'Visitor Enquiry',
    actionLabel: 'Route & Label',
  },
  {
    id: 'summarize',
    label: 'AI Text Summarizer',
    shortLabel: 'Text Summarizer',
    endpoint: '/api/automation/summarize',
    description: 'Condense notes, emails, or project briefs into a TL;DR, key points, and action items.',
    color: '#bbdafa',
    icon: FileText,
    triggerLabel: 'Source Document',
    actionLabel: 'Distill Insights',
  },
  {
    id: 'content',
    label: 'AI Social Content Generator',
    shortLabel: 'Social Content',
    endpoint: '/api/automation/content',
    description: 'Turn a real topic or milestone into a platform-ready draft post with hook and CTA.',
    color: '#dfd1fa',
    icon: Share2,
    triggerLabel: 'Content Idea',
    actionLabel: 'Compose Post',
  },
  {
    id: 'planner',
    label: 'AI Task Planner',
    shortLabel: 'Task Planner',
    endpoint: '/api/automation/planner',
    description: 'Break down a goal into prioritized steps, realistic effort estimates, and expected outcomes.',
    color: '#c9ecd8',
    icon: ListChecks,
    triggerLabel: 'Goal & Deadline',
    actionLabel: 'Sequence Plan',
  },
] as const;

type WorkflowStage = 'idle' | 'running' | 'success' | 'error';

interface ExecutionResult {
  runId: string;
  automationType: AutomationType;
  executionTime: number;
  model?: string;
  createdAt: string;
  historySaved: boolean;
  output: Record<string, unknown>;
}

interface HistoryRunItem {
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

const NODE_INFO: Record<string, string> = {
  trigger: 'Validates your structured input, checks rate limits, and guards against duplicate submissions.',
  processing: 'Sends your prompt to the real Gemini Interactions API server-side with structured JSON output.',
  action: 'Normalizes output, measures real execution latency, and saves history metadata (payload only with consent).',
  result: 'Renders the verified live response ready to copy, retry, or clear — never mocked or auto-emailed.',
};

export default function AutomationLabView({
  onBackToShowcase,
  onOpenAuth,
  onOpenKLAutomate,
}: AutomationLabViewProps) {
  const { user, authReady } = useFirebase();
  const reduceMotion = useReducedMotion();

  const [activeToolId, setActiveToolId] = useState<AutomationType>('email');
  const [selectedNode, setSelectedNode] = useState<keyof typeof NODE_INFO | null>(null);
  const [stage, setStage] = useState<WorkflowStage>('idle');
  const [result, setResult] = useState<ExecutionResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastDurationMs, setLastDurationMs] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [consentToStorePayload, setConsentToStorePayload] = useState(false);

  // Per-tool controlled fields
  const [emailIncoming, setEmailIncoming] = useState('');
  const [emailSender, setEmailSender] = useState('');
  const [emailTone, setEmailTone] = useState<'professional' | 'friendly' | 'concise'>('professional');
  const [emailKeyPoints, setEmailKeyPoints] = useState('');

  const [classifyText, setClassifyText] = useState('');
  const [classifySender, setClassifySender] = useState('');
  const [classifySubject, setClassifySubject] = useState('');

  const [summarizeText, setSummarizeText] = useState('');
  const [summarizeLength, setSummarizeLength] = useState<'short' | 'medium' | 'detailed'>('medium');

  const [contentTopic, setContentTopic] = useState('');
  const [contentPlatform, setContentPlatform] = useState<'LinkedIn' | 'X / Twitter' | 'Instagram' | 'Dev.to'>('LinkedIn');
  const [contentTone, setContentTone] = useState<'educational' | 'storytelling' | 'concise' | 'engaging'>('educational');
  const [contentAudience, setContentAudience] = useState('');

  const [plannerGoal, setPlannerGoal] = useState('');
  const [plannerTimeframe, setPlannerTimeframe] = useState('1 week');
  const [plannerContext, setPlannerContext] = useState('');

  // History state
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyRuns, setHistoryRuns] = useState<HistoryRunItem[]>([]);
  const [historyNotice, setHistoryNotice] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort('unmount');
      abortControllerRef.current = null;
    };
  }, []);

  const activeTool = TOOLS.find((t) => t.id === activeToolId) ?? TOOLS[0];

  const loadHistory = useCallback(async () => {
    if (!authReady) return;
    if (!user) {
      setHistoryRuns([]);
      setHistoryNotice('Sign in to view your saved automation execution history.');
      return;
    }
    setHistoryLoading(true);
    setHistoryNotice(null);
    try {
      const resp = await authenticatedFetch(
        '/api/automation/history',
        {},
        { user, requireAuth: true },
      );
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        runs?: HistoryRunItem[];
        error?: string;
      };
      if (!resp.ok) {
        setHistoryRuns([]);
        setHistoryNotice(data.error || 'Could not load automation history right now.');
        return;
      }
      setHistoryRuns(Array.isArray(data.runs) ? data.runs : []);
    } catch {
      setHistoryNotice('Network error while loading your automation history.');
    } finally {
      setHistoryLoading(false);
    }
  }, [authReady, user]);

  useEffect(() => {
    if (historyOpen) {
      void loadHistory();
    }
  }, [historyOpen, loadHistory]);

  function switchTool(nextId: AutomationType) {
    if (stage === 'running') return;
    setActiveToolId(nextId);
    setStage('idle');
    setResult(null);
    setErrorMsg(null);
    setLastDurationMs(null);
    setCopied(false);
  }

  function buildRequestBody(): Record<string, unknown> {
    if (activeToolId === 'email') {
      return {
        incomingMessage: emailIncoming,
        senderName: emailSender,
        tone: emailTone,
        keyPoints: emailKeyPoints,
        consentToStorePayload,
      };
    }
    if (activeToolId === 'classify') {
      return {
        enquiryText: classifyText,
        senderName: classifySender,
        subject: classifySubject,
        consentToStorePayload,
      };
    }
    if (activeToolId === 'summarize') {
      return {
        text: summarizeText,
        length: summarizeLength,
        consentToStorePayload,
      };
    }
    if (activeToolId === 'content') {
      return {
        topic: contentTopic,
        platform: contentPlatform,
        tone: contentTone,
        audience: contentAudience,
        consentToStorePayload,
      };
    }
    return {
      goal: plannerGoal,
      timeframe: plannerTimeframe,
      context: plannerContext,
      consentToStorePayload,
    };
  }

  function stopAutomation() {
    abortControllerRef.current?.abort('user');
  }

  async function runAutomation() {
    if (stage === 'running') return;
    setStage('running');
    setErrorMsg(null);
    setResult(null);
    setCopied(false);

    abortControllerRef.current?.abort('superseded');
    const controller = new AbortController();
    abortControllerRef.current = controller;

    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort('timeout');
    }, REQUEST_TIMEOUT_MS);

    const startedClient = Date.now();
    let nextStage: WorkflowStage = 'error';

    try {
      const resp = await authenticatedFetch(
        activeTool.endpoint,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify(buildRequestBody()),
        },
        { user },
      );

      const payload = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        runId?: string;
        automationType?: AutomationType;
        executionTime?: number;
        model?: string;
        createdAt?: string;
        historySaved?: boolean;
        output?: Record<string, unknown>;
        error?: string;
      };

      const elapsed =
        typeof payload.executionTime === 'number' && payload.executionTime > 0
          ? payload.executionTime
          : Date.now() - startedClient;
      setLastDurationMs(elapsed);

      if (!resp.ok || !payload.ok || !payload.output) {
        nextStage = 'error';
        setErrorMsg(payload.error || `Request failed with status ${resp.status}. Please retry.`);
        return;
      }

      setResult({
        runId: payload.runId || 'run',
        automationType: payload.automationType || activeToolId,
        executionTime: elapsed,
        model: payload.model,
        createdAt: payload.createdAt || new Date().toISOString(),
        historySaved: Boolean(payload.historySaved),
        output: payload.output,
      });
      nextStage = 'success';
      if (historyOpen && payload.historySaved) {
        void loadHistory();
      }
    } catch (err) {
      setLastDurationMs(Date.now() - startedClient);
      const isAbort = err instanceof Error && err.name === 'AbortError';
      if (isAbort && timedOut) {
        nextStage = 'error';
        setErrorMsg('The request timed out after 30 seconds. The AI service took too long to respond — please retry.');
      } else if (isAbort) {
        nextStage = 'idle';
        setErrorMsg(null);
      } else {
        nextStage = 'error';
        setErrorMsg('Network error reaching the Automation Lab API. Please check your connection and retry.');
      }
    } finally {
      window.clearTimeout(timeoutId);
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setStage((prev) => (prev === 'running' ? nextStage : prev));
    }
  }

  function handleClear() {
    setStage('idle');
    setResult(null);
    setErrorMsg(null);
    setLastDurationMs(null);
    setCopied(false);

    if (activeToolId === 'email') {
      setEmailIncoming('');
      setEmailSender('');
      setEmailKeyPoints('');
    } else if (activeToolId === 'classify') {
      setClassifyText('');
      setClassifySender('');
      setClassifySubject('');
    } else if (activeToolId === 'summarize') {
      setSummarizeText('');
    } else if (activeToolId === 'content') {
      setContentTopic('');
      setContentAudience('');
    } else {
      setPlannerGoal('');
      setPlannerContext('');
    }
  }

  function formatOutputForCopy(): string {
    if (!result) return '';
    const out = result.output;
    if (result.automationType === 'email') {
      const followUps = Array.isArray(out.followUpSuggestions)
        ? out.followUpSuggestions.map((item) => `- ${String(item)}`).join('\n')
        : '';
      return [
        `Subject: ${String(out.subject ?? '')}`,
        '',
        String(out.reply ?? ''),
        followUps ? `\nFollow-up suggestions:\n${followUps}` : '',
      ]
        .filter(Boolean)
        .join('\n');
    }
    if (result.automationType === 'classify') {
      return [
        `Category: ${String(out.category ?? '')}`,
        `Priority: ${String(out.priority ?? '')}`,
        `Confidence: ${String(out.confidence ?? '')}`,
        `Summary: ${String(out.summary ?? '')}`,
        `Next Action: ${String(out.suggestedNextAction ?? '')}`,
      ].join('\n');
    }
    if (result.automationType === 'summarize') {
      const pts = Array.isArray(out.keyPoints) ? out.keyPoints.map((p) => `- ${String(p)}`).join('\n') : '';
      const actions = Array.isArray(out.actionItems)
        ? out.actionItems.map((a) => `- ${String(a)}`).join('\n')
        : '';
      return [
        `TL;DR: ${String(out.tldr ?? '')}`,
        pts ? `\nKey Points:\n${pts}` : '',
        actions ? `\nAction Items:\n${actions}` : '',
      ]
        .filter(Boolean)
        .join('\n');
    }
    if (result.automationType === 'content') {
      const tags = Array.isArray(out.hashtags) ? out.hashtags.map(String).join(' ') : '';
      return [
        String(out.hook ?? ''),
        '',
        String(out.post ?? ''),
        '',
        String(out.callToAction ?? ''),
        tags ? `\n${tags}` : '',
      ]
        .filter(Boolean)
        .join('\n');
    }
    const tasks = Array.isArray(out.tasks)
      ? out.tasks
          .map((t) => {
            const item = t as Record<string, unknown>;
            return `${String(item.step ?? '')}. [${String(item.priority ?? '')}] ${String(item.title ?? '')} (${String(item.estimatedEffort ?? '')}) — ${String(item.outcome ?? '')}`;
          })
          .join('\n')
      : '';
    return [
      String(out.planTitle ?? ''),
      String(out.overview ?? ''),
      '',
      tasks,
    ]
      .filter(Boolean)
      .join('\n');
  }

  async function handleCopy() {
    const text = formatOutputForCopy();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setErrorMsg('Clipboard access was denied. Please select and copy the result manually.');
    }
  }

  const workflowNodes = [
    { key: 'trigger', label: 'Trigger', sub: activeTool.triggerLabel, color: '#fff19e', icon: Zap },
    { key: 'processing', label: 'AI Processing', sub: 'Gemini API', color: '#dfd1fa', icon: Sparkles },
    { key: 'action', label: 'Action', sub: activeTool.actionLabel, color: '#bbdafa', icon: Workflow },
    { key: 'result', label: 'Result', sub: lastDurationMs !== null ? `${lastDurationMs} ms` : 'Live Output', color: '#c9ecd8', icon: Check },
  ] as const;

  return (
    <section
      aria-label="Krishna's Automation Lab"
      className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8"
    >
      {/* Top Bar */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToShowcase}
          className="inline-flex items-center gap-2 rounded-lg border border-[#29212b] bg-white px-3.5 py-2 text-sm font-semibold text-[#29212b] shadow-[2px_2px_0_#29212b] transition-transform hover:-translate-y-0.5 hover:bg-[#fff19e]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Portfolio
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          {onOpenKLAutomate && (
            <button
              type="button"
              onClick={onOpenKLAutomate}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#29212b] bg-[#dfd1fa] px-3.5 py-2 text-sm font-semibold text-[#29212b] shadow-[2px_2px_0_#29212b] transition-transform hover:-translate-y-0.5 hover:bg-[#fff19e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7e2853]"
            >
              <Sparkles className="h-4 w-4 text-[#7e2853]" aria-hidden="true" />
              Open AI Tools (12 Tools)
            </button>
          )}
          <button
            type="button"
            onClick={() => setHistoryOpen((prev) => !prev)}
            className={`inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#29212b] px-3.5 py-2 text-sm font-semibold shadow-[2px_2px_0_#29212b] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7e2853] ${
              historyOpen ? 'bg-[#f6b7cb] text-[#29212b]' : 'bg-white text-[#29212b] hover:bg-[#dfd1fa]'
            }`}
          >
            <History className="h-4 w-4" aria-hidden="true" />
            My Run History
          </button>
          {!user && (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#29212b] bg-[#fff19e] px-3.5 py-2 text-sm font-semibold text-[#29212b] shadow-[2px_2px_0_#29212b] transition-transform hover:-translate-y-0.5 hover:bg-[#f6b7cb]"
            >
              Sign in to Save History
            </button>
          )}
        </div>
      </div>

      {/* Hero Heading */}
      <div className="relative mb-8 rounded-2xl border-2 border-[#29212b] bg-white p-6 shadow-[6px_6px_0_#29212b] sm:p-8">
        <span
          aria-hidden="true"
          className="absolute -top-3 left-8 h-5 w-20 -rotate-3 border border-black/15 bg-[#f5deb3]/90"
        />
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mb-1 text-xs font-bold uppercase tracking-[0.14em] text-[#7e2853]">
              Live Gemini Automation Playground
            </p>
            <h1 className="font-editorial text-3xl font-bold tracking-tight text-[#29212b] sm:text-4xl">
              Krishna&apos;s Automation Lab
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#524656]">
              Explore five real backend workflows powered strictly by the Gemini API — no mock responses,
              no simulated timings, and human-in-the-loop review before anything is sent.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 self-start rounded-lg border border-[#29212b] bg-[#c9ecd8] px-3 py-1.5 text-xs font-bold text-[#29212b] shadow-[2px_2px_0_#29212b]">
            <ShieldCheck className="h-4 w-4 text-[#166534]" aria-hidden="true" />
            Server-side API · Consent-gated history
          </div>
        </div>
      </div>

      {/* Interactive Workflow Pipeline */}
      <div
        className="mb-8 rounded-2xl border-2 border-[#29212b] bg-[#fffaf0] p-5 shadow-[4px_4px_0_#29212b]"
        style={{ backgroundImage: 'radial-gradient(#7e285318 1px, transparent 1px)', backgroundSize: '18px 18px' }}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-editorial text-lg font-bold text-[#29212b]">Live Workflow Pipeline</h2>
          <span className="text-xs font-semibold text-[#524656]">
            {stage === 'idle' && 'Ready to run'}
            {stage === 'running' && 'Executing live Gemini workflow…'}
            {stage === 'success' && `Completed in ${lastDurationMs ?? 0} ms`}
            {stage === 'error' && `Failed after ${lastDurationMs ?? 0} ms`}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] md:items-center">
          {workflowNodes.map((node, idx) => {
            const Icon = node.icon;
            const isActiveProcessing = stage === 'running' && node.key === 'processing';
            const isResultSuccess = stage === 'success' && node.key === 'result';
            const isResultError = stage === 'error' && node.key === 'result';
            const bgColor = isResultError ? '#fecaca' : node.color;

            return (
              <div key={node.key} className="contents">
                <button
                  type="button"
                  onClick={() => setSelectedNode((prev) => (prev === node.key ? null : node.key))}
                  style={{ backgroundColor: bgColor }}
                  className={`group flex flex-col items-start gap-1 rounded-xl border-2 border-[#29212b] p-3.5 text-left shadow-[3px_3px_0_#29212b] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7e2853] ${
                    isActiveProcessing ? 'ring-4 ring-[#7e2853]/40' : ''
                  } ${isResultSuccess ? 'ring-4 ring-[#15803d]/35' : ''}`}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#29212b] bg-white">
                      {isActiveProcessing ? (
                        <Loader2 className="h-4 w-4 animate-spin text-[#7e2853]" aria-hidden="true" />
                      ) : isResultError ? (
                        <AlertCircle className="h-4 w-4 text-[#b91c1c]" aria-hidden="true" />
                      ) : (
                        <Icon className="h-4 w-4 text-[#29212b]" aria-hidden="true" />
                      )}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#524656]">
                      0{idx + 1}
                    </span>
                  </div>
                  <span className="mt-1 text-sm font-bold text-[#29212b]">{node.label}</span>
                  <span className="text-xs text-[#433747]">{node.sub}</span>
                </button>

                {idx < workflowNodes.length - 1 && (
                  <div className="hidden items-center justify-center md:flex" aria-hidden="true">
                    <motion.div
                      animate={
                        stage === 'running' && !reduceMotion
                          ? { x: [0, 5, 0], opacity: [0.55, 1, 0.55] }
                          : { x: 0, opacity: 1 }
                      }
                      transition={
                        stage === 'running' && !reduceMotion
                          ? { duration: 0.9, repeat: Infinity, delay: idx * 0.2 }
                          : { duration: 0.2 }
                      }
                    >
                      <ArrowRight
                        className={`h-5 w-5 ${
                          stage === 'success'
                            ? 'text-[#15803d]'
                            : stage === 'error'
                              ? 'text-[#b91c1c]'
                              : 'text-[#7e2853]'
                        }`}
                      />
                    </motion.div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {selectedNode && (
          <div className="mt-3 rounded-lg border border-[#29212b] bg-white px-3.5 py-2.5 text-xs text-[#29212b]">
            <strong className="uppercase tracking-wider text-[#7e2853]">{selectedNode}: </strong>
            {NODE_INFO[selectedNode]}
          </div>
        )}
      </div>

      {/* Tool Selector Tabs */}
      <div
        role="tablist"
        aria-label="Choose an AI automation"
        className="mb-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5"
      >
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          const active = tool.id === activeToolId;
          return (
            <button
              key={tool.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => switchTool(tool.id)}
              style={{ backgroundColor: active ? tool.color : '#ffffff' }}
              className={`flex items-center gap-2 rounded-xl border-2 border-[#29212b] px-3 py-2.5 text-left text-xs font-bold text-[#29212b] transition-all sm:text-sm ${
                active
                  ? 'translate-y-0 shadow-[3px_3px_0_#29212b]'
                  : 'hover:-translate-y-0.5 shadow-[2px_2px_0_#29212b]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0 text-[#7e2853]" aria-hidden="true" />
              <span className="truncate">{tool.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Input Card */}
        <div className="rounded-2xl border-2 border-[#29212b] bg-white p-5 shadow-[5px_5px_0_#29212b] sm:p-6">
          <div className="mb-4 border-b border-dashed border-[#29212b]/30 pb-3">
            <h2 className="font-editorial text-xl font-bold text-[#29212b]">{activeTool.label}</h2>
            <p className="mt-1 text-xs text-[#524656]">{activeTool.description}</p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runAutomation();
            }}
            className="space-y-4"
          >
            {activeToolId === 'email' && (
              <>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#29212b]" htmlFor="auto-email-sender">
                      Sender name (optional)
                    </label>
                    <input
                      id="auto-email-sender"
                      type="text"
                      value={emailSender}
                      onChange={(e) => setEmailSender(e.target.value)}
                      placeholder="e.g. Priya Sharma"
                      maxLength={200}
                      className="w-full rounded-lg border border-[#29212b] bg-[#fffaf0] px-3 py-2 text-sm text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#29212b]" htmlFor="auto-email-tone">
                      Reply tone
                    </label>
                    <select
                      id="auto-email-tone"
                      value={emailTone}
                      onChange={(e) => setEmailTone(e.target.value as 'professional' | 'friendly' | 'concise')}
                      className="w-full rounded-lg border border-[#29212b] bg-[#fffaf0] px-3 py-2 text-sm text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                    >
                      <option value="professional">Professional</option>
                      <option value="friendly">Friendly</option>
                      <option value="concise">Concise</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#29212b]" htmlFor="auto-email-msg">
                    Incoming email message *
                  </label>
                  <textarea
                    id="auto-email-msg"
                    rows={5}
                    required
                    value={emailIncoming}
                    onChange={(e) => setEmailIncoming(e.target.value)}
                    placeholder="Paste the email you want a reply draft for…"
                    maxLength={4000}
                    className="w-full rounded-lg border border-[#29212b] bg-[#fffaf0] px-3 py-2 text-sm text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#29212b]" htmlFor="auto-email-points">
                    Key points to include (optional)
                  </label>
                  <input
                    id="auto-email-points"
                    type="text"
                    value={emailKeyPoints}
                    onChange={(e) => setEmailKeyPoints(e.target.value)}
                    placeholder="e.g. Available for a quick call next week"
                    maxLength={600}
                    className="w-full rounded-lg border border-[#29212b] bg-[#fffaf0] px-3 py-2 text-sm text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                  />
                </div>
              </>
            )}

            {activeToolId === 'classify' && (
              <>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#29212b]" htmlFor="auto-cls-sender">
                      Sender name (optional)
                    </label>
                    <input
                      id="auto-cls-sender"
                      type="text"
                      value={classifySender}
                      onChange={(e) => setClassifySender(e.target.value)}
                      placeholder="e.g. Rohan Mehta"
                      maxLength={200}
                      className="w-full rounded-lg border border-[#29212b] bg-[#fffaf0] px-3 py-2 text-sm text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#29212b]" htmlFor="auto-cls-subj">
                      Subject (optional)
                    </label>
                    <input
                      id="auto-cls-subj"
                      type="text"
                      value={classifySubject}
                      onChange={(e) => setClassifySubject(e.target.value)}
                      placeholder="e.g. Python Automation Internship"
                      maxLength={200}
                      className="w-full rounded-lg border border-[#29212b] bg-[#fffaf0] px-3 py-2 text-sm text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#29212b]" htmlFor="auto-cls-text">
                    Enquiry text *
                  </label>
                  <textarea
                    id="auto-cls-text"
                    rows={6}
                    required
                    value={classifyText}
                    onChange={(e) => setClassifyText(e.target.value)}
                    placeholder="Paste an incoming message or enquiry to classify…"
                    maxLength={4000}
                    className="w-full rounded-lg border border-[#29212b] bg-[#fffaf0] px-3 py-2 text-sm text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                  />
                </div>
              </>
            )}

            {activeToolId === 'summarize' && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#29212b]" htmlFor="auto-sum-len">
                    Summary depth
                  </label>
                  <select
                    id="auto-sum-len"
                    value={summarizeLength}
                    onChange={(e) => setSummarizeLength(e.target.value as 'short' | 'medium' | 'detailed')}
                    className="w-full rounded-lg border border-[#29212b] bg-[#fffaf0] px-3 py-2 text-sm text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                  >
                    <option value="short">Short (quick scan)</option>
                    <option value="medium">Medium (balanced)</option>
                    <option value="detailed">Detailed</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#29212b]" htmlFor="auto-sum-text">
                    Source text * (min 30 characters)
                  </label>
                  <textarea
                    id="auto-sum-text"
                    rows={7}
                    required
                    value={summarizeText}
                    onChange={(e) => setSummarizeText(e.target.value)}
                    placeholder="Paste meeting notes, an article excerpt, or documentation…"
                    maxLength={4000}
                    className="w-full rounded-lg border border-[#29212b] bg-[#fffaf0] px-3 py-2 text-sm text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                  />
                </div>
              </>
            )}

            {activeToolId === 'content' && (
              <>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#29212b]" htmlFor="auto-cnt-plat">
                      Platform
                    </label>
                    <select
                      id="auto-cnt-plat"
                      value={contentPlatform}
                      onChange={(e) =>
                        setContentPlatform(
                          e.target.value as 'LinkedIn' | 'X / Twitter' | 'Instagram' | 'Dev.to',
                        )
                      }
                      className="w-full rounded-lg border border-[#29212b] bg-[#fffaf0] px-3 py-2 text-sm text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                    >
                      <option value="LinkedIn">LinkedIn</option>
                      <option value="X / Twitter">X / Twitter</option>
                      <option value="Instagram">Instagram</option>
                      <option value="Dev.to">Dev.to</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#29212b]" htmlFor="auto-cnt-tone">
                      Tone
                    </label>
                    <select
                      id="auto-cnt-tone"
                      value={contentTone}
                      onChange={(e) =>
                        setContentTone(
                          e.target.value as 'educational' | 'storytelling' | 'concise' | 'engaging',
                        )
                      }
                      className="w-full rounded-lg border border-[#29212b] bg-[#fffaf0] px-3 py-2 text-sm text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                    >
                      <option value="educational">Educational</option>
                      <option value="storytelling">Storytelling</option>
                      <option value="concise">Concise</option>
                      <option value="engaging">Engaging</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#29212b]" htmlFor="auto-cnt-topic">
                    Topic or milestone *
                  </label>
                  <textarea
                    id="auto-cnt-topic"
                    rows={4}
                    required
                    value={contentTopic}
                    onChange={(e) => setContentTopic(e.target.value)}
                    placeholder="e.g. What I learned building an API-driven enquiry triage workflow with Gemini"
                    maxLength={1200}
                    className="w-full rounded-lg border border-[#29212b] bg-[#fffaf0] px-3 py-2 text-sm text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#29212b]" htmlFor="auto-cnt-aud">
                    Target audience (optional)
                  </label>
                  <input
                    id="auto-cnt-aud"
                    type="text"
                    value={contentAudience}
                    onChange={(e) => setContentAudience(e.target.value)}
                    placeholder="e.g. Junior developers & recruiters"
                    maxLength={200}
                    className="w-full rounded-lg border border-[#29212b] bg-[#fffaf0] px-3 py-2 text-sm text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                  />
                </div>
              </>
            )}

            {activeToolId === 'planner' && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#29212b]" htmlFor="auto-pln-goal">
                    Goal *
                  </label>
                  <textarea
                    id="auto-pln-goal"
                    rows={4}
                    required
                    value={plannerGoal}
                    onChange={(e) => setPlannerGoal(e.target.value)}
                    placeholder="e.g. Build and deploy a Python workflow that summarizes weekly GitHub commits"
                    maxLength={1500}
                    className="w-full rounded-lg border border-[#29212b] bg-[#fffaf0] px-3 py-2 text-sm text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#29212b]" htmlFor="auto-pln-time">
                      Timeframe
                    </label>
                    <input
                      id="auto-pln-time"
                      type="text"
                      value={plannerTimeframe}
                      onChange={(e) => setPlannerTimeframe(e.target.value)}
                      placeholder="e.g. 1 week"
                      maxLength={120}
                      className="w-full rounded-lg border border-[#29212b] bg-[#fffaf0] px-3 py-2 text-sm text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#29212b]" htmlFor="auto-pln-ctx">
                      Constraints / stack (optional)
                    </label>
                    <input
                      id="auto-pln-ctx"
                      type="text"
                      value={plannerContext}
                      onChange={(e) => setPlannerContext(e.target.value)}
                      placeholder="e.g. 2 hrs/day, free tier only"
                      maxLength={1500}
                      className="w-full rounded-lg border border-[#29212b] bg-[#fffaf0] px-3 py-2 text-sm text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                    />
                  </div>
                </div>
              </>
            )}

            {/* Explicit Consent Checkbox */}
            <label className="flex items-start gap-2.5 rounded-lg border border-[#29212b]/30 bg-[#fffaf0] p-3 text-xs text-[#433747] cursor-pointer">
              <input
                type="checkbox"
                checked={consentToStorePayload}
                onChange={(e) => setConsentToStorePayload(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#7e2853]"
              />
              <span>
                <strong className="text-[#29212b]">Optional:</strong> Save my input &amp; generated output to my
                private automation history. When unchecked (default), signed-in runs store only timing and status
                metadata.
              </span>
            </label>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="submit"
                disabled={stage === 'running'}
                className="inline-flex items-center gap-2 rounded-lg border-2 border-[#29212b] bg-[#fff19e] px-5 py-2.5 text-sm font-bold text-[#29212b] shadow-[3px_3px_0_#29212b] transition-all hover:-translate-y-0.5 hover:bg-[#f6b7cb] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {stage === 'running' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Running…
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" aria-hidden="true" />
                    Run Automation
                  </>
                )}
              </button>
              {stage === 'running' && (
                <button
                  type="button"
                  onClick={stopAutomation}
                  className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#29212b] bg-[#fecaca] px-3.5 py-2.5 text-sm font-bold text-[#7f1d1d] shadow-[2px_2px_0_#29212b] hover:bg-[#fca5a5]"
                >
                  <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  Stop
                </button>
              )}
              <button
                type="button"
                onClick={handleClear}
                disabled={stage === 'running'}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#29212b] bg-white px-3.5 py-2.5 text-sm font-semibold text-[#29212b] shadow-[2px_2px_0_#29212b] hover:bg-[#fffaf0] disabled:opacity-60"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Clear
              </button>
            </div>
          </form>
        </div>

        {/* Output Card */}
        <div className="flex flex-col rounded-2xl border-2 border-[#29212b] bg-white p-5 shadow-[5px_5px_0_#29212b] sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-[#29212b]/30 pb-3">
            <h2 className="font-editorial text-xl font-bold text-[#29212b]">Execution Output</h2>
            <div className="flex items-center gap-2">
              {lastDurationMs !== null && (
                <span className="inline-flex items-center gap-1 rounded-md border border-[#29212b] bg-[#fffaf0] px-2 py-1 text-xs font-semibold tabular-nums text-[#29212b]">
                  <Clock className="h-3.5 w-3.5 text-[#7e2853]" aria-hidden="true" />
                  {lastDurationMs} ms
                </span>
              )}
              {result && (
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="inline-flex items-center gap-1 rounded-md border border-[#29212b] bg-[#c9ecd8] px-2.5 py-1 text-xs font-bold text-[#29212b] hover:bg-[#fff19e]"
                >
                  {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                  {copied ? 'Copied' : 'Copy Result'}
                </button>
              )}
              {(stage === 'success' || stage === 'error') && (
                <button
                  type="button"
                  onClick={() => void runAutomation()}
                  className="inline-flex items-center gap-1 rounded-md border border-[#29212b] bg-white px-2.5 py-1 text-xs font-bold text-[#29212b] hover:bg-[#dfd1fa]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Retry
                </button>
              )}
            </div>
          </div>

          <div className="flex-1" aria-live="polite">
            {stage === 'idle' && (
              <div className="flex h-full min-h-[260px] flex-col items-center justify-center rounded-xl border border-dashed border-[#29212b]/35 bg-[#fffaf0] p-6 text-center">
                <Workflow className="mb-3 h-10 w-10 text-[#7e2853]/70" aria-hidden="true" />
                <p className="text-sm font-semibold text-[#29212b]">No run executed yet</p>
                <p className="mt-1 max-w-xs text-xs text-[#524656]">
                  Fill in the input on the left and click <strong>Run Automation</strong> to call the live Gemini API.
                </p>
              </div>
            )}

            {stage === 'running' && (
              <div className="flex h-full min-h-[260px] flex-col items-center justify-center rounded-xl border border-[#29212b] bg-[#dfd1fa]/35 p-6 text-center">
                <Loader2 className="mb-3 h-9 w-9 animate-spin text-[#7e2853]" aria-hidden="true" />
                <p className="text-sm font-bold text-[#29212b]">Running real Gemini workflow…</p>
                <p className="mt-1 text-xs text-[#524656]">Validating, calling Gemini Interactions API, and structuring output (30s timeout).</p>
                <button
                  type="button"
                  onClick={stopAutomation}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-[#7f1d1d] bg-white px-3 py-1.5 text-xs font-bold text-[#7f1d1d] hover:bg-[#fee2e2]"
                >
                  <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                  Cancel Request
                </button>
              </div>
            )}

            {stage === 'error' && (
              <div
                role="alert"
                className="rounded-xl border-2 border-[#b91c1c] bg-[#fef2f2] p-5 text-sm text-[#7f1d1d]"
              >
                <div className="mb-2 flex items-center gap-2 font-bold">
                  <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
                  Automation Run Failed
                </div>
                <p className="text-xs leading-relaxed">{errorMsg}</p>
                <button
                  type="button"
                  onClick={() => void runAutomation()}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-[#7f1d1d] bg-white px-3 py-1.5 text-xs font-bold text-[#7f1d1d] hover:bg-[#fee2e2]"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Retry Request
                </button>
              </div>
            )}

            {stage === 'success' && result && (
              <div className="space-y-4 text-sm text-[#29212b]">
                {result.automationType === 'email' && (
                  <>
                    <div className="rounded-lg border border-[#29212b] bg-[#fff19e]/50 p-3">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#524656]">Suggested Subject</p>
                      <p className="mt-0.5 font-bold">{String(result.output.subject ?? '')}</p>
                    </div>
                    <div className="rounded-lg border border-[#29212b] bg-[#fffaf0] p-4">
                      <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#524656]">Draft Reply (Review before sending)</p>
                      <p className="whitespace-pre-wrap leading-relaxed">{String(result.output.reply ?? '')}</p>
                    </div>
                    {Array.isArray(result.output.followUpSuggestions) && result.output.followUpSuggestions.length > 0 && (
                      <div>
                        <p className="mb-1 text-xs font-bold text-[#7e2853]">Follow-up suggestions</p>
                        <ul className="list-disc space-y-1 pl-5 text-xs text-[#433747]">
                          {result.output.followUpSuggestions.map((s, i) => (
                            <li key={i}>{String(s)}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                )}

                {result.automationType === 'classify' && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap gap-2">
                      <span className="rounded-lg border border-[#29212b] bg-[#f6b7cb] px-3 py-1 text-xs font-bold uppercase">
                        Category: {String(result.output.category ?? 'general')}
                      </span>
                      <span className="rounded-lg border border-[#29212b] bg-[#fff19e] px-3 py-1 text-xs font-bold uppercase">
                        Priority: {String(result.output.priority ?? 'medium')}
                      </span>
                      <span className="rounded-lg border border-[#29212b] bg-[#c9ecd8] px-3 py-1 text-xs font-bold tabular-nums">
                        Confidence: {Math.round(Number(result.output.confidence ?? 0) * 100)}%
                      </span>
                    </div>
                    <div className="rounded-lg border border-[#29212b] bg-[#fffaf0] p-3.5">
                      <p className="text-[11px] font-bold uppercase text-[#524656]">Objective Summary</p>
                      <p className="mt-1 leading-relaxed">{String(result.output.summary ?? '')}</p>
                    </div>
                    <div className="rounded-lg border border-[#29212b] bg-[#dfd1fa]/50 p-3.5">
                      <p className="text-[11px] font-bold uppercase text-[#524656]">Suggested Next Action</p>
                      <p className="mt-1 font-medium">{String(result.output.suggestedNextAction ?? '')}</p>
                    </div>
                  </div>
                )}

                {result.automationType === 'summarize' && (
                  <div className="space-y-3">
                    <div className="rounded-lg border border-[#29212b] bg-[#bbdafa]/40 p-3.5">
                      <p className="text-[11px] font-bold uppercase text-[#524656]">
                        TL;DR · ~{String(result.output.wordCountEstimate ?? 0)} source words
                      </p>
                      <p className="mt-1 leading-relaxed">{String(result.output.tldr ?? '')}</p>
                    </div>
                    {Array.isArray(result.output.keyPoints) && result.output.keyPoints.length > 0 && (
                      <div>
                        <p className="mb-1 text-xs font-bold text-[#7e2853]">Key Points</p>
                        <ul className="list-disc space-y-1 pl-5 text-xs text-[#29212b]">
                          {result.output.keyPoints.map((pt, i) => (
                            <li key={i}>{String(pt)}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {Array.isArray(result.output.actionItems) && result.output.actionItems.length > 0 && (
                      <div className="rounded-lg border border-[#29212b] bg-[#c9ecd8]/50 p-3">
                        <p className="mb-1 text-xs font-bold text-[#29212b]">Action Items</p>
                        <ul className="list-disc space-y-1 pl-5 text-xs text-[#29212b]">
                          {result.output.actionItems.map((a, i) => (
                            <li key={i}>{String(a)}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {result.automationType === 'content' && (
                  <div className="space-y-3">
                    <div className="rounded-lg border border-[#29212b] bg-[#dfd1fa]/50 p-3">
                      <p className="text-[11px] font-bold uppercase text-[#524656]">Opening Hook</p>
                      <p className="mt-0.5 font-bold">{String(result.output.hook ?? '')}</p>
                    </div>
                    <div className="rounded-lg border border-[#29212b] bg-[#fffaf0] p-4">
                      <p className="whitespace-pre-wrap leading-relaxed">{String(result.output.post ?? '')}</p>
                    </div>
                    <p className="text-xs italic text-[#524656]">
                      CTA: {String(result.output.callToAction ?? '')}
                    </p>
                    {Array.isArray(result.output.hashtags) && (
                      <div className="flex flex-wrap gap-1.5">
                        {result.output.hashtags.map((tag, i) => (
                          <span
                            key={i}
                            className="rounded-md border border-[#29212b]/40 bg-white px-2 py-0.5 text-xs font-semibold text-[#7e2853]"
                          >
                            {String(tag)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {result.automationType === 'planner' && (
                  <div className="space-y-3">
                    <div className="rounded-lg border border-[#29212b] bg-[#c9ecd8]/60 p-3.5">
                      <h3 className="font-editorial text-lg font-bold">{String(result.output.planTitle ?? '')}</h3>
                      <p className="mt-1 text-xs text-[#433747]">{String(result.output.overview ?? '')}</p>
                    </div>
                    {Array.isArray(result.output.tasks) && (
                      <ol className="space-y-2">
                        {result.output.tasks.map((raw, i) => {
                          const t = raw as Record<string, unknown>;
                          return (
                            <li
                              key={i}
                              className="rounded-lg border border-[#29212b] bg-[#fffaf0] p-3 text-xs"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-bold text-[#29212b]">
                                  {String(t.step ?? i + 1)}. {String(t.title ?? '')}
                                </span>
                                <span className="rounded border border-[#29212b] bg-[#fff19e] px-1.5 py-0.5 text-[10px] font-bold uppercase">
                                  {String(t.priority ?? 'medium')} · {String(t.estimatedEffort ?? '')}
                                </span>
                              </div>
                              <p className="mt-1 text-[#524656]">{String(t.outcome ?? '')}</p>
                            </li>
                          );
                        })}
                      </ol>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-[#29212b]/25 pt-2.5 text-[11px] text-[#524656]">
                  <span>Run ID: <code className="font-mono">{result.runId}</code></span>
                  <span>
                    {result.historySaved
                      ? consentToStorePayload
                        ? 'Saved metadata + payload to history'
                        : 'Saved metadata only (no payload stored)'
                      : user
                        ? 'Result generated — cloud history could not be saved right now.'
                        : 'Sign in to save run history'}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Private User History Drawer/Panel */}
      {historyOpen && (
        <div className="mt-8 rounded-2xl border-2 border-[#29212b] bg-white p-5 shadow-[5px_5px_0_#29212b] sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-editorial text-xl font-bold text-[#29212b]">My Automation History</h2>
              <p className="text-xs text-[#524656]">
                Strictly private to your signed-in account. Payloads appear only for runs where you granted consent.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadHistory()}
              disabled={historyLoading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#29212b] bg-[#fffaf0] px-3 py-1.5 text-xs font-bold text-[#29212b] hover:bg-[#fff19e] disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${historyLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
              Refresh
            </button>
          </div>

          {historyNotice && (
            <div className="rounded-lg border border-[#29212b]/40 bg-[#fffaf0] p-3.5 text-xs text-[#524656]">
              {historyNotice}
            </div>
          )}

          {!historyNotice && historyLoading && (
            <p className="text-xs text-[#524656]">Loading your runs…</p>
          )}

          {!historyNotice && !historyLoading && historyRuns.length === 0 && (
            <p className="text-xs text-[#524656]">No saved runs yet. Execute any tool above while signed in.</p>
          )}

          {!historyNotice && !historyLoading && historyRuns.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b-2 border-[#29212b] text-[#524656]">
                    <th className="py-2 pr-3 font-bold">Run ID</th>
                    <th className="py-2 pr-3 font-bold">Tool</th>
                    <th className="py-2 pr-3 font-bold">Status</th>
                    <th className="py-2 pr-3 font-bold">Duration</th>
                    <th className="py-2 pr-3 font-bold">Payload Saved</th>
                    <th className="py-2 font-bold">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#29212b]/15">
                  {historyRuns.map((run) => (
                    <tr key={run.runId}>
                      <td className="py-2.5 pr-3 font-mono text-[11px]">{run.runId}</td>
                      <td className="py-2.5 pr-3 font-semibold uppercase">{run.automationType}</td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`rounded border border-[#29212b] px-2 py-0.5 font-bold ${
                            run.executionStatus === 'success' ? 'bg-[#c9ecd8]' : 'bg-[#fecaca]'
                          }`}
                        >
                          {run.executionStatus}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 tabular-nums">{run.executionTime} ms</td>
                      <td className="py-2.5 pr-3">{run.consentToStorePayload ? 'Yes (consented)' : 'Metadata only'}</td>
                      <td className="py-2.5 text-[#524656]">
                        {run.createdAt ? new Date(run.createdAt).toLocaleString() : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
