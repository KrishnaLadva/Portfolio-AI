import { useEffect, useState } from 'react';
import { Github, Sparkles } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { PortfolioProject, ProfileData } from '../types/portfolio';
import GitHubActivitySection from './GitHubActivitySection';
import AICreativeLab from './AICreativeLab';

interface EngineeringProofBandProps {
  profile: ProfileData;
  projects: PortfolioProject[];
  activeHash: string;
  onSelectProject: (project: PortfolioProject) => void;
}

type ProofTab = 'github' | 'ai-lab';

export default function EngineeringProofBand({
  profile,
  projects,
  activeHash,
  onSelectProject,
}: EngineeringProofBandProps) {
  const [tab, setTab] = useState<ProofTab>(() =>
    activeHash === '#ai-lab' ? 'ai-lab' : 'github',
  );

  useEffect(() => {
    if (activeHash === '#ai-lab') {
      setTab('ai-lab');
    } else if (activeHash === '#github-activity') {
      setTab('github');
    }
  }, [activeHash]);

  return (
    <section
      id="engineering-proof"
      className="paper-grid-bg scroll-mt-24 border-b border-[#29212b] bg-[#ded5ff]"
    >
      <div className="border-b border-[#29212b]/20 bg-[#ded5ff]/95">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-4 px-4 pt-10 pb-5 sm:flex-row sm:items-end sm:justify-between sm:px-6 lg:px-8">
          <div>
            <p className="font-handwritten text-2xl font-semibold text-[#7e2853]">
              proof of work · live code &amp; ai
            </p>
            <h2 className="mt-0.5 font-editorial text-2xl font-semibold tracking-tight text-[#29212b] sm:text-3xl">
              <span className="scrapbook-marker-pink">GitHub Activity &amp; AI Lab</span>
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Engineering proof view"
            className="inline-flex w-fit items-center gap-2 rounded-xl border border-[#29212b] bg-white p-1.5 shadow-[3px_3px_0_#29212b]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'github'}
              onClick={() => setTab('github')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-all sm:text-sm ${
                tab === 'github'
                  ? 'border border-[#29212b] bg-[#c9ecd8] text-[#29212b] shadow-[2px_2px_0_#29212b]'
                  : 'text-[#524656] hover:bg-[#fffaf0] hover:text-[#29212b]'
              }`}
            >
              <Github className="h-3.5 w-3.5 text-[#29212b]" aria-hidden="true" />
              <span>Live GitHub Activity</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={tab === 'ai-lab'}
              onClick={() => setTab('ai-lab')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-all sm:text-sm ${
                tab === 'ai-lab'
                  ? 'border border-[#29212b] bg-[#fff19e] text-[#29212b] shadow-[2px_2px_0_#29212b]'
                  : 'text-[#524656] hover:bg-[#fffaf0] hover:text-[#29212b]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-[#7e2853]" aria-hidden="true" />
              <span>AI Role Matcher &amp; Lab</span>
            </button>
          </div>
        </div>
      </div>

      {/* Preserve anchor ID for inactive tab */}
      <div id={tab === 'github' ? 'ai-lab' : 'github-activity'} className="sr-only" aria-hidden="true" />

      <AnimatePresence mode="wait">
        {tab === 'github' ? (
          <motion.div
            key="github"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="[&>section]:border-b-0 [&>section]:py-10"
          >
            <GitHubActivitySection />
          </motion.div>
        ) : (
          <motion.div
            key="ai-lab"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="[&>section]:border-b-0 [&>section]:py-10"
          >
            <AICreativeLab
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
