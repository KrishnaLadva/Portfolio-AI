import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  Grid2x2,
  History,
  Plug,
  Search,
  Sparkles,
  Star,
  Workflow,
} from 'lucide-react';
import {
  KL_AUTOMATE_TOOLS,
  KL_TOOL_CATEGORIES,
  getKLToolById,
  type KLToolCategory,
  type KLToolDefinition,
  type KLToolId,
} from '../../config/klAutomateTools';
import { useFirebase } from '../../contexts/FirebaseContext';
import { authenticatedFetch } from '../../lib/authenticatedFetch';
import KLIntegrationsPanel from './KLIntegrationsPanel';
import KLRunHistoryPanel from './KLRunHistoryPanel';
import KLToolIcon from './KLToolIcon';
import KLToolWorkspace, { type GeneratedWorkflowBlueprint } from './KLToolWorkspace';
import KLWorkflowCanvas from './KLWorkflowCanvas';

type HubTab = 'directory' | 'canvas' | 'history' | 'saved' | 'integrations';

interface KLAutomateHubProps {
  initialToolId?: string;
  onSelectToolHash: (toolId?: string) => void;
  onOpenAutomationLab?: () => void;
  onBackToShowcase: () => void;
  onOpenAuth: () => void;
}

const LOCAL_FAVS_KEY = 'kl_automate_local_favorites_v1';

