import { useEffect, useState } from 'react';
import { ArrowUpRight, Check, ExternalLink, Github, Pencil, X } from 'lucide-react';
import type { PortfolioProject, ProfileData } from '../types/portfolio';
import { getSmartRecommendations } from '../utils/portfolioLogic';

interface ProjectDetailModalProps {
  project: PortfolioProject | null;
  allProjects: PortfolioProject[];
  profile: ProfileData;
  onUpdateProfile: (next: ProfileData) => void;
  onClose: () => void;
  onSelectProject: (project: PortfolioProject) => void;
}

export default function ProjectDetailModal({
  project,
  allProjects,
  profile,
  onUpdateProfile,
  onClose,
  onSelectProject,
}: ProjectDetailModalProps) {
  const [editingLinks, setEditingLinks] = useState(false);
  const [demoInput, setDemoInput] = useState(profile.nextAuraLiveDemoUrl);
  const [githubInput, setGithubInput] = useState(profile.nextAuraGithubUrl);
  const [linksSavedNote, setLinksSavedNote] = useState(false);

  useEffect(() => {
    setEditingLinks(false);
    setLinksSavedNote(false);
    setDemoInput(profile.nextAuraLiveDemoUrl);
    setGithubInput(profile.nextAuraGithubUrl);
  }, [project?.id, profile.nextAuraLiveDemoUrl, profile.nextAuraGithubUrl]);

  useEffect(() => {
    if (!project) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [project, onClose]);

  if (!project) return null;

  const isNextAura = project.id === 'nextaura-ecommerce';
  const hasViews = Boolean(project.views && project.views.length > 0);
  const liveDemoUrl = (isNextAura ? profile.nextAuraLiveDemoUrl : project.liveDemoUrl)?.trim() || '';
  const githubUrl = (isNextAura ? profile.nextAuraGithubUrl : project.githubUrl)?.trim() || '';
  const recommendations = getSmartRecommendations(project, allProjects, 3);

  function handleSaveNextAuraLinks(e: React.FormEvent) {
    e.preventDefault();
    onUpdateProfile({
      ...profile,
      nextAuraLiveDemoUrl: demoInput.trim(),
      nextAuraGithubUrl: githubInput.trim(),
    });
    setEditingLinks(false);
    setLinksSavedNote(true);
    window.setTimeout(() => setLinksSavedNote(false), 3000);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#29212b]/65 p-4 backdrop-blur-xs sm:p-6"
      onClick={onClose}
    >
      <div
        className="paper-card relative max-h-[90vh] w-full max-w-4xl overflow-y-auto bg-[#fffaf0]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Sticky Modal Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-[#29212b] bg-[#fff19e]/95 px-6 py-4 backdrop-blur-md">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#7e2853] truncate">
              {project.category} <span aria-hidden="true">·</span> {project.nature}
            </p>
            <h2
              id="project-modal-title"
              className="mt-0.5 font-editorial text-xl font-semibold text-[#29212b] truncate sm:text-2xl"
            >
              {project.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close project details"
            className="paper-btn-secondary inline-flex h-10 w-10 shrink-0 items-center justify-center"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8">
          {/* Proof Status Bar + Live Demo & GitHub Controls */}
          <div className="mb-6 flex flex-col gap-3 rounded-xl border border-[#29212b] bg-white px-4 py-3.5 shadow-[3px_3px_0_#29212b] sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7e2853]">
                  Verification &amp; Scope
                </p>
                {project.statusBadge && (
                  <span className="rounded-sm border border-[#29212b] bg-[#fff19e] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#29212b]">
                    {project.statusBadge}
                  </span>
                )}
              </div>
              <p className="mt-1 font-mono text-xs font-semibold text-[#29212b]">
                {project.proofStatus}
              </p>
            </div>

            {isNextAura ? (
              <div className="flex flex-wrap items-center gap-2.5">
                {liveDemoUrl ? (
                  <a
                    href={liveDemoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="paper-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Live Demo</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditingLinks(true)}
                    className="paper-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Live Demo</span>
                  </button>
                )}

                {githubUrl ? (
                  <a
                    href={githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="paper-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold"
                  >
                    <Github className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>GitHub</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditingLinks(true)}
                    className="paper-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold"
                  >
                    <Github className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>GitHub</span>
                  </button>
                )}

                {(liveDemoUrl || githubUrl) && (
                  <button
                    type="button"
                    onClick={() => setEditingLinks((prev) => !prev)}
                    aria-label="Edit Live Demo and GitHub URLs"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#29212b] bg-white text-[#524656] hover:bg-[#fff19e] hover:text-[#29212b]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                )}

                {linksSavedNote && (
                  <span role="status" className="inline-flex items-center gap-1 text-xs font-medium text-[#15803D]">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Saved</span>
                  </span>
                )}
              </div>
            ) : (liveDemoUrl || githubUrl) ? (
              <div className="flex flex-wrap items-center gap-2.5">
                {liveDemoUrl && (
                  <a
                    href={liveDemoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="paper-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Live Demo</span>
                  </a>
                )}
                {githubUrl && (
                  <a
                    href={githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="paper-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold"
                  >
                    <Github className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>View on GitHub</span>
                  </a>
                )}
              </div>
            ) : null}
          </div>

          {/* Inline NextAura URL Editor (saves real URLs without fabricating links) */}
          {isNextAura && editingLinks && (
            <form
              onSubmit={handleSaveNextAuraLinks}
              className="mb-6 rounded-xl border border-[#29212b] bg-[#ded5ff]/45 p-4 shadow-[3px_3px_0_#29212b]"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#29212b]">
                  Add Your Real NextAura Live Demo &amp; GitHub Links
                </p>
                <button
                  type="button"
                  onClick={() => setEditingLinks(false)}
                  className="text-xs font-medium text-[#524656] hover:text-[#29212b]"
                >
                  Cancel
                </button>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="modal-nextaura-demo" className="block text-[11px] font-semibold text-[#29212b]">
                    Live Demo URL
                  </label>
                  <input
                    id="modal-nextaura-demo"
                    type="url"
                    value={demoInput}
                    onChange={(e) => setDemoInput(e.target.value)}
                    placeholder="https://nextaura-demo.vercel.app"
                    className="mt-1 w-full rounded-lg border border-[#29212b] bg-white px-3 py-2 text-xs text-[#29212b]"
                  />
                </div>
                <div>
                  <label htmlFor="modal-nextaura-github" className="block text-[11px] font-semibold text-[#29212b]">
                    GitHub Repository URL
                  </label>
                  <input
                    id="modal-nextaura-github"
                    type="url"
                    value={githubInput}
                    onChange={(e) => setGithubInput(e.target.value)}
                    placeholder="https://github.com/username/nextaura"
                    className="mt-1 w-full rounded-lg border border-[#29212b] bg-white px-3 py-2 text-xs text-[#29212b]"
                  />
                </div>
              </div>
              <div className="mt-3 flex justify-end">
                <button
                  type="submit"
                  className="paper-btn-primary px-4 py-1.5 text-xs font-semibold"
                >
                  Save Project Links
                </button>
              </div>
            </form>
          )}

          {/* Hero Media for boards without a dedicated Views gallery */}
          {!hasViews && (
            project.secondaryImageUrl ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                <div className="paper-card overflow-hidden bg-white sm:col-span-8">
                  <div className="border-b border-[#29212b]/15 bg-[#fff19e]/50 px-3 py-1.5 text-[11px] font-semibold text-[#29212b]">
                    Desktop Storefront Screen
                  </div>
                  <img
                    src={project.imageUrl}
                    alt={project.imageAlt}
                    referrerPolicy="no-referrer"
                    className="aspect-[16/10] w-full object-cover"
                  />
                </div>
                <div className="paper-card overflow-hidden bg-white sm:col-span-4">
                  <div className="border-b border-[#29212b]/15 bg-[#f6b7cb]/50 px-3 py-1.5 text-[11px] font-semibold text-[#29212b]">
                    Mobile Checkout Screen
                  </div>
                  <img
                    src={project.secondaryImageUrl}
                    alt={project.secondaryImageAlt || `${project.title} mobile screen`}
                    referrerPolicy="no-referrer"
                    className="aspect-[3/4] h-full max-h-[340px] w-full object-cover"
                  />
                </div>
              </div>
            ) : (
              <div className="paper-card overflow-hidden bg-white p-2">
                <img
                  src={project.imageUrl}
                  alt={project.imageAlt}
                  referrerPolicy="no-referrer"
                  className="max-h-[420px] w-full rounded-lg object-cover"
                />
              </div>
            )
          )}

          {/* Structured Case Breakdown (Brief -> Process -> Deliverables -> Learnings) */}
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                  The Brief
                </h3>
                <p className="mt-2 text-base leading-relaxed text-[#29212b]">{project.brief}</p>
              </div>

              <div className="border-t border-[#29212b]/15 pt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                  Problem &amp; Objective
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#524656]">
                  {project.problemAndObjective}
                </p>
              </div>

              <div className="border-t border-[#29212b]/15 pt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                  My Process
                </h3>
                <ol className="mt-2.5 space-y-2 text-sm text-[#524656]">
                  {project.process.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="mt-0.5 font-mono text-xs font-semibold text-[#7e2853] tabular-nums">
                        0{idx + 1}.
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {!hasViews && (
                <div className="border-t border-[#29212b]/15 pt-5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                    My Contribution
                  </h3>
                  <ul className="mt-2.5 space-y-2 text-sm text-[#524656]">
                    {project.contribution.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#7e2853]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="space-y-5 lg:col-span-4">
              <div className="paper-card-soft bg-white p-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                  Final Deliverables
                </h3>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#29212b]">
                  {project.deliverables.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#29212b]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {project.learnings && (
                <div className="paper-card-soft bg-white p-5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                    What I Learned
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#524656]">
                    {project.learnings}
                  </p>
                </div>
              )}

              <div className="paper-card-soft bg-white p-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                  Tools Used
                </h3>
                <p className="mt-3 text-sm leading-relaxed font-medium text-[#29212b]">
                  {project.toolsUsed.join(' · ')}
                </p>
              </div>

              <div className="paper-card-soft bg-[#ffdfcc]/55 p-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                  Outcome &amp; Context
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#29212b]">
                  {project.finalOutcome}
                </p>
              </div>
            </div>
          </div>

          {/* Views Gallery (placed directly after My Process) */}
          {hasViews && project.views && (
            <div className="mt-8 border-t border-[#29212b]/15 pt-6">
              <div>
                <h3 className="font-editorial text-xl font-semibold text-[#29212b]">Views</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#524656]">
                  Real local NextAura screenshots ordered 01–16 across customer, test-mode
                  checkout, admin, and architecture views. Payment options are alternative checkout
                  methods, and Razorpay screens represent test-mode options and progress rather than
                  verified live payments.
                </p>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
                {project.views.map((view) => (
                  <figure
                    key={view.number}
                    className="paper-card-soft flex flex-col overflow-hidden bg-white"
                  >
                    <div className="flex items-center justify-center bg-[#fffaf0] p-2">
                      <img
                        src={view.imageUrl}
                        alt={`${view.number} ${view.title} — ${view.caption}`}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="h-auto max-h-[300px] w-full object-contain"
                      />
                    </div>
                    <figcaption className="border-t border-[#29212b]/15 px-4 py-3">
                      <p className="text-sm font-semibold text-[#29212b]">
                        <span className="mr-2 font-mono text-xs font-semibold text-[#7e2853] tabular-nums">
                          {view.number}
                        </span>
                        <span>{view.title}</span>
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#524656]">{view.caption}</p>
                    </figcaption>
                  </figure>
                ))}
              </div>

              <div className="mt-8 border-t border-[#29212b]/15 pt-6">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                  My Contribution
                </h3>
                <ul className="mt-2.5 grid grid-cols-1 gap-2 text-sm text-[#524656] sm:grid-cols-2">
                  {project.contribution.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#7e2853]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Smart Project Recommendations */}
          <div className="mt-10 border-t border-[#29212b]/15 pt-8">
            <div className="flex items-baseline justify-between gap-4">
              <div>
                <p className="font-handwritten text-xl font-semibold text-[#7e2853]">
                  smart recommendations
                </p>
                <h3 className="mt-0.5 font-editorial text-xl font-semibold text-[#29212b]">
                  More Boards Like This
                </h3>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {recommendations.map((rec) => (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => onSelectProject(rec)}
                  className="paper-card-soft group flex flex-col overflow-hidden bg-white text-left transition-transform hover:-translate-y-0.5"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#fffaf0]">
                    <img
                      src={rec.imageUrl}
                      alt={rec.imageAlt}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.04]"
                    />
                  </div>
                  <div className="p-3.5">
                    <p className="text-[11px] font-medium text-[#7e2853]">{rec.category}</p>
                    <div className="mt-1 flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-[#29212b] group-hover:text-[#7e2853] line-clamp-2">
                        {rec.title}
                      </p>
                      <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-[#524656] group-hover:text-[#7e2853]" />
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
