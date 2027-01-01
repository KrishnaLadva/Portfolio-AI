import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react';
import { Compass, Download, Moon, Sun, X } from 'lucide-react';
import { resolveSocialLinks } from '../config/socialLinks';
import {
  GitHubBrandIcon,
  InstagramBrandIcon,
  LinkedInBrandIcon,
} from './SocialBrandIcons';
import DeskObject from './DeskObject';
import DeskPet from './DeskPet';
import DeskGallery, { type DeskMemoryPhoto } from './DeskGallery';
import AutomationWorkflowMini from './AutomationWorkflowMini';
import {
  CoffeeMugIllustration,
  DeskLampIllustration,
  DiaryIllustration,
  EnvelopeIllustration,
  FolderIllustration,
  LaptopIllustration,
  MiniPlantIllustration,
  MiniRobotIllustration,
  PolaroidStackIllustration,
  SmartphoneIllustration,
  StickyNotesIllustration,
} from './DeskIllustrations';

const DESK_THEME_STORAGE_KEY = 'krishna_curiosity_desk_theme_v1';

const EXPLORING_TOPICS = [
  'AI Automation',
  'Python & SQL',
  'Generative AI',
  'AI Agents',
  'API Integration',
  'Workflow Automation',
  'Cloud Computing',
] as const;

const MEMORY_PHOTOS: DeskMemoryPhoto[] = [
  {
    id: 'mem-cafe',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-11-18_at_3.17.08_PM_022084bd.jpeg',
    caption: 'Ahmedabad Cafe Notes',
    note: 'Between iced coffee refills and brainstorming UI flows.',
    tag: 'Candid',
  },
  {
    id: 'mem-focus',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-11-18_at_3.17.10_PM__1__650c56bd.jpeg',
    caption: 'Deep Focus Coding Mode',
    note: 'Headphones on, bugs debugged one console log at a time.',
    tag: 'Behind the Scenes',
  },
  {
    id: 'mem-coffee-notes',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-11-18_at_3.03.55_PM__1__55bab183.jpeg',
    caption: 'Coffee & System Architecture Notes',
    note: 'Sketching schemas and features before writing code.',
    tag: 'Everyday',
  },
  {
    id: 'mem-stripes',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-11-18_at_3.17.09_PM_2373d82c.jpeg',
    caption: 'Stripes & Playlists',
    note: 'Good playlists make long build sessions fly by.',
    tag: 'Aesthetic',
  },
  {
    id: 'mem-denim',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-11-18_at_3.03.54_PM_dac850bf.jpeg',
    caption: 'Denim & Bright Walls',
    note: 'Finding inspiration in warm colors and sunlit corners.',
    tag: 'Candid',
  },
];

const STAR_DOTS = [
  { top: '8%', left: '12%', size: 'h-1.5 w-1.5', delay: 0 },
  { top: '14%', left: '28%', size: 'h-1 w-1', delay: 0.8 },
  { top: '7%', left: '49%', size: 'h-1.5 w-1.5', delay: 1.4 },
  { top: '11%', left: '72%', size: 'h-1 w-1', delay: 0.4 },
  { top: '18%', left: '89%', size: 'h-1.5 w-1.5', delay: 1.1 },
  { top: '34%', left: '6%', size: 'h-1 w-1', delay: 1.8 },
  { top: '28%', left: '94%', size: 'h-1.5 w-1.5', delay: 0.6 },
  { top: '62%', left: '95%', size: 'h-1 w-1', delay: 1.5 },
];

const CONFETTI_PIECES = Array.from({ length: 24 }, (_, idx) => {
  const colors = ['#F6B7CB', '#FFF19E', '#DCCBFF', '#CDEBD7', '#BFDFFF', '#842650'];
  const angle = (idx / 24) * Math.PI * 2;
  const dist = 70 + (idx % 4) * 28;
  return {
    id: idx,
    color: colors[idx % colors.length],
    x: Math.cos(angle) * dist,
    y: Math.sin(angle) * dist - 20,
    rotate: (idx % 2 === 0 ? 1 : -1) * (90 + (idx % 5) * 45),
    shape: idx % 3 === 0 ? 'rounded-full' : 'rounded-xs',
  };
});

interface CuriosityDeskProps {
  onNavigateSection: (href: string) => void;
  onOpenAssistant: () => void;
  resumePdfUrl: string;
  linkedinUrlOverride?: string;
}

