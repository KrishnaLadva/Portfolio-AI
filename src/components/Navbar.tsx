import { useState } from 'react';
import { Bell, Menu, X, House, Smile, FolderCode, CodeXml, BriefcaseBusiness, BookOpen, PenLine, FileText, ArrowUpRight, Sparkles, Mail } from 'lucide-react';

import { motion, useReducedMotion } from 'motion/react';

const pins = [
  [House, '#fff19e'], [Smile, '#f6b7cb'],
  [FolderCode, '#bbdafa'], [CodeXml, '#c9ecd8'],
  [BriefcaseBusiness, '#ffd3b0'], [BookOpen, '#dfd1fa'],
  [PenLine, '#f6b7cb'], [FileText, '#fff19e'],
  [Sparkles, '#dfd1fa'], [Mail, '#c9ecd8'],
] as const;

interface NavbarProps {
  brandName: string;
  isArticleView?: boolean;
  isAuthenticated?: boolean;
  isAdmin?: boolean;
  unreadInboxCount?: number;
  activeHash?: string;
  onNavigateSection?: (href: string) => void;
}

const NAV_LINKS = [
  { label: 'Home', href: '#top' },
  { label: 'About', href: '#about' },
  { label: 'Projects', href: '#portfolio' },
  { label: 'Skills', href: '#skills' },
  { label: 'Experience', href: '#experience' },
  { label: 'Learning Journey', href: '#learning-journey' },
  { label: 'Blog', href: '#blog' },
  { label: 'Resume', href: '#resume' },
];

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
  const reduceMotion = useReducedMotion();
  const studioHref = isAuthenticated ? '#/dashboard' : '#/login';
  const studioLabel = isAuthenticated ? 'Dashboard' : 'PortfolioAI';
  const isStudioActive =
    activeHash.startsWith('#/dashboard') ||
    activeHash.startsWith('#/login') ||
    activeHash.startsWith('#/signup') ||
    activeHash.startsWith('#/forgot-password') ||
    activeHash.startsWith('#/u/');

  function handleLinkClick(e: React.MouseEvent<HTMLAnchorElement>, href: string) {
    setMobileMenuOpen(false);
    if (onNavigateSection) {
      e.preventDefault();
      onNavigateSection(href);
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#29212b] bg-[#fffaf0]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line brand wordmark */}
        <a
          href="#top"
          onClick={(e) => handleLinkClick(e, '#top')}
          className="font-editorial text-xl font-semibold tracking-tight text-[#29212b] whitespace-nowrap shrink-0 hover:text-[#7e2853] transition-colors"
        >
          {brandName}
        </a>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-3.5 xl:gap-4.5">
          {NAV_LINKS.map((link) => {
            const isBlogActive = isArticleView && link.href === '#blog';
            return (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => handleLinkClick(e, link.href)}
                aria-current={isBlogActive ? 'page' : undefined}
                className={`text-[13px] xl:text-sm font-medium transition-colors duration-150 hover:text-[#7e2853] hover:underline hover:underline-offset-4 whitespace-nowrap shrink-0 ${
                  isBlogActive
                    ? 'text-[#7e2853] underline underline-offset-4 font-semibold'
                    : 'text-[#524656]'
                }`}
              >
                {link.label}
              </a>
            );
          })}
          <a
            href={studioHref}
            onClick={(e) => handleLinkClick(e, studioHref)}
            aria-current={isStudioActive ? 'page' : undefined}
            className={`text-[13px] xl:text-sm font-semibold transition-colors duration-150 hover:text-[#7e2853] hover:underline hover:underline-offset-4 whitespace-nowrap shrink-0 ${
              isStudioActive ? 'text-[#7e2853] underline underline-offset-4' : 'text-[#29212b]'
            }`}
          >
            {studioLabel}
          </a>
        </nav>

        {/* Zone 3: Admin Notification Bell + Primary Let's Connect CTA */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          {isAdmin && (
            <a
              href="#contact-inbox"
              onClick={(e) => handleLinkClick(e, '#contact-inbox')}
              aria-label={`Owner inbox notifications (${unreadInboxCount} unread)`}
              title={`Owner Inbox: ${unreadInboxCount} unread`}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#29212b] bg-white text-[#29212b] shadow-[2px_2px_0_#29212b] transition-colors hover:bg-[#fff19e]"
            >
              <Bell className="h-4 w-4 text-[#7e2853]" aria-hidden="true" />
              {unreadInboxCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 inline-flex min-w-5 items-center justify-center rounded-full border border-[#29212b] bg-[#fff19e] px-1 text-[10px] font-bold leading-4 text-[#29212b] tabular-nums">
                  {unreadInboxCount > 99 ? '99+' : unreadInboxCount}
                </span>
              )}
            </a>
          )}
          <a
            href="#contact"
            onClick={(e) => handleLinkClick(e, '#contact')}
            className="hidden sm:inline-flex items-center justify-center rounded-md border border-[#29212b] bg-[#fff19e] px-3.5 py-2 text-[13px] xl:text-sm font-semibold text-[#29212b] shadow-[3px_3px_0_#29212b] transition-all duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-[#f6b7cb] hover:shadow-[4px_4px_0_#29212b] whitespace-nowrap shrink-0"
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
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#29212b] bg-white text-[#29212b] shadow-[2px_2px_0_#29212b] lg:hidden"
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
          className="absolute inset-x-0 top-full max-h-[calc(100dvh-72px)] overflow-y-auto overscroll-contain border-y border-[#29212b] bg-[#fffaf0] p-4 shadow-xl lg:hidden"
          style={{ backgroundImage: 'radial-gradient(#7e285324 1px, transparent 1px)', backgroundSize: '16px 16px' }}
        >
          <div className="mx-auto grid max-w-2xl grid-cols-2 gap-3 py-2 text-[#29212b]">
            {[
              ...NAV_LINKS,
              { href: studioHref, label: isAuthenticated ? 'PortfolioAI Dashboard' : 'PortfolioAI Login / Sign Up' },
              { href: '#contact', label: "Let's Connect" },
            ].map(({ href, label }, i) => {
              const [Icon, color] = pins[i] ?? [Sparkles, '#fff19e'];
              const current = href === studioHref ? isStudioActive :
                isArticleView ? href === '#blog' : (activeHash || '#top') === href;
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
                  {i % 3 === 0 && <span aria-hidden="true" className="absolute -top-1.5 left-1/2 h-3 w-12 -translate-x-1/2 -rotate-6 border border-black/10 bg-[#f5deb3]/90" />}
                  <span style={{ backgroundColor: color }} className="flex h-full min-h-24 flex-col justify-between gap-2 rounded-lg p-3">
                    <span className="flex items-center justify-between" aria-hidden="true">
                      <Icon className="size-6 -rotate-6 motion-safe:transition-transform motion-safe:group-hover:rotate-6" />
                      {current ? <span className="rounded-full bg-[#7e2853] px-2 py-1 text-xs text-white">Here</span> : <ArrowUpRight size={18} />}
                    </span>
                    <span className="font-editorial text-lg font-semibold leading-tight [overflow-wrap:anywhere] sm:text-xl">{label}</span>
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
