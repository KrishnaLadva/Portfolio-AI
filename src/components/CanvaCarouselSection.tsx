import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Download,
  Mail,
  Pause,
  Play,
} from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import type { PortfolioProject, ProfileData } from '../types/portfolio';
import { wrapSlideIndex } from '../utils/portfolioLogic';

interface CanvaCarouselSectionProps {
  profile: ProfileData;
  projects: PortfolioProject[];
  onSelectProject: (project: PortfolioProject) => void;
}

const SLIDE_META = [
  { id: 'cover', number: '01', label: 'Cover Spread' },
  { id: 'content-index', number: '02', label: 'Content 01–05' },
  { id: 'story-pass', number: '03', label: 'About Pass' },
  { id: 'nextaura-feature', number: '04', label: 'NextAura Build' },
  { id: 'skills-collage', number: '05', label: 'Skills & Works' },
  { id: 'wrap-contact', number: '06', label: 'And That’s a Wrap' },
];

const CONTENT_COLUMNS = [
  {
    num: '1',
    topNum: '01',
    bgClass: 'bg-[#4F75C2]',
    projectId: 'clinicqueue-healthcare',
    shortLabel: 'CLINICQUEUE',
    caption: 'Healthcare queue system (In Development)',
  },
  {
    num: '2',
    topNum: '02',
    bgClass: 'bg-[#D7CCBE]',
    projectId: 'lifegrid-smart-calendar',
    shortLabel: 'LIFEGRID',
    caption: 'Smart calendar & focus planner (In Development)',
  },
  {
    num: '3',
    topNum: '03',
    bgClass: 'bg-[#97B16C]',
    projectId: 'github-portfolio-ai',
    shortLabel: 'PORTFOLIOAI',
    caption: 'React, Firebase & Gemini AI portfolio platform',
  },
  {
    num: '4',
    topNum: '04',
    bgClass: 'bg-[#E65446]',
    projectId: 'nextaura-ecommerce',
    shortLabel: 'NEXTAURA',
    caption: 'Full-stack MERN e-commerce academic build',
  },
  {
    num: '5',
    topNum: '05',
    bgClass: 'bg-[#7894D8]',
    projectId: 'github-pier-25',
    shortLabel: 'PIER-25',
    caption: 'Responsive web hospitality UI build',
  },
];

