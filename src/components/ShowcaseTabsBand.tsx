import { useEffect, useState } from 'react';
import { Layers, Pin } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { PortfolioProject, ProfileData } from '../types/portfolio';
import type { MoodboardPin } from '../data/portfolioData';
import MoodboardStrip from './MoodboardStrip';
import CanvaCarouselSection from './CanvaCarouselSection';

interface ShowcaseTabsBandProps {
  profile: ProfileData;
  projects: PortfolioProject[];
  savedPinIds: string[];
  activeHash: string;
  onToggleSavePin: (pinId: string) => void;
  onOpenSavedBoard: () => void;
  externalInspectedPin: MoodboardPin | null;
  onCloseExternalInspect: () => void;
  onSelectProject: (project: PortfolioProject) => void;
}

type ShowcaseTab = 'moodboard' | 'deck';

export default function ShowcaseTabsBand({
  profile,
  projects,
  savedPinIds,
  activeHash,
  onToggleSavePin,
  onOpenSavedBoard,
  externalInspectedPin,
  onCloseExternalInspect,
  onSelectProject,
}: ShowcaseTabsBandProps) {
  const [tab, setTab] = useState<ShowcaseTab>(() =>
    activeHash === '#carousel-deck' ? 'deck' : 'moodboard',
  );

  useEffect(() => {
    if (activeHash === '#carousel-deck') {
      setTab('deck');
    } else if (activeHash === '#moodboard') {
      setTab('moodboard');
    }
  }, [activeHash]);

  useEffect(() => {
    if (externalInspectedPin) {
      setTab('moodboard');
    }
  }, [externalInspectedPin]);

  return (
    <section
      id="showcase-deck"
      className="paper-dots-bg scroll-mt-24 border-b border-[#29212b] bg-[#fffaf0]"
    >
      {/* Scrapbook Folder Tab Header */}
      <div className="border-b border-[#29212b]/20 bg-[#fffaf0]/95">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-4 px-4 pt-10 pb-5 sm:flex-row sm:items-end sm:justify-between sm:px-6 lg:px-8">
          <div>
            <p className="font-handwritten text-2xl font-semibold text-[#7e2853]">
              creative showcase · two views
            </p>
            <h2 className="mt-0.5 font-editorial text-2xl font-semibold tracking-tight text-[#29212b] sm:text-3xl">
              <span className="scrapbook-marker-butter">Visual Diary &amp; Portfolio Deck</span>
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Creative showcase view"
            className="inline-flex w-fit items-center gap-2 rounded-xl border border-[#29212b] bg-white p-1.5 shadow-[3px_3px_0_#29212b]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'moodboard'}
              onClick={() => setTab('moodboard')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-all sm:text-sm ${
                tab === 'moodboard'
                  ? 'border border-[#29212b] bg-[#f6b7cb] text-[#29212b] shadow-[2px_2px_0_#29212b]'
                  : 'text-[#524656] hover:bg-[#fffaf0] hover:text-[#29212b]'
              }`}
            >
              <Pin className="h-3.5 w-3.5 text-[#7e2853]" aria-hidden="true" />
              <span>Visual Moodboard</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={tab === 'deck'}
              onClick={() => setTab('deck')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-all sm:text-sm ${
                tab === 'deck'
                  ? 'border border-[#29212b] bg-[#fff19e] text-[#29212b] shadow-[2px_2px_0_#29212b]'
                  : 'text-[#524656] hover:bg-[#fffaf0] hover:text-[#29212b]'
              }`}
            >
              <Layers className="h-3.5 w-3.5 text-[#7e2853]" aria-hidden="true" />
              <span>6-Slide Portfolio Deck</span>
            </button>
          </div>
        </div>
      </div>

      {/* Preserved anchor markers for direct hash jumps */}
      <div id={tab === 'moodboard' ? 'carousel-deck' : 'moodboard'} className="sr-only" aria-hidden="true" />

      <AnimatePresence mode="wait">
        {tab === 'moodboard' ? (
          <motion.div
            key="moodboard"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="[&>section]:border-b-0 [&>section]:py-10"
          >
            <MoodboardStrip
              savedPinIds={savedPinIds}
              onToggleSavePin={onToggleSavePin}
              onOpenSavedBoard={onOpenSavedBoard}
              externalInspectedPin={externalInspectedPin}
              onCloseExternalInspect={onCloseExternalInspect}
            />
          </motion.div>
        ) : (
          <motion.div
            key="deck"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="[&>section]:border-b-0 [&>section]:py-10"
          >
            <CanvaCarouselSection
              profile={profile}
              projects={projects}
              onSelectProject={onSelectProject}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
