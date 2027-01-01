import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Flag,
  FolderOpen,
  GitBranch,
  Link2,
  Loader2,
  Mail,
  Play,
  Plus,
  Save,
  ShieldAlert,
  Sparkles,
  Trash2,
  Type,
  Zap,
} from 'lucide-react';
import { useFirebase } from '../../contexts/FirebaseContext';
import { authenticatedFetch } from '../../lib/authenticatedFetch';
import type { GeneratedWorkflowBlueprint } from './KLToolWorkspace';

export type WorkflowNodeType =
  | 'manual_trigger'
  | 'text_input'
  | 'ai_processing'
  | 'condition'
  | 'firebase'
  | 'email'
  | 'output';

export interface WorkflowNode {
  id: string;
  type: WorkflowNodeType;
  label: string;
  x: number;
  y: number;
  config: Record<string, string>;
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
}

interface NodeExecutionTrace {
  nodeId: string;
  nodeType: WorkflowNodeType;
  label: string;
  status: 'success' | 'skipped' | 'requires_confirmation' | 'error';
  durationMs: number;
  output: string;
  error?: string;
}

interface SavedWorkflow {
  id: string;
  name: string;
  description: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  updatedAt: string;
}

interface KLWorkflowCanvasProps {
  incomingBlueprint?: GeneratedWorkflowBlueprint | null;
  onBlueprintConsumed?: () => void;
  onOpenAuth?: () => void;
}

const NODE_META: Record<
  WorkflowNodeType,
  { label: string; color: string; shortDesc: string; icon: typeof Zap }
> = {
  manual_trigger: { label: 'Manual Trigger', color: '#fff19e', shortDesc: 'Start workflow', icon: Zap },
  text_input: { label: 'Text Input', color: '#bbdafa', shortDesc: 'Static / user text', icon: Type },
  ai_processing: { label: 'AI Processing', color: '#dfd1fa', shortDesc: 'Gemini prompt step', icon: Sparkles },
  condition: { label: 'Condition', color: '#ffd3b0', shortDesc: 'Safe rule branch', icon: GitBranch },
  firebase: { label: 'Firebase', color: '#c9ecd8', shortDesc: 'Save run log', icon: Database },
  email: { label: 'Email', color: '#f6b7cb', shortDesc: 'Send via Resend', icon: Mail },
  output: { label: 'Output', color: '#e5e7eb', shortDesc: 'Final result', icon: Flag },
};

const NODE_TYPES = Object.keys(NODE_META) as WorkflowNodeType[];
const NODE_WIDTH = 196;
const NODE_HEIGHT = 82;

const DEFAULT_NODES: WorkflowNode[] = [
  { id: 'n_start', type: 'manual_trigger', label: 'Manual Trigger', x: 40, y: 80, config: { payload: '' } },
  {
    id: 'n_ai',
    type: 'ai_processing',
    label: 'Summarize with Gemini',
    x: 290,
    y: 80,
    config: { prompt: 'Summarize the incoming enquiry in 2 bullet points and suggest the best next step.' },
  },
  { id: 'n_out', type: 'output', label: 'Final Output', x: 540, y: 80, config: {} },
];

const DEFAULT_EDGES: WorkflowEdge[] = [
  { id: 'e_1', source: 'n_start', target: 'n_ai' },
  { id: 'e_2', source: 'n_ai', target: 'n_out' },
];

function statusStyle(status?: NodeExecutionTrace['status'] | 'running') {
  switch (status) {
    case 'running':
      return { bg: 'bg-[#fff19e]', text: 'text-[#29212b]', label: 'Running' };
    case 'success':
      return { bg: 'bg-[#c9ecd8]', text: 'text-[#14532d]', label: 'Success' };
    case 'skipped':
      return { bg: 'bg-[#e5e7eb]', text: 'text-[#374151]', label: 'Skipped' };
    case 'requires_confirmation':
      return { bg: 'bg-[#ffd3b0]', text: 'text-[#7c2d12]', label: 'Needs confirm' };
    case 'error':
      return { bg: 'bg-[#fecaca]', text: 'text-[#7f1d1d]', label: 'Error' };
    default:
      return { bg: 'bg-white', text: 'text-[#524656]', label: 'Idle' };
  }
}

