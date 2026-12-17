import { useRef, useState } from 'react';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import { resolveSocialLinks, type SocialLinkConfig } from '../config/socialLinks';
import {
  GitHubBrandIcon,
  InstagramBrandIcon,
  LinkedInBrandIcon,
} from './SocialBrandIcons';

interface SocialFriendsSectionProps {
  linkedinUrlOverride?: string;
}

interface SocialTiltCardProps {
  social: SocialLinkConfig;
  restingTiltClass: string;
  children: React.ReactNode;
}

function SocialTiltCard({
  social,
  restingTiltClass,
  children,
}: SocialTiltCardProps) {
  const cardRef = useRef<HTMLAnchorElement | null>(null);
  const [tilt, setTilt] = useState<{ rx: number; ry: number; hovered: boolean }>({
    rx: 0,
    ry: 0,
    hovered: false,
  });

  function prefersReducedMotion(): boolean {
    return (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  function handlePointerMove(e: React.PointerEvent<HTMLAnchorElement>) {
    if (e.pointerType !== 'mouse' || prefersReducedMotion()) return;
    const node = cardRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-py * 6.5).toFixed(2)),
      ry: Number((px * 7.5).toFixed(2)),
      hovered: true,
    });
  }

  function handlePointerLeave() {
    setTilt({ rx: 0, ry: 0, hovered: false });
  }

  const dynamicTransform = tilt.hovered
    ? `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-6px) scale(1.01)`
    : undefined;

  return (
    <a
      ref={cardRef}
      href={social.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={social.ariaLabel}
      title={social.tooltipLabel}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        transform: dynamicTransform,
        transformStyle: 'preserve-3d',
      }}
      className={`group paper-card relative flex flex-col justify-between bg-[#fffaf0] p-4 sm:p-5 transition-transform duration-300 ease-out will-change-transform focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7e2853] ${restingTiltClass} hover:rotate-0 hover:shadow-[7px_9px_0_#29212b]`}
    >
      {children}
    </a>
  );
}

