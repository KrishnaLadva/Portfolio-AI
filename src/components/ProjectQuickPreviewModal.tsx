import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  Github,
  X,
} from 'lucide-react';
import { MotionConfig, motion } from 'motion/react';
import type { PortfolioProject, ProfileData } from '../types/portfolio';

interface ProjectQuickPreviewModalProps {
  project: PortfolioProject | null;
  profile: ProfileData;
  onClose: () => void;
  onOpenFullCase: (project: PortfolioProject) => void;
}

interface PreviewSlide {
  label: string;
  caption: string;
  imageUrl: string;
  alt: string;
}

export default function ProjectQuickPreviewModal({
  project,
  profile,
  onClose,
  onOpenFullCase,
}: ProjectQuickPreviewModalProps) {
  const [slideIndex, setSlideIndex] = useState(0);

  const slides: PreviewSlide[] = useMemo(() => {
    if (!project) return [];
    const list: PreviewSlide[] = [
      {
        label: 'Primary View',
        caption: project.proofStatus,
        imageUrl: project.imageUrl,
        alt: project.imageAlt,
      },
    ];

    if (project.secondaryImageUrl) {
      list.push({
        label: 'Mobile View',
        caption: project.secondaryImageAlt || `${project.title} mobile view`,
        imageUrl: project.secondaryImageUrl,
        alt: project.secondaryImageAlt || `${project.title} mobile view`,
      });
    }

    if (project.views && project.views.length > 0) {
      for (const view of project.views.slice(0, 6)) {
        list.push({
          label: `${view.number} · ${view.title}`,
          caption: view.caption,
          imageUrl: view.imageUrl,
          alt: `${view.number} ${view.title} — ${view.caption}`,
        });
      }
    }
    return list;
  }, [project]);

  useEffect(() => {
    setSlideIndex(0);
  }, [project?.id]);

  useEffect(() => {
    if (!project) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && slides.length > 1) {
        setSlideIndex((prev) => (prev + 1) % slides.length);
      } else if (e.key === 'ArrowLeft' && slides.length > 1) {
        setSlideIndex((prev) => (prev - 1 + slides.length) % slides.length);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [project, slides.length, onClose]);

  if (!project) return null;

  const isNextAura = project.id === 'nextaura-ecommerce';
  const liveDemoUrl =
    (isNextAura ? profile.nextAuraLiveDemoUrl : project.liveDemoUrl)?.trim() || '';
  const githubUrl =
    (isNextAura ? profile.nextAuraGithubUrl : project.githubUrl)?.trim() || '';
  const activeSlide = slides[slideIndex] ?? slides[0];

  return (
    <MotionConfig reducedMotion="user">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-preview-title"
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#29212b]/65 p-4 backdrop-blur-xs sm:p-6"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="paper-card relative max-h-[90vh] w-full max-w-3xl overflow-y-auto bg-[#fffaf0]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Compact Modal Header */}
          <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[#29212b] bg-[#ded5ff] px-5 py-3.5 sm:px-6">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#29212b] bg-[#fff19e] text-[#29212b]">
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7e2853]">
                  Quick Preview · {project.category}
                </p>
                <h2
                  id="quick-preview-title"
                  className="truncate font-editorial text-lg font-semibold text-[#29212b] sm:text-xl"
                >
                  {project.title}
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close quick preview"
              className="paper-btn-secondary inline-flex h-9 w-9 shrink-0 items-center justify-center"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-5 sm:p-6">
            {/* Screenshot Preview Frame + Switcher */}
            <div className="overflow-hidden rounded-xl border border-[#29212b] bg-white shadow-[3px_4px_0_#29212b]">
              <div className="relative flex aspect-[16/10] w-full items-center justify-center bg-[#fffaf0]">
                <img
                  src={activeSlide.imageUrl}
                  alt={activeSlide.alt}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain p-1.5"
                />

                {project.statusBadge && (
                  <span className="absolute top-3 left-3 rounded-md border border-[#29212b] bg-[#fff19e] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#29212b] shadow-[2px_2px_0_#29212b]">
                    {project.statusBadge}
                  </span>
                )}

                {slides.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setSlideIndex((prev) => (prev - 1 + slides.length) % slides.length)
                      }
                      aria-label="Previous screenshot"
                      className="paper-btn-secondary absolute top-1/2 left-3 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSlideIndex((prev) => (prev + 1) % slides.length)}
                      aria-label="Next screenshot"
                      className="paper-btn-secondary absolute top-1/2 right-3 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#29212b]/15 bg-white px-4 py-2.5 text-xs">
                <span className="font-mono font-semibold text-[#7e2853]">
                  {activeSlide.label}
                </span>
                <span className="text-[#524656] line-clamp-1">{activeSlide.caption}</span>
              </div>
            </div>

            {/* Thumbnail Strip when multiple views exist */}
            {slides.length > 1 && (
              <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                {slides.map((slide, idx) => {
                  const isActive = idx === slideIndex;
                  return (
                    <button
                      key={`${slide.label}-${idx}`}
                      type="button"
                      onClick={() => setSlideIndex(idx)}
                      aria-pressed={isActive}
                      className={`shrink-0 overflow-hidden rounded-lg border p-0.5 transition-all ${
                        isActive
                          ? 'border-[#29212b] bg-[#fff19e] ring-2 ring-[#7e2853]'
                          : 'border-[#29212b]/30 bg-white opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={slide.imageUrl}
                        alt={slide.label}
                        className="h-12 w-18 rounded object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            )}

            {/* Short Description & Tech Stack */}
            <div className="mt-5 space-y-4">
              <p className="text-sm leading-relaxed text-[#29212b] sm:text-base">
                {project.shortDescription}
              </p>

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7e2853]">
                  Technology Stack
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {project.toolsUsed.map((tool) => (
                    <span
                      key={tool}
                      className="rounded-md border border-[#29212b] bg-white px-2.5 py-1 font-mono text-xs font-medium text-[#29212b] shadow-[2px_2px_0_#29212b]"
                    >
                      {tool}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Action Links Footer */}
            <div className="mt-6 flex flex-col gap-3 border-t border-[#29212b]/15 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2.5">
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

                {liveDemoUrl && (
                  <a
                    href={liveDemoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="paper-btn-secondary inline-flex items-center gap-1.5 bg-[#fff19e] px-3.5 py-2 text-xs font-semibold"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Live Demo</span>
                  </a>
                )}

                {!githubUrl && !liveDemoUrl && (
                  <span className="font-mono text-xs text-[#524656]">
                    {project.statusBadge === 'In Development'
                      ? 'Active build — public repo link coming soon'
                      : 'Screenshots & case details ready below'}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFullCase(project);
                }}
                className="paper-btn-primary inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold whitespace-nowrap"
              >
                <span>Open Full Case Breakdown</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </MotionConfig>
  );
}
