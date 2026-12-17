import { useId } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { resolveSocialLinks } from '../config/socialLinks';

interface BrandIconProps {
  className?: string;
  variant?: 'brand' | 'monochrome';
}

export function InstagramBrandIcon({
  className = 'h-4 w-4',
  variant = 'brand',
}: BrandIconProps) {
  const gradientId = useId();

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {variant === 'brand' && (
        <defs>
          <linearGradient id={gradientId} x1="2" y1="22" x2="22" y2="2" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f09433" />
            <stop offset="25%" stopColor="#e6683c" />
            <stop offset="50%" stopColor="#dc2743" />
            <stop offset="75%" stopColor="#cc2366" />
            <stop offset="100%" stopColor="#bc1888" />
          </linearGradient>
        </defs>
      )}
      {variant === 'brand' ? (
        <>
          <rect x="2" y="2" width="20" height="20" rx="6" fill={`url(#${gradientId})`} />
          <rect
            x="5.25"
            y="5.25"
            width="13.5"
            height="13.5"
            rx="4"
            stroke="#FFFFFF"
            strokeWidth="1.7"
          />
          <circle cx="12" cy="12" r="3.2" stroke="#FFFFFF" strokeWidth="1.7" />
          <circle cx="16.1" cy="7.9" r="1.05" fill="#FFFFFF" />
        </>
      ) : (
        <>
          <rect
            x="2.75"
            y="2.75"
            width="18.5"
            height="18.5"
            rx="5.5"
            stroke="currentColor"
            strokeWidth="1.9"
          />
          <circle cx="12" cy="12" r="4.1" stroke="currentColor" strokeWidth="1.9" />
          <circle cx="17.2" cy="6.8" r="1.2" fill="currentColor" />
        </>
      )}
    </svg>
  );
}

export function LinkedInBrandIcon({
  className = 'h-4 w-4',
  variant = 'brand',
}: BrandIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="2"
        y="2"
        width="20"
        height="20"
        rx="4.5"
        fill={variant === 'brand' ? '#0A66C2' : 'currentColor'}
      />
      <circle
        cx="7.75"
        cy="7.8"
        r="1.35"
        fill={variant === 'brand' ? '#FFFFFF' : '#0A66C2'}
      />
      <rect
        x="6.6"
        y="10.4"
        width="2.3"
        height="7.3"
        rx="0.5"
        fill={variant === 'brand' ? '#FFFFFF' : '#0A66C2'}
      />
      <path
        d="M11.2 10.4H13.4V11.45C13.84 10.76 14.66 10.2 15.8 10.2C17.65 10.2 18.6 11.35 18.6 13.48V17.7H16.3V13.88C16.3 12.82 15.9 12.16 14.95 12.16C14.06 12.16 13.5 12.78 13.5 13.88V17.7H11.2V10.4Z"
        fill={variant === 'brand' ? '#FFFFFF' : '#0A66C2'}
      />
    </svg>
  );
}

export function GitHubBrandIcon({
  className = 'h-4 w-4',
  variant = 'brand',
}: BrandIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2Z"
        fill={variant === 'brand' ? '#1F2328' : 'currentColor'}
      />
    </svg>
  );
}

interface SocialInlineLinksProps {
  linkedinUrlOverride?: string;
  variant: 'hero' | 'about' | 'contact' | 'footer';
  className?: string;
}

