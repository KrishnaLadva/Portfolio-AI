import { useEffect, useState } from 'react';
import {
  ArrowDownRight,
  Bookmark,
  Download,
  Inbox,
  Layers,
  LogIn,
  MessageSquareText,
  Terminal,
} from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import type { ProfileData } from '../types/portfolio';
import {
  CURRENTLY_BUILDING_ITEMS,
  getCurrentlyBuildingText,
  getNextCurrentlyBuildingIndex,
} from '../utils/currentlyBuildingLogic';
import { SocialInlineLinks } from './SocialBrandIcons';

interface HeroSectionProps {
  profile: ProfileData;
  onOpenAssistant: () => void;
  savedCount: number;
  onOpenSavedBoard: () => void;
  authReady?: boolean;
  userDisplayName?: string | null;
  isAdmin?: boolean;
  newInboxCount?: number;
  authLoading?: boolean;
  onSignInWithGoogle?: () => void;
  onOpenAuth?: () => void;
  onOpenDashboard?: () => void;
  onOpenInbox?: () => void;
}

const MARQUEE_ITEMS = [
  'python & typescript',
  'gemini api & ai workflows',
  'clinicqueue (in development)',
  'lifegrid smart calendar',
  'portfolioai platform',
  'nextaura mern build',
  'cloud firestore & gcp',
  'learning & building',
];

