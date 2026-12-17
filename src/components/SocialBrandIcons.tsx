import { useId } from 'react';
import { resolveSocialLinks, type SocialPlatformId } from '../config/socialLinks';

interface BrandIconProps {
  className?: string;
  variant?: 'brand' | 'monochrome';
}

export function InstagramBrandIcon({
  className = 'h-5 w-5',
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
          <radialGradient
            id={gradientId}
            cx="0"
            cy="0"
            r="1"
            gradientUnits="userSpaceOnUse"
            gradientTransform="translate(6.5 21.5) rotate(-52) scale(25.5)"
          >
            <stop offset="0%" stopColor="#FFDD55" />
            <stop offset="28%" stopColor="#FF543E" />
            <stop offset="65%" stopColor="#C837AB" />
            <stop offset="100%" stopColor="#3771C8" />
          </radialGradient>
        </defs>
      )}
      {variant === 'brand' ? (
        <>
          <rect x="2" y="2" width="20" height="20" rx="5.5" fill={`url(#${gradientId})`} />
          <rect
            x="5.35"
            y="5.35"
            width="13.3"
            height="13.3"
            rx="3.9"
            stroke="#FFFFFF"
            strokeWidth="1.65"
          />
          <circle cx="12" cy="12" r="3.25" stroke="#FFFFFF" strokeWidth="1.65" />
          <circle cx="16.05" cy="7.95" r="1.05" fill="#FFFFFF" />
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
  className = 'h-5 w-5',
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
        rx="4"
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
        rx="0.45"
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
  className = 'h-5 w-5',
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
        fill={variant === 'brand' ? '#181717' : 'currentColor'}
      />
    </svg>
  );
}

interface SocialInlineLinksProps {
  linkedinUrlOverride?: string;
  variant: 'hero' | 'about' | 'contact' | 'footer';
  className?: string;
}

const BRAND_BUTTON_STYLES: Record<SocialPlatformId, string> = {
  instagram:
    'hover:border-[#dc2743] hover:bg-[#fff0f3] hover:shadow-[3px_4px_0_#dc2743] focus-visible:ring-[#dc2743]',
  linkedin:
    'hover:border-[#0A66C2] hover:bg-[#eef6ff] hover:shadow-[3px_4px_0_#0A66C2] focus-visible:ring-[#0A66C2]',
  github:
    'hover:border-[#181717] hover:bg-[#fff19e] hover:shadow-[3px_4px_0_#181717] focus-visible:ring-[#29212b]',
};

function renderPlatformIcon(id: SocialPlatformId, iconClassName: string) {
  switch (id) {
    case 'instagram':
      return <InstagramBrandIcon className={iconClassName} variant="brand" />;
    case 'linkedin':
      return <LinkedInBrandIcon className={iconClassName} variant="brand" />;
    case 'github':
      return <GitHubBrandIcon className={iconClassName} variant="brand" />;
  }
}

export function SocialInlineLinks({
  linkedinUrlOverride,
  variant,
  className = '',
}: SocialInlineLinksProps) {
  const { all } = resolveSocialLinks(linkedinUrlOverride);
  const isFooter = variant === 'footer';

  const rowClassName = isFooter
    ? `inline-flex flex-row items-center gap-3 ${className}`
    : `flex flex-row flex-wrap items-center gap-3.5 ${className}`;

  const buttonSizeClass = isFooter
    ? 'h-10 w-10 rounded-xl shadow-[2px_2px_0_#29212b]'
    : 'h-11 w-11 rounded-xl shadow-[2px_3px_0_#29212b]';

  const iconSizeClass = isFooter
    ? 'h-5 w-5 shrink-0 transition-transform duration-200 ease-out group-hover:scale-110'
    : 'h-[22px] w-[22px] shrink-0 transition-transform duration-200 ease-out group-hover:scale-110';

  return (
    <div
      className={rowClassName}
      aria-label="Social media profiles"
    >
      {all.map((item) => (
        <a
          key={item.id}
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={item.ariaLabel}
          title={item.tooltipLabel}
          className={`group relative inline-flex shrink-0 items-center justify-center border border-[#29212b] bg-[#fffaf0] transition-all duration-200 ease-out hover:-translate-y-0.5 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${buttonSizeClass} ${BRAND_BUTTON_STYLES[item.id]}`}
        >
          {renderPlatformIcon(item.id, iconSizeClass)}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-9 left-1/2 z-20 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-md border border-[#29212b] bg-[#29212b] px-2 py-0.5 text-[11px] font-medium text-[#fffaf0] opacity-0 shadow-sm transition-all duration-150 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100"
          >
            {item.tooltipLabel}
          </span>
        </a>
      ))}
    </div>
  );
}