export default function CanvaCarouselSection({
  profile,
  projects,
  onSelectProject,
}: CanvaCarouselSectionProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const totalSlides = SLIDE_META.length;

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => wrapSlideIndex(prev + 1, totalSlides));
    }, 5000);
    return () => window.clearInterval(timer);
  }, [isPlaying, totalSlides]);

  function goPrev() {
    setActiveSlide((prev) => wrapSlideIndex(prev - 1, totalSlides));
  }

  function goNext() {
    setActiveSlide((prev) => wrapSlideIndex(prev + 1, totalSlides));
  }

  function openProjectById(id: string) {
    const found = projects.find((p) => p.id === id);
    if (found) onSelectProject(found);
  }

  const nextAura = projects.find((p) => p.id === 'nextaura-ecommerce') ?? projects[0];

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="carousel-deck"
        className="paper-grid-bg scroll-mt-24 border-b border-[#29212b]"
      >
        <div className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6 lg:px-8">
          {/* Canva Presentation Header Controls */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-handwritten text-2xl font-semibold text-[#7e2853]">
                canva-style portfolio carousel
              </p>
              <h2 className="mt-1 font-editorial text-3xl font-semibold tracking-tight text-[#29212b] sm:text-4xl">
                Swipe Through My Visual Portfolio Deck
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-[#524656] sm:text-base">
                Inspired by editorial Canva decks and zine moodboards — browse all 6 spreads or jump
                directly into any numbered project card.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span
                aria-live="polite"
                className="mr-2 font-mono text-xs font-semibold text-[#29212b] tabular-nums"
              >
                {SLIDE_META[activeSlide].number} / 0{totalSlides}
              </span>
              <button
                type="button"
                onClick={() => setIsPlaying((prev) => !prev)}
                aria-label={isPlaying ? 'Pause carousel auto-advance' : 'Auto-play carousel'}
                className="paper-btn-secondary inline-flex h-10 items-center gap-1.5 px-3 text-xs font-semibold"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Autoplay</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous carousel slide"
                className="paper-btn-secondary inline-flex h-10 w-10 items-center justify-center"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next carousel slide"
                className="paper-btn-primary inline-flex h-10 w-10 items-center justify-center"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Main Canva Slide Stage */}
          <div
            role="region"
            aria-roledescription="carousel"
            aria-label="Canva-style portfolio carousel"
            className="mt-7 overflow-hidden rounded-2xl border border-[#29212b] bg-[#fffaf0] shadow-[7px_8px_0_#29212b]"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={SLIDE_META[activeSlide].id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              >
                {/* SLIDE 01: COVER SPREAD (Full Unobstructed Name + Editorial Intro) */}
                {activeSlide === 0 && (
                  <div className="relative min-h-[440px] bg-[#fffaf0] p-6 sm:p-10 lg:min-h-[500px] lg:p-14 flex flex-col justify-between overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="font-handwritten text-2xl font-semibold text-[#29212b] sm:text-3xl">
                Hi. Since you&apos;re new here,
              </p>
              <div className="overflow-hidden rounded-xl border border-[#29212b] bg-white p-1 shadow-[3px_3px_0_#29212b]">
                <img
                  src="/assets/aistudio/1__089f2097.jpg"
                  alt="Peace and productivity graphic banner"
                  referrerPolicy="no-referrer"
                  className="h-9 w-24 rounded-lg object-cover sm:h-10 sm:w-28"
                />
              </div>
              <p className="font-handwritten text-2xl font-semibold text-[#29212b] sm:text-3xl">
                let me be your tour guide.
              </p>
            </div>

            <div className="my-8 flex flex-col items-center justify-center text-center">
              <p className="font-handwritten text-2xl font-semibold text-[#7e2853] sm:text-3xl">
                This is
              </p>

              {/* Full unobstructed Canva-style display lettering */}
              <h3 className="mt-1 select-none font-editorial text-4xl font-bold uppercase tracking-tight text-[#7e2853] sm:text-6xl lg:text-7xl leading-none">
                {profile.name}
              </h3>

              <div className="mt-6 max-w-xl">
                <p className="font-editorial text-2xl font-semibold text-[#29212b] sm:text-3xl">
                  {profile.heroHeadline}
                </p>
                <p className="mt-2.5 text-sm text-[#524656] sm:text-base">
                  {profile.education.degree} · {profile.education.institution} (
                  {profile.education.graduationYear})
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[#29212b]/15 pt-4 text-xs font-medium text-[#524656]">
              <span>{profile.roleTitle}</span>
              <span>By {profile.name} · Slide 01</span>
            </div>
          </div>
        )}

        {/* SLIDE 02: SHOURYA-INSPIRED COLOR-BLOCKED NUMBERED CONTENT INDEX (01-05) */}
        {activeSlide === 1 && (
          <div className="min-h-[460px] bg-[#fffaf0] p-6 sm:p-10 lg:min-h-[520px] flex flex-col justify-between">
            <div className="text-center">
              <div className="flex items-center justify-center gap-6 font-mono text-xs font-semibold text-[#7e2853] sm:gap-14">
                {CONTENT_COLUMNS.map((col) => (
                  <span key={col.topNum} className="tabular-nums">
                    {col.topNum}
                  </span>
                ))}
              </div>
              <h3 className="mt-1 font-sans text-4xl font-black tracking-[0.18em] text-[#29212b]/15 sm:text-6xl">
                CONTENT
              </h3>
              <p className="mt-1 text-xs font-medium text-[#524656] sm:text-sm">
                Click any numbered pillar below to inspect the project breakdown
              </p>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-5">
              {CONTENT_COLUMNS.map((col) => {
                const proj = projects.find((p) => p.id === col.projectId);
                return (
                  <button
                    key={col.num}
                    type="button"
                    onClick={() => openProjectById(col.projectId)}
                    className="group flex flex-col text-left focus:outline-none"
                  >
                    <div
                      className={`relative flex h-56 w-full flex-col justify-between overflow-hidden rounded-xl border border-[#29212b] p-3.5 shadow-[4px_4px_0_#29212b] transition-transform duration-200 group-hover:-translate-y-1 sm:h-64 ${col.bgClass}`}
                    >
                      {proj && (
                        <div className="h-28 w-full overflow-hidden rounded-lg border border-[#29212b] bg-white shadow-xs">
                          <img
                            src={proj.imageUrl}
                            alt={proj.imageAlt}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className={`h-full w-full transition-transform duration-200 group-hover:scale-105 ${
                              proj.viewGroups?.length ? 'bg-white object-contain p-0.5' : 'object-cover'
                            }`}
                          />
                        </div>
                      )}
                      <span className="font-sans text-6xl font-black leading-none text-white/95 tabular-nums drop-shadow-[2px_2px_0_rgba(41,33,43,0.45)]">
                        {col.num}
                      </span>
                    </div>
                    <p className="mt-2.5 text-xs font-bold tracking-wide text-[#29212b] group-hover:text-[#7e2853]">
                      {col.shortLabel}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug text-[#524656]">{col.caption}</p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* SLIDE 03: HANGING LANYARD PASS + WARM GRID & GINGHAM BIO SPREAD */}
        {activeSlide === 2 && (
          <div className="relative min-h-[460px] bg-[#fffaf0] p-6 sm:p-10 lg:min-h-[520px] grid grid-cols-1 items-center gap-8 lg:grid-cols-12 overflow-hidden">
            {/* Hanging Lanyard Pass with Wavy Checker Strap Accent */}
            <div className="relative flex flex-col items-center lg:col-span-5">
              <div className="h-8 w-5 overflow-hidden rounded-t-sm border-x-2 border-t-2 border-[#29212b]">
                <img
                  src="/assets/aistudio/iPhone_wallpaper_a21cd8b7.jpg"
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="h-3 w-8 rounded-sm border-2 border-[#29212b] bg-[#fff19e]" />
              <div className="paper-card w-60 p-3.5 -rotate-1">
                <div className="aspect-[4/5] w-full overflow-hidden rounded-xl border border-[#29212b]/25 bg-[#F7DEC8]">
                  <img
                    src={profile.photoUrl}
                    alt={`${profile.name} studio badge`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full scale-[1.08] object-cover object-[50%_70%]"
                  />
                </div>
                <div className="mt-3 border-t border-[#29212b]/15 pt-2.5 text-center">
                  <p className="font-editorial text-lg font-semibold text-[#29212b]">
                    {profile.name}
                  </p>
                  <p className="text-[11px] font-semibold text-[#7e2853]">
                    BCA &apos;{profile.education.graduationYear.slice(-2)} ·{' '}
                    {profile.location.split(',')[0]}
                  </p>
                </div>
              </div>
            </div>

            {/* Editorial Bio & Paper Texture Pin */}
            <div className="space-y-6 lg:col-span-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-handwritten text-2xl font-semibold text-[#7e2853]">
                    Hi, I&apos;m Krishna!
                  </p>
                  <h3 className="mt-1 font-editorial text-2xl font-semibold text-[#29212b] sm:text-3xl">
                    Transitioning From Creative Storytelling to AI &amp; Software Engineering
                  </h3>
                </div>
                <div className="hidden sm:flex shrink-0 items-center gap-2">
                  <img
                    src="/assets/aistudio/download__9__f3b18449.jpg"
                    alt="Warm yellow grid aesthetic card"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-14 w-11 rounded-lg border border-[#29212b] object-cover -rotate-2 shadow-[2px_2px_0_#29212b]"
                  />
                  <img
                    src="/assets/aistudio/download__10__e2db32fa.jpg"
                    alt="Yellow gingham blank notebook with star sticker"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-14 w-11 rounded-lg border border-[#29212b] object-cover rotate-2 shadow-[2px_2px_0_#29212b]"
                  />
                </div>
              </div>

              <p className="text-sm leading-relaxed text-[#524656] sm:text-base">
                {profile.aboutIntro}
              </p>

              <div className="grid grid-cols-1 gap-5 border-t border-[#29212b]/15 pt-5 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                    Education
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#29212b]">
                    {profile.education.degree}
                  </p>
                  <p className="text-xs text-[#524656]">
                    {profile.education.institution} ({profile.education.graduationYear})
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                    Strengths &amp; Languages
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#524656]">
                    {profile.strengths.slice(0, 4).join(' · ')}
                  </p>
                  <p className="mt-1 text-xs font-medium text-[#29212b]">
                    {profile.languages.join(' · ')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SLIDE 04: NEXTAURA ACADEMIC PROJECT FEATURE + DUAL DESKTOP/MOBILE SCREENS */}
        {activeSlide === 3 && (
          <div className="min-h-[460px] bg-[#fffaf0] p-6 sm:p-10 lg:min-h-[520px] grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="relative lg:col-span-6">
              <div className="paper-card relative overflow-hidden p-1.5">
                <img
                  src={nextAura.imageUrl}
                  alt={nextAura.imageAlt}
                  referrerPolicy="no-referrer"
                  className={
                    nextAura.viewGroups?.length
                      ? 'aspect-[16/10] w-full rounded-lg bg-white object-contain p-1.5'
                      : 'aspect-[16/10] w-full rounded-lg object-cover'
                  }
                />
                {nextAura.secondaryImageUrl && (
                  <div className="absolute right-3 bottom-3 w-[24%] min-w-[74px] max-w-[96px] overflow-hidden rounded-xl border-2 border-[#29212b] bg-white shadow-[3px_4px_0_#29212b]">
                    <img
                      src={nextAura.secondaryImageUrl}
                      alt={nextAura.secondaryImageAlt || `${nextAura.title} preview`}
                      referrerPolicy="no-referrer"
                      className="aspect-[3/4] w-full object-cover"
                    />
                  </div>
                )}
              </div>
              <div className="mt-3 flex items-center gap-3 rounded-xl border border-[#29212b] bg-[#ffdfcc] p-2.5 shadow-[3px_3px_0_#29212b]">
                <img
                  src="/assets/aistudio/sticker__photography__instagram__style__mood__sticker_store__minimalistic__fashion__story__brand_e3f633b5.jpg"
                  alt="Minimalist illustration of hands typing on a laptop"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-12 w-16 rounded-lg object-cover border border-[#29212b]"
                />
                <p className="font-handwritten text-lg font-semibold text-[#29212b]">
                  MERN storefront, Razorpay test checkout &amp; admin panel
                </p>
              </div>
            </div>

            <div className="space-y-4 lg:col-span-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                Academic Project · MERN Stack
              </p>
              <h3 className="font-editorial text-2xl font-semibold text-[#29212b] sm:text-3xl">
                {nextAura.title}
              </h3>
              <p className="text-sm leading-relaxed text-[#524656]">{nextAura.overview}</p>
              <ul className="space-y-1.5 text-xs text-[#29212b] sm:text-sm">
                {nextAura.contribution.slice(0, 4).map((point, idx) => (
                  <li key={idx}>• {point}</li>
                ))}
              </ul>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onSelectProject(nextAura)}
                  className="paper-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold"
                >
                  <span>Inspect Full Case Study</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SLIDE 05: STACEY-STYLE SKILLS & WORKS COLLAGE */}
        {activeSlide === 4 && (
          <div className="min-h-[460px] bg-[#fffaf0] p-6 sm:p-10 lg:min-h-[520px] grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-handwritten text-2xl font-semibold text-[#7e2853]">
                    what&apos;s in my toolkit
                  </p>
                  <h3 className="mt-1 font-editorial text-4xl font-bold text-[#29212b] sm:text-5xl">
                    Skills &amp; <span className="italic text-[#7e2853]">Works</span>
                  </h3>
                </div>
                <img
                  src="/assets/aistudio/download__11__b1aa9aaa.jpg"
                  alt="Don't overthink it illustration poster"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="hidden sm:block h-16 w-12 rounded-lg border border-[#29212b] object-cover rotate-3 shadow-[2px_3px_0_#29212b]"
                />
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#524656]">
                Every build combines my core software toolkit across Python, TypeScript, React,
                Gemini AI, and Cloud Firestore—supported by strong UX &amp; creative instincts.
              </p>

              <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-2 border-t border-[#29212b]/15 pt-4 text-sm font-medium text-[#29212b]">
                {profile.technicalSkills.slice(0, 12).map((skill) => (
                  <div key={skill} className="truncate">
                    · {skill}
                  </div>
                ))}
              </div>

              {/* Mini Personal Vibes Strip */}
              <div className="mt-5 flex items-center gap-3">
                <img
                  src="/assets/aistudio/WhatsApp_Image_2026-11-18_at_3.03.55_PM_50a6dc2c.jpeg"
                  alt="Cap embroidered with CEO of overthinking"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-12 w-12 rounded-lg border border-[#29212b] object-cover -rotate-2 shadow-[2px_2px_0_#29212b]"
                />
                <img
                  src="/assets/aistudio/WhatsApp_Image_2026-11-18_at_3.03.54_PM__1__bf0c2a97.jpeg"
                  alt="Tote bag reading PhD Permanent head damage"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-12 w-12 rounded-lg border border-[#29212b] object-cover rotate-2 shadow-[2px_2px_0_#29212b]"
                />
                <span className="font-handwritten text-lg font-semibold text-[#524656]">
                  code + creative curiosity
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 lg:col-span-6">
              {projects.slice(0, 4).map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectProject(item)}
                  className={`paper-card group overflow-hidden p-2.5 text-left transition-transform hover:-translate-y-1 ${
                    idx % 2 === 0 ? '-rotate-1' : 'rotate-1'
                  }`}
                >
                  <div className="aspect-[4/3] w-full overflow-hidden rounded-lg border border-[#29212b]/20 bg-[#fffaf0]">
                    <img
                      src={item.imageUrl}
                      alt={item.imageAlt}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <p className="mt-2 truncate text-xs font-semibold text-[#29212b] group-hover:text-[#7e2853]">
                    {item.title}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}

                {/* SLIDE 06: "AND THAT'S A WRAP" ENVELOPE SPREAD + CANDID DENIM PHOTO */}
                {activeSlide === 5 && (
                  <div className="min-h-[460px] p-6 sm:p-10 lg:min-h-[520px] flex flex-col justify-between">
                    <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 my-auto">
                      <div className="space-y-4 lg:col-span-5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                          Ready to Collaborate
                        </p>
                        <h3 className="font-editorial text-4xl font-bold leading-tight text-[#29212b] sm:text-5xl">
                          and that&apos;s <span className="italic text-[#7e2853]">a wrap.</span>
                        </h3>
                        <p className="text-sm leading-relaxed text-[#524656]">
                          Thank you for exploring my portfolio. I&apos;m building practical AI and
                          software development projects toward opportunities as an aspiring AI Software
                          Engineer and Developer.
                        </p>
                        <div className="flex flex-wrap gap-3 pt-2">
                          <a
                            href="#contact"
                            className="paper-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold"
                          >
                            <Mail className="h-4 w-4" aria-hidden="true" />
                            <span>Message Me</span>
                          </a>
                          <a
                            href={profile.resumePdfUrl}
                            download="Krishna_Ladva_Resume.pdf"
                            className="paper-btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold"
                          >
                            <Download className="h-4 w-4" aria-hidden="true" />
                            <span>Resume PDF</span>
                          </a>
                        </div>
                      </div>

                      {/* Pastel Envelope Note Card + Tilted Candid Cafe Photo */}
                      <div className="lg:col-span-7 flex flex-col sm:flex-row items-center justify-center gap-5">
                        <div className="paper-card w-40 shrink-0 rotate-2 p-2">
                          <div className="aspect-[3/4] overflow-hidden rounded-lg border border-[#29212b]/20 bg-[#F2EFE9]">
                            <img
                              src="/assets/aistudio/WhatsApp_Image_2026-11-18_at_3.03.54_PM_dac850bf.jpeg"
                              alt="Krishna smiling in denim jacket at cafe"
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <p className="mt-1.5 text-center font-handwritten text-base font-semibold text-[#29212b]">
                            see you soon!
                          </p>
                        </div>

                        <div className="relative max-w-sm rounded-2xl border border-[#29212b] bg-[#f6b7cb] p-5 shadow-[6px_7px_0_#29212b]">
                          <div className="rounded-xl border border-[#29212b] bg-white p-5 -rotate-1">
                            <p className="font-handwritten text-2xl leading-snug text-[#29212b]">
                              Thank you so much for looking through my projects and learning journey!
                              I&apos;m excited to keep learning, building software, and solving real
                              problems with AI and code.
                            </p>
                            <div className="mt-4 border-t border-[#29212b]/15 pt-3 text-xs text-[#524656]">
                              <p className="font-semibold text-[#29212b]">{profile.email}</p>
                              <p className="tabular-nums">{profile.phone} · {profile.location}</p>
                              <div className="mt-1 flex flex-wrap gap-3">
                                <a
                                  href="https://github.com/KrishnaLadva"
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-semibold text-[#29212b] hover:underline"
                                >
                                  github.com/KrishnaLadva
                                </a>
                                {profile.linkedinUrl.trim() && (
                                  <a
                                    href={profile.linkedinUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="font-semibold text-[#7e2853] hover:underline"
                                  >
                                    {profile.linkedinUrl.replace(/^https?:\/\/(www\.)?/, '')}
                                  </a>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Canva Bottom Slide Tray */}
          <div
            role="tablist"
            aria-label="Carousel slide selector"
            className="mt-5 grid grid-cols-3 gap-2.5 sm:grid-cols-6 sm:gap-3"
          >
            {SLIDE_META.map((slide, idx) => {
              const isActive = activeSlide === idx;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveSlide(idx)}
                  className={`rounded-xl border border-[#29212b] p-2.5 text-left transition-all duration-150 ${
                    isActive
                      ? 'bg-[#29212b] text-[#fffaf0] shadow-[3px_3px_0_#7e2853] -translate-y-0.5'
                      : 'bg-[#fffaf0] text-[#29212b] shadow-[2px_2px_0_#29212b] hover:bg-[#f6b7cb]'
                  }`}
                >
                  <span
                    className={`block font-mono text-[11px] font-semibold tabular-nums ${
                      isActive ? 'text-[#fff19e]' : 'text-[#7e2853]'
                    }`}
                  >
                    {slide.number}
                  </span>
                  <span className="mt-0.5 block truncate text-xs font-semibold">
                    {slide.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