export default function SocialFriendsSection({
  linkedinUrlOverride,
}: SocialFriendsSectionProps) {
  const { instagram, linkedin, github } = resolveSocialLinks(linkedinUrlOverride);

  return (
    <section
      id="social"
      className="paper-dots-bg scroll-mt-24 border-b border-[#29212b] py-16"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0 max-w-2xl">
            <p className="font-handwritten text-2xl font-semibold text-[#7e2853]">
              around the web
            </p>
            <h2 className="mt-1 font-editorial text-3xl font-semibold tracking-tight text-[#29212b] sm:text-4xl">
              Let&apos;s Be Internet Friends
            </h2>
            <p className="mt-2.5 text-base leading-relaxed text-[#524656]">
              Explore my code repositories on GitHub, connect professionally on LinkedIn for AI and
              software engineering roles, or follow creative visual notes on Instagram.
            </p>
          </div>

          <p className="font-handwritten text-xl font-semibold text-[#7e2853] md:pb-1">
            click any postcard to say hi ↗
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-7 md:grid-cols-3 lg:gap-8">
          {/* Instagram Card */}
          <SocialTiltCard social={instagram} restingTiltClass="-rotate-1">
            <span
              aria-hidden="true"
              className="washi-strip-peach absolute -top-3 left-8 z-10 h-6 w-24 -rotate-3 rounded-xs"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-3.5 right-5 z-10 inline-flex items-center gap-1 rounded-md border border-[#29212b] bg-[#fff19e] px-2.5 py-1 font-handwritten text-sm font-semibold text-[#29212b] shadow-[2px_2px_0_#29212b] rotate-2 transition-transform duration-300 group-hover:rotate-0"
            >
              <Sparkles className="h-3 w-3 text-[#7e2853]" aria-hidden="true" />
              <span>{instagram.stickerNote}</span>
            </span>

            <div
              className="relative overflow-hidden rounded-xl border border-[#29212b] p-5 text-white"
              style={{
                background:
                  'linear-gradient(135deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%)',
              }}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-20"
                style={{
                  backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px)',
                  backgroundSize: '16px 16px',
                }}
              />

              <div className="relative flex items-start justify-between gap-4">
                <div className="social-icon-float inline-flex h-13 w-13 items-center justify-center rounded-2xl border border-white/40 bg-white/15 backdrop-blur-xs shadow-sm transition-transform duration-300 ease-out group-hover:scale-110 group-hover:-rotate-6">
                  <InstagramBrandIcon className="h-7 w-7 text-white" variant="monochrome" />
                </div>

                <span className="inline-flex items-center gap-1 rounded-md border border-white/35 bg-black/20 px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wide text-white backdrop-blur-xs">
                  <span>INSTAGRAM</span>
                  <ArrowUpRight
                    className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </span>
              </div>

              <div className="relative mt-5">
                <p className="font-handwritten text-xl font-semibold text-[#fff19e]">
                  visual diary &amp; creative notes
                </p>
                <h3 className="mt-0.5 font-editorial text-2xl font-semibold tracking-tight text-white">
                  {instagram.platformName}
                </h3>
                <p className="mt-1 text-xs font-medium text-white/90">
                  Creative Storytelling
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-1 flex-col justify-between gap-5 px-1 pb-1">
              <p className="text-sm leading-relaxed text-[#524656]">{instagram.description}</p>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#29212b]/15 pt-4">
                <span className="font-handwritten text-lg font-semibold text-[#7e2853]">
                  aesthetics &amp; process
                </span>

                <span className="inline-flex items-center gap-2 rounded-lg border border-[#29212b] bg-[#29212b] px-4 py-2 text-sm font-semibold text-[#fffaf0] shadow-[3px_3px_0_#dc2743] transition-all duration-200 group-hover:-translate-y-0.5 group-hover:bg-[#dc2743] group-hover:shadow-[4px_4px_0_#29212b]">
                  <InstagramBrandIcon className="h-4 w-4 text-white" variant="monochrome" />
                  <span>{instagram.ctaLabel}</span>
                  <ArrowUpRight
                    className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </span>
              </div>
            </div>
          </SocialTiltCard>

          {/* LinkedIn Card */}
          <SocialTiltCard social={linkedin} restingTiltClass="rotate-1">
            <span
              aria-hidden="true"
              className="washi-strip-lilac absolute -top-3 right-8 z-10 h-6 w-24 rotate-2 rounded-xs"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-3.5 left-5 z-10 inline-flex items-center gap-1 rounded-md border border-[#29212b] bg-[#f6b7cb] px-2.5 py-1 font-handwritten text-sm font-semibold text-[#29212b] shadow-[2px_2px_0_#29212b] -rotate-2 transition-transform duration-300 group-hover:rotate-0"
            >
              <Sparkles className="h-3 w-3 text-[#7e2853]" aria-hidden="true" />
              <span>{linkedin.stickerNote}</span>
            </span>

            <div
              className="relative overflow-hidden rounded-xl border border-[#29212b] p-5 text-white"
              style={{
                background: 'linear-gradient(135deg, #0A66C2 0%, #0958A8 55%, #004182 100%)',
              }}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-15"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(255,255,255,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.45) 1px, transparent 1px)',
                  backgroundSize: '20px 20px',
                }}
              />

              <div className="relative flex items-start justify-between gap-4">
                <div className="social-icon-float inline-flex h-13 w-13 items-center justify-center rounded-2xl border border-white/40 bg-white/15 backdrop-blur-xs shadow-sm transition-transform duration-300 ease-out group-hover:scale-110 group-hover:rotate-6">
                  <LinkedInBrandIcon className="h-7 w-7 text-white" variant="monochrome" />
                </div>

                <span className="inline-flex items-center gap-1 rounded-md border border-white/35 bg-black/20 px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wide text-white backdrop-blur-xs">
                  <span>LINKEDIN</span>
                  <ArrowUpRight
                    className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </span>
              </div>

              <div className="relative mt-5">
                <p className="font-handwritten text-xl font-semibold text-[#fff19e]">
                  careers, ai &amp; engineering
                </p>
                <h3 className="mt-0.5 font-editorial text-2xl font-semibold tracking-tight text-white">
                  {linkedin.platformName}
                </h3>
                <p className="mt-1 text-xs font-medium text-white/90">
                  Professional Network &amp; AI Projects
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-1 flex-col justify-between gap-5 px-1 pb-1">
              <p className="text-sm leading-relaxed text-[#524656]">{linkedin.description}</p>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#29212b]/15 pt-4">
                <span className="font-handwritten text-lg font-semibold text-[#0A66C2]">
                  open to dev roles
                </span>

                <span className="inline-flex items-center gap-2 rounded-lg border border-[#29212b] bg-[#0A66C2] px-4 py-2 text-sm font-semibold text-white shadow-[3px_3px_0_#29212b] transition-all duration-200 group-hover:-translate-y-0.5 group-hover:bg-[#004182] group-hover:shadow-[4px_4px_0_#29212b]">
                  <LinkedInBrandIcon className="h-4 w-4 text-white" variant="monochrome" />
                  <span>{linkedin.ctaLabel}</span>
                  <ArrowUpRight
                    className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </span>
              </div>
            </div>
          </SocialTiltCard>

          {/* GitHub Card */}
          <SocialTiltCard social={github} restingTiltClass="-rotate-1">
            <span
              aria-hidden="true"
              className="washi-strip absolute -top-3 left-10 z-10 h-6 w-24 -rotate-2 rounded-xs"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-3.5 right-5 z-10 inline-flex items-center gap-1 rounded-md border border-[#29212b] bg-[#ded5ff] px-2.5 py-1 font-handwritten text-sm font-semibold text-[#29212b] shadow-[2px_2px_0_#29212b] rotate-1 transition-transform duration-300 group-hover:rotate-0"
            >
              <Sparkles className="h-3 w-3 text-[#7e2853]" aria-hidden="true" />
              <span>{github.stickerNote}</span>
            </span>

            <div
              className="relative overflow-hidden rounded-xl border border-[#29212b] p-5 text-white"
              style={{
                background: 'linear-gradient(135deg, #29212b 0%, #1f2328 58%, #342b38 100%)',
              }}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-20"
                style={{
                  backgroundImage: 'radial-gradient(#fff19e 1px, transparent 1px)',
                  backgroundSize: '18px 18px',
                }}
              />

              <div className="relative flex items-start justify-between gap-4">
                <div className="social-icon-float inline-flex h-13 w-13 items-center justify-center rounded-2xl border border-white/25 bg-white/10 backdrop-blur-xs shadow-sm transition-transform duration-300 ease-out group-hover:scale-110 group-hover:-rotate-6">
                  <GitHubBrandIcon className="h-7 w-7 text-white" variant="monochrome" />
                </div>

                <span className="inline-flex items-center gap-1 rounded-md border border-white/30 bg-white/10 px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wide text-[#fff19e] backdrop-blur-xs">
                  <span>GITHUB</span>
                  <ArrowUpRight
                    className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </span>
              </div>

              <div className="relative mt-5">
                <p className="font-handwritten text-xl font-semibold text-[#fff19e]">
                  repositories &amp; experiments
                </p>
                <h3 className="mt-0.5 font-editorial text-2xl font-semibold tracking-tight text-white">
                  {github.platformName}
                </h3>
                <p className="mt-1 text-xs font-medium text-white/85">
                  Code &amp; Open Repositories
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-1 flex-col justify-between gap-5 px-1 pb-1">
              <p className="text-sm leading-relaxed text-[#524656]">{github.description}</p>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#29212b]/15 pt-4">
                <span className="font-handwritten text-lg font-semibold text-[#29212b]">
                  shipping in public
                </span>

                <span className="inline-flex items-center gap-2 rounded-lg border border-[#29212b] bg-[#fff19e] px-4 py-2 text-sm font-semibold text-[#29212b] shadow-[3px_3px_0_#29212b] transition-all duration-200 group-hover:-translate-y-0.5 group-hover:bg-[#f6b7cb] group-hover:shadow-[4px_4px_0_#29212b]">
                  <GitHubBrandIcon className="h-4 w-4 text-[#29212b]" variant="monochrome" />
                  <span>{github.ctaLabel}</span>
                  <ArrowUpRight
                    className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </span>
              </div>
            </div>
          </SocialTiltCard>
        </div>
      </div>
    </section>
  );
}
