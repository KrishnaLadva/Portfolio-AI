import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Bell,
  BookOpen,
  Bot,
  BriefcaseBusiness,
  ChevronDown,
  CodeXml,
  FileText,
  FolderCode,
  House,
  Menu,
  PenLine,
  Smile,
  Sparkles,
  Workflow,
  X,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

interface NavbarProps {
  brandName: string;
  isArticleView?: boolean;
  isAuthenticated?: boolean;
  isAdmin?: boolean;
  unreadInboxCount?: number;
  activeHash?: string;
  onNavigateSection?: (href: string) => void;
}

interface MenuItem {
  label: string;
  href: string;
  description: string;
  color: string;
  icon: typeof House;
}

const MOBILE_NAV_LINKS = [
  { label: 'Home', href: '#top', color: '#fff19e', icon: House },
  { label: 'About', href: '#about', color: '#f6b7cb', icon: Smile },
  { label: 'Projects', href: '#portfolio', color: '#bbdafa', icon: FolderCode },
  { label: 'Skills', href: '#skills', color: '#c9ecd8', icon: CodeXml },
  { label: 'Experience', href: '#experience', color: '#ffd3b0', icon: BriefcaseBusiness },
  { label: 'Learning Journey', href: '#learning-journey', color: '#dfd1fa', icon: BookOpen },
  { label: 'Blog', href: '#blog', color: '#f6b7cb', icon: PenLine },
  { label: 'Resume', href: '#resume', color: '#fff19e', icon: FileText },
  { label: 'Automation Lab', href: '#/automation-lab', color: '#c9ecd8', icon: Workflow },
  { label: 'AI Tools', href: '#/ai-tools', color: '#ffd3b0', icon: Bot },
] as const;

type DropdownKey = 'ai-hub' | 'about';