export default function HeroSection({
  profile,
  onOpenAssistant,
  savedCount,
  onOpenSavedBoard,
  authReady = false,
  userDisplayName = null,
  isAdmin = false,
  newInboxCount = 0,
  authLoading = false,
  onSignInWithGoogle,
  onOpenAuth,
  onOpenDashboard,
  onOpenInbox,
}: HeroSectionProps) {
  const [imgError, setImgError] = useState(false);
  const [statusIndex, setStatusIndex] = useState(0);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setStatusIndex((prev) =>
        getNextCurrentlyBuildingIndex(prev, CURRENTLY_BUILDING_ITEMS.length),
      );
    }, 2800);
    return () => window.clearInterval(intervalId);
  }, []);

  const activeStatusText = getCurrentlyBuildingText(statusIndex);

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="top"
        className="portfolio-cover relative overflow-hidden border-b border-[#29212b]"
      >
        <div className="mx-auto max-w-[1280px] px-4 pb-12 sm:px-6 sm:pb-16 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
            {/* Left Pinterest-Zine + Developer Editorial Column */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6"
            >
              <p className="cover-kicker font-mono text-xs uppercase tracking-wider">
                ~/krishna-ladva · ai &amp; software development
              </p>

              <h1 className="cover-title">
                <span>{profile.name.trim().split(/\s+/)[0]} </span>
                <span>{profile.name.trim().split(/\s+/).slice(1).join(' ')}</span>
              </h1>

              <p className="mt-3 text-sm font-semibold tracking-wide text-[#7e2853] sm:text-base">
                {profile.roleTitle}
              </p>

              <p className="mt-2 font-handwritten text-2xl font-semibold text-[#29212b] sm:text-[26px]">
                {profile.heroHeadline}
              </p>

              {/* Animated Currently Building Indicator */}
              <div
                aria-live="polite"
                data-testid="currently-building-indicator"
                className="mt-3 inline-flex max-w-full items-center gap-2.5 rounded-lg border border-[#29212b] bg-white px-3.5 py-1.5 shadow-[2px_3px_0_#29212b]"
              >
                <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
                  <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-[#16a34a] opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#15803d]" />
                </span>
                <div className="min-w-0 overflow-hidden">
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={activeStatusText}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className="block truncate font-mono text-xs font-semibold text-[#29212b] sm:text-[13px]"
                    >
                      {activeStatusText}
                    </motion.span>
                  </AnimatePresence>
                </div>
              </div>

              <p className="mt-3 max-w-xl rounded-xl border border-[#29212b]/15 bg-[#fffaf0]/90 px-4 py-2.5 text-base leading-relaxed text-[#524656] sm:text-[17px]">
                {profile.heroIntro}
              </p>

              <SocialInlineLinks
                variant="hero"
                linkedinUrlOverride={profile.linkedinUrl}
                className="mt-3.5"
              />

              <div className="mt-5 flex flex-wrap items-center gap-3 sm:gap-3.5">
                <a
                  href="#portfolio"
                  className="paper-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0"
                >
                  <span>Explore projects</span>
                  <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a className="cover-contact" href="#contact">
                  Let&apos;s Connect ↗
                </a>
                <a
                  href={profile.resumePdfUrl}
                  download="Krishna_Ladva_Resume.pdf"
                  className="paper-btn-secondary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Download Résumé</span>
                </a>
              </div>

              {/* Secondary lightweight options */}
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                <a
                  href="#learning-journey"
                  className="inline-flex items-center gap-1.5 font-medium text-[#29212b] underline decoration-[#7e2853]/40 underline-offset-4 transition-colors hover:text-[#7e2853] hover:decoration-[#7e2853]"
                >
                  <Terminal className="h-3.5 w-3.5 text-[#7e2853]" aria-hidden="true" />
                  <span>Learning Journey</span>
                </a>
                <a
                  href="#carousel-deck"
                  className="inline-flex items-center gap-1.5 font-medium text-[#29212b] underline decoration-[#7e2853]/40 underline-offset-4 transition-colors hover:text-[#7e2853] hover:decoration-[#7e2853]"
                >
                  <Layers className="h-3.5 w-3.5 text-[#7e2853]" aria-hidden="true" />
                  <span>Visual Portfolio Deck</span>
                </a>
                <button
                  type="button"
                  onClick={onOpenSavedBoard}
                  className="inline-flex items-center gap-1.5 font-medium text-[#29212b] underline decoration-[#7e2853]/40 underline-offset-4 transition-colors hover:text-[#7e2853] hover:decoration-[#7e2853]"
                >
                  <Bookmark className="h-3.5 w-3.5 text-[#7e2853]" aria-hidden="true" />
                  <span>My Saved Board ({savedCount})</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenAssistant}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#7e2853] underline decoration-[#7e2853]/45 underline-offset-4 transition-colors hover:text-[#29212b] hover:decoration-[#29212b]"
                >
                  <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Ask Portfolio AI</span>
                </button>
                {authReady && !userDisplayName && onOpenAuth && (
                  <button
                    type="button"
                    disabled={authLoading}
                    onClick={onOpenAuth}
                    className="inline-flex items-center gap-1.5 font-medium text-[#29212b] underline decoration-[#7e2853]/40 underline-offset-4 transition-colors hover:text-[#7e2853] hover:decoration-[#7e2853] disabled:opacity-50"
                  >
                    <LogIn className="h-3.5 w-3.5 text-[#7e2853]" aria-hidden="true" />
                    <span>Build Your Portfolio</span>
                  </button>
                )}
                {authReady && !userDisplayName && !onOpenAuth && onSignInWithGoogle && (
                  <button
                    type="button"
                    disabled={authLoading}
                    onClick={onSignInWithGoogle}
                    className="inline-flex items-center gap-1.5 font-medium text-[#29212b] underline decoration-[#7e2853]/40 underline-offset-4 transition-colors hover:text-[#7e2853] hover:decoration-[#7e2853] disabled:opacity-50"
                  >
                    <LogIn className="h-3.5 w-3.5 text-[#7e2853]" aria-hidden="true" />
                    <span>{authLoading ? 'Signing in...' : 'Google Sign-In'}</span>
                  </button>
                )}
                {authReady && userDisplayName && isAdmin && onOpenInbox && (
                  <button
                    type="button"
                    onClick={onOpenInbox}
                    className="inline-flex items-center gap-1.5 font-semibold text-[#7e2853] underline decoration-[#7e2853]/45 underline-offset-4 transition-colors hover:text-[#29212b]"
                  >
                    <Inbox className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      Owner Inbox{newInboxCount > 0 ? ` (${newInboxCount} new)` : ''}
                    </span>
                  </button>
                )}
                {authReady && userDisplayName && onOpenDashboard && (
                  <button
                    type="button"
                    onClick={onOpenDashboard}
                    className="inline-flex items-center gap-1.5 font-medium text-[#524656] underline decoration-[#29212b]/30 underline-offset-4 transition-colors hover:text-[#7e2853]"
                  >
                    <span>Dashboard ({userDisplayName.split(' ')[0]})</span>
                  </button>
                )}
              </div>

              {/* Tactile Pinterest Scrapbook + Developer Desk Keepsakes */}
              <div className="mt-8 grid grid-cols-1 gap-3 sm:flex sm:flex-wrap sm:items-center sm:gap-3.5">
                <motion.a
                  whileHover={{ y: -3, rotate: 0 }}
                  href="#learning-journey"
                  className="group paper-card-soft inline-flex w-fit items-center gap-2.5 bg-[#29212b] px-3.5 py-2.5 text-[#fffaf0]"
                >
                  <Terminal className="h-4 w-4 text-[#fff19e]" aria-hidden="true" />
                  <span className="font-mono text-xs text-[#fff19e]">
                    goal: &quot;AI Software Engineer&quot;
                  </span>
                </motion.a>

                <motion.a
                  whileHover={{ y: -3, rotate: 0 }}
                  href="#moodboard"
                  className="group paper-card-soft inline-flex w-fit items-center gap-2.5 p-2 pr-3.5 -rotate-1"
                >
                  <img
                    src="/assets/aistudio/download__12__7ddfefb8.jpg"
                    alt="Minimalist line art drawing of hand, laptop, and coffee mug"
                    referrerPolicy="no-referrer"
                    className="h-10 w-10 rounded-lg border border-[#29212b]/20 object-cover"
                  />
                  <span className="font-handwritten text-base font-semibold text-[#29212b] group-hover:text-[#7e2853]">
                    sketchbook notes
                  </span>
                </motion.a>

                <motion.a
                  whileHover={{ y: -3, rotate: 0 }}
                  href="#moodboard"
                  className="group paper-card-soft inline-flex w-fit items-center gap-2.5 p-2 pr-3.5 rotate-1"
                >
                  <img
                    src="/assets/aistudio/WhatsApp_Image_2026-11-18_at_3.17.08_PM_022084bd.jpeg"
                    alt="Candid photo of Krishna smiling at an Ahmedabad cafe"
                    referrerPolicy="no-referrer"
                    className="h-10 w-10 rounded-lg border border-[#29212b]/20 object-cover"
                  />
                  <span className="font-handwritten text-base font-semibold text-[#29212b] group-hover:text-[#7e2853]">
                    visual diary →
                  </span>
                </motion.a>
              </div>
            </motion.div>

            {/* Right Annotated Pinterest Portrait Composition */}
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6"
            >
              <div className="relative mx-auto max-w-[600px]">
                <div className="cover-print relative mx-auto">
                  {/* Washi tape top strip */}
                  <div
                    aria-hidden="true"
                    className="washi-strip absolute -top-3 left-1/2 z-10 h-6 w-24 -translate-x-1/2 -rotate-2 rounded-xs"
                  />

                  <div className="bg-white p-3">
                    <div className="overflow-hidden bg-[#F7DEC8] aspect-[4/5]">
                      {!imgError ? (
                        <img
                          src={new URL('../../bookstore-portrait.jpg', import.meta.url).href}
                          alt={`${profile.name} browsing a bookstore`}
                          referrerPolicy="no-referrer"
                          onError={() => setImgError(true)}
                          className="h-full w-full object-cover object-[50%_36%]"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center bg-[#fffaf0] p-8 text-center">
                          <span className="font-editorial text-5xl font-semibold text-[#29212b]">
                            KL
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="mt-2.5 flex items-center justify-between px-1">
                      <span className="font-handwritten text-lg font-semibold text-[#29212b]">
                        Learning, building &amp; shipping code
                      </span>
                      <span className="font-mono text-[11px] font-medium text-[#524656]">
                        BCA &apos;26
                      </span>
                    </div>
                  </div>
                </div>

                {/* Mobile Annotation Cards below portrait */}
                <div className="mt-5 grid grid-cols-2 gap-3 sm:hidden">
                  <div className="paper-card-soft p-3">
                    <p className="font-handwritten text-lg font-semibold text-[#7e2853]">
                      BCA &apos;{profile.education.graduationYear.slice(-2)}
                    </p>
                    <p className="text-xs text-[#524656]">{profile.education.institution}</p>
                  </div>
                  <div className="paper-card-soft p-3">
                    <p className="font-handwritten text-lg font-semibold text-[#7e2853]">
                      {profile.location.split(',')[0]}
                    </p>
                    <p className="text-xs text-[#524656]">{profile.languages.join(' · ')}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Editorial Marquee Ribbon Divider */}
        <div
          aria-hidden="true"
          className="overflow-hidden border-t border-[#29212b] bg-[#f6b7cb] py-2.5"
        >
          <div className="animate-editorial-marquee flex w-max items-center gap-6 whitespace-nowrap font-editorial text-sm italic font-medium text-[#29212b]">
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
              <span key={`${item}-${idx}`} className="inline-flex items-center gap-6">
                <span>{item}</span>
                <span className="text-[#7e2853]">✦</span>
              </span>
            ))}
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
