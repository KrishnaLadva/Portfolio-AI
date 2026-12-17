export type SocialPlatformId = 'instagram' | 'linkedin' | 'github';

export interface SocialLinkConfig {
  id: SocialPlatformId;
  platformName: string;
  displayName: string;
  handle: string;
  url: string;
  ctaLabel: string;
  ariaLabel: string;
  stickerNote: string;
  description: string;
}

export const INSTAGRAM_SOCIAL_LINK: SocialLinkConfig = {
  id: 'instagram',
  platformName: 'Instagram',
  displayName: 'Krishna Ladva',
  handle: '@ladva_2509',
  url: 'https://www.instagram.com/ladva_2509/',
  ctaLabel: 'Follow Me',
  ariaLabel: 'Follow Krishna Ladva (@ladva_2509) on Instagram (opens in a new tab)',
  stickerNote: 'visual notes & reels',
  description:
    'Creative snapshots, design experiments, and everyday visual notes behind the projects I build.',
};

export const LINKEDIN_SOCIAL_LINK: SocialLinkConfig = {
  id: 'linkedin',
  platformName: 'LinkedIn',
  displayName: 'Krishna Ladva',
  handle: 'krishnaladva09',
  url: 'https://www.linkedin.com/in/krishnaladva09/',
  ctaLabel: "Let's Connect",
  ariaLabel: 'Connect with Krishna Ladva (krishnaladva09) on LinkedIn (opens in a new tab)',
  stickerNote: 'software, ai & collabs',
  description:
    'My transition into AI and software engineering, project write-ups, cloud learning notes, and technical collaborations.',
};

export const GITHUB_SOCIAL_LINK: SocialLinkConfig = {
  id: 'github',
  platformName: 'GitHub',
  displayName: 'Krishna Ladva',
  handle: 'KrishnaLadva',
  url: 'https://github.com/KrishnaLadva',
  ctaLabel: 'Explore Code',
  ariaLabel: 'Explore Krishna Ladva (KrishnaLadva) repositories on GitHub (opens in a new tab)',
  stickerNote: 'python, react & ai builds',
  description:
    'Source code for web applications, AI workflow prototypes, full-stack coursework, and active builds.',
};

export const SOCIAL_LINKS: readonly SocialLinkConfig[] = [
  INSTAGRAM_SOCIAL_LINK,
  LINKEDIN_SOCIAL_LINK,
  GITHUB_SOCIAL_LINK,
];

export function extractLinkedInHandle(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return LINKEDIN_SOCIAL_LINK.handle;
  try {
    const parsed = new URL(trimmed);
    const segments = parsed.pathname.split('/').filter(Boolean);
    const inIndex = segments.indexOf('in');
    if (inIndex !== -1 && segments[inIndex + 1]) {
      return segments[inIndex + 1];
    }
    return segments[segments.length - 1] || LINKEDIN_SOCIAL_LINK.handle;
  } catch {
    return LINKEDIN_SOCIAL_LINK.handle;
  }
}

export function normalizeSocialUrl(rawUrl: string, fallbackUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return fallbackUrl;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return fallbackUrl;
    }
    if (
      parsed.hostname.includes('linkedin.com') &&
      parsed.pathname.replace(/\/+$/, '') === '/in/krishnaladva09'
    ) {
      return LINKEDIN_SOCIAL_LINK.url;
    }
    return parsed.toString();
  } catch {
    return fallbackUrl;
  }
}

export function resolveSocialLinks(linkedinUrlOverride?: string): {
  instagram: SocialLinkConfig;
  linkedin: SocialLinkConfig;
  github: SocialLinkConfig;
  all: [SocialLinkConfig, SocialLinkConfig, SocialLinkConfig];
} {
  const resolvedLinkedinUrl = normalizeSocialUrl(
    linkedinUrlOverride || '',
    LINKEDIN_SOCIAL_LINK.url,
  );
  const resolvedHandle = extractLinkedInHandle(resolvedLinkedinUrl);

  const linkedin: SocialLinkConfig = {
    ...LINKEDIN_SOCIAL_LINK,
    url: resolvedLinkedinUrl,
    handle: resolvedHandle,
    ariaLabel: `Connect with ${LINKEDIN_SOCIAL_LINK.displayName} (${resolvedHandle}) on LinkedIn (opens in a new tab)`,
  };

  return {
    instagram: INSTAGRAM_SOCIAL_LINK,
    linkedin,
    github: GITHUB_SOCIAL_LINK,
    all: [INSTAGRAM_SOCIAL_LINK, linkedin, GITHUB_SOCIAL_LINK],
  };
}