export default function KLAutomateHub({
  initialToolId,
  onSelectToolHash,
  onOpenAutomationLab,
  onBackToShowcase,
  onOpenAuth,
}: KLAutomateHubProps) {
  const { user, authReady } = useFirebase();
  const reduceMotion = useReducedMotion();

  const [activeTab, setActiveTab] = useState<HubTab>('directory');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<KLToolCategory | 'All'>('All');
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_FAVS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });
  const [defaultConsentToSave, setDefaultConsentToSave] = useState(false);
  const [prefsSyncNote, setPrefsSyncNote] = useState<string | null>(null);
  const [prefsSyncFailed, setPrefsSyncFailed] = useState(false);
  const [incomingBlueprint, setIncomingBlueprint] = useState<GeneratedWorkflowBlueprint | null>(null);
  const [replayState, setReplayState] = useState<{ toolId: KLToolId; values: Record<string, string> } | null>(null);

  const selectedTool: KLToolDefinition | undefined = initialToolId ? getKLToolById(initialToolId) : undefined;

  useEffect(() => {
    if (selectedTool) {
      setActiveTab('directory');
    }
  }, [selectedTool]);

  // Load Firestore-backed preferences when auth is ready and signed in
  const loadPreferences = useCallback(async () => {
    if (!authReady) return;
    if (!user) {
      setPrefsSyncNote(null);
      setPrefsSyncFailed(false);
      return;
    }
    try {
      const resp = await authenticatedFetch(
        '/api/kl-automate/preferences',
        {},
        { user, requireAuth: true },
      );
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        code?: string;
        preferences?: { favoriteToolIds: string[]; defaultConsentToSave: boolean };
      };
      if (resp.ok && data.preferences) {
        setFavoriteIds(data.preferences.favoriteToolIds);
        setDefaultConsentToSave(data.preferences.defaultConsentToSave);
        setPrefsSyncNote('Synced with your account');
        setPrefsSyncFailed(false);
      } else if (resp.status === 503 || data.code === 'backend-firestore-unavailable') {
        setPrefsSyncNote('Using browser preferences (cloud sync unavailable)');
        setPrefsSyncFailed(true);
      } else if (resp.status === 401) {
        setPrefsSyncNote('Using browser preferences (please sign in again to sync)');
        setPrefsSyncFailed(true);
      } else {
        setPrefsSyncNote('Using browser preferences (sync failed)');
        setPrefsSyncFailed(true);
      }
    } catch {
      setPrefsSyncNote('Using browser preferences (cloud unavailable)');
      setPrefsSyncFailed(true);
    }
  }, [authReady, user]);

  useEffect(() => {
    void loadPreferences();
  }, [loadPreferences]);

  async function persistFavorites(nextFavs: string[], nextConsent = defaultConsentToSave) {
    try {
      localStorage.setItem(LOCAL_FAVS_KEY, JSON.stringify(nextFavs));
    } catch {
      // Ignore storage quota issues
    }
    if (!user) {
      setPrefsSyncNote('Stored locally — sign in to sync across devices.');
      return;
    }
    try {
      const resp = await authenticatedFetch(
        '/api/kl-automate/preferences',
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            favoriteToolIds: nextFavs,
            defaultConsentToSave: nextConsent,
            defaultTone: 'professional',
          }),
        },
        { user, requireAuth: true },
      );
      if (resp.ok) {
        setPrefsSyncNote('Synced with your account');
      } else if (resp.status === 401) {
        setPrefsSyncNote('Saved locally (please sign in again to sync)');
      }
    } catch {
      setPrefsSyncNote('Saved locally (cloud sync pending)');
    }
  }

  function handleToggleFavorite(toolId: string) {
    const next = favoriteIds.includes(toolId)
      ? favoriteIds.filter((id) => id !== toolId)
      : [...favoriteIds, toolId];
    setFavoriteIds(next);
    void persistFavorites(next);
  }

  const filteredTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return KL_AUTOMATE_TOOLS.filter((tool) => {
      if (activeTab === 'saved' && !favoriteIds.includes(tool.id)) return false;
      if (activeTab === 'directory' && activeCategory !== 'All' && tool.category !== activeCategory) return false;
      if (!q) return true;
      return (
        tool.name.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.category.toLowerCase().includes(q) ||
        tool.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [activeTab, activeCategory, searchQuery, favoriteIds]);

  function handleLoadBlueprintIntoCanvas(blueprint: GeneratedWorkflowBlueprint) {
    setIncomingBlueprint(blueprint);
    onSelectToolHash(undefined);
    setActiveTab('canvas');
  }

  return (
    <section className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Top Hero Banner */}
      <div
        className="relative overflow-hidden rounded-3xl border-2 border-[#29212b] bg-[#fffaf0] p-6 shadow-[6px_6px_0_#29212b] sm:p-8"
        style={{ backgroundImage: 'radial-gradient(#7e28531e 1px, transparent 1px)', backgroundSize: '18px 18px' }}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onBackToShowcase}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-[#29212b] bg-white px-2.5 py-1 text-xs font-bold text-[#29212b] hover:bg-[#fff19e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7e2853]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Back to Portfolio
              </button>
              {onOpenAutomationLab && (
                <button
                  type="button"
                  onClick={onOpenAutomationLab}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-[#29212b] bg-[#c9ecd8] px-2.5 py-1 text-xs font-bold text-[#29212b] hover:bg-[#fff19e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7e2853]"
                >
                  <Workflow className="h-3.5 w-3.5 text-[#166534]" aria-hidden="true" />
                  Open Automation Lab (5 Quick Pipelines)
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md border border-[#29212b] bg-[#dfd1fa] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#29212b]">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                KL Automate Hub
              </span>
              <span className="rounded-md border border-[#29212b] bg-[#fff19e] px-2.5 py-0.5 text-[11px] font-bold text-[#29212b]">
                12 Live Gemini Tools
              </span>
            </div>
            <h1 className="mt-3 font-editorial text-4xl font-semibold tracking-tight text-[#29212b] sm:text-5xl">
              KL Automate
            </h1>
            <p className="mt-2 text-sm font-medium text-[#433747] sm:text-base">
              Aspiring AI Software Engineer &amp; AI Automation Specialist — explore twelve real server-side Gemini tools, a drag-and-drop workflow builder, and confirmation-gated integrations.
            </p>
          </div>

          <div className="rounded-xl border-2 border-[#29212b] bg-white p-3.5 shadow-[3px_3px_0_#29212b]">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#7e2853]">Hub Summary</p>
            <dl className="mt-2 grid grid-cols-3 gap-4 text-center">
              <div>
                <dt className="text-[10px] font-semibold text-[#524656]">Tools</dt>
                <dd className="font-mono text-lg font-bold tabular-nums text-[#29212b]">{KL_AUTOMATE_TOOLS.length}</dd>
              </div>
              <div>
                <dt className="text-[10px] font-semibold text-[#524656]">Categories</dt>
                <dd className="font-mono text-lg font-bold tabular-nums text-[#29212b]">{KL_TOOL_CATEGORIES.length}</dd>
              </div>
              <div>
                <dt className="text-[10px] font-semibold text-[#524656]">Saved</dt>
                <dd className="font-mono text-lg font-bold tabular-nums text-[#29212b]">{favoriteIds.length}</dd>
              </div>
            </dl>
            {prefsSyncNote && (
              <p className="mt-2 flex items-center justify-center gap-1.5 text-center text-[10px] text-[#524656]">
                <span>{prefsSyncNote}</span>
                {prefsSyncFailed && user && (
                  <button
                    type="button"
                    onClick={() => void loadPreferences()}
                    className="font-bold text-[#7e2853] underline hover:text-[#29212b]"
                  >
                    Retry
                  </button>
                )}
              </p>
            )}
          </div>
        </div>

        {/* Sub-navigation Tabs */}
        <div
          role="tablist"
          aria-label="KL Automate sections"
          className="mt-6 flex flex-wrap items-center gap-2 border-t border-[#29212b]/15 pt-4"
        >
          {(
            [
              { id: 'directory', label: 'Tool Directory', icon: Grid2x2, color: '#fff19e' },
              { id: 'canvas', label: 'Workflow Builder', icon: Workflow, color: '#dfd1fa' },
              { id: 'history', label: 'Run History', icon: History, color: '#bbdafa' },
              { id: 'saved', label: `Favourites (${favoriteIds.length})`, icon: Bookmark, color: '#f6b7cb' },
              { id: 'integrations', label: 'Integrations', icon: Plug, color: '#c9ecd8' },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id && !selectedTool;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  onSelectToolHash(undefined);
                  setActiveTab(tab.id);
                }}
                style={active ? { backgroundColor: tab.color } : undefined}
                className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg border-2 border-[#29212b] px-3.5 py-2 text-xs font-bold text-[#29212b] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7e2853] ${
                  active ? 'shadow-[3px_3px_0_#29212b]' : 'bg-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Active Area */}
      <div className="mt-7">
        {selectedTool ? (
          <KLToolWorkspace
            tool={selectedTool}
            isFavorite={favoriteIds.includes(selectedTool.id)}
            defaultConsentToSave={defaultConsentToSave}
            initialReplayValues={replayState?.toolId === selectedTool.id ? replayState.values : null}
            onReplayConsumed={() => setReplayState(null)}
            onToggleFavorite={() => handleToggleFavorite(selectedTool.id)}
            onBack={() => onSelectToolHash(undefined)}
            onLoadWorkflowIntoCanvas={handleLoadBlueprintIntoCanvas}
          />
        ) : activeTab === 'canvas' ? (
          <KLWorkflowCanvas
            incomingBlueprint={incomingBlueprint}
            onBlueprintConsumed={() => setIncomingBlueprint(null)}
            onOpenAuth={onOpenAuth}
          />
        ) : activeTab === 'history' ? (
          <KLRunHistoryPanel
            onReplayTool={(toolId, values) => {
              setReplayState({ toolId, values });
              onSelectToolHash(toolId);
            }}
            onOpenAuth={onOpenAuth}
          />
        ) : activeTab === 'integrations' ? (
          <KLIntegrationsPanel onOpenAuth={onOpenAuth} />
        ) : (
          <div className="space-y-5">
            {/* Search & Category Filter Row */}
            <div className="flex flex-col gap-3 rounded-2xl border-2 border-[#29212b] bg-white p-4 shadow-[4px_4px_0_#29212b] lg:flex-row lg:items-center lg:justify-between">
              <div className="relative w-full lg:max-w-sm">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#524656]" aria-hidden="true" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tools, tasks, or tags..."
                  aria-label="Search AI tools"
                  className="w-full rounded-lg border border-[#29212b] bg-[#fffaf0] py-2 pr-3 pl-9 text-sm text-[#29212b] placeholder:text-[#7c6e80] focus:outline-2 focus:outline-[#7e2853]"
                />
              </div>

              {activeTab === 'directory' && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['All', ...KL_TOOL_CATEGORIES] as const).map((cat) => {
                    const active = activeCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setActiveCategory(cat)}
                        className={`rounded-md border border-[#29212b] px-2.5 py-1 text-xs font-bold transition-colors ${
                          active ? 'bg-[#7e2853] text-white' : 'bg-[#fffaf0] text-[#29212b] hover:bg-[#fff19e]'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {filteredTools.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-[#29212b]/30 bg-white px-6 py-12 text-center">
                <p className="font-editorial text-xl font-semibold text-[#29212b]">
                  {activeTab === 'saved' ? 'No favourite tools saved yet.' : 'No matching tools found.'}
                </p>
                <p className="mt-1 text-sm text-[#524656]">
                  {activeTab === 'saved'
                    ? 'Star any tool card in the directory to pin it here.'
                    : 'Try clearing your search or switching back to All categories.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredTools.map((tool, index) => {
                  const isFav = favoriteIds.includes(tool.id);
                  return (
                    <motion.article
                      key={tool.id}
                      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, delay: reduceMotion ? 0 : index * 0.025 }}
                      whileHover={reduceMotion ? undefined : { y: -4 }}
                      style={{ backgroundColor: tool.accentColor }}
                      className="group flex flex-col justify-between rounded-2xl border-2 border-[#29212b] p-5 shadow-[4px_4px_0_#29212b] transition-shadow hover:shadow-[6px_6px_0_#29212b]"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <span className="grid h-10 w-10 place-items-center rounded-xl border-2 border-[#29212b] bg-white shadow-[2px_2px_0_#29212b]">
                            <KLToolIcon icon={tool.icon} className="h-5 w-5 text-[#7e2853]" />
                          </span>
                          <button
                            type="button"
                            onClick={() => handleToggleFavorite(tool.id)}
                            aria-label={isFav ? `Remove ${tool.name} from favourites` : `Add ${tool.name} to favourites`}
                            className={`grid h-8 w-8 place-items-center rounded-lg border border-[#29212b] transition-colors ${
                              isFav ? 'bg-[#7e2853] text-white' : 'bg-white text-[#29212b] hover:bg-[#fffaf0]'
                            }`}
                          >
                            <Star className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} aria-hidden="true" />
                          </button>
                        </div>

                        <div className="mt-3">
                          <span className="rounded border border-[#29212b]/40 bg-white/85 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#29212b]">
                            {tool.category}
                          </span>
                          <h2 className="mt-1.5 font-editorial text-2xl font-semibold leading-tight text-[#29212b]">
                            {tool.name}
                          </h2>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#3c3040]">{tool.description}</p>
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-[#29212b]/20 pt-3">
                        <div className="flex flex-wrap gap-1">
                          {tool.tags.slice(0, 2).map((tag) => (
                            <span
                              key={tag}
                              className="rounded bg-white/75 px-1.5 py-0.5 text-[10px] font-semibold text-[#433747]"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectToolHash(tool.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#29212b] bg-white px-3 py-1.5 text-xs font-bold text-[#29212b] shadow-[2px_2px_0_#29212b] transition-colors hover:bg-[#7e2853] hover:text-white"
                        >
                          Open Tool
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
