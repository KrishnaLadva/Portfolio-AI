import { useState } from 'react';
import { ArrowUpRight, Loader2, Sparkles } from 'lucide-react';
import { MotionConfig, motion } from 'motion/react';
import { AI_LAB_WORKFLOWS } from '../data/portfolioData';
import type { PortfolioProject, ProfileData } from '../types/portfolio';
import { buildPortfolioContextPrompt } from '../utils/portfolioLogic';

interface AICreativeLabProps {
  profile: ProfileData;
  projects: PortfolioProject[];
  onSelectProject: (project: PortfolioProject) => void;
}

const ROLE_OPTIONS = [
  'Aspiring AI Software Engineer',
  'Junior Software / Full-Stack Developer',
  'AI Application Developer (Gemini & Python)',
  'Frontend Developer with Product Instincts',
];

interface DiscoveryBrief {
  summary: string;
  alignmentPoints: string[];
  recommendedProjectIds: string[];
}

export default function AICreativeLab({
  profile,
  projects,
  onSelectProject,
}: AICreativeLabProps) {
  const [selectedRole, setSelectedRole] = useState(ROLE_OPTIONS[0]);
  const [brief, setBrief] = useState<DiscoveryBrief | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleGenerateBrief(role: string) {
    setSelectedRole(role);
    setLoading(true);
    setError('');

    try {
      const contextPrompt = buildPortfolioContextPrompt(profile, projects);
      const response = await fetch('/api/ai/discover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roleFocus: role, contextPrompt }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not generate AI discovery brief.');
      }
      setBrief({
        summary: data.summary ?? '',
        alignmentPoints: Array.isArray(data.alignmentPoints) ? data.alignmentPoints : [],
        recommendedProjectIds: Array.isArray(data.recommendedProjectIds)
          ? data.recommendedProjectIds
          : [],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI discovery service.');
    } finally {
      setLoading(false);
    }
  }

  const recommendedProjects = (brief?.recommendedProjectIds ?? [])
    .map((id) => projects.find((p) => p.id === id))
    .filter((p): p is PortfolioProject => Boolean(p));

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="ai-lab"
        className="paper-grid-bg scroll-mt-24 border-b border-[#29212b] py-16"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="font-handwritten text-2xl font-semibold text-[#7e2853]">
                ai engineering &amp; workflow lab
              </p>
              <h2 className="mt-1 font-editorial text-3xl font-semibold tracking-tight text-[#29212b] sm:text-4xl">
                How I Build With AI &amp; Software
              </h2>
              <p className="mt-3 max-w-2xl text-base text-[#524656]">
                I combine the Gemini API, structured prompt engineering, TypeScript, and React with
                clean UX instincts—always verifying edge cases, schemas, and security boundaries.
              </p>
            </div>
          </div>

          {/* 6 AI Workflow Recipe Cards */}
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {AI_LAB_WORKFLOWS.map((item, idx) => {
              const tapeClass =
                idx % 3 === 0
                  ? 'washi-strip'
                  : idx % 3 === 1
                    ? 'washi-strip-peach'
                    : 'washi-strip-lilac';
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  whileHover={{ y: -4, rotate: 0 }}
                  viewport={{ once: true, amount: 0.08 }}
                  transition={{
                    duration: 0.32,
                    delay: Math.min(idx * 0.04, 0.2),
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className={`paper-card relative flex flex-col justify-between p-6 mt-2 ${
                    idx % 2 === 0 ? '-rotate-[0.4deg]' : 'rotate-[0.4deg]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`${tapeClass} pointer-events-none absolute -top-2.5 left-6 h-5 w-16 -rotate-2 rounded-xs`}
                  />

                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[#7e2853] tabular-nums">
                        {item.number}.
                      </span>
                      <span className="text-xs font-medium text-[#524656]">{item.tools}</span>
                    </div>
                    <h3 className="mt-2 font-editorial text-xl font-semibold text-[#29212b]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#524656]">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-5 rounded-xl border border-[#29212b]/20 bg-[#fffaf0] p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7e2853]">
                      Workflow Prompt Example
                    </p>
                    <p className="mt-1.5 text-xs italic leading-relaxed text-[#29212b]">
                      {item.samplePrompt}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Interactive AI Role-Match Discovery Panel */}
          <div className="paper-card mt-10 bg-[#fffaf0] p-6 sm:p-8">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                  AI-Powered Content Discovery
                </p>
                <h3 className="mt-1 font-editorial text-2xl font-semibold text-[#29212b]">
                  Explore Role Alignment Using My Real Profile
                </h3>
                <p className="mt-1.5 text-sm text-[#524656]">
                  Select a role focus to generate a factual brief connecting my resume skills and
                  projects to your team&apos;s needs.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {ROLE_OPTIONS.map((role) => {
                  const isSelected = selectedRole === role && brief !== null;
                  return (
                    <button
                      key={role}
                      type="button"
                      disabled={loading}
                      onClick={() => void handleGenerateBrief(role)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border border-[#29212b] px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                        isSelected
                          ? 'bg-[#7e2853] text-[#fffaf0] shadow-[2px_2px_0_#29212b]'
                          : 'bg-white text-[#29212b] shadow-[2px_2px_0_#29212b] hover:bg-[#fff19e]'
                      } disabled:opacity-60`}
                    >
                      {loading && selectedRole === role ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{role}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-5 rounded-xl border border-[#29212b] bg-[#fff19e] p-4 text-sm text-[#29212b]"
              >
                {error}
              </div>
            )}

            {brief && !loading && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className="mt-6 grid grid-cols-1 gap-6 border-t border-[#29212b]/15 pt-6 lg:grid-cols-12"
              >
                <div className="lg:col-span-7">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                    Factual Role Fit: {selectedRole}
                  </p>
                  <p className="mt-2 text-base leading-relaxed text-[#29212b]">{brief.summary}</p>
                  <ul className="mt-4 space-y-2 text-sm text-[#524656]">
                    {brief.alignmentPoints.map((pt, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span aria-hidden="true" className="text-[#7e2853] font-bold">
                          ·
                        </span>
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="lg:col-span-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                    Recommended Boards to Inspect
                  </p>
                  <div className="mt-3 space-y-3">
                    {recommendedProjects.map((proj) => (
                      <button
                        key={proj.id}
                        type="button"
                        onClick={() => onSelectProject(proj)}
                        className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#29212b] bg-white p-3 text-left shadow-[2px_3px_0_#29212b] transition-transform hover:-translate-y-0.5 hover:bg-[#fff19e]"
                      >
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold text-[#7e2853]">{proj.category}</p>
                          <p className="mt-0.5 text-sm font-semibold text-[#29212b] truncate">
                            {proj.title}
                          </p>
                        </div>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-[#29212b]" />
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
