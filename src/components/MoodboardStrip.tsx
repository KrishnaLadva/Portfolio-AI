import { useEffect, useState } from 'react';
import { Bookmark, ChevronLeft, ChevronRight, Expand, Shuffle, X } from 'lucide-react';
import { MotionConfig, motion } from 'motion/react';
import { MOODBOARD_PINS, type MoodboardPin } from '../data/portfolioData';
import {
  MOODBOARD_GROUPS,
  filterMoodboardPins,
  getMoodboardGroup,
  shufflePinsDeterministically,
  type MoodboardGroup,
} from '../utils/pinterestBoardLogic';

interface MoodboardStripProps {
  savedPinIds: string[];
  onToggleSavePin: (pinId: string) => void;
  onOpenSavedBoard: () => void;
  externalInspectedPin: MoodboardPin | null;
  onCloseExternalInspect: () => void;
}

export default function MoodboardStrip({
  savedPinIds,
  onToggleSavePin,
  onOpenSavedBoard,
  externalInspectedPin,
  onCloseExternalInspect,
}: MoodboardStripProps) {
  const [activeGroup, setActiveGroup] = useState<MoodboardGroup>('All Pins');
  const [savedOnly, setSavedOnly] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [inspectedPin, setInspectedPin] = useState<MoodboardPin | null>(null);

  const orderedPins = shufflePinsDeterministically(MOODBOARD_PINS, shuffleSeed);
  const visiblePins = filterMoodboardPins(orderedPins, activeGroup, savedPinIds, savedOnly);
  const savedMoodCount = MOODBOARD_PINS.filter((p) => savedPinIds.includes(p.id)).length;

  const activeLightboxPin = inspectedPin ?? externalInspectedPin;

  useEffect(() => {
    if (!activeLightboxPin) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInspectedPin(null);
        onCloseExternalInspect();
      } else if (e.key === 'ArrowRight') {
        const list = visiblePins.length > 0 ? visiblePins : MOODBOARD_PINS;
        const idx = list.findIndex((p) => p.id === activeLightboxPin.id);
        const next = list[(idx + 1) % list.length];
        if (next) {
          setInspectedPin(next);
          onCloseExternalInspect();
        }
      } else if (e.key === 'ArrowLeft') {
        const list = visiblePins.length > 0 ? visiblePins : MOODBOARD_PINS;
        const idx = list.findIndex((p) => p.id === activeLightboxPin.id);
        const prev = list[(idx - 1 + list.length) % list.length];
        if (prev) {
          setInspectedPin(prev);
          onCloseExternalInspect();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeLightboxPin, visiblePins, onCloseExternalInspect]);

  function handleStepLightbox(dir: -1 | 1) {
    if (!activeLightboxPin) return;
    const list = visiblePins.length > 0 ? visiblePins : MOODBOARD_PINS;
    const idx = list.findIndex((p) => p.id === activeLightboxPin.id);
    const next = list[(idx + dir + list.length) % list.length];
    if (next) {
      setInspectedPin(next);
      onCloseExternalInspect();
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="moodboard"
        className="paper-dots-bg scroll-mt-24 border-b border-[#29212b] py-16"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="font-handwritten text-2xl font-semibold text-[#7e2853]">
                the pinterest moodboard behind my work
              </p>
              <h2 className="mt-1 font-editorial text-3xl font-semibold tracking-tight text-[#29212b] sm:text-4xl">
                Visual Diary, Stickers &amp; Creative Aesthetics
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-[#524656] sm:text-base">
                A tactile scrapbook of candid moments, typography prints, chai stories, and workspace
                inspiration. Click any pin to zoom in or save your favorites.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setShuffleSeed((s) => s + 1)}
                className="paper-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <Shuffle className="h-3.5 w-3.5 text-[#7e2853]" aria-hidden="true" />
                <span>Shuffle Layout</span>
              </button>
              <button
                type="button"
                onClick={onOpenSavedBoard}
                className="paper-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="tabular-nums">Saved Board ({savedPinIds.length})</span>
              </button>
            </div>
          </div>

          {/* Interactive Board Group Filter Tabs */}
          <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-b border-[#29212b]/20 pb-4">
            <div
              role="tablist"
              aria-label="Filter visual diary pins"
              className="flex flex-wrap items-center gap-2"
            >
              {MOODBOARD_GROUPS.map((group) => {
                const isActive = activeGroup === group && !savedOnly;
                return (
                  <button
                    key={group}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      setSavedOnly(false);
                      setActiveGroup(group);
                    }}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 sm:text-sm ${
                      isActive
                        ? 'border-[#29212b] bg-[#29212b] text-[#fffaf0] shadow-[2px_2px_0_#7e2853]'
                        : 'border-[#29212b] bg-white text-[#29212b] hover:bg-[#fff19e] shadow-[2px_2px_0_#29212b]'
                    }`}
                  >
                    {group}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSavedOnly((prev) => !prev)}
                aria-pressed={savedOnly}
                className={`inline-flex items-center gap-1.5 rounded-lg border border-[#29212b] px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  savedOnly
                    ? 'bg-[#7e2853] text-[#fffaf0] shadow-[2px_2px_0_#29212b]'
                    : 'bg-white text-[#29212b] hover:bg-[#f6b7cb] shadow-[2px_2px_0_#29212b]'
                }`}
              >
                <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="tabular-nums">Saved Visuals ({savedMoodCount})</span>
              </button>
              <span className="hidden font-handwritten text-xl font-semibold text-[#524656] sm:inline">
                {visiblePins.length} pins
              </span>
            </div>
          </div>

          {/* Playful Interactive Pinterest Polaroid / Washi-Tape Masonry Collage */}
          {visiblePins.length > 0 ? (
            <div className="mt-9 columns-2 gap-5 space-y-5 sm:columns-3 lg:columns-4">
              {visiblePins.map((pin, idx) => {
                const isSaved = savedPinIds.includes(pin.id);
                const tapeVariant =
                  idx % 3 === 0
                    ? 'washi-strip'
                    : idx % 3 === 1
                      ? 'washi-strip-lilac'
                      : 'washi-strip-peach';
                return (
                  <motion.figure
                    key={`${pin.id}-${shuffleSeed}`}
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    whileHover={{ y: -5, rotate: 0 }}
                    viewport={{ once: true, amount: 0.05 }}
                    transition={{
                      duration: 0.32,
                      delay: Math.min(idx * 0.03, 0.22),
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className={`paper-card group relative break-inside-avoid p-2.5 mt-2 ${pin.tiltClass}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`${tapeVariant} pointer-events-none absolute -top-2.5 left-1/2 z-10 h-5 w-16 -translate-x-1/2 -rotate-2 rounded-xs`}
                    />

                    {/* Save Pin Toggle */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleSavePin(pin.id);
                      }}
                      aria-pressed={isSaved}
                      aria-label={isSaved ? `Unsave ${pin.caption}` : `Save ${pin.caption}`}
                      className={`absolute top-4 right-4 z-20 inline-flex items-center gap-1 rounded-lg border border-[#29212b] px-2.5 py-1 text-[11px] font-semibold shadow-[2px_2px_0_#29212b] transition-all duration-150 ${
                        isSaved
                          ? 'bg-[#7e2853] text-[#fffaf0] opacity-100'
                          : 'bg-[#fffaf0] text-[#29212b] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-[#fff19e]'
                      }`}
                    >
                      <Bookmark
                        className={`h-3 w-3 ${isSaved ? 'fill-current' : ''}`}
                        aria-hidden="true"
                      />
                      <span>{isSaved ? 'Saved' : 'Save'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setInspectedPin(pin)}
                      aria-label={`Inspect moodboard pin: ${pin.caption}`}
                      className="block w-full text-left focus:outline-none"
                    >
                      <div
                        className={`relative w-full overflow-hidden rounded-xl border border-[#29212b]/25 bg-[#fffaf0] ${pin.aspectClass}`}
                      >
                        <img
                          src={pin.imageUrl}
                          alt={pin.caption}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04] ${pin.imageClassName ?? ''}`}
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute right-2.5 bottom-2.5 inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#29212b] bg-[#fff19e] text-[#29212b] opacity-0 shadow-[2px_2px_0_#29212b] transition-opacity duration-150 group-hover:opacity-100"
                        >
                          <Expand className="h-3.5 w-3.5" />
                        </span>
                      </div>
                      <figcaption className="mt-2.5 flex items-baseline justify-between gap-2 px-1 pb-0.5">
                        <span className="font-handwritten text-lg font-semibold leading-tight text-[#29212b] group-hover:text-[#7e2853]">
                          {pin.caption}
                        </span>
                        <span className="shrink-0 text-[11px] font-medium text-[#524656]">
                          {pin.tag}
                        </span>
                      </figcaption>
                    </button>
                  </motion.figure>
                );
              })}
            </div>
          ) : (
            <div className="paper-card mt-8 p-10 text-center">
              <h3 className="font-editorial text-xl font-semibold text-[#29212b]">
                No pins match this view yet
              </h3>
              <p className="mt-2 text-sm text-[#524656]">
                Save any moodboard pin or switch back to All Pins to explore the full visual diary.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSavedOnly(false);
                  setActiveGroup('All Pins');
                }}
                className="paper-btn-primary mt-4 inline-flex items-center justify-center px-5 py-2 text-xs font-semibold"
              >
                Show All Pins
              </button>
            </div>
          )}
        </div>

        {/* Pinterest Lightbox Zoom Modal */}
        {activeLightboxPin && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Moodboard pin: ${activeLightboxPin.caption}`}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#29212b]/75 p-4 backdrop-blur-xs"
            onClick={() => {
              setInspectedPin(null);
              onCloseExternalInspect();
            }}
          >
            <div
              className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#29212b] bg-[#fffaf0] shadow-[8px_10px_0_#29212b] md:flex-row"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="paper-dots-bg relative flex flex-1 items-center justify-center bg-[#ded5ff]/45 p-4 sm:p-6">
                <img
                  src={activeLightboxPin.imageUrl}
                  alt={activeLightboxPin.caption}
                  referrerPolicy="no-referrer"
                  className="max-h-[65vh] w-auto rounded-xl border border-[#29212b] bg-white object-contain p-1.5 shadow-[4px_5px_0_#29212b]"
                />
                <button
                  type="button"
                  onClick={() => handleStepLightbox(-1)}
                  aria-label="Previous moodboard pin"
                  className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#29212b] bg-[#fffaf0] text-[#29212b] shadow-[2px_2px_0_#29212b] transition-colors hover:bg-[#fff19e]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleStepLightbox(1)}
                  aria-label="Next moodboard pin"
                  className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#29212b] bg-[#fffaf0] text-[#29212b] shadow-[2px_2px_0_#29212b] transition-colors hover:bg-[#fff19e]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="flex w-full flex-col justify-between border-t border-[#29212b] bg-white p-6 md:w-72 md:border-t-0 md:border-l">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-[#7e2853]">
                      {getMoodboardGroup(activeLightboxPin.tag)} · {activeLightboxPin.tag}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setInspectedPin(null);
                        onCloseExternalInspect();
                      }}
                      aria-label="Close pin zoom"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#29212b]/20 text-[#524656] hover:bg-[#fff19e] hover:text-[#29212b]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <h3 className="mt-3 font-handwritten text-3xl font-semibold leading-tight text-[#29212b]">
                    {activeLightboxPin.caption}
                  </h3>

                  <p className="mt-3 text-sm leading-relaxed text-[#524656]">
                    Part of Krishna&apos;s curated visual diary shaping her social media taste, color
                    harmony, and creative storytelling direction.
                  </p>
                </div>

                <div className="mt-6 space-y-2.5 border-t border-[#29212b]/15 pt-4">
                  <button
                    type="button"
                    onClick={() => onToggleSavePin(activeLightboxPin.id)}
                    className={`inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#29212b] px-4 py-2.5 text-sm font-semibold shadow-[2px_2px_0_#29212b] transition-colors ${
                      savedPinIds.includes(activeLightboxPin.id)
                        ? 'bg-[#7e2853] text-[#fffaf0]'
                        : 'bg-[#29212b] text-[#fffaf0] hover:bg-[#7e2853]'
                    }`}
                  >
                    <Bookmark
                      className={`h-4 w-4 ${
                        savedPinIds.includes(activeLightboxPin.id) ? 'fill-current' : ''
                      }`}
                      aria-hidden="true"
                    />
                    <span>
                      {savedPinIds.includes(activeLightboxPin.id)
                        ? 'Saved to My Board'
                        : 'Save Pin to Board'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setInspectedPin(null);
                      onCloseExternalInspect();
                      onOpenSavedBoard();
                    }}
                    className="paper-btn-secondary inline-flex w-full items-center justify-center px-4 py-2 text-xs font-semibold"
                  >
                    Open My Saved Board ({savedPinIds.length})
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    </MotionConfig>
  );
}