export function SocialInlineLinks({
  linkedinUrlOverride,
  variant,
  className = '',
}: SocialInlineLinksProps) {
  const { instagram, linkedin, github } = resolveSocialLinks(linkedinUrlOverride);

  if (variant === 'hero') {
    return (
      <div
        className={`flex flex-wrap items-center gap-2.5 ${className}`}
        aria-label="Social media and developer profiles"
      >
        <a
          href={github.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={github.ariaLabel}
          className="group inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#29212b] bg-[#fffaf0] px-3.5 py-2 text-xs font-semibold text-[#29212b] shadow-[2px_3px_0_#29212b] transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#fff19e]"
        >
          <GitHubBrandIcon className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
          <span>{github.handle}</span>
          <ArrowUpRight
            className="h-3.5 w-3.5 text-[#29212b] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </a>

        <a
          href={linkedin.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={linkedin.ariaLabel}
          className="group inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#29212b] bg-[#fffaf0] px-3.5 py-2 text-xs font-semibold text-[#29212b] shadow-[2px_3px_0_#29212b] transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#ded5ff]"
        >
          <LinkedInBrandIcon className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
          <span>{linkedin.handle}</span>
          <ArrowUpRight
            className="h-3.5 w-3.5 text-[#0A66C2] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </a>

        <a
          href={instagram.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={instagram.ariaLabel}
          className="group inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#29212b] bg-[#fffaf0] px-3.5 py-2 text-xs font-semibold text-[#29212b] shadow-[2px_3px_0_#29212b] transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#ffdfcc]"
        >
          <InstagramBrandIcon className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
          <span>{instagram.handle}</span>
          <ArrowUpRight
            className="h-3.5 w-3.5 text-[#7e2853] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </a>
      </div>
    );
  }

  if (variant === 'about') {
    return (
      <div className={`flex flex-wrap items-center gap-3 ${className}`}>
        <a
          href={github.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={github.ariaLabel}
          className="group paper-card-soft inline-flex min-h-[40px] items-center gap-2 px-3.5 py-1.5 text-xs font-semibold text-[#29212b] transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#fff19e]"
        >
          <GitHubBrandIcon className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
          <span>GitHub · {github.handle}</span>
          <ArrowUpRight
            className="h-3.5 w-3.5 text-[#29212b] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </a>

        <a
          href={linkedin.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={linkedin.ariaLabel}
          className="group paper-card-soft inline-flex min-h-[40px] items-center gap-2 px-3.5 py-1.5 text-xs font-semibold text-[#29212b] transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#ded5ff]"
        >
          <LinkedInBrandIcon className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
          <span>LinkedIn · {linkedin.handle}</span>
          <ArrowUpRight
            className="h-3.5 w-3.5 text-[#0A66C2] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </a>

        <a
          href={instagram.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={instagram.ariaLabel}
          className="group paper-card-soft inline-flex min-h-[40px] items-center gap-2 px-3.5 py-1.5 text-xs font-semibold text-[#29212b] transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#ffdfcc]"
        >
          <InstagramBrandIcon className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
          <span>Instagram · {instagram.handle}</span>
          <ArrowUpRight
            className="h-3.5 w-3.5 text-[#7e2853] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </a>
      </div>
    );
  }

  if (variant === 'contact') {
    return (
      <div className={`flex flex-wrap items-center gap-3 pt-2 ${className}`}>
        <a
          href={github.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={github.ariaLabel}
          className="group inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#29212b] bg-[#fffaf0] px-3.5 py-2 text-sm font-semibold text-[#29212b] shadow-[2px_3px_0_#29212b] transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#fff19e]"
        >
          <GitHubBrandIcon className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
          <span>{github.handle}</span>
          <ArrowUpRight
            className="h-4 w-4 text-[#29212b] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </a>

        <a
          href={linkedin.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={linkedin.ariaLabel}
          className="group inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#29212b] bg-[#fffaf0] px-3.5 py-2 text-sm font-semibold text-[#29212b] shadow-[2px_3px_0_#29212b] transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#ded5ff]"
        >
          <LinkedInBrandIcon className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
          <span>{linkedin.handle}</span>
          <ArrowUpRight
            className="h-4 w-4 text-[#0A66C2] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </a>

        <a
          href={instagram.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={instagram.ariaLabel}
          className="group inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#29212b] bg-[#fffaf0] px-3.5 py-2 text-sm font-semibold text-[#29212b] shadow-[2px_3px_0_#29212b] transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#ffdfcc]"
        >
          <InstagramBrandIcon className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
          <span>{instagram.handle}</span>
          <ArrowUpRight
            className="h-4 w-4 text-[#7e2853] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </a>
      </div>
    );
  }

  return (
    <div className={`flex flex-wrap items-center gap-4 ${className}`}>
      <a
        href={github.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={github.ariaLabel}
        className="group inline-flex items-center gap-1.5 font-medium text-[#29212b] transition-colors hover:text-[#7e2853]"
      >
        <GitHubBrandIcon className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:scale-110" />
        <span>{github.handle}</span>
      </a>

      <a
        href={linkedin.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={linkedin.ariaLabel}
        className="group inline-flex items-center gap-1.5 font-medium text-[#29212b] transition-colors hover:text-[#0A66C2]"
      >
        <LinkedInBrandIcon className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:scale-110" />
        <span>{linkedin.handle}</span>
      </a>

      <a
        href={instagram.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={instagram.ariaLabel}
        className="group inline-flex items-center gap-1.5 font-medium text-[#29212b] transition-colors hover:text-[#7e2853]"
      >
        <InstagramBrandIcon className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:scale-110" />
        <span>{instagram.handle}</span>
      </a>
    </div>
  );
}
