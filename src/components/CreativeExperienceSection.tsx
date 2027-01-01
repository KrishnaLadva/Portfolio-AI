import { ArrowUpRight, Bookmark, Briefcase, Eye, Sparkles } from 'lucide-react';
import { MotionConfig, motion } from 'motion/react';
import { PREVIOUS_EXPERIENCE } from '../data/portfolioData';
import type { PortfolioProject } from '../types/portfolio';

interface CreativeExperienceSectionProps {
  projects: PortfolioProject[];
  savedPinIds: string[];
  onToggleSavePin: (pinId: string) => void;
  onSelectProject: (project: PortfolioProject) => void;
  onQuickPreview?: (project: PortfolioProject) => void;
}

export default function CreativeExperienceSection({
  projects: allProjects,
  savedPinIds,
  onToggleSavePin,
  onSelectProject,
  onQuickPreview,
}: CreativeExperienceSectionProps) {
  const creativeProjects = allProjects.filter(
    (project) => project.sectionGroup === 'creative-marketing',
  );

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="experience"
        className="paper-grid-bg scroll-mt-24 border-b border-[#29212b] py-14"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          {/* Part 1: Previous Professional Experience */}
          <div className="max-w-3xl">
            <p className="font-handwritten text-2xl font-semibold text-[#7e2853]">
              experience &amp; early career foundation
            </p>
            <h2 className="mt-1 font-editorial text-3xl font-semibold tracking-tight text-[#29212b] sm:text-4xl">
              Previous <span className="scrapbook-marker-butter">Experience</span> &amp; Creative Archive
            </h2>
            <p className="mt-3 text-base text-[#524656]">
              Before shifting my career focus toward software development and AI engineering, I built
              a foundation in digital marketing, social storytelling, and audience-focused design.
            </p>
          </div>

          <div className="mt-8 space-y-6">
            {PREVIOUS_EXPERIENCE.map((exp) => (
              <div
                key={exp.id}
                className="paper-card relative bg-[#fffaf0] p-6 sm:p-8"
              >
                <span
                  aria-hidden="true"
                  className="washi-strip-peach pointer-events-none absolute -top-2.5 left-8 h-5 w-24 -rotate-2 rounded-xs"
                />

                <div className="flex flex-col gap-3 border-b border-[#29212b]/15 pb-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                      <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{exp.contextLabel}</span>
                    </div>
                    <h3 className="mt-1.5 font-editorial text-2xl font-semibold text-[#29212b]">
                      {exp.role}
                    </h3>
                  </div>

                  <span className="inline-flex w-fit items-center rounded-md border border-[#29212b] bg-[#ffdfcc] px-3 py-1 font-mono text-xs font-semibold text-[#29212b]">
                    {exp.periodLabel}
                  </span>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-[#29212b] sm:text-base">
                  {exp.summary}
                </p>

                <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <div className="lg:col-span-7">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                      Key Responsibilities
                    </h4>
                    <ul className="mt-3 space-y-2 text-sm text-[#524656]">
                      {exp.responsibilities.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#7e2853]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-[#29212b] bg-[#ded5ff]/45 p-5 lg:col-span-5">
                    <h4 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#29212b]">
                      <Sparkles className="h-3.5 w-3.5 text-[#7e2853]" aria-hidden="true" />
                      <span>How It Strengthens My Engineering</span>
                    </h4>
                    <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#29212b]">
                      {exp.transferableStrengths.map((strength, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#29212b]" />
                          <span>{strength}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Part 2: Creative & Marketing Experience Showcase */}
          <div className="mt-14 border-t border-[#29212b]/20 pt-10">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="font-handwritten text-xl font-semibold text-[#7e2853]">
                  selected creative studies &amp; social work
                </p>
                <h3 className="mt-0.5 font-editorial text-2xl font-semibold text-[#29212b] sm:text-3xl">
                  Creative &amp; Marketing Experience
                </h3>
              </div>
              <p className="text-xs text-[#524656]">
                Click any board to open the full case study breakdown
              </p>
            </div>

            <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {creativeProjects.map((project, idx) => {
                const isSaved = savedPinIds.includes(project.id);
                return (
                  <motion.article
                    key={project.id}
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    whileHover={{ y: -4 }}
                    viewport={{ once: true, amount: 0.08 }}
                    transition={{ duration: 0.28, delay: Math.min(idx * 0.04, 0.2) }}
                    className="paper-card group relative flex flex-col justify-between bg-[#fffaf0] p-3"
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleSavePin(project.id);
                      }}
                      aria-pressed={isSaved}
                      aria-label={isSaved ? `Unsave ${project.title}` : `Save ${project.title}`}
                      className={`absolute top-5 right-5 z-20 inline-flex items-center gap-1 rounded-lg border border-[#29212b] px-2.5 py-1 text-[11px] font-semibold shadow-[2px_2px_0_#29212b] transition-all duration-150 ${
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
                      onClick={() => onSelectProject(project)}
                      className="flex flex-1 flex-col text-left focus:outline-none"
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-[#29212b]/25 bg-white">
                        <img
                          src={project.imageUrl}
                          alt={project.imageAlt}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                        <span className="absolute bottom-2.5 left-2.5 rounded-md border border-[#29212b] bg-[#fffaf0]/95 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#29212b]">
                          Creative Archive
                        </span>
                      </div>

                      <div className="flex flex-1 flex-col justify-between px-1.5 pt-3.5 pb-1">
                        <div>
                          <p className="text-[11px] font-semibold text-[#7e2853]">
                            {project.category}
                          </p>
                          <h4 className="mt-1 font-editorial text-lg font-semibold leading-snug text-[#29212b] group-hover:text-[#7e2853]">
                            {project.title}
                          </h4>
                          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#524656]">
                            {project.shortDescription}
                          </p>
                        </div>

                        <div className="mt-2.5 text-[11px] font-mono text-[#524656] truncate">
                          {project.toolsUsed.slice(0, 2).join(' · ')}
                        </div>
                      </div>
                    </button>

                      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#29212b]/15 px-1.5 pt-2.5 text-xs">
                        {onQuickPreview ? (
                          <button
                            type="button"
                            onClick={() => onQuickPreview(project)}
                            className="inline-flex items-center gap-1 rounded-md border border-[#29212b] bg-[#fff19e] px-2.5 py-1 text-[11px] font-semibold text-[#29212b] shadow-[2px_2px_0_#29212b] transition-colors hover:bg-[#f6b7cb]"
                          >
                            <Eye className="h-3 w-3" aria-hidden="true" />
                            <span>Quick Preview</span>
                          </button>
                        ) : (
                          <span />
                        )}
                        <button
                          type="button"
                          onClick={() => onSelectProject(project)}
                          className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#29212b] transition-colors hover:text-[#7e2853]"
                        >
                          <span>Full Case</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </motion.article>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