export default function Navbar({
  brandName,
  isArticleView = false,
  isAuthenticated = false,
  isAdmin = false,
  unreadInboxCount = 0,
  activeHash = '',
  onNavigateSection,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<DropdownKey | null>(null);
  const reduceMotion = useReducedMotion();
  const navRef = useRef<HTMLElement | null>(null);
  const triggerRefs = useRef<Record<DropdownKey, HTMLButtonElement | null>>({
    'ai-hub': null,
    about: null,
  });

  const studioHref = isAuthenticated ? '#/dashboard' : '#/login';
  const studioLabel = isAuthenticated ? 'Dashboard' : 'PortfolioAI';
  const isStudioActive =
    activeHash.startsWith('#/dashboard') ||
    activeHash.startsWith('#/login') ||
    activeHash.startsWith('#/signup') ||
    activeHash.startsWith('#/forgot-password') ||
    activeHash.startsWith('#/u/');

  const aiHubItems: MenuItem[] = [
    {
      label: 'AI Tools (KL Automate)',
      href: '#/ai-tools',
      description: '12 live Gemini tools & workflow canvas',
      color: '#ffd3b0',
      icon: Bot,
    },
    {
      label: 'Automation Lab',
      href: '#/automation-lab',
      description: '5 quick automation pipelines',
      color: '#c9ecd8',
      icon: Workflow,
    },
    {
      label: studioLabel,
      href: studioHref,
      description: isAuthenticated ? 'Manage your PortfolioAI workspace' : 'Sign in to build & sync boards',
      color: '#dfd1fa',
      icon: Sparkles,
    },
  ];

  const aboutItems: MenuItem[] = [
    {
      label: 'About',
      href: '#about',
      description: 'Background & creative foundation',
      color: '#f6b7cb',
      icon: Smile,
    },
    {
      label: 'Skills',
      href: '#skills',
      description: 'Languages, AI stack & tooling',
      color: '#c9ecd8',
      icon: CodeXml,
    },
    {
      label: 'Experience',
      href: '#experience',
      description: 'Digital marketing & hands-on work',
      color: '#ffd3b0',
      icon: BriefcaseBusiness,
    },
    {
      label: 'Learning Journey',
      href: '#learning-journey',
      description: 'AI automation roadmap & milestones',
      color: '#dfd1fa',
      icon: BookOpen,
    },
  ];

  function isCurrent(href: string) {
    if (activeHash === '#/automation-lab' || activeHash === '#automation-lab') {
      return href === '#/automation-lab';
    }
    if (
      activeHash === '#/ai-tools' ||
      activeHash === '#ai-tools' ||
      activeHash.startsWith('#/ai-tools/')
    ) {
      return href === '#/ai-tools';
    }
    if (isStudioActive) return href === studioHref;
    if (isArticleView) return href === '#blog';
    return (activeHash || '#top') === href;
  }

  const isAiHubActive = aiHubItems.some((item) => isCurrent(item.href));
  const isAboutActive = aboutItems.some((item) => isCurrent(item.href));

  useEffect(() => {
    if (!openDropdown) return;
    function handleOutsideClick(e: MouseEvent) {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        const currentKey = openDropdown;
        setOpenDropdown(null);
        if (currentKey) {
          triggerRefs.current[currentKey]?.focus();
        }
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openDropdown]);

  function handleLinkClick(e: React.MouseEvent<HTMLAnchorElement>, href: string) {
    setMobileMenuOpen(false);
    setOpenDropdown(null);
    if (onNavigateSection) {
      e.preventDefault();
      onNavigateSection(href);
    }
  }

  function renderDesktopLink(label: string, href: string, color: string, Icon: typeof House) {
    const current = isCurrent(href);
    return (
      <a
        key={href}
        href={href}
        onClick={(e) => handleLinkClick(e, href)}
        aria-current={current ? 'location' : undefined}
        style={{ backgroundColor: color }}
        className={`group relative inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#29212b] px-2.5 text-[13px] font-semibold text-[#29212b] shadow-[2px_2px_0_#29212b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7e2853] motion-safe:transition-transform motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0 xl:px-3 ${
          current ? 'ring-2 ring-inset ring-white' : ''
        }`}
      >
        {current && (
          <span
            aria-hidden="true"
            className="absolute -top-1.5 left-1/2 h-2.5 w-7 -translate-x-1/2 -rotate-6 border border-black/15 bg-[#f5deb3]/95"
          />
        )}
        <Icon aria-hidden="true" size={14} className="shrink-0 motion-safe:transition-transform motion-safe:group-hover:-rotate-12" />
        <span>{label}</span>
      </a>
    );
  }

  function renderDropdown(
    key: DropdownKey,
    label: string,
    color: string,
    Icon: typeof House,
    items: MenuItem[],
    active: boolean,
  ) {
    const isOpen = openDropdown === key;
    const menuId = `nav-dropdown-${key}`;
    return (
      <div className="relative">
        <button
          ref={(el) => {
            triggerRefs.current[key] = el;
          }}
          type="button"
          aria-expanded={isOpen}
          aria-haspopup="menu"
          aria-controls={isOpen ? menuId : undefined}
          onClick={() => setOpenDropdown((prev) => (prev === key ? null : key))}
          style={{ backgroundColor: color }}
          className={`group relative inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#29212b] px-2.5 text-[13px] font-semibold text-[#29212b] shadow-[2px_2px_0_#29212b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7e2853] motion-safe:transition-transform motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0 xl:px-3 ${
            active ? 'ring-2 ring-inset ring-white' : ''
          }`}
        >
          {active && (
            <span
              aria-hidden="true"
              className="absolute -top-1.5 left-1/2 h-2.5 w-7 -translate-x-1/2 -rotate-6 border border-black/15 bg-[#f5deb3]/95"
            />
          )}
          <Icon aria-hidden="true" size={14} className="shrink-0" />
          <span>{label}</span>
          <ChevronDown
            aria-hidden="true"
            size={14}
            className={`shrink-0 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {isOpen && (
          <div
            id={menuId}
            role="menu"
            aria-label={`${label} menu`}
            className="absolute left-0 top-[calc(100%+10px)] z-50 w-64 rounded-xl border-2 border-[#29212b] bg-[#fffaf0] p-2 shadow-[5px_5px_0_#29212b]"
          >
            {items.map((item) => {
              const ItemIcon = item.icon;
              const current = isCurrent(item.href);
              return (
                <a
                  key={item.href}
                  href={item.href}
                  role="menuitem"
                  aria-current={current ? 'location' : undefined}
                  onClick={(e) => handleLinkClick(e, item.href)}
                  className={`flex items-start gap-2.5 rounded-lg border px-2.5 py-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#7e2853] ${
                    current
                      ? 'border-[#29212b] bg-white shadow-[2px_2px_0_#29212b]'
                      : 'border-transparent hover:border-[#29212b] hover:bg-white'
                  }`}
                >
                  <span
                    style={{ backgroundColor: item.color }}
                    className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-md border border-[#29212b]"
                    aria-hidden="true"
                  >
                    <ItemIcon size={14} className="text-[#29212b]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-1 text-[13px] font-bold text-[#29212b]">
                      <span className="truncate">{item.label}</span>
                      {current && (
                        <span className="rounded bg-[#7e2853] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                          Here
                        </span>
                      )}
                    </span>
                    <span className="block text-[11px] leading-snug text-[#524656]">
                      {item.description}
                    </span>
                  </span>
                </a>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#29212b] bg-[#fffaf0]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line brand wordmark */}
        <a
          href="#top"
          onClick={(e) => handleLinkClick(e, '#top')}
          className="group flex shrink-0 items-center gap-2 whitespace-nowrap font-editorial text-xl font-semibold tracking-tight text-[#29212b] transition-colors hover:text-[#7e2853]"
        >
          <span
            aria-hidden="true"
            className="hidden size-8 -rotate-6 place-items-center rounded-lg border border-[#29212b] bg-[#f6b7cb] shadow-[2px_2px_0_#29212b] motion-safe:transition-transform motion-safe:group-hover:rotate-6 min-[380px]:grid"
          >
            <Sparkles size={18} />
          </span>
          <span className="bg-[linear-gradient(transparent_68%,#fff19e_68%)]">{brandName}</span>
        </a>

        {/* Zone 2: Compact single-row desktop navigation with grouped menus */}
        <nav
          ref={navRef}
          aria-label="Primary navigation"
          className="hidden items-center gap-1.5 lg:flex xl:gap-2"
        >
          {renderDesktopLink('Home', '#top', '#fff19e', House)}
          {renderDesktopLink('Projects', '#portfolio', '#bbdafa', FolderCode)}
          {renderDropdown('ai-hub', 'AI Hub', '#c9ecd8', Bot, aiHubItems, isAiHubActive)}
          {renderDropdown('about', 'About', '#dfd1fa', Smile, aboutItems, isAboutActive)}
          {renderDesktopLink('Blog', '#blog', '#f6b7cb', PenLine)}
          {renderDesktopLink('Resume', '#resume', '#ffd3b0', FileText)}
        </nav>

        {/* Zone 3: Admin Notification Bell + Primary Let's Connect CTA + Mobile Menu */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          {isAdmin && (
            <a
              href="#contact-inbox"
              onClick={(e) => handleLinkClick(e, '#contact-inbox')}
              aria-label={`Owner inbox notifications (${unreadInboxCount} unread)`}
              title={`Owner Inbox: ${unreadInboxCount} unread`}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#29212b] bg-white text-[#29212b] shadow-[2px_2px_0_#29212b] transition-colors hover:bg-[#fff19e]"
            >
              <Bell className="h-4 w-4 text-[#7e2853]" aria-hidden="true" />
              {unreadInboxCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 inline-flex min-w-5 items-center justify-center rounded-full border border-[#29212b] bg-[#fff19e] px-1 text-[10px] font-bold leading-4 text-[#29212b] tabular-nums">
                  {unreadInboxCount > 99 ? '99+' : unreadInboxCount}
                </span>
              )}
            </a>
          )}
          <a
            href="#contact"
            onClick={(e) => handleLinkClick(e, '#contact')}
            className="hidden h-9 shrink-0 items-center justify-center whitespace-nowrap rounded-md border border-[#29212b] bg-[#fff19e] px-3.5 text-[13px] font-semibold text-[#29212b] shadow-[3px_3px_0_#29212b] transition-all duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-[#f6b7cb] hover:shadow-[4px_4px_0_#29212b] sm:inline-flex"
          >
            Let&apos;s Connect
          </a>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            id="portfolio-menu-toggle"
            aria-controls={mobileMenuOpen ? 'portfolio-pins' : undefined}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#29212b] bg-[#fff19e] text-[#29212b] shadow-[2px_2px_0_#29212b] motion-safe:transition-transform motion-safe:active:scale-90 lg:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          id="portfolio-pins"
          aria-label="Mobile navigation"
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setMobileMenuOpen(false);
              document.getElementById('portfolio-menu-toggle')?.focus();
            }
          }}
          className="absolute inset-x-0 top-full max-h-[calc(100dvh-64px)] overflow-y-auto overscroll-contain border-y border-[#29212b] bg-[#fffaf0] p-4 shadow-xl lg:hidden"
          style={{ backgroundImage: 'radial-gradient(#7e285324 1px, transparent 1px)', backgroundSize: '16px 16px' }}
        >
          <div className="mx-auto grid max-w-2xl grid-cols-2 gap-3 py-2 text-[#29212b]">
            {[
              ...MOBILE_NAV_LINKS,
              {
                href: studioHref,
                label: isAuthenticated ? 'PortfolioAI Dashboard' : 'PortfolioAI Login / Sign Up',
                color: '#dfd1fa',
                icon: Sparkles,
              },
              {
                href: '#contact',
                label: "Let's Connect",
                color: '#bbdafa',
                icon: ArrowUpRight,
              },
            ].map(({ href, label, color, icon: Icon }, i) => {
              const current = isCurrent(href);
              return (
                <motion.a
                  key={href}
                  href={href}
                  aria-current={current ? 'location' : undefined}
                  onClick={(e) => handleLinkClick(e, href)}
                  initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18, delay: reduceMotion ? 0 : i * 0.025 }}
                  className="group relative rounded-xl border border-[#29212b] bg-white p-1 shadow-[3px_3px_0_#29212b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7e2853] motion-safe:transition-transform motion-safe:hover:-translate-y-1 motion-safe:active:scale-95"
                >
                  {i % 3 === 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-1.5 left-1/2 h-3 w-12 -translate-x-1/2 -rotate-6 border border-black/10 bg-[#f5deb3]/90"
                    />
                  )}
                  <span style={{ backgroundColor: color }} className="flex h-full min-h-24 flex-col justify-between gap-2 rounded-lg p-3">
                    <span className="flex items-center justify-between" aria-hidden="true">
                      <Icon className="size-6 -rotate-6 motion-safe:transition-transform motion-safe:group-hover:rotate-6" />
                      {current ? (
                        <span className="rounded-full bg-[#7e2853] px-2 py-1 text-xs text-white">Here</span>
                      ) : (
                        <ArrowUpRight size={18} />
                      )}
                    </span>
                    <span className="font-editorial text-lg font-semibold leading-tight [overflow-wrap:anywhere] sm:text-xl">
                      {label}
                    </span>
                  </span>
                </motion.a>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
