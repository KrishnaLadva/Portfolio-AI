import { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, Code2, Cpu, Sparkles, Terminal } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { LEARNING_JOURNEY_MILESTONES } from '../data/portfolioData';
import RecentlyLearnedSection from './RecentlyLearnedSection';

interface LearningJourneySectionProps {
  activeHash?: string;
}

export default function LearningJourneySection({ activeHash = '' }: LearningJourneySectionProps) {
  const [viewMode, setViewMode] = useState<'timeline' | 'notes'>(() =>
    activeHash === '#recently-learned' ? 'notes' : 'timeline',
  );
  const [selectedId, setSelectedId] = useState<string>(LEARNING_JOURNEY_MILESTONES[0].id);
  const activeMilestone =
    LEARNING_JOURNEY_MILESTONES.find((item) => item.id === selectedId) ??
    LEARNING_JOURNEY_MILESTONES[0];

  useEffect(() => {
    if (activeHash === '#recently-learned') {
      setViewMode('notes');
    } else if (activeHash === '#learning-journey') {
      setViewMode('timeline');
    }
  }, [activeHash]);

  function getStatusBadgeClass(status: string): string {
    if (status === 'Currently Learning') {
      return 'bg-[#29212b] text-[#fff19e]';
    }
    if (status === 'Hands-on Builds') {
      return 'bg-[#ded5ff] text-[#29212b]';
    }
    return 'bg-[#fff19e] text-[#29212b]';
  }

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="learning-journey"
        className="paper-dots-bg scroll-mt-24 border-b border-[#29212b] py-14"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="font-handwritten text-2xl font-semibold text-[#7e2853]">
                continuous growth roadmap &amp; study notes
              </p>
              <h2 className="mt-1 font-editorial text-3xl font-semibold tracking-tight text-[#29212b] sm:text-4xl">
                <span className="scrapbook-marker-mint">Learning Journey</span> Toward AI Engineering
              </h2>
              <p className="mt-3 text-base text-[#524656]">
                Switch between my 6-step engineering roadmap and fresh sticky-note takeaways from
                recent coding sessions.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Learning section view"
              className="inline-flex w-fit shrink-0 items-center gap-2 rounded-xl border border-[#29212b] bg-white p-1.5 shadow-[3px_3px_0_#29212b]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'timeline'}
                onClick={() => setViewMode('timeline')}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-all sm:text-sm ${
                  viewMode === 'timeline'
                    ? 'border border-[#29212b] bg-[#dfd1fa] text-[#29212b] shadow-[2px_2px_0_#29212b]'
                    : 'text-[#524656] hover:bg-[#fffaf0] hover:text-[#29212b]'
                }`}
              >
                <Code2 className="h-3.5 w-3.5 text-[#7e2853]" aria-hidden="true" />
                <span>6-Step Roadmap</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'notes'}
                onClick={() => setViewMode('notes')}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-all sm:text-sm ${
                  viewMode === 'notes'
                    ? 'border border-[#29212b] bg-[#fff19e] text-[#29212b] shadow-[2px_2px_0_#29212b]'
                    : 'text-[#524656] hover:bg-[#fffaf0] hover:text-[#29212b]'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5 text-[#7e2853]" aria-hidden="true" />
                <span>Recently Learned Notes</span>
              </button>
            </div>
          </div>

          {viewMode === 'timeline' && (
            <div id="recently-learned" className="sr-only" aria-hidden="true" />
          )}

          <AnimatePresence mode="wait">
            {viewMode === 'notes' ? (
              <motion.div
                key="notes"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="mt-6 [&>section]:border-b-0 [&>section]:bg-transparent [&>section]:py-0 [&>section>div]:px-0 [&>section>div]:max-w-none [&>section>div>div:first-child]:hidden"
              >
                <RecentlyLearnedSection />
              </motion.div>
            ) : (
              <motion.div
                key="timeline"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
              >
          {/* Interactive Timeline + Developer Code Spotlight */}
          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Left Interactive Timeline Steps */}
            <div className="relative space-y-3 lg:col-span-5">
              {LEARNING_JOURNEY_MILESTONES.map((milestone) => {
                const isSelected = milestone.id === activeMilestone.id;
                return (
                  <motion.button
                    key={milestone.id}
                    type="button"
                    whileHover={{ x: 4 }}
                    onClick={() => setSelectedId(milestone.id)}
                    aria-pressed={isSelected}
                    className={`w-full rounded-xl border border-[#29212b] p-4 text-left transition-all duration-150 ${
                      isSelected
                        ? 'bg-[#29212b] text-[#fffaf0] shadow-[4px_5px_0_#7e2853]'
                        : 'bg-[#fffaf0] text-[#29212b] shadow-[3px_3px_0_#29212b] hover:bg-[#fff19e]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-bold tabular-nums ${
                            isSelected
                              ? 'border-[#fff19e] bg-[#fff19e] text-[#29212b]'
                              : 'border-[#29212b] bg-[#ded5ff] text-[#29212b]'
                          }`}
                        >
                          {milestone.step}
                        </span>
                        <span className="font-editorial text-lg font-semibold truncate">
                          {milestone.topic}
                        </span>
                      </div>

                      <span
                        className={`shrink-0 rounded-sm border border-[#29212b] px-2 py-0.5 font-mono text-[10px] font-semibold ${getStatusBadgeClass(milestone.status)}`}
                      >
                        {milestone.status}
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </div>

            {/* Right Active Milestone Detail & Code Card */}
            <div className="lg:col-span-7">
              <motion.div
                key={activeMilestone.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="paper-card relative flex h-full flex-col justify-between bg-[#fffaf0] p-6 sm:p-8"
              >
                <span
                  aria-hidden="true"
                  className="washi-strip-lilac pointer-events-none absolute -top-3 right-8 h-6 w-24 rotate-2 rounded-xs"
                />

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#29212b]/15 pb-4">
                    <div className="inline-flex items-center gap-2">
                      <Cpu className="h-4 w-4 text-[#7e2853]" aria-hidden="true" />
                      <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                        Milestone {activeMilestone.step}
                      </span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-md border border-[#29212b] px-2.5 py-1 font-mono text-xs font-semibold ${getStatusBadgeClass(activeMilestone.status)}`}
                    >
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      <span>{activeMilestone.status}</span>
                    </span>
                  </div>

                  <h3 className="mt-4 font-editorial text-2xl font-semibold text-[#29212b] sm:text-3xl">
                    {activeMilestone.topic}
                  </h3>

                  <p className="mt-3 text-base leading-relaxed text-[#524656]">
                    {activeMilestone.summary}
                  </p>

                  {/* Focus Areas */}
                  <div className="mt-6">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                      Current Focus Areas
                    </p>
                    <ul className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      {activeMilestone.focusAreas.map((area) => (
                        <li
                          key={area}
                          className="flex items-start gap-2 rounded-lg border border-[#29212b]/25 bg-white p-3 text-xs font-medium text-[#29212b]"
                        >
                          <CheckCircle2
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7e2853]"
                            aria-hidden="true"
                          />
                          <span>{area}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Developer Terminal Code Snippet */}
                <div className="mt-7 overflow-hidden rounded-xl border border-[#29212b] bg-[#29212b] text-[#fffaf0] shadow-[3px_4px_0_#7e2853]">
                  <div className="flex items-center justify-between border-b border-white/15 bg-[#1f1921] px-4 py-2">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#f6b7cb]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#fff19e]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#ded5ff]" />
                    </div>
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#fff19e]">
                      <Terminal className="h-3 w-3" aria-hidden="true" />
                      <span>learning_notes.sh</span>
                    </span>
                  </div>
                  <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-[#fffaf0]">
                    <code>{activeMilestone.codePreview}</code>
                  </pre>
                </div>
              </motion.div>
            </div>
          </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>
    </MotionConfig>
  );
}
