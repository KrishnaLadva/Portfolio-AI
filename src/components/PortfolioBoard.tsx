import { useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  Eye,
  LayoutGrid,
  List,
  Loader2,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import type { PortfolioProject, ProjectCategory } from '../types/portfolio';
import { PORTFOLIO_CATEGORIES } from '../data/portfolioData';
import { filterAndRankProjects } from '../utils/portfolioLogic';

interface PortfolioBoardProps {
  projects: PortfolioProject[];
  savedPinIds: string[];
  onToggleSavePin: (pinId: string) => void;
  onOpenSavedBoard: () => void;
  onSelectProject: (project: PortfolioProject) => void;
  onQuickPreview: (project: PortfolioProject) => void;
}

const DISCOVERY_PROMPTS = [
  'ClinicQueue & LifeGrid',
  'Gemini AI & Cloud',
  'Full-Stack Web',
  'In Development',
];

function getStatusBadgeClass(statusBadge?: PortfolioProject['statusBadge']): string {
  switch (statusBadge) {
    case 'In Development':
      return 'bg-[#fff19e] text-[#29212b]';
    case 'GitHub Project':
      return 'bg-[#ded5ff] text-[#29212b]';
    case 'Academic Build':
      return 'bg-[#ffdfcc] text-[#29212b]';
    default:
      return 'bg-[#fffaf0] text-[#524656]';
  }
}

export default function PortfolioBoard({
  projects: allProjects,
  savedPinIds,
  onToggleSavePin,
  onOpenSavedBoard,
  onSelectProject,
  onQuickPreview,
}: PortfolioBoardProps) {
  const projects = allProjects.filter((project) => project.sectionGroup === 'development');
  const [activeCategory, setActiveCategory] = useState<ProjectCategory>('All');
  const [savedOnly, setSavedOnly] = useState(false);
  const [viewMode, setViewMode] = useState<'masonry' | 'index'>('masonry');
  const [searchQuery, setSearchQuery] = useState('');
  const [aiRankedIds, setAiRankedIds] = useState<string[] | null>(null);
  const [aiNote, setAiNote] = useState<string>('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string>('');
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [hasFiltered, setHasFiltered] = useState(false);

  const categoryMatches = filterAndRankProjects(projects, activeCategory, searchQuery, aiRankedIds);
  const visibleProjects = savedOnly
    ? categoryMatches.filter((p) => savedPinIds.includes(p.id))
    : categoryMatches;

  const savedProjectCount = projects.filter((p) => savedPinIds.includes(p.id)).length;

  const [lastFailedQuery, setLastFailedQuery] = useState('');

  async function runAISearch(queryText: string) {
    const trimmed = queryText.trim();
    if (!trimmed) {
      setAiRankedIds(null);
      setAiNote('');
      setAiError('');
      setLastFailedQuery('');
      return;
    }

    setAiLoading(true);
    setAiError('');
    setLastFailedQuery('');
    const controller = new AbortController();
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 20_000);
    try {
      const response = await fetch('/api/ai/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ query: trimmed, projects }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        matchedIds?: unknown;
        discoveryNote?: unknown;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error || `AI search returned HTTP ${response.status}.`);
      }
      setAiRankedIds(Array.isArray(data.matchedIds) ? (data.matchedIds as string[]) : []);
      setAiNote(typeof data.discoveryNote === 'string' ? data.discoveryNote : '');
    } catch (err) {
      setLastFailedQuery(trimmed);
      if (timedOut) {
        setAiError('AI search timed out after 20 seconds; showing instant keyword matches.');
      } else if (err instanceof TypeError) {
        setAiError('Network error reaching AI search; showing instant keyword matches.');
      } else {
        setAiError(
          err instanceof Error
            ? err.message
            : 'AI search is currently unavailable; showing instant keyword matches.',
        );
      }
      setAiRankedIds(null);
    } finally {
      window.clearTimeout(timeoutId);
      setAiLoading(false);
    }
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setHasFiltered(true);
    void runAISearch(searchQuery);
  }

  function handleClearSearch() {
    setHasFiltered(true);
    setSearchQuery('');
    setAiRankedIds(null);
    setAiNote('');
    setAiError('');
  }

  function handleQuickPrompt(prompt: string) {
    setHasFiltered(true);
    if (prompt === 'In Development') {
      setSearchQuery('');
      setAiRankedIds(null);
      setAiNote('');
      setAiError('');
      setActiveCategory('In Development');
      setSavedOnly(false);
      return;
    }
    setSearchQuery(prompt);
    setActiveCategory('All');
    setSavedOnly(false);
    void runAISearch(prompt);
  }

  return (
    <section
      id="portfolio"
      className="paper-grid-bg scroll-mt-24 border-b border-[#29212b]"
    >
      <div className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-handwritten text-2xl font-semibold text-[#7e2853]">
              software engineering · ai &amp; full-stack
            </p>
            <h2 className="mt-1 font-editorial text-3xl font-semibold tracking-tight text-[#29212b] sm:text-4xl [text-wrap:balance]">
              Software Engineering, AI &amp; Full-Stack Builds
            </h2>
            <p className="mt-3 max-w-2xl text-base text-[#524656]">
              Practical applications, AI experiments, and cloud-connected projects I am building—with
              ongoing systems clearly labeled In Development.
            </p>
          </div>

          {/* AI-Powered Search & Discovery Bar */}
          <form
            onSubmit={handleSearchSubmit}
            className="w-full max-w-lg"
            role="search"
            aria-label="AI portfolio search"
          >
            <div className="flex items-center gap-2 rounded-xl border border-[#29212b] bg-[#fffaf0] p-1.5 shadow-[3px_4px_0_#29212b] focus-within:bg-white">
              <Search className="ml-2.5 h-4 w-4 shrink-0 text-[#524656]" aria-hidden="true" />
              <label htmlFor="portfolio-search-input" className="sr-only">
                Search development projects
              </label>
              <input
                id="portfolio-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (!e.target.value.trim()) {
                    setAiRankedIds(null);
                    setAiNote('');
                    setAiError('');
                  }
                }}
                placeholder="Search Python, ClinicQueue, LifeGrid, Gemini, React..."
                className="w-full bg-transparent px-2 py-2 text-sm text-[#29212b] placeholder:text-[#524656]/80 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="Clear search query"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#524656] hover:bg-[#fff19e] hover:text-[#29212b]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <button
                type="submit"
                disabled={aiLoading || !searchQuery.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#29212b] bg-[#7e2853] px-3.5 py-2 text-xs font-semibold text-[#fffaf0] shadow-[2px_2px_0_#29212b] transition-colors hover:bg-[#29212b] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {aiLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>AI Discover</span>
              </button>
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-[#524656]">
              <span>Try:</span>
              {DISCOVERY_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => handleQuickPrompt(prompt)}
                  className="font-semibold text-[#29212b] underline decoration-[#7e2853]/50 underline-offset-4 transition-colors hover:text-[#7e2853] hover:decoration-[#7e2853]"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </form>
        </div>

        {/* AI Discovery Note / Error Feedback */}
        {aiNote && (
          <div
            role="status"
            className="mt-5 paper-card-soft px-4 py-3 text-sm text-[#29212b]"
          >
            <span className="font-semibold text-[#7e2853]">AI Discovery:</span> {aiNote}
          </div>
        )}
        {aiError && (
          <div
            role="alert"
            className="mt-5 paper-card-soft flex flex-wrap items-center justify-between gap-2 bg-[#fff19e] px-4 py-3 text-sm text-[#29212b]"
          >
            <span>{aiError}</span>
            {lastFailedQuery && (
              <button
                type="button"
                disabled={aiLoading}
                onClick={() => void runAISearch(lastFailedQuery)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#29212b] bg-white px-2.5 py-1 text-xs font-bold text-[#29212b] hover:bg-[#f6b7cb] disabled:opacity-50"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry AI Search
              </button>
            )}
          </div>
        )}

        {/* Category Filter Tabs + View Switcher + Saved Board Control */}
        <div className="mt-8 flex flex-col gap-3 border-b border-[#29212b]/20 pb-5 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="tablist"
            aria-label="Filter development projects by category"
            className="flex flex-wrap items-center gap-2"
          >
            {PORTFOLIO_CATEGORIES.filter((category) => {
              if (category === 'All') return true;
              if (category === 'In Development') {
                return projects.some(
                  (project) =>
                    project.statusBadge === 'In Development' || project.category === 'In Development',
                );
              }
              return projects.some((project) => project.category === category);
            }).map((category) => {
              const isActive = activeCategory === category && !savedOnly;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setHasFiltered(true);
                    setSavedOnly(false);
                    setActiveCategory(category);
                  }}
                  className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition-all duration-150 sm:text-sm whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border-[#29212b] bg-[#29212b] text-[#fffaf0] shadow-[2px_2px_0_#7e2853]'
                      : 'border-[#29212b] bg-[#fffaf0] text-[#29212b] hover:bg-[#fff19e] shadow-[2px_2px_0_#29212b]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setHasFiltered(true);
                setSavedOnly((prev) => !prev);
              }}
              aria-pressed={savedOnly}
              className={`inline-flex items-center gap-1.5 rounded-lg border border-[#29212b] px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                savedOnly
                  ? 'bg-[#7e2853] text-[#fffaf0] shadow-[2px_2px_0_#29212b]'
                  : 'bg-[#fffaf0] text-[#29212b] hover:bg-[#f6b7cb] shadow-[2px_2px_0_#29212b]'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="tabular-nums">Saved Projects ({savedProjectCount})</span>
            </button>

            <button
              type="button"
              onClick={onOpenSavedBoard}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#29212b] bg-[#fff19e] px-3 py-2 text-xs font-semibold text-[#29212b] shadow-[2px_2px_0_#29212b] transition-colors hover:bg-[#f6b7cb] whitespace-nowrap shrink-0"
            >
              <span className="tabular-nums">Open Board ({savedPinIds.length})</span>
            </button>

            <div
              role="group"
              aria-label="Portfolio layout view"
              className="inline-flex items-center rounded-lg border border-[#29212b] bg-[#fffaf0] p-1 shadow-[2px_2px_0_#29212b]"
            >
              <button
                type="button"
                onClick={() => setViewMode('masonry')}
                aria-pressed={viewMode === 'masonry'}
                aria-label="Masonry grid view"
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  viewMode === 'masonry'
                    ? 'bg-[#29212b] text-[#fffaf0]'
                    : 'text-[#524656] hover:text-[#29212b]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Grid</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('index')}
                aria-pressed={viewMode === 'index'}
                aria-label="Editorial index view"
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  viewMode === 'index'
                    ? 'bg-[#29212b] text-[#fffaf0]'
                    : 'text-[#524656] hover:text-[#29212b]'
                }`}
              >
                <List className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Index</span>
              </button>
            </div>
          </div>
        </div>

        {/* Development Project Pinboard Grid OR Editorial Index */}
        <MotionConfig reducedMotion="user">
          <AnimatePresence mode="wait">
            {visibleProjects.length > 0 ? (
              viewMode === 'masonry' ? (
                <motion.div
                  key={`masonry-${activeCategory}-${savedOnly}-${aiRankedIds ? aiRankedIds.join(',') : searchQuery.trim()}`}
                  data-testid="masonry-grid"
                  initial={{ opacity: 0.98 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.12 } }}
                  className="mt-9 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3"
                >
                  {visibleProjects.map((project, idx) => {
                    const isBroken = brokenImages[project.id];
                    const isSaved = savedPinIds.includes(project.id);
                    const tapeClass =
                      idx % 3 === 0
                        ? 'washi-strip'
                        : idx % 3 === 1
                          ? 'washi-strip-peach'
                          : 'washi-strip-lilac';
                    const cardTilt =
                      idx % 2 === 0
                        ? 'hover:rotate-0 -rotate-[0.45deg]'
                        : 'hover:rotate-0 rotate-[0.45deg]';
                    return (
                      <motion.article
                        key={project.id}
                        initial={{ opacity: 0, y: 18, scale: 0.97 }}
                        animate={hasFiltered ? { opacity: 1, y: 0, scale: 1 } : undefined}
                        whileInView={hasFiltered ? undefined : { opacity: 1, y: 0, scale: 1 }}
                        whileHover={{ y: -5 }}
                        viewport={hasFiltered ? undefined : { once: true, amount: 0.05 }}
                        transition={{
                          duration: 0.34,
                          delay: Math.min(idx * 0.045, 0.24),
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className={`paper-card group relative flex flex-col justify-between p-3 mt-2 ${cardTilt}`}
                      >
                        <span
                          aria-hidden="true"
                          className={`${tapeClass} pointer-events-none absolute -top-2.5 left-1/2 z-10 h-5 w-20 -translate-x-1/2 -rotate-2 rounded-xs`}
                        />

                        {project.statusBadge && (
                          <span
                            className={`absolute top-5 left-5 z-20 inline-flex items-center rounded-md border border-[#29212b] px-2.5 py-1 font-mono text-[11px] font-semibold shadow-[2px_2px_0_#29212b] ${getStatusBadgeClass(project.statusBadge)}`}
                          >
                            {project.statusBadge}
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleSavePin(project.id);
                          }}
                          aria-pressed={isSaved}
                          aria-label={isSaved ? `Unsave ${project.title}` : `Save ${project.title}`}
                          className={`absolute top-5 right-5 z-20 inline-flex items-center gap-1 rounded-lg border border-[#29212b] px-3 py-1.5 text-xs font-semibold shadow-[2px_2px_0_#29212b] transition-all duration-150 ${
                            isSaved
                              ? 'bg-[#7e2853] text-[#fffaf0] opacity-100'
                              : 'bg-[#fffaf0] text-[#29212b] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-[#fff19e]'
                          }`}
                        >
                          <Bookmark
                            className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`}
                            aria-hidden="true"
                          />
                          <span>{isSaved ? 'Saved' : 'Save'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onSelectProject(project)}
                          aria-label={`View project: ${project.title}`}
                          className="flex flex-1 flex-col text-left focus:outline-none"
                        >
                          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-[#29212b]/25 bg-[#fffaf0]">
                            {!isBroken ? (
                              <>
                                <img
                                  src={project.imageUrl}
                                  alt={project.imageAlt}
                                  loading="lazy"
                                  referrerPolicy="no-referrer"
                                  onError={() =>
                                    setBrokenImages((prev) => ({ ...prev, [project.id]: true }))
                                  }
                                  className={`h-full w-full transition-transform duration-300 group-hover:scale-[1.03] ${
                                    project.viewGroups?.length
                                      ? 'bg-white object-contain p-1.5'
                                      : 'object-cover'
                                  }`}
                                />
                                {project.secondaryImageUrl && (
                                  <div className="absolute right-2.5 bottom-2.5 z-10 w-[23%] min-w-[68px] max-w-[92px] overflow-hidden rounded-lg border border-[#29212b] bg-white shadow-[3px_3px_0_#29212b] transition-transform duration-300 group-hover:-translate-y-1">
                                    <img
                                      src={project.secondaryImageUrl}
                                      alt={project.secondaryImageAlt || `${project.title} mobile view`}
                                      loading="lazy"
                                      referrerPolicy="no-referrer"
                                      className="aspect-[3/4] w-full object-cover"
                                    />
                                  </div>
                                )}
                              </>
                            ) : (
                              <div className="flex h-full w-full items-center justify-center p-6 text-center">
                                <p className="font-editorial text-lg font-medium text-[#29212b]">
                                  {project.title}
                                </p>
                              </div>
                            )}

                            <div className="pointer-events-none absolute inset-0 flex items-end justify-between bg-gradient-to-t from-[#29212b]/75 via-[#29212b]/15 to-transparent p-4 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
                              <span className="text-xs font-semibold text-[#fffaf0]">
                                Inspect Architecture &amp; Brief
                              </span>
                              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#29212b] bg-[#fff19e] text-[#29212b]">
                                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-1 flex-col justify-between px-2 pt-4 pb-1.5">
                            <div>
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#524656]">
                                <span className="font-semibold text-[#7e2853]">
                                  {project.category}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{project.nature}</span>
                              </div>

                              <p className="mt-1.5 font-mono text-[11px] font-medium text-[#524656]">
                                {project.proofStatus}
                              </p>

                              <h3 className="mt-1.5 font-editorial text-xl font-semibold leading-snug text-[#29212b] group-hover:text-[#7e2853]">
                                {project.title}
                              </h3>

                              <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#524656]">
                                {project.shortDescription}
                              </p>
                            </div>

                            <p className="mt-3 truncate font-mono text-[11px] text-[#524656]">
                              {project.toolsUsed.slice(0, 3).join(' · ')}
                            </p>
                          </div>
                        </button>

                        {/* Dedicated Card Action Footer (sibling outside clickable card body) */}
                        <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#29212b]/15 px-2 pt-3 pb-1 text-xs">
                          <button
                            type="button"
                            onClick={() => onQuickPreview(project)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#29212b] bg-[#fff19e] px-3 py-1.5 text-xs font-semibold text-[#29212b] shadow-[2px_2px_0_#29212b] transition-colors hover:bg-[#f6b7cb]"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Quick Preview</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onSelectProject(project)}
                            className="inline-flex items-center gap-1 font-semibold text-[#29212b] transition-colors hover:text-[#7e2853]"
                          >
                            <span>Full Case</span>
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </motion.article>
                    );
                  })}
                </motion.div>
              ) : (
                /* Editorial Index List View */
                <motion.div
                  key={`index-${activeCategory}-${savedOnly}`}
                  data-testid="index-list"
                  initial={{ opacity: 0.96 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.12 } }}
                  className="paper-card mt-8 divide-y divide-[#29212b]/15 overflow-hidden"
                >
                  {visibleProjects.map((project) => {
                    const isSaved = savedPinIds.includes(project.id);
                    return (
                      <div
                        key={project.id}
                        className="flex flex-col gap-4 p-5 transition-colors hover:bg-[#fffaf0] sm:flex-row sm:items-center sm:justify-between"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectProject(project)}
                          className="flex flex-1 items-center gap-4 text-left"
                        >
                          <div className="h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-[#29212b]/25 bg-[#fffaf0]">
                            <img
                              src={project.imageUrl}
                              alt={project.imageAlt}
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-[#524656]">
                              <span className="font-semibold text-[#7e2853]">{project.category}</span>
                              {project.statusBadge && (
                                <span
                                  className={`rounded-sm border border-[#29212b] px-1.5 py-0.5 font-mono text-[10px] font-semibold ${getStatusBadgeClass(project.statusBadge)}`}
                                >
                                  {project.statusBadge}
                                </span>
                              )}
                            </div>
                            <h3 className="mt-0.5 truncate font-editorial text-lg font-semibold text-[#29212b] hover:text-[#7e2853]">
                              {project.title}
                            </h3>
                            <p className="mt-0.5 line-clamp-1 text-xs text-[#524656]">
                              {project.shortDescription}
                            </p>
                          </div>
                        </button>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => onQuickPreview(project)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#29212b] bg-[#fff19e] px-3 py-2 text-xs font-semibold text-[#29212b] transition-colors hover:bg-[#f6b7cb]"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Quick Preview</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleSavePin(project.id)}
                            aria-pressed={isSaved}
                            className={`inline-flex items-center gap-1.5 rounded-lg border border-[#29212b] px-3 py-2 text-xs font-semibold transition-colors ${
                              isSaved
                                ? 'bg-[#7e2853] text-[#fffaf0]'
                                : 'bg-[#fffaf0] text-[#29212b] hover:bg-[#fff19e]'
                            }`}
                          >
                            <Bookmark
                              className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`}
                              aria-hidden="true"
                            />
                            <span>{isSaved ? 'Saved' : 'Save'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectProject(project)}
                            className="paper-btn-primary inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold"
                          >
                            <span>View Build</span>
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </motion.div>
              )
            ) : (
              <motion.div
                key="empty-portfolio-state"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="paper-card mt-10 p-10 text-center"
              >
                <h3 className="font-editorial text-xl font-semibold text-[#29212b]">
                  {savedOnly ? 'No development projects saved yet' : 'No matching projects found'}
                </h3>
                <p className="mt-2 text-sm text-[#524656]">
                  {savedOnly
                    ? 'Click Save on any project card to collect it into your Saved Projects board.'
                    : 'Try clearing your search query or switching back to all categories.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory('All');
                    setSavedOnly(false);
                    handleClearSearch();
                  }}
                  className="paper-btn-primary mt-5 inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold"
                >
                  Show All Projects
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </MotionConfig>
      </div>
    </section>
  );
}
