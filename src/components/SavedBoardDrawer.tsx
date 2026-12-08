import { useEffect, useState } from 'react';
import { Bookmark, Check, Copy, Trash2, X } from 'lucide-react';
import type { MoodboardPin } from '../data/portfolioData';
import type { PortfolioProject } from '../types/portfolio';
import { formatSavedBoardExport } from '../utils/pinterestBoardLogic';

interface SavedBoardDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  savedProjects: PortfolioProject[];
  savedMoodPins: MoodboardPin[];
  boardNote: string;
  onUpdateBoardNote: (note: string) => void;
  onToggleSavePin: (pinId: string) => void;
  onClearBoard: () => void;
  onSelectProject: (project: PortfolioProject) => void;
  onInspectMoodPin: (pin: MoodboardPin) => void;
}

export default function SavedBoardDrawer({
  open,
  onOpenChange,
  savedProjects,
  savedMoodPins,
  boardNote,
  onUpdateBoardNote,
  onToggleSavePin,
  onClearBoard,
  onSelectProject,
  onInspectMoodPin,
}: SavedBoardDrawerProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onOpenChange]);

  if (!open) return null;

  const totalCount = savedProjects.length + savedMoodPins.length;

  async function handleCopyBoardBrief() {
    const summary = formatSavedBoardExport(savedProjects, savedMoodPins, boardNote);
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      // Fallback gracefully if clipboard API is unavailable
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="My Saved Pinterest Board"
      className="fixed inset-0 z-50 flex justify-end bg-[#29212b]/50 backdrop-blur-[2px]"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="paper-dots-bg flex h-full w-full max-w-lg flex-col border-l border-[#29212b] bg-[#fffaf0] shadow-[-8px_0_0_#29212b]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#29212b] bg-white px-6 py-5">
          <div>
            <p className="font-handwritten text-xl font-semibold text-[#7e2853]">
              curated collection
            </p>
            <h2 className="font-editorial text-2xl font-semibold tracking-tight text-[#29212b]">
              My Saved Board
            </h2>
            <p className="mt-0.5 text-xs text-[#524656] tabular-nums">
              {totalCount} {totalCount === 1 ? 'pin saved' : 'pins saved'} across builds &amp;
              visuals
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Close saved board drawer"
            className="paper-btn-secondary inline-flex h-10 w-10 items-center justify-center"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {/* Curator Note Pad */}
          <div className="paper-card bg-white p-4">
            <label
              htmlFor="saved-board-note"
              className="block font-handwritten text-lg font-semibold text-[#7e2853]"
            >
              Board Note or Campaign Direction
            </label>
            <textarea
              id="saved-board-note"
              rows={2}
              value={boardNote}
              onChange={(e) => onUpdateBoardNote(e.target.value)}
              placeholder="Jot down mood notes, shortlisted work, or campaign references..."
              className="mt-2 w-full rounded-lg border border-[#29212b]/30 bg-[#fffaf0] px-3 py-2 text-sm text-[#29212b] placeholder:text-[#524656]/70 focus:border-[#7e2853] focus:outline-none"
            />
          </div>

          {totalCount === 0 ? (
            <div className="paper-card bg-white p-10 text-center">
              <Bookmark className="mx-auto h-7 w-7 text-[#7e2853]" aria-hidden="true" />
              <h3 className="mt-3 font-editorial text-xl font-semibold text-[#29212b]">
                Your board is ready for inspiration
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#524656]">
                Click the Save button on any portfolio case study or visual diary pin to collect
                your favorite references right here.
              </p>
            </div>
          ) : (
            <>
              {savedProjects.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                    Saved Portfolio Boards ({savedProjects.length})
                  </h3>
                  <div className="mt-3 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    {savedProjects.map((project) => (
                      <article
                        key={project.id}
                        className="paper-card group relative overflow-hidden p-2.5"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onSelectProject(project);
                            onOpenChange(false);
                          }}
                          className="block w-full text-left"
                        >
                          <div className="aspect-[4/3] w-full overflow-hidden rounded-lg border border-[#29212b]/20 bg-[#fffaf0]">
                            <img
                              src={project.imageUrl}
                              alt={project.imageAlt}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                            />
                          </div>
                          <p className="mt-2 text-[11px] font-semibold text-[#7e2853]">
                            {project.category}
                          </p>
                          <p className="mt-0.5 line-clamp-2 font-editorial text-sm font-semibold text-[#29212b] group-hover:text-[#7e2853]">
                            {project.title}
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleSavePin(project.id)}
                          aria-label={`Remove ${project.title} from saved board`}
                          className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-[#524656] hover:text-[#991B1B]"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          <span>Remove pin</span>
                        </button>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {savedMoodPins.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                    Saved Visual Diary Pins ({savedMoodPins.length})
                  </h3>
                  <div className="mt-3 columns-2 gap-3.5 space-y-3.5">
                    {savedMoodPins.map((pin) => (
                      <article
                        key={pin.id}
                        className="paper-card break-inside-avoid p-2"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onInspectMoodPin(pin);
                            onOpenChange(false);
                          }}
                          className="group block w-full text-left"
                        >
                          <div className={`w-full overflow-hidden rounded-lg border border-[#29212b]/20 bg-[#fffaf0] ${pin.aspectClass}`}>
                            <img
                              src={pin.imageUrl}
                              alt={pin.caption}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                            />
                          </div>
                          <p className="mt-2 font-handwritten text-base font-semibold leading-tight text-[#29212b] group-hover:text-[#7e2853]">
                            {pin.caption}
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleSavePin(pin.id)}
                          aria-label={`Remove ${pin.caption} from saved board`}
                          className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#524656] hover:text-[#991B1B]"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          <span>Remove</span>
                        </button>
                      </article>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#29212b] bg-white px-6 py-4">
          <button
            type="button"
            disabled={totalCount === 0}
            onClick={onClearBoard}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-[#524656] transition-colors hover:bg-[#f6b7cb]/40 hover:text-[#29212b] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear Board</span>
          </button>

          <button
            type="button"
            disabled={totalCount === 0}
            onClick={() => void handleCopyBoardBrief()}
            className="paper-btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Board Brief Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy Board Brief</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