export default function KLWorkflowCanvas({
  incomingBlueprint,
  onBlueprintConsumed,
  onOpenAuth,
}: KLWorkflowCanvasProps) {
  const { user, authReady } = useFirebase();
  const canvasRef = useRef<HTMLDivElement | null>(null);

  const [workflowId, setWorkflowId] = useState<string | undefined>(undefined);
  const [workflowName, setWorkflowName] = useState('Enquiry Summary Pipeline');
  const [nodes, setNodes] = useState<WorkflowNode[]>(DEFAULT_NODES);
  const [edges, setEdges] = useState<WorkflowEdge[]>(DEFAULT_EDGES);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>('n_ai');
  const [connectingFromId, setConnectingFromId] = useState<string | null>(null);
  const [initialInput, setInitialInput] = useState(
    'Hi Krishna, I saw your portfolio and want to collaborate on a Gemini automation sprint for our startup next month.',
  );
  const [consentToStore, setConsentToStore] = useState(false);

  const [draggingState, setDraggingState] = useState<{ nodeId: string; offsetX: number; offsetY: number } | null>(null);
  const [validating, setValidating] = useState(false);
  const [running, setRunning] = useState(false);
  const [validationReport, setValidationReport] = useState<{
    valid: boolean;
    errors: string[];
    warnings: string[];
    requiresExternalConfirmation: boolean;
  } | null>(null);
  const [traces, setTraces] = useState<NodeExecutionTrace[]>([]);
  const [finalOutput, setFinalOutput] = useState('');
  const [totalDurationMs, setTotalDurationMs] = useState<number | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Saved workflows
  const [savedWorkflows, setSavedWorkflows] = useState<SavedWorkflow[]>([]);
  const [loadingSaved, setLoadingSaved] = useState(false);
  const [savedLoadError, setSavedLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!incomingBlueprint) return;
    const validTypes = new Set<string>(NODE_TYPES);
    const mappedNodes: WorkflowNode[] = incomingBlueprint.nodes.slice(0, 15).map((n, idx) => {
      const nodeType: WorkflowNodeType = validTypes.has(n.type) ? (n.type as WorkflowNodeType) : 'ai_processing';
      const config: Record<string, string> =
        nodeType === 'ai_processing'
          ? { prompt: n.configPrompt || '' }
          : nodeType === 'text_input'
            ? { text: n.configPrompt || '' }
            : nodeType === 'condition'
              ? { operator: 'contains', value: n.configPrompt || 'internship' }
              : nodeType === 'email'
                ? { to: '', subject: incomingBlueprint.workflowName || 'KL Automate Output' }
                : {};
      return {
        id: n.id || `n_${idx + 1}`,
        type: nodeType,
        label: n.label || NODE_META[nodeType].label,
        x: 36 + (idx % 3) * 240,
        y: 48 + Math.floor(idx / 3) * 140,
        config,
      };
    });
    const nodeIds = new Set(mappedNodes.map((n) => n.id));
    const mappedEdges: WorkflowEdge[] = incomingBlueprint.edges
      .filter((e) => nodeIds.has(e.source) && nodeIds.has(e.target) && e.source !== e.target)
      .slice(0, 25)
      .map((e, idx) => ({ id: `e_ai_${idx}_${Date.now()}`, source: e.source, target: e.target }));

    if (mappedNodes.length > 0) {
      setWorkflowId(undefined);
      setWorkflowName(incomingBlueprint.workflowName || 'AI Generated Workflow');
      setNodes(mappedNodes);
      setEdges(mappedEdges);
      setSelectedNodeId(mappedNodes[0].id);
      setTraces([]);
      setFinalOutput('');
      setStatusMessage({ ok: true, text: 'Loaded AI-generated blueprint into canvas. Review nodes before running.' });
    }
    onBlueprintConsumed?.();
  }, [incomingBlueprint, onBlueprintConsumed]);

  const loadSavedWorkflows = useCallback(async () => {
    if (!authReady) return;
    if (!user) {
      setSavedWorkflows([]);
      setSavedLoadError(null);
      return;
    }
    setLoadingSaved(true);
    setSavedLoadError(null);
    try {
      const resp = await authenticatedFetch(
        '/api/kl-automate/workflows',
        {},
        { user, requireAuth: true },
      );
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        workflows?: SavedWorkflow[];
        error?: string;
        code?: string;
      };
      if (resp.ok && Array.isArray(data.workflows)) {
        setSavedWorkflows(data.workflows);
      } else if (resp.status === 503 || data.code === 'backend-firestore-unavailable') {
        setSavedLoadError('Cloud workflow storage is unavailable in this preview environment.');
      } else {
        setSavedLoadError(data.error || `Could not load saved workflows (HTTP ${resp.status}).`);
      }
    } catch {
      setSavedLoadError('Network error while loading saved workflows.');
    } finally {
      setLoadingSaved(false);
    }
  }, [authReady, user]);

  useEffect(() => {
    void loadSavedWorkflows();
  }, [loadSavedWorkflows]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (confirmOpen) setConfirmOpen(false);
        if (connectingFromId) setConnectingFromId(null);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [confirmOpen, connectingFromId]);

  const traceByNodeId = useMemo(() => {
    const map = new Map<string, NodeExecutionTrace>();
    for (const t of traces) map.set(t.nodeId, t);
    return map;
  }, [traces]);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId],
  );

  const hasExternalNodes = useMemo(
    () => nodes.some((n) => n.type === 'email' || n.type === 'firebase'),
    [nodes],
  );

  function addNodeAt(type: WorkflowNodeType, x?: number, y?: number) {
    if (nodes.length >= 15) {
      setStatusMessage({ ok: false, text: 'Maximum 15 nodes allowed per workflow.' });
      return;
    }
    const id = `n_${type.slice(0, 4)}_${Math.random().toString(36).slice(2, 6)}`;
    const defaultConfig: Record<string, string> =
      type === 'ai_processing'
        ? { prompt: 'Summarize the incoming input clearly.' }
        : type === 'condition'
          ? { operator: 'contains', value: 'internship' }
          : type === 'email'
            ? { to: '', subject: 'KL Automate Notification' }
            : type === 'text_input'
              ? { text: '' }
              : {};
    const newNode: WorkflowNode = {
      id,
      type,
      label: NODE_META[type].label,
      x: Math.max(16, Math.round(x ?? 60 + (nodes.length % 4) * 200)),
      y: Math.max(16, Math.round(y ?? 40 + Math.floor(nodes.length / 4) * 120)),
      config: defaultConfig,
    };
    setNodes((prev) => [...prev, newNode]);
    setSelectedNodeId(id);
    setStatusMessage(null);
  }

  function handleCanvasDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    const rawType = e.dataTransfer.getData('application/kl-node-type') as WorkflowNodeType;
    if (!NODE_META[rawType] || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    addNodeAt(rawType, e.clientX - rect.left - NODE_WIDTH / 2 + canvasRef.current.scrollLeft, e.clientY - rect.top - NODE_HEIGHT / 2 + canvasRef.current.scrollTop);
  }

  function handleNodePointerDown(e: React.PointerEvent<HTMLDivElement>, node: WorkflowNode) {
    if ((e.target as HTMLElement).closest('button')) return;
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    setSelectedNodeId(node.id);
    setDraggingState({
      nodeId: node.id,
      offsetX: e.clientX - rect.left + canvasRef.current.scrollLeft - node.x,
      offsetY: e.clientY - rect.top + canvasRef.current.scrollTop - node.y,
    });
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handleNodePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!draggingState || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const nextX = Math.max(12, Math.min(900, Math.round(e.clientX - rect.left + canvasRef.current.scrollLeft - draggingState.offsetX)));
    const nextY = Math.max(12, Math.min(460, Math.round(e.clientY - rect.top + canvasRef.current.scrollTop - draggingState.offsetY)));
    setNodes((prev) => prev.map((n) => (n.id === draggingState.nodeId ? { ...n, x: nextX, y: nextY } : n)));
  }

  function handleNodePointerUp() {
    setDraggingState(null);
  }

  function handleConnectPort(targetNodeId: string, isOutputPort: boolean) {
    if (isOutputPort) {
      setConnectingFromId((prev) => (prev === targetNodeId ? null : targetNodeId));
      return;
    }
    if (!connectingFromId || connectingFromId === targetNodeId) return;
    const alreadyExists = edges.some((e) => e.source === connectingFromId && e.target === targetNodeId);
    if (!alreadyExists && edges.length < 25) {
      setEdges((prev) => [
        ...prev,
        { id: `e_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, source: connectingFromId, target: targetNodeId },
      ]);
    }
    setConnectingFromId(null);
  }

  function deleteNode(id: string) {
    setNodes((prev) => prev.filter((n) => n.id !== id));
    setEdges((prev) => prev.filter((e) => e.source !== id && e.target !== id));
    if (selectedNodeId === id) setSelectedNodeId(null);
  }

  function updateSelectedNode(patch: Partial<WorkflowNode>) {
    if (!selectedNodeId) return;
    setNodes((prev) => prev.map((n) => (n.id === selectedNodeId ? { ...n, ...patch } : n)));
  }

  function updateSelectedConfig(key: string, value: string) {
    if (!selectedNodeId) return;
    setNodes((prev) =>
      prev.map((n) => (n.id === selectedNodeId ? { ...n, config: { ...n.config, [key]: value } } : n)),
    );
  }

  async function handleValidate() {
    setValidating(true);
    setStatusMessage(null);
    try {
      const resp = await fetch('/api/kl-automate/workflows/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nodes, edges }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        validation?: {
          valid: boolean;
          errors: string[];
          warnings: string[];
          requiresExternalConfirmation: boolean;
        };
      };
      if (data.validation) {
        setValidationReport(data.validation);
      }
    } catch {
      setStatusMessage({ ok: false, text: 'Unable to validate workflow right now.' });
    } finally {
      setValidating(false);
    }
  }

  async function runWorkflowRequest(confirmedExternalActions: boolean) {
    setConfirmOpen(false);
    setRunning(true);
    setStatusMessage(null);
    setTraces([]);
    setFinalOutput('');
    setTotalDurationMs(null);
    const controller = new AbortController();
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 60_000);
    try {
      const resp = await authenticatedFetch(
        '/api/kl-automate/workflows/execute',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            nodes,
            edges,
            initialInput,
            confirmedExternalActions,
            consentToStorePayload: consentToStore,
          }),
        },
        { user },
      );
      const contentType = resp.headers.get('content-type') || '';
      const isJson = contentType.includes('application/json');
      const data = (isJson ? await resp.json().catch(() => ({})) : {}) as {
        ok?: boolean;
        validation?: { valid: boolean; errors: string[]; warnings: string[]; requiresExternalConfirmation: boolean };
        traces?: NodeExecutionTrace[];
        finalOutput?: string;
        totalDurationMs?: number;
        error?: string;
      };
      if (data.validation) setValidationReport(data.validation);
      if (Array.isArray(data.traces)) setTraces(data.traces);
      if (typeof data.finalOutput === 'string') setFinalOutput(data.finalOutput);
      if (typeof data.totalDurationMs === 'number') setTotalDurationMs(data.totalDurationMs);
      if (!resp.ok || data.ok === false) {
        setStatusMessage({
          ok: false,
          text:
            data.error ||
            data.validation?.errors?.[0] ||
            `Workflow execution failed (HTTP ${resp.status}).`,
        });
      } else {
        setStatusMessage({ ok: true, text: `Workflow finished in ${data.totalDurationMs ?? 0} ms.` });
      }
    } catch (err) {
      const isAborted = controller.signal.aborted || (err as { name?: string })?.name === 'AbortError';
      setStatusMessage({
        ok: false,
        text: isAborted && timedOut
          ? 'Workflow execution timed out after 60 seconds. Please retry or simplify the graph.'
          : 'Could not reach the workflow execution API. Please check your connection and retry.',
      });
    } finally {
      window.clearTimeout(timeoutId);
      setRunning(false);
    }
  }

  function handleRunClick() {
    if (hasExternalNodes) {
      setConfirmOpen(true);
      return;
    }
    void runWorkflowRequest(false);
  }

  async function handleSaveWorkflow() {
    if (!user) {
      setStatusMessage({ ok: false, text: 'Sign in first to save workflows to Firestore.' });
      return;
    }
    setSaving(true);
    setStatusMessage(null);
    try {
      const resp = await authenticatedFetch(
        '/api/kl-automate/workflows',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: workflowId,
            name: workflowName,
            description: `${nodes.length} nodes · ${edges.length} connections`,
            nodes,
            edges,
          }),
        },
        { user, requireAuth: true },
      );
      const data = (await resp.json().catch(() => ({}))) as { ok?: boolean; id?: string; error?: string };
      if (!resp.ok || !data.ok) {
        setStatusMessage({ ok: false, text: data.error || 'Could not save workflow.' });
        return;
      }
      setWorkflowId(data.id);
      setStatusMessage({ ok: true, text: `Saved "${workflowName}" to your private cloud workflows.` });
      void loadSavedWorkflows();
    } catch {
      setStatusMessage({ ok: false, text: 'Failed to reach workflow save endpoint.' });
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteSavedWorkflow(id: string) {
    if (!user) return;
    try {
      const resp = await authenticatedFetch(
        `/api/kl-automate/workflows/${id}`,
        { method: 'DELETE' },
        { user, requireAuth: true },
      );
      if (resp.ok) {
        setSavedWorkflows((prev) => prev.filter((w) => w.id !== id));
        if (workflowId === id) setWorkflowId(undefined);
        setStatusMessage({ ok: true, text: 'Deleted saved workflow.' });
      } else {
        const data = (await resp.json().catch(() => ({}))) as { error?: string };
        setStatusMessage({ ok: false, text: data.error || 'Could not delete saved workflow.' });
      }
    } catch {
      setStatusMessage({ ok: false, text: 'Network error while deleting workflow.' });
    }
  }

  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#29212b] bg-white p-4 shadow-[4px_4px_0_#29212b]">
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <input
            type="text"
            aria-label="Workflow name"
            value={workflowName}
            onChange={(e) => setWorkflowName(e.target.value)}
            maxLength={100}
            className="min-h-10 w-full rounded-lg border border-[#29212b] bg-[#fffaf0] px-3 py-1.5 font-editorial text-lg font-semibold text-[#29212b] focus:outline-2 focus:outline-[#7e2853] sm:w-60"
          />
          <span className="rounded border border-[#29212b]/30 bg-[#fffaf0] px-2 py-1 text-[11px] font-bold text-[#524656]">
            {nodes.length}/15 nodes · {edges.length}/25 wires
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleValidate()}
            disabled={validating || running}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#29212b] bg-[#bbdafa] px-3 py-1.5 text-xs font-bold text-[#29212b] shadow-[2px_2px_0_#29212b] hover:bg-[#9ec9f7] disabled:opacity-60"
          >
            {validating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
            Validate
          </button>
          <button
            type="button"
            onClick={() => void handleSaveWorkflow()}
            disabled={saving || running}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#29212b] bg-[#fff19e] px-3 py-1.5 text-xs font-bold text-[#29212b] shadow-[2px_2px_0_#29212b] hover:bg-[#f6b7cb] disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Save
          </button>
          <button
            type="button"
            onClick={handleRunClick}
            disabled={running}
            className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#29212b] bg-[#7e2853] px-4 py-1.5 text-xs font-bold text-white shadow-[2px_2px_0_#29212b] hover:bg-[#621f40] disabled:opacity-60"
          >
            {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
            Run Workflow
          </button>
        </div>
      </div>

      {/* Node Palette */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#29212b] bg-[#fffaf0] p-3">
        <span className="mr-1 text-[11px] font-bold uppercase tracking-wider text-[#7e2853]">
          Drag or click to add:
        </span>
        {NODE_TYPES.map((type) => {
          const meta = NODE_META[type];
          const Icon = meta.icon;
          return (
            <button
              key={type}
              type="button"
              draggable
              onDragStart={(e) => e.dataTransfer.setData('application/kl-node-type', type)}
              onClick={() => addNodeAt(type)}
              style={{ backgroundColor: meta.color }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#29212b] px-2.5 py-1.5 text-xs font-bold text-[#29212b] shadow-[2px_2px_0_#29212b] transition-transform hover:-translate-y-0.5 active:translate-y-0"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {meta.label}
            </button>
          );
        })}
      </div>

      {/* Trigger Input Row */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#29212b] bg-white p-4 lg:grid-cols-12">
        <div className="lg:col-span-9">
          <label htmlFor="kl-wf-input" className="block text-xs font-bold text-[#29212b]">
            Initial workflow input (passed to Manual Trigger)
          </label>
          <input
            id="kl-wf-input"
            type="text"
            value={initialInput}
            onChange={(e) => setInitialInput(e.target.value)}
            placeholder="Type sample payload to execute through the DAG..."
            className="mt-1 w-full rounded-lg border border-[#29212b] bg-[#fffaf0] px-3 py-2 text-sm text-[#29212b]"
          />
        </div>
        <label className="flex items-center gap-2 rounded-lg border border-[#29212b]/20 bg-[#fffaf0] px-3 py-2 text-xs text-[#29212b] lg:col-span-3">
          <input
            type="checkbox"
            checked={consentToStore}
            onChange={(e) => setConsentToStore(e.target.checked)}
            className="h-4 w-4 accent-[#7e2853]"
          />
          <span>Save run output payload (consent)</span>
        </label>
      </div>

      {connectingFromId && (
        <div className="flex items-center justify-between rounded-lg border border-[#7e2853] bg-[#f6b7cb]/45 px-3 py-2 text-xs font-bold text-[#29212b]">
          <span className="inline-flex items-center gap-1.5">
            <Link2 className="h-3.5 w-3.5" />
            Connecting from <strong>{nodeMap.get(connectingFromId)?.label}</strong> — click another node&apos;s left dot (IN) to wire.
          </span>
          <button type="button" onClick={() => setConnectingFromId(null)} className="underline">
            Cancel
          </button>
        </div>
      )}

      {statusMessage && (
        <div
          role="status"
          className={`flex items-start gap-2 rounded-xl border p-3 text-xs font-semibold ${
            statusMessage.ok ? 'border-[#166534] bg-[#dcfce7] text-[#14532d]' : 'border-[#b91c1c] bg-[#fef2f2] text-[#7f1d1d]'
          }`}
        >
          {statusMessage.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {validationReport && (validationReport.errors.length > 0 || validationReport.warnings.length > 0) && (
        <div className="space-y-1.5 rounded-xl border border-[#29212b]/30 bg-[#fffaf0] p-3 text-xs">
          {validationReport.errors.map((err) => (
            <p key={err} className="font-semibold text-[#991b1b]">
              Error: {err}
            </p>
          ))}
          {validationReport.warnings.map((warn) => (
            <p key={warn} className="font-medium text-[#92400e]">
              Notice: {warn}
            </p>
          ))}
        </div>
      )}

      {/* Main Split: Canvas + Inspector */}
      <p className="text-xs font-medium text-[#524656] lg:hidden">
        Tip: Swipe sideways inside the canvas below to pan between nodes, or tap a node to edit it.
      </p>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div
          ref={canvasRef}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleCanvasDrop}
          style={{
            backgroundImage: 'radial-gradient(#7e285328 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
          className="relative h-[460px] overflow-auto rounded-2xl border-2 border-[#29212b] bg-[#fffaf0] shadow-[4px_4px_0_#29212b] lg:col-span-8"
        >
          <div className="relative h-[540px] w-[1080px]">
            {/* SVG Connections */}
            <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
              {edges.map((edge) => {
                const src = nodeMap.get(edge.source);
                const tgt = nodeMap.get(edge.target);
                if (!src || !tgt) return null;
                const x1 = src.x + NODE_WIDTH;
                const y1 = src.y + NODE_HEIGHT / 2;
                const x2 = tgt.x;
                const y2 = tgt.y + NODE_HEIGHT / 2;
                const dx = Math.max(48, Math.abs(x2 - x1) * 0.45);
                const path = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
                return (
                  <g key={edge.id} className="pointer-events-auto cursor-pointer" onClick={() => setEdges((prev) => prev.filter((e) => e.id !== edge.id))}>
                    <title>Click connection to remove</title>
                    <path d={path} fill="none" stroke="transparent" strokeWidth={12} />
                    <path d={path} fill="none" stroke="#29212b" strokeWidth={2.5} strokeDasharray={running ? '6 4' : undefined} />
                  </g>
                );
              })}
            </svg>

            {/* Nodes */}
            {nodes.map((node) => {
              const meta = NODE_META[node.type];
              const Icon = meta.icon;
              const trace = traceByNodeId.get(node.id);
              const badge = statusStyle(running ? 'running' : trace?.status);
              const selected = selectedNodeId === node.id;

              return (
                <div
                  key={node.id}
                  onPointerDown={(e) => handleNodePointerDown(e, node)}
                  onPointerMove={handleNodePointerMove}
                  onPointerUp={handleNodePointerUp}
                  style={{ left: node.x, top: node.y, width: NODE_WIDTH, backgroundColor: meta.color }}
                  className={`absolute select-none rounded-xl border-2 border-[#29212b] p-2.5 shadow-[3px_3px_0_#29212b] transition-shadow ${
                    selected ? 'ring-2 ring-[#7e2853] ring-offset-2' : ''
                  } ${draggingState?.nodeId === node.id ? 'cursor-grabbing' : 'cursor-grab'}`}
                >
                  {/* Input port */}
                  <button
                    type="button"
                    aria-label={`Connect into ${node.label}`}
                    title="Click to complete connection"
                    onClick={() => handleConnectPort(node.id, false)}
                    className={`absolute top-1/2 -left-2.5 h-5 w-5 -translate-y-1/2 rounded-full border-2 border-[#29212b] text-[8px] font-bold ${
                      connectingFromId && connectingFromId !== node.id ? 'bg-[#7e2853] text-white' : 'bg-white text-[#29212b]'
                    }`}
                  >
                    ‹
                  </button>

                  {/* Output port */}
                  <button
                    type="button"
                    aria-label={`Start connection from ${node.label}`}
                    title="Click to start connection"
                    onClick={() => handleConnectPort(node.id, true)}
                    className={`absolute top-1/2 -right-2.5 h-5 w-5 -translate-y-1/2 rounded-full border-2 border-[#29212b] text-[8px] font-bold ${
                      connectingFromId === node.id ? 'bg-[#7e2853] text-white' : 'bg-white text-[#29212b]'
                    }`}
                  >
                    ›
                  </button>

                  <div className="flex items-start justify-between gap-1.5">
                    <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#29212b]">
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {meta.label}
                    </span>
                    <span className={`rounded border border-[#29212b]/40 px-1.5 py-0.5 text-[9px] font-bold ${badge.bg} ${badge.text}`}>
                      {badge.label}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs font-semibold text-[#29212b]">{node.label}</p>
                  <p className="truncate text-[10px] text-[#433747]">
                    {trace ? `${trace.durationMs} ms` : meta.shortDesc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Inspector */}
        <div className="rounded-2xl border-2 border-[#29212b] bg-white p-4 shadow-[4px_4px_0_#29212b] lg:col-span-4">
          <div className="flex items-center justify-between border-b border-[#29212b]/15 pb-2.5">
            <h3 className="font-editorial text-xl font-semibold text-[#29212b]">Node Inspector</h3>
            {selectedNode && (
              <button
                type="button"
                onClick={() => deleteNode(selectedNode.id)}
                className="inline-flex items-center gap-1 rounded border border-[#b91c1c] bg-[#fef2f2] px-2 py-1 text-[11px] font-bold text-[#991b1b] hover:bg-[#fecaca]"
              >
                <Trash2 className="h-3 w-3" />
                Delete
              </button>
            )}
          </div>

          {!selectedNode ? (
            <p className="py-8 text-center text-xs text-[#524656]">Select a node on the canvas to configure it.</p>
          ) : (
            <div className="mt-3 space-y-3">
              <div>
                <label className="block text-[11px] font-bold uppercase text-[#524656]">Label</label>
                <input
                  type="text"
                  value={selectedNode.label}
                  onChange={(e) => updateSelectedNode({ label: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#29212b] bg-[#fffaf0] px-2.5 py-1.5 text-sm text-[#29212b]"
                />
              </div>

              {selectedNode.type === 'text_input' && (
                <div>
                  <label className="block text-[11px] font-bold uppercase text-[#524656]">Static Text</label>
                  <textarea
                    rows={4}
                    value={selectedNode.config.text ?? ''}
                    onChange={(e) => updateSelectedConfig('text', e.target.value)}
                    placeholder="Text passed downstream..."
                    className="mt-1 w-full rounded-lg border border-[#29212b] bg-[#fffaf0] px-2.5 py-1.5 text-xs text-[#29212b]"
                  />
                </div>
              )}

              {selectedNode.type === 'ai_processing' && (
                <div>
                  <label className="block text-[11px] font-bold uppercase text-[#524656]">Gemini Instruction</label>
                  <textarea
                    rows={4}
                    value={selectedNode.config.prompt ?? ''}
                    onChange={(e) => updateSelectedConfig('prompt', e.target.value)}
                    placeholder="Tell Gemini how to transform the incoming text..."
                    className="mt-1 w-full rounded-lg border border-[#29212b] bg-[#fffaf0] px-2.5 py-1.5 text-xs text-[#29212b]"
                  />
                </div>
              )}

              {selectedNode.type === 'condition' && (
                <div className="space-y-2">
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-[#524656]">Operator</label>
                    <select
                      value={selectedNode.config.operator ?? 'contains'}
                      onChange={(e) => updateSelectedConfig('operator', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#29212b] bg-[#fffaf0] px-2.5 py-1.5 text-xs text-[#29212b]"
                    >
                      <option value="contains">contains</option>
                      <option value="not_contains">does not contain</option>
                      <option value="equals">equals</option>
                      <option value="min_length">minimum length</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-[#524656]">Value</label>
                    <input
                      type="text"
                      value={selectedNode.config.value ?? ''}
                      onChange={(e) => updateSelectedConfig('value', e.target.value)}
                      placeholder="e.g. internship"
                      className="mt-1 w-full rounded-lg border border-[#29212b] bg-[#fffaf0] px-2.5 py-1.5 text-xs text-[#29212b]"
                    />
                  </div>
                </div>
              )}

              {selectedNode.type === 'email' && (
                <div className="space-y-2">
                  <div className="rounded-lg border border-[#7e2853]/30 bg-[#f6b7cb]/30 p-2 text-[11px] text-[#5b1838]">
                    Confirmation is always requested before sending via Resend.
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-[#524656]">Recipient Email</label>
                    <input
                      type="email"
                      value={selectedNode.config.to ?? ''}
                      onChange={(e) => updateSelectedConfig('to', e.target.value)}
                      placeholder="you@example.com"
                      className="mt-1 w-full rounded-lg border border-[#29212b] bg-[#fffaf0] px-2.5 py-1.5 text-xs text-[#29212b]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-[#524656]">Subject</label>
                    <input
                      type="text"
                      value={selectedNode.config.subject ?? ''}
                      onChange={(e) => updateSelectedConfig('subject', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#29212b] bg-[#fffaf0] px-2.5 py-1.5 text-xs text-[#29212b]"
                    />
                  </div>
                </div>
              )}

              {selectedNode.type === 'firebase' && (
                <p className="rounded-lg border border-[#166534]/30 bg-[#c9ecd8]/50 p-2.5 text-[11px] text-[#14532d]">
                  Logs execution metadata (and payload only if consent checkbox is checked) into your private <code>automation_runs</code> history after confirmation.
                </p>
              )}

              {traceByNodeId.get(selectedNode.id) && (
                <div className="rounded-lg border border-[#29212b]/25 bg-[#fffaf0] p-2.5">
                  <p className="text-[10px] font-bold uppercase text-[#7e2853]">Last Node Result</p>
                  <p className="mt-1 max-h-36 overflow-y-auto whitespace-pre-wrap text-xs text-[#29212b]">
                    {traceByNodeId.get(selectedNode.id)?.error || traceByNodeId.get(selectedNode.id)?.output}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Execution Trace & Saved Workflows */}
      {(traces.length > 0 || finalOutput) && (
        <div className="rounded-2xl border-2 border-[#29212b] bg-white p-5 shadow-[4px_4px_0_#29212b]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#29212b]/15 pb-3">
            <h3 className="font-editorial text-xl font-semibold text-[#29212b]">Execution Trace</h3>
            {totalDurationMs !== null && (
              <span className="rounded border border-[#29212b]/30 bg-[#fffaf0] px-2 py-0.5 font-mono text-xs font-bold tabular-nums">
                {totalDurationMs} ms total
              </span>
            )}
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-3">
            {traces.map((t) => {
              const badge = statusStyle(t.status);
              return (
                <div key={t.nodeId} className="rounded-xl border border-[#29212b]/25 bg-[#fffaf0] p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#29212b]">{t.label}</span>
                    <span className={`rounded border border-[#29212b]/40 px-1.5 py-0.5 text-[10px] font-bold ${badge.bg} ${badge.text}`}>
                      {badge.label}
                    </span>
                  </div>
                  <p className="mt-1 text-[10px] font-mono text-[#524656]">{t.durationMs} ms</p>
                  <p className="mt-1.5 line-clamp-4 whitespace-pre-wrap text-[#433747]">{t.error || t.output}</p>
                </div>
              );
            })}
          </div>
          {finalOutput && (
            <div className="mt-4 rounded-xl border border-[#29212b] bg-[#c9ecd8]/35 p-3.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#14532d]">Final Output</p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-[#29212b]">{finalOutput}</p>
            </div>
          )}
        </div>
      )}

      {/* Saved Cloud Workflows */}
      <div className="rounded-2xl border-2 border-[#29212b] bg-white p-5 shadow-[4px_4px_0_#29212b]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-editorial text-xl font-semibold text-[#29212b]">
            <FolderOpen className="h-5 w-5 text-[#7e2853]" aria-hidden="true" />
            My Saved Workflows
          </h3>
          {!user && onOpenAuth && (
            <button
              type="button"
              onClick={onOpenAuth}
              className="rounded-lg border border-[#29212b] bg-[#fff19e] px-3 py-1.5 text-xs font-bold text-[#29212b]"
            >
              Sign in to sync workflows
            </button>
          )}
        </div>

        {loadingSaved ? (
          <p className="mt-3 text-xs text-[#524656]">Loading saved workflows…</p>
        ) : savedLoadError ? (
          <div
            role="alert"
            className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#29212b] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]"
          >
            <span>{savedLoadError}</span>
            <button
              type="button"
              onClick={() => void loadSavedWorkflows()}
              className="rounded border border-[#991B1B] bg-white px-2.5 py-1 text-[11px] font-bold text-[#991B1B] hover:bg-[#FEE2E2]"
            >
              Retry
            </button>
          </div>
        ) : savedWorkflows.length === 0 ? (
          <p className="mt-3 text-xs text-[#524656]">
            {user ? 'No saved workflows yet. Click Save above to persist this canvas to Firestore.' : 'Sign in to save and reload your private workflows across devices.'}
          </p>
        ) : (
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {savedWorkflows.map((wf) => (
              <div key={wf.id} className="flex flex-col justify-between rounded-xl border border-[#29212b] bg-[#fffaf0] p-3">
                <div>
                  <p className="font-editorial text-lg font-semibold text-[#29212b]">{wf.name}</p>
                  <p className="text-[11px] text-[#524656]">{wf.description || `${wf.nodes.length} nodes`}</p>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setWorkflowId(wf.id);
                      setWorkflowName(wf.name);
                      setNodes(wf.nodes);
                      setEdges(wf.edges);
                      setTraces([]);
                      setFinalOutput('');
                    }}
                    className="rounded border border-[#29212b] bg-white px-2.5 py-1 text-xs font-bold hover:bg-[#fff19e]"
                  >
                    Load
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteSavedWorkflow(wf.id)}
                    className="rounded border border-[#b91c1c] bg-white px-2.5 py-1 text-xs font-bold text-[#991b1b] hover:bg-[#fef2f2]"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Explicit External Action Confirmation Dialog */}
      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="kl-confirm-external-title"
          className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border-2 border-[#29212b] bg-[#fffaf0] p-6 shadow-[6px_6px_0_#29212b]">
            <div className="flex items-center gap-2 text-[#7e2853]">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              <h4 id="kl-confirm-external-title" className="font-editorial text-xl font-semibold text-[#29212b]">
                Confirm External Actions
              </h4>
            </div>
            <p className="mt-2 text-sm text-[#433747]">
              This workflow includes an <strong>Email</strong> or <strong>Firebase</strong> node. Confirming will allow those nodes to execute real side effects (requires sign-in and configured server credentials).
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="rounded-lg border border-[#29212b] bg-white px-3.5 py-2 text-xs font-bold text-[#29212b]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void runWorkflowRequest(false)}
                className="rounded-lg border border-[#29212b] bg-[#fff19e] px-3.5 py-2 text-xs font-bold text-[#29212b]"
              >
                Dry-run AI only
              </button>
              <button
                type="button"
                onClick={() => void runWorkflowRequest(true)}
                className="rounded-lg border border-[#29212b] bg-[#7e2853] px-3.5 py-2 text-xs font-bold text-white"
              >
                Confirm &amp; Run All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
