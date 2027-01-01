import { MotionConfig, motion } from 'motion/react';
import { SKILL_CATEGORIES } from '../data/portfolioData';
import type { ProfileData, SkillLevelLabel } from '../types/portfolio';

interface SkillsSectionProps {
  profile: ProfileData;
}

const FOLDER_ACCENTS = [
  { bg: 'bg-[#ded5ff]', tape: 'washi-strip' },
  { bg: 'bg-[#fff19e]', tape: 'washi-strip-peach' },
  { bg: 'bg-[#ffdfcc]', tape: 'washi-strip-lilac' },
  { bg: 'bg-[#f6b7cb]', tape: 'washi-strip' },
  { bg: 'bg-[#cdebd7]', tape: 'washi-strip-peach' },
];

function getLevelBadgeStyle(level: SkillLevelLabel): string {
  switch (level) {
    case 'Practical Experience':
      return 'bg-[#ded5ff] text-[#29212b]';
    case 'Foundational Knowledge':
      return 'bg-[#fff19e] text-[#29212b]';
    case 'Currently Learning':
      return 'bg-[#29212b] text-[#fff19e]';
    case 'Previous Experience':
      return 'bg-[#ffdfcc] text-[#524656]';
  }
}

export default function SkillsSection({ profile }: SkillsSectionProps) {
  return (
    <MotionConfig reducedMotion="user">
      <section
        id="skills"
        className="paper-dots-bg scroll-mt-24 border-b border-[#29212b] py-14"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="font-handwritten text-2xl font-semibold text-[#7e2853]">
                capabilities &amp; learning stack
              </p>
              <h2 className="mt-1 font-editorial text-3xl font-semibold tracking-tight text-[#29212b] sm:text-4xl">
                <span className="scrapbook-marker-mint">Skills</span> Across AI, Development &amp; Creativity
              </h2>
              <p className="mt-3 text-base text-[#524656]">
                A transparent overview distinguishing hands-on project practice, foundational
                knowledge, active learning areas, and previous marketing capabilities.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="paper-card-soft p-1.5 -rotate-2 transition-transform hover:rotate-0">
                <img
                  src="/assets/aistudio/download__12__7ddfefb8.jpg"
                  alt="Single-line illustration of laptop, stylus, and mug"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-14 w-14 rounded-lg border border-[#29212b]/20 object-cover"
                />
              </div>
              <div className="paper-card-soft p-1.5 rotate-2 transition-transform hover:rotate-0">
                <img
                  src="/assets/aistudio/sticker__photography__instagram__style__mood__sticker_store__minimalistic__fashion__story__brand_e3f633b5.jpg"
                  alt="Sticker illustration of hands typing on a laptop"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-14 w-16 rounded-lg border border-[#29212b]/20 object-cover"
                />
              </div>
            </div>
          </div>

          {/* Transparency Legend distinguishing demonstrated skills vs learning interests */}
          <div className="mt-7 flex flex-wrap items-center gap-2.5 rounded-xl border border-[#29212b]/25 bg-[#fffaf0] px-4 py-3 text-xs">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#7e2853]">
              Skill Legend:
            </span>
            {(
              [
                { label: 'Practical Experience', note: 'Built in projects' },
                { label: 'Foundational Knowledge', note: 'Core understanding' },
                { label: 'Currently Learning', note: 'Active study / exploration' },
                { label: 'Previous Experience', note: 'Earlier marketing background' },
              ] as const
            ).map((item) => (
              <span key={item.label} className="inline-flex items-center gap-1.5">
                <span
                  className={`inline-flex items-center rounded-sm border border-[#29212b]/40 px-2 py-0.5 font-mono text-[10px] font-semibold ${getLevelBadgeStyle(item.label)}`}
                >
                  {item.label}
                </span>
                <span className="text-[11px] text-[#524656]">{item.note}</span>
              </span>
            ))}
          </div>

          {/* Paper-Craft Folder Cards */}
          <div className="mt-7 grid grid-cols-1 gap-7 md:grid-cols-2">
            {SKILL_CATEGORIES.map((group, idx) => {
              const accent = FOLDER_ACCENTS[idx % FOLDER_ACCENTS.length];
              const isLearningCard = group.id === 'currently-learning-automation';
              return (
                <motion.div
                  key={group.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  whileHover={{ y: -4 }}
                  viewport={{ once: true, amount: 0.08 }}
                  transition={{
                    duration: 0.32,
                    delay: idx * 0.06,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className={`paper-card relative flex flex-col overflow-hidden ${
                    isLearningCard ? 'md:col-span-2' : ''
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`${accent.tape} pointer-events-none absolute -top-2.5 right-6 z-10 h-5 w-16 rotate-2 rounded-xs`}
                  />
                  {/* Paper folder tab band */}
                  <div className={`${accent.bg} border-b border-[#29212b] px-6 py-4`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-mono text-[11px] font-semibold text-[#7e2853] tabular-nums">
                          0{idx + 1}.
                        </p>
                        <h3 className="mt-0.5 font-editorial text-xl font-semibold text-[#29212b]">
                          {group.title}
                        </h3>
                      </div>
                      {isLearningCard && (
                        <span className="rounded-sm border border-[#29212b] bg-[#29212b] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#fff19e]">
                          Learning Roadmap
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#524656]">{group.subtitle}</p>
                  </div>

                  <div className="flex-1 bg-white p-6">
                    <dl
                      className={
                        isLearningCard
                          ? 'grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2'
                          : 'space-y-4'
                      }
                    >
                      {group.skills.map((skill) => (
                        <div
                          key={skill.name}
                          className={
                            isLearningCard
                              ? 'border-b border-[#29212b]/10 pb-3'
                              : 'border-b border-[#29212b]/10 pb-3 last:border-b-0 last:pb-0'
                          }
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <dt className="text-sm font-semibold text-[#29212b]">{skill.name}</dt>
                            <span
                              className={`inline-flex items-center rounded-sm border border-[#29212b]/40 px-2 py-0.5 font-mono text-[10px] font-semibold ${getLevelBadgeStyle(skill.level)}`}
                            >
                              {skill.level}
                            </span>
                          </div>
                          <dd className="mt-1 text-xs leading-relaxed text-[#524656]">
                            {skill.context}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Live editable skill inventory strip */}
          <div className="paper-card mt-9 flex flex-col gap-4 bg-[#fff19e] p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                Core Technical Stack &amp; Focus Inventory
              </p>
              <p className="mt-1.5 text-sm font-medium leading-relaxed text-[#29212b]">
                {profile.technicalSkills.join(' · ')}
              </p>
            </div>
            <img
              src="/assets/aistudio/download__9__f3b18449.jpg"
              alt="Warm yellow grid texture"
              loading="lazy"
              referrerPolicy="no-referrer"
              className="hidden sm:block h-14 w-20 shrink-0 rounded-xl border border-[#29212b] object-cover rotate-1 shadow-[2px_2px_0_#29212b]"
            />
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