export default function CuriosityDesk({
  onNavigateSection,
  onOpenAssistant,
  resumePdfUrl,
  linkedinUrlOverride,
}: CuriosityDeskProps) {
  const reduceMotion = Boolean(useReducedMotion());
  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const socialPopoverRef = useRef<HTMLDivElement | null>(null);

  const [inView, setInView] = useState(true);
  const [isNight, setIsNight] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DESK_THEME_STORAGE_KEY) === 'night';
    } catch {
      return false;
    }
  });
  const [cursorNorm, setCursorNorm] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [socialOpen, setSocialOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [secretOpen, setSecretOpen] = useState(false);

  const socialLinks = useMemo(
    () => resolveSocialLinks(linkedinUrlOverride),
    [linkedinUrlOverride],
  );

  // Persist local desk lamp theme
  useEffect(() => {
    try {
      localStorage.setItem(DESK_THEME_STORAGE_KEY, isNight ? 'night' : 'day');
    } catch {
      // Ignore storage quota restrictions
    }
  }, [isNight]);

  // Pause continuous animations when section is outside viewport
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        setInView(Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.08 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Close social popover on outside click / Escape
  useEffect(() => {
    if (!socialOpen) return;
    function handlePointerDown(e: MouseEvent) {
      if (socialPopoverRef.current && !socialPopoverRef.current.contains(e.target as Node)) {
        setSocialOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setSocialOpen(false);
    }
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKey);
    };
  }, [socialOpen]);

  // Close Easter egg popup on Escape
  useEffect(() => {
    if (!secretOpen) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setSecretOpen(false);
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [secretOpen]);

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== 'mouse' || reduceMotion || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setCursorNorm({
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
    });
  }

  function handlePointerLeave() {
    setCursorNorm({ x: 0, y: 0 });
  }

  const animationsActive = inView && !reduceMotion;
  const robotEyeOffset = {
    x: Number((cursorNorm.x * 3.8).toFixed(2)),
    y: Number((cursorNorm.y * 2.6).toFixed(2)),
  };

  return (
    <MotionConfig reducedMotion="user">
      <section
        ref={sectionRef}
        id="curiosity-desk"
        aria-label="Ctrl + Curiosity interactive developer desk"
        className={`relative scroll-mt-24 overflow-x-clip border-b border-[#29212B] py-14 transition-colors duration-500 sm:py-16 ${
          isNight
            ? 'bg-[#211A28] text-[#FFF9EE]'
            : 'paper-dots-bg bg-[#FFF9EE] text-[#29212B]'
        }`}
      >
        {/* Subtle twinkling stars in Cozy Night mode */}
        {isNight && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            {STAR_DOTS.map((star, idx) => (
              <motion.span
                key={idx}
                style={{ top: star.top, left: star.left }}
                animate={animationsActive ? { opacity: [0.25, 1, 0.25], scale: [0.8, 1.25, 0.8] } : { opacity: 0.75 }}
                transition={{ duration: 3.2, delay: star.delay, repeat: Infinity, ease: 'easeInOut' }}
                className={`absolute rounded-full bg-[#FFF19E] ${star.size}`}
              />
            ))}
          </div>
        )}

        <div className="relative mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          {/* Header Row */}
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              {/* Keyboard shortcut badge */}
              <div className="inline-flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#29212B] bg-[#FFF19E] px-2.5 py-1 font-mono text-xs font-bold text-[#29212B] shadow-[2px_3px_0_#29212B] -rotate-1">
                  <kbd className="rounded border border-[#29212B]/40 bg-white px-1.5 py-0.5 text-[11px]">Ctrl</kbd>
                  <span aria-hidden="true">+</span>
                  <kbd className="rounded border border-[#29212B]/40 bg-[#F6B7CB] px-1.5 py-0.5 text-[11px]">Curiosity</kbd>
                </span>
                <span
                  className={`font-handwritten text-xl font-bold ${
                    isNight ? 'text-[#F6B7CB]' : 'text-[#842650]'
                  }`}
                >
                  always in beta ✦
                </span>
              </div>

              <h2
                className={`mt-3 font-editorial text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl ${
                  isNight ? 'text-[#FFF9EE]' : 'text-[#29212B]'
                }`}
              >
                <span className={isNight ? 'text-[#FFF19E]' : 'scrapbook-marker-butter'}>
                  Ctrl + Curiosity
                </span>
              </h2>
              <p
                className={`mt-2 font-handwritten text-2xl font-bold sm:text-[26px] ${
                  isNight ? 'text-[#F6B7CB]' : 'text-[#842650]'
                }`}
              >
                Somewhere between a daydream and a deployment.
              </p>
              <p
                className={`mt-2 max-w-xl text-sm leading-relaxed sm:text-base ${
                  isNight ? 'text-[#E3D8EE]' : 'text-[#524656]'
                }`}
              >
                Everything on this desk has a story. Go ahead, click around. You might discover
                something unexpected.
              </p>
            </div>

            {/* Quick desk controls */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsNight((prev) => !prev)}
                aria-pressed={isNight}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold shadow-[2px_3px_0_#29212B] transition-transform hover:-translate-y-0.5 sm:text-sm ${
                  isNight
                    ? 'border-[#FFF19E] bg-[#33273D] text-[#FFF19E]'
                    : 'border-[#29212B] bg-[#BFDFFF] text-[#29212B] hover:bg-[#FFF19E]'
                }`}
              >
                {isNight ? (
                  <Sun className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4 text-[#842650]" aria-hidden="true" />
                )}
                <span>{isNight ? 'Daytime Desk' : 'Cozy Night Lamp'}</span>
              </button>

              <a
                href={resumePdfUrl}
                download="Krishna_Ladva_Resume.pdf"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#29212B] bg-[#FFF19E] px-3.5 py-2 text-xs font-bold text-[#29212B] shadow-[2px_3px_0_#29212B] transition-transform hover:-translate-y-0.5 sm:text-sm"
              >
                <Download className="h-4 w-4 text-[#842650]" aria-hidden="true" />
                <span>Resume PDF</span>
              </a>
            </div>
          </div>

          {/* Interactive Semi-3D Isometric Desk Stage */}
          <div
            ref={stageRef}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            className="relative mt-8 sm:mt-10"
            style={{ perspective: '1400px' }}
          >
            {/* Playful margin annotations (desktop) */}
            <p
              aria-hidden="true"
              className={`pointer-events-none hidden lg:block absolute -top-6 left-8 z-20 font-handwritten text-xl font-bold -rotate-6 ${
                isNight ? 'text-[#FFF19E]' : 'text-[#842650]'
              }`}
            >
              click around! ↴
            </p>
            <p
              aria-hidden="true"
              className={`pointer-events-none hidden lg:block absolute -top-5 right-10 z-20 font-handwritten text-xl font-bold rotate-3 ${
                isNight ? 'text-[#CDEBD7]' : 'text-[#524656]'
              }`}
            >
              currently figuring things out...
            </p>

            {/* Elevated Illustrated Desk Tabletop */}
            <motion.div
              animate={
                reduceMotion
                  ? undefined
                  : {
                      rotateX: Number((-cursorNorm.y * 1.4).toFixed(2)),
                      rotateY: Number((cursorNorm.x * 1.6).toFixed(2)),
                    }
              }
              transition={{ type: 'spring', stiffness: 120, damping: 24 }}
              className={`relative overflow-visible rounded-[28px] border-2 border-[#29212B] p-5 pb-9 transition-colors duration-500 sm:p-8 lg:p-10 ${
                isNight
                  ? 'bg-gradient-to-br from-[#352840] via-[#2C2135] to-[#231B2A] shadow-[0_14px_0_#140F19,0_26px_48px_rgba(0,0,0,0.45)]'
                  : 'bg-gradient-to-br from-[#FFF9EE] via-[#FDF3E3] to-[#F7E7D2] shadow-[0_12px_0_#D8C3A8,0_14px_0_#29212B,0_24px_40px_rgba(41,33,43,0.14)]'
              }`}
            >
              {/* Soft desk mat underneath laptop */}
              <div
                aria-hidden="true"
                className={`pointer-events-none hidden md:block absolute top-[26%] left-[24%] h-[46%] w-[52%] -rotate-1 rounded-[26px] border-2 border-dashed transition-colors duration-500 ${
                  isNight
                    ? 'border-[#F6B7CB]/30 bg-[#F6B7CB]/10'
                    : 'border-[#842650]/25 bg-[#F6B7CB]/22'
                }`}
              />

              {/* Warm lamp light pool in night mode */}
              {isNight && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-12 right-4 h-72 w-72 rounded-full bg-[#FFF19E]/18 blur-3xl"
                />
              )}

              {/* Subtle paper grid texture overlay on tabletop */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 rounded-[26px] ${
                  isNight ? 'opacity-10' : 'opacity-45'
                } paper-grid-bg`}
              />

              {/* DESKTOP & TABLET ISOMETRIC COMPOSITION (md+) */}
              <div className="relative z-10 hidden md:grid md:grid-cols-12 md:gap-x-5 md:gap-y-7 lg:min-h-[540px] lg:gap-y-6">
                {/* Row 1: Lamp + Polaroids + Diary + Robot */}
                <div className="md:col-span-3 flex flex-col items-start justify-start pt-1">
                  <DeskObject
                    label={isNight ? 'Switch desk lamp to daytime' : 'Switch desk lamp to cozy night mode'}
                    tooltip={isNight ? 'Switch to daylight' : 'Cozy night mode'}
                    onActivate={() => setIsNight((prev) => !prev)}
                    isNight={isNight}
                    tooltipPlacement="bottom"
                    tagLabel={isNight ? 'Night On' : 'Desk Lamp'}
                    tagColorClass={isNight ? 'bg-[#FFF19E] text-[#29212B]' : 'bg-[#BFDFFF] text-[#29212B]'}
                    reduceMotion={reduceMotion}
                    delay={0.04}
                  >
                    {() => <DeskLampIllustration isNight={isNight} />}
                  </DeskObject>
                </div>

                <div className="md:col-span-3 flex items-start justify-center pt-2">
                  <DeskObject
                    label="Open Polaroid Memories gallery"
                    tooltip="Moments that shaped me"
                    onActivate={() => {
                      setGalleryIndex(0);
                      setGalleryOpen(true);
                    }}
                    isNight={isNight}
                    tooltipPlacement="bottom"
                    tagLabel="Memories"
                    tagColorClass="bg-[#F6B7CB] text-[#29212B]"
                    reduceMotion={reduceMotion}
                    delay={0.08}
                  >
                    {({ hovered }) => (
                      <PolaroidStackIllustration hovered={hovered} photos={MEMORY_PHOTOS} />
                    )}
                  </DeskObject>
                </div>

                <div className="md:col-span-3 flex items-start justify-center pt-1">
                  <DeskObject
                    label="Open Learning Journey section"
                    tooltip="Still learning, always growing"
                    onActivate={() => onNavigateSection('#learning-journey')}
                    isNight={isNight}
                    tooltipPlacement="bottom"
                    tagLabel="Learning"
                    tagColorClass="bg-[#DCCBFF] text-[#29212B]"
                    reduceMotion={reduceMotion}
                    delay={0.12}
                  >
                    {({ hovered }) => (
                      <DiaryIllustration hovered={hovered} isNight={isNight} />
                    )}
                  </DeskObject>
                </div>

                <div className="md:col-span-3 flex items-start justify-end pt-1">
                  <DeskObject
                    label="Open Portfolio AI assistant"
                    tooltip="Ask me anything"
                    onActivate={onOpenAssistant}
                    isNight={isNight}
                    tooltipPlacement="bottom"
                    tagLabel="Portfolio AI"
                    tagColorClass="bg-[#FFF19E] text-[#29212B]"
                    reduceMotion={reduceMotion}
                    delay={0.16}
                  >
                    {({ hovered }) => (
                      <MiniRobotIllustration
                        hovered={hovered}
                        isNight={isNight}
                        active={animationsActive}
                        eyeOffset={robotEyeOffset}
                      />
                    )}
                  </DeskObject>
                </div>

                {/* Row 2: Coffee Mug + Laptop & Byte + Sticky Notes */}
                <div className="md:col-span-3 flex flex-col items-center justify-center gap-4">
                  <DeskObject
                    label="Go to About Me section"
                    tooltip="Meet the human behind the code"
                    onActivate={() => onNavigateSection('#about')}
                    isNight={isNight}
                    tagLabel="About Me"
                    tagColorClass="bg-[#FFF9EE] text-[#29212B]"
                    reduceMotion={reduceMotion}
                    delay={0.2}
                  >
                    {({ hovered }) => (
                      <CoffeeMugIllustration
                        hovered={hovered}
                        isNight={isNight}
                        active={animationsActive}
                      />
                    )}
                  </DeskObject>

                  {/* Taped Currently Building & Exploring Card */}
                  <div className="relative mt-1 w-full max-w-[235px] -rotate-2 rounded-xl border border-[#29212B] bg-[#FFF9EE] p-3.5 text-[#29212B] shadow-[3px_4px_0_#29212B]">
                    <span
                      aria-hidden="true"
                      className="washi-strip absolute -top-2.5 left-1/2 h-4 w-16 -translate-x-1/2 rotate-2 rounded-xs"
                    />
                    <div className="flex items-center gap-1.5">
                      <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
                        <span
                          className={`absolute inline-flex h-full w-full rounded-full bg-[#16A34A] opacity-70 ${
                            animationsActive ? 'animate-ping' : ''
                          }`}
                        />
                        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#15803D]" />
                      </span>
                      <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#842650]">
                        Currently Building
                      </span>
                    </div>
                    <p className="mt-1 font-editorial text-sm font-bold leading-snug">
                      LifeGrid &amp; ClinicQueue
                    </p>
                    <p className="mt-2 font-mono text-[9px] font-bold uppercase tracking-wider text-[#524656]">
                      Currently Exploring
                    </p>
                    <ul className="mt-1 flex flex-wrap gap-1">
                      {EXPLORING_TOPICS.map((topic) => (
                        <li
                          key={topic}
                          className="rounded-sm border border-[#29212B]/30 bg-[#FFF19E]/65 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#29212B]"
                        >
                          {topic}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-2 border-t border-[#29212B]/15 pt-1.5 font-handwritten text-sm font-bold text-[#842650]">
                      Learning in public. Building with purpose.
                    </p>
                  </div>
                </div>

                {/* Center Focal Point: Open Laptop + Byte the Pixel Cat */}
                <div className="md:col-span-6 flex flex-col items-center justify-center">
                  <div className="relative flex w-full flex-col items-center">
                    <DeskObject
                      label="Go to Projects section"
                      tooltip="See what I'm building"
                      onActivate={() => onNavigateSection('#portfolio')}
                      isNight={isNight}
                      tagLabel="My Projects"
                      tagColorClass="bg-[#BFDFFF] text-[#29212B]"
                      className="max-w-[290px]"
                      reduceMotion={reduceMotion}
                      delay={0.14}
                    >
                      {({ hovered }) => (
                        <LaptopIllustration
                          hovered={hovered}
                          isNight={isNight}
                          active={animationsActive}
                        />
                      )}
                    </DeskObject>

                    {/* Byte perched right beside laptop */}
                    <div className="mt-2 flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className={`font-handwritten text-lg font-bold ${
                          isNight ? 'text-[#F6B7CB]' : 'text-[#842650]'
                        }`}
                      >
                        psst… pet Byte 5x →
                      </span>
                      <DeskPet
                        active={animationsActive}
                        isNight={isNight}
                        reduceMotion={reduceMotion}
                        onUnlockSecret={() => setSecretOpen(true)}
                        cursorOffset={robotEyeOffset}
                      />
                    </div>
                  </div>
                </div>

                {/* Right: Sticky Notes */}
                <div className="md:col-span-3 flex flex-col items-center justify-center gap-4">
                  <DeskObject
                    label="Go to Skills section"
                    tooltip="What's in my toolkit?"
                    onActivate={() => onNavigateSection('#skills')}
                    isNight={isNight}
                    tagLabel="Skills"
                    tagColorClass="bg-[#CDEBD7] text-[#29212B]"
                    reduceMotion={reduceMotion}
                    delay={0.22}
                  >
                    {({ hovered }) => <StickyNotesIllustration hovered={hovered} />}
                  </DeskObject>
                  <p
                    aria-hidden="true"
                    className={`font-handwritten text-lg font-bold rotate-2 ${
                      isNight ? 'text-[#DCCBFF]' : 'text-[#524656]'
                    }`}
                  >
                    small steps. big dreams.
                  </p>
                </div>

                {/* Miniature Interactive Automation Workflow Diagram */}
                <div className="md:col-span-12 px-1 pt-1">
                  <AutomationWorkflowMini isNight={isNight} reduceMotion={reduceMotion} />
                </div>

                {/* Row 3: Plant + Folder + Envelope + Smartphone */}
                <div className="md:col-span-3 flex items-end justify-start">
                  <DeskObject
                    label="Go to Experience section"
                    tooltip="Growing through experience"
                    onActivate={() => onNavigateSection('#experience')}
                    isNight={isNight}
                    tagLabel="Experience"
                    tagColorClass="bg-[#CDEBD7] text-[#29212B]"
                    reduceMotion={reduceMotion}
                    delay={0.24}
                  >
                    {() => <MiniPlantIllustration isNight={isNight} active={animationsActive} />}
                  </DeskObject>
                </div>

                <div className="md:col-span-3 flex items-end justify-center">
                  <DeskObject
                    label="Go to Resume section"
                    tooltip="My professional story"
                    onActivate={() => onNavigateSection('#resume')}
                    isNight={isNight}
                    tagLabel="Resume"
                    tagColorClass="bg-[#FFF19E] text-[#29212B]"
                    reduceMotion={reduceMotion}
                    delay={0.28}
                  >
                    {({ hovered }) => (
                      <FolderIllustration hovered={hovered} isNight={isNight} />
                    )}
                  </DeskObject>
                </div>

                <div className="md:col-span-3 flex items-end justify-center">
                  <DeskObject
                    label="Go to Contact form"
                    tooltip="Leave me a little message"
                    onActivate={() => onNavigateSection('#contact')}
                    isNight={isNight}
                    tagLabel="Let's Connect"
                    tagColorClass="bg-[#F6B7CB] text-[#29212B]"
                    reduceMotion={reduceMotion}
                    delay={0.32}
                  >
                    {({ hovered }) => (
                      <EnvelopeIllustration hovered={hovered} isNight={isNight} />
                    )}
                  </DeskObject>
                </div>

                <div ref={socialPopoverRef} className="relative md:col-span-3 flex items-end justify-end">
                  <DeskObject
                    label="Open social media links"
                    tooltip="Find me online"
                    ariaExpanded={socialOpen}
                    onActivate={() => setSocialOpen((prev) => !prev)}
                    isNight={isNight}
                    tagLabel="Socials"
                    tagColorClass="bg-[#DCCBFF] text-[#29212B]"
                    reduceMotion={reduceMotion}
                    delay={0.36}
                  >
                    {({ hovered }) => (
                      <SmartphoneIllustration hovered={hovered} isNight={isNight} />
                    )}
                  </DeskObject>

                  {/* Icons-only social links popover (no visible usernames) */}
                  <AnimatePresence>
                    {socialOpen && (
                      <motion.div
                        role="dialog"
                        aria-label="Social media profiles"
                        initial={{ opacity: 0, y: 10, scale: 0.92 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.94 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 26 }}
                        className="absolute right-0 bottom-full z-40 mb-3 flex items-center gap-2 rounded-2xl border-2 border-[#29212B] bg-[#FFF9EE] p-2.5 shadow-[4px_5px_0_#29212B]"
                      >
                        <a
                          href={socialLinks.instagram.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={socialLinks.instagram.ariaLabel}
                          title="Instagram"
                          className="grid h-11 w-11 place-items-center rounded-xl border border-[#29212B] bg-[#F6B7CB] shadow-[2px_2px_0_#29212B] transition-transform hover:-translate-y-0.5 hover:bg-[#FFF19E]"
                        >
                          <InstagramBrandIcon className="h-5 w-5" />
                        </a>
                        <a
                          href={socialLinks.linkedin.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={socialLinks.linkedin.ariaLabel}
                          title="LinkedIn"
                          className="grid h-11 w-11 place-items-center rounded-xl border border-[#29212B] bg-[#BFDFFF] shadow-[2px_2px_0_#29212B] transition-transform hover:-translate-y-0.5 hover:bg-[#FFF19E]"
                        >
                          <LinkedInBrandIcon className="h-5 w-5" />
                        </a>
                        <a
                          href={socialLinks.github.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={socialLinks.github.ariaLabel}
                          title="GitHub"
                          className="grid h-11 w-11 place-items-center rounded-xl border border-[#29212B] bg-[#CDEBD7] shadow-[2px_2px_0_#29212B] transition-transform hover:-translate-y-0.5 hover:bg-[#FFF19E]"
                        >
                          <GitHubBrandIcon className="h-5 w-5" />
                        </a>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* MOBILE REORGANISED VERTICAL DESK (below md) */}
              <div className="relative z-10 flex flex-col items-center gap-6 md:hidden">
                {/* Laptop hero + Byte */}
                <DeskObject
                  label="Go to Projects section"
                  tooltip="See what I'm building"
                  onActivate={() => onNavigateSection('#portfolio')}
                  isNight={isNight}
                  tagLabel="My Projects"
                  tagColorClass="bg-[#BFDFFF] text-[#29212B]"
                  className="max-w-[240px]"
                  reduceMotion={reduceMotion}
                >
                  {({ hovered }) => (
                    <LaptopIllustration hovered={hovered} isNight={isNight} active={animationsActive} />
                  )}
                </DeskObject>

                <DeskPet
                  active={animationsActive}
                  isNight={isNight}
                  reduceMotion={reduceMotion}
                  onUnlockSecret={() => setSecretOpen(true)}
                />

                {/* Taped Currently Building & Exploring Card */}
                <div className="relative w-full max-w-[320px] rounded-xl border border-[#29212B] bg-[#FFF9EE] p-4 text-[#29212B] shadow-[3px_4px_0_#29212B]">
                  <span
                    aria-hidden="true"
                    className="washi-strip absolute -top-2.5 left-1/2 h-4 w-20 -translate-x-1/2 rounded-xs"
                  />
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#15803D]" aria-hidden="true" />
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#842650]">
                      Currently Building
                    </span>
                  </div>
                  <p className="mt-1 font-editorial text-base font-bold">LifeGrid &amp; ClinicQueue</p>
                  <p className="mt-2 font-mono text-[10px] font-bold uppercase tracking-wider text-[#524656]">
                    Currently Exploring
                  </p>
                  <ul className="mt-1.5 flex flex-wrap gap-1.5">
                    {EXPLORING_TOPICS.map((topic) => (
                      <li
                        key={topic}
                        className="rounded-sm border border-[#29212B]/30 bg-[#FFF19E]/70 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#29212B]"
                      >
                        {topic}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 font-handwritten text-base font-bold text-[#842650]">
                    Learning in public. Building with purpose.
                  </p>
                </div>

                {/* Miniature Interactive Automation Workflow Diagram (mobile) */}
                <div className="w-full max-w-[360px]">
                  <AutomationWorkflowMini isNight={isNight} reduceMotion={reduceMotion} />
                </div>

                {/* Spacious 2-column tap grid of remaining desk objects */}
                <div className="grid w-full grid-cols-2 items-end gap-4">
                  <DeskObject
                    label="Go to About Me section"
                    tooltip="Meet the human behind the code"
                    onActivate={() => onNavigateSection('#about')}
                    isNight={isNight}
                    tagLabel="About Me"
                    tagColorClass="bg-[#FFF9EE] text-[#29212B]"
                    reduceMotion={reduceMotion}
                  >
                    {({ hovered }) => (
                      <CoffeeMugIllustration hovered={hovered} isNight={isNight} active={animationsActive} />
                    )}
                  </DeskObject>

                  <DeskObject
                    label="Open Portfolio AI assistant"
                    tooltip="Ask me anything"
                    onActivate={onOpenAssistant}
                    isNight={isNight}
                    tagLabel="Portfolio AI"
                    tagColorClass="bg-[#FFF19E] text-[#29212B]"
                    reduceMotion={reduceMotion}
                  >
                    {({ hovered }) => (
                      <MiniRobotIllustration hovered={hovered} isNight={isNight} active={animationsActive} />
                    )}
                  </DeskObject>

                  <DeskObject
                    label="Open Learning Journey section"
                    tooltip="Still learning, always growing"
                    onActivate={() => onNavigateSection('#learning-journey')}
                    isNight={isNight}
                    tagLabel="Learning"
                    tagColorClass="bg-[#DCCBFF] text-[#29212B]"
                    reduceMotion={reduceMotion}
                  >
                    {({ hovered }) => <DiaryIllustration hovered={hovered} isNight={isNight} />}
                  </DeskObject>

                  <DeskObject
                    label="Go to Skills section"
                    tooltip="What's in my toolkit?"
                    onActivate={() => onNavigateSection('#skills')}
                    isNight={isNight}
                    tagLabel="Skills"
                    tagColorClass="bg-[#CDEBD7] text-[#29212B]"
                    reduceMotion={reduceMotion}
                  >
                    {({ hovered }) => <StickyNotesIllustration hovered={hovered} />}
                  </DeskObject>

                  <DeskObject
                    label="Open Polaroid Memories gallery"
                    tooltip="Moments that shaped me"
                    onActivate={() => {
                      setGalleryIndex(0);
                      setGalleryOpen(true);
                    }}
                    isNight={isNight}
                    tagLabel="Memories"
                    tagColorClass="bg-[#F6B7CB] text-[#29212B]"
                    reduceMotion={reduceMotion}
                  >
                    {({ hovered }) => <PolaroidStackIllustration hovered={hovered} photos={MEMORY_PHOTOS} />}
                  </DeskObject>

                  <DeskObject
                    label="Go to Resume section"
                    tooltip="My professional story"
                    onActivate={() => onNavigateSection('#resume')}
                    isNight={isNight}
                    tagLabel="Resume"
                    tagColorClass="bg-[#FFF19E] text-[#29212B]"
                    reduceMotion={reduceMotion}
                  >
                    {({ hovered }) => <FolderIllustration hovered={hovered} isNight={isNight} />}
                  </DeskObject>

                  <DeskObject
                    label="Go to Contact form"
                    tooltip="Leave me a little message"
                    onActivate={() => onNavigateSection('#contact')}
                    isNight={isNight}
                    tagLabel="Contact"
                    tagColorClass="bg-[#F6B7CB] text-[#29212B]"
                    reduceMotion={reduceMotion}
                  >
                    {({ hovered }) => <EnvelopeIllustration hovered={hovered} isNight={isNight} />}
                  </DeskObject>

                  <DeskObject
                    label="Go to Experience section"
                    tooltip="Growing through experience"
                    onActivate={() => onNavigateSection('#experience')}
                    isNight={isNight}
                    tagLabel="Experience"
                    tagColorClass="bg-[#CDEBD7] text-[#29212B]"
                    reduceMotion={reduceMotion}
                  >
                    {() => <MiniPlantIllustration isNight={isNight} active={animationsActive} />}
                  </DeskObject>
                </div>

                {/* Mobile Social Icons Only Row (no overlapping popovers) */}
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <DeskObject
                    label={isNight ? 'Switch desk lamp to daytime' : 'Switch desk lamp to cozy night mode'}
                    tooltip="Theme lamp"
                    onActivate={() => setIsNight((prev) => !prev)}
                    isNight={isNight}
                    tagLabel={isNight ? 'Day Lamp' : 'Night Lamp'}
                    tagColorClass="bg-[#BFDFFF] text-[#29212B]"
                    className="w-auto"
                    reduceMotion={reduceMotion}
                  >
                    {() => <DeskLampIllustration isNight={isNight} />}
                  </DeskObject>

                  <div className="flex flex-col items-center gap-2 rounded-2xl border border-[#29212B] bg-[#FFF9EE] p-3 shadow-[3px_4px_0_#29212B]">
                    <span className="font-mono text-[10px] font-bold text-[#29212B]">Socials</span>
                    <div className="flex items-center gap-2">
                      <a
                        href={socialLinks.instagram.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={socialLinks.instagram.ariaLabel}
                        className="grid h-11 w-11 place-items-center rounded-xl border border-[#29212B] bg-[#F6B7CB]"
                      >
                        <InstagramBrandIcon className="h-5 w-5" />
                      </a>
                      <a
                        href={socialLinks.linkedin.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={socialLinks.linkedin.ariaLabel}
                        className="grid h-11 w-11 place-items-center rounded-xl border border-[#29212B] bg-[#BFDFFF]"
                      >
                        <LinkedInBrandIcon className="h-5 w-5" />
                      </a>
                      <a
                        href={socialLinks.github.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={socialLinks.github.ariaLabel}
                        className="grid h-11 w-11 place-items-center rounded-xl border border-[#29212B] bg-[#CDEBD7]"
                      >
                        <GitHubBrandIcon className="h-5 w-5" />
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Bottom handwritten margin note */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 px-1">
              <p
                className={`font-handwritten text-xl font-bold ${
                  isNight ? 'text-[#FFF19E]' : 'text-[#842650]'
                }`}
              >
                made with curiosity · small steps. big dreams.
              </p>

              {/* Accessible quick-navigation alternative list */}
              <nav
                aria-label="Desk quick navigation"
                className="flex flex-wrap items-center gap-2 text-xs font-semibold"
              >
                <Compass
                  className={`h-3.5 w-3.5 shrink-0 ${isNight ? 'text-[#FFF19E]' : 'text-[#842650]'}`}
                  aria-hidden="true"
                />
                {[
                  { label: 'Projects', href: '#portfolio' },
                  { label: 'About', href: '#about' },
                  { label: 'Skills', href: '#skills' },
                  { label: 'Experience', href: '#experience' },
                  { label: 'Learning', href: '#learning-journey' },
                  { label: 'Resume', href: '#resume' },
                  { label: 'Contact', href: '#contact' },
                ].map((link) => (
                  <button
                    key={link.href}
                    type="button"
                    onClick={() => onNavigateSection(link.href)}
                    className={`min-h-[36px] rounded-md border px-2 py-1 transition-colors sm:min-h-0 ${
                      isNight
                        ? 'border-[#FFF19E]/30 bg-[#33273D] text-[#FFF9EE] hover:border-[#FFF19E] hover:text-[#FFF19E]'
                        : 'border-[#29212B]/25 bg-white text-[#29212B] hover:border-[#29212B] hover:bg-[#FFF19E]'
                    }`}
                  >
                    {link.label}
                  </button>
                ))}
              </nav>
            </div>
          </div>
        </div>

        {/* Polaroid Memories Lightbox */}
        <DeskGallery
          open={galleryOpen}
          photos={MEMORY_PHOTOS}
          activeIndex={galleryIndex}
          onChangeIndex={setGalleryIndex}
          onClose={() => setGalleryOpen(false)}
        />

        {/* Secret Easter Egg Popup (unlocked by clicking Byte 5 times) */}
        <AnimatePresence>
          {secretOpen && (
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Byte's secret note"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSecretOpen(false)}
              className="fixed inset-0 z-50 flex items-center justify-center bg-[#29212B]/70 p-4 backdrop-blur-xs"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.85, rotate: -3 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ type: 'spring', stiffness: 380, damping: 24 }}
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-md overflow-visible rounded-2xl border-2 border-[#29212B] bg-[#FFF9EE] p-7 text-center text-[#29212B] shadow-[8px_10px_0_#29212B]"
              >
                {/* Original lightweight confetti burst */}
                {!reduceMotion && (
                  <div aria-hidden="true" className="pointer-events-none absolute top-1/2 left-1/2">
                    {CONFETTI_PIECES.map((piece) => (
                      <motion.span
                        key={piece.id}
                        initial={{ x: 0, y: 0, opacity: 1, scale: 0.6, rotate: 0 }}
                        animate={{
                          x: piece.x,
                          y: piece.y,
                          opacity: 0,
                          scale: 1.15,
                          rotate: piece.rotate,
                        }}
                        transition={{ duration: 1.1, ease: 'easeOut' }}
                        style={{ backgroundColor: piece.color }}
                        className={`absolute h-2.5 w-2.5 border border-[#29212B]/40 ${piece.shape}`}
                      />
                    ))}
                  </div>
                )}

                <span
                  aria-hidden="true"
                  className="washi-strip-lilac pointer-events-none absolute -top-3 left-1/2 h-6 w-28 -translate-x-1/2 -rotate-2 rounded-xs"
                />

                <button
                  type="button"
                  onClick={() => setSecretOpen(false)}
                  aria-label="Close secret popup"
                  className="absolute top-3 right-3 grid h-11 w-11 place-items-center rounded-xl border border-[#29212B] bg-[#F6B7CB] text-[#29212B] shadow-[2px_2px_0_#29212B] hover:bg-[#FFF19E]"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>

                <p className="mt-2 font-handwritten text-3xl font-bold text-[#842650]">
                  You found my little secret!
                </p>
                <p className="mt-3 rounded-xl border border-[#29212B] bg-[#FFF19E] p-4 font-handwritten text-2xl font-bold leading-snug text-[#29212B] shadow-[3px_3px_0_#29212B]">
                  &ldquo;Behind every working application is someone who Googled the error.&rdquo;
                </p>
                <p className="mt-3 font-mono text-[11px] font-semibold text-[#524656]">
                  — Byte, Chief Keyboard Warmer
                </p>

                <button
                  type="button"
                  onClick={() => setSecretOpen(false)}
                  className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#29212B] bg-[#29212B] px-5 py-2.5 text-sm font-bold text-[#FFF9EE] shadow-[3px_3px_0_#842650] hover:bg-[#842650]"
                >
                  Back to the desk
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </MotionConfig>
  );
}
