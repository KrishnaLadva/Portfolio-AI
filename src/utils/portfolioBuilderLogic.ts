import type { PortfolioProject, ProfileData } from '../types/portfolio';
import {
  buildEducationDocPayload,
  buildPortfolioPayload,
  buildProjectDocPayload,
  buildSkillDocPayload,
  sanitizeSlug,
} from './firebaseSchema';

export type AppViewRoute =
  | { view: 'showcase' }
  | { view: 'article'; slug: string }
  | { view: 'auth'; mode: 'login' | 'signup' | 'forgot-password' }
  | { view: 'dashboard' }
  | { view: 'automation-lab' }
  | { view: 'kl-automate'; toolId?: string }
  | { view: 'public-portfolio'; slugOrId: string };

export function parseAppRoute(hash: string): AppViewRoute {
  const clean = (hash || '').trim();

  if (clean.startsWith('#article/')) {
    const slug = clean.slice('#article/'.length).trim();
    if (slug) return { view: 'article', slug };
  }

  if (clean === '#/login' || clean === '#login') {
    return { view: 'auth', mode: 'login' };
  }
  if (clean === '#/signup' || clean === '#signup') {
    return { view: 'auth', mode: 'signup' };
  }
  if (clean === '#/forgot-password' || clean === '#forgot-password') {
    return { view: 'auth', mode: 'forgot-password' };
  }
  if (clean === '#/dashboard' || clean === '#dashboard') {
    return { view: 'dashboard' };
  }
  if (clean === '#/automation-lab' || clean === '#automation-lab') {
    return { view: 'automation-lab' };
  }
  if (clean === '#/ai-tools' || clean === '#ai-tools') {
    return { view: 'kl-automate' };
  }
  if (clean.startsWith('#/ai-tools/')) {
    const toolId = clean.slice('#/ai-tools/'.length).trim();
    return toolId ? { view: 'kl-automate', toolId } : { view: 'kl-automate' };
  }
  if (clean.startsWith('#/u/')) {
    const slugOrId = clean.slice('#/u/'.length).trim();
    if (slugOrId) return { view: 'public-portfolio', slugOrId };
  }

  return { view: 'showcase' };
}

export function createEmptyPortfolioSeed(params: {
  uid: string;
  displayName: string | null | undefined;
  email: string | null | undefined;
}) {
  const emailName = (params.email ?? '').split('@')[0] || 'creator';
  const cleanName = (params.displayName ?? '').trim() || emailName;
  const slugBase = cleanName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const slug = sanitizeSlug(
    slugBase ? `${slugBase}-${params.uid.slice(0, 4).toLowerCase()}` : `u-${params.uid.slice(0, 6)}`,
    params.uid,
  );

  // Strictly empty starter portfolio for new accounts — never copies Krishna Ladva's personal data.
  return buildPortfolioPayload({
    ownerId: params.uid,
    slug,
    displayName: cleanName,
    headline: '',
    roleTitle: '',
    bio: '',
    location: '',
    publicContactEmail: '',
    websiteUrl: '',
    linkedinUrl: '',
    githubUrl: '',
    themeAccent: 'butter',
    isPublic: false,
    migratedFromLegacy: false,
  });
}

export function isEligibleForOwnerMigration(params: {
  isAdmin: boolean;
  emailVerified: boolean;
}): boolean {
  return Boolean(params.emailVerified && params.isAdmin);
}

export interface LegacyOwnerMigrationPlan {
  portfolio: ReturnType<typeof buildPortfolioPayload>;
  projects: ReturnType<typeof buildProjectDocPayload>[];
  skills: ReturnType<typeof buildSkillDocPayload>[];
  education: ReturnType<typeof buildEducationDocPayload>[];
}

export function buildLegacyOwnerMigrationPlan(params: {
  ownerUid: string;
  profile: ProfileData;
  legacyProjects: PortfolioProject[];
}): LegacyOwnerMigrationPlan {
  const portfolio = buildPortfolioPayload({
    ownerId: params.ownerUid,
    slug: 'krishna-ladva',
    displayName: params.profile.name,
    headline: params.profile.heroHeadline,
    roleTitle: params.profile.roleTitle,
    bio: params.profile.aboutIntro,
    location: params.profile.location,
    publicContactEmail: params.profile.email,
    websiteUrl: '',
    linkedinUrl: params.profile.linkedinUrl,
    githubUrl: params.profile.nextAuraGithubUrl,
    themeAccent: 'butter',
    isPublic: true,
    migratedFromLegacy: true,
  });

  const projects = params.legacyProjects.slice(0, 12).map((item) =>
    buildProjectDocPayload({
      ownerId: params.ownerUid,
      portfolioId: params.ownerUid,
      title: item.title,
      category: item.category,
      summary: item.shortDescription || item.overview,
      tags: item.tags,
      liveUrl: item.liveDemoUrl ?? '',
      repoUrl: item.githubUrl ?? '',
      imageUrl: item.imageUrl.startsWith('data:') ? '' : item.imageUrl,
      isPublic: true,
    }),
  );

  const skills = params.profile.technicalSkills.slice(0, 20).map((skillName) =>
    buildSkillDocPayload({
      ownerId: params.ownerUid,
      portfolioId: params.ownerUid,
      name: skillName,
      category: 'Core Capability',
      proficiency: 'Intermediate',
      context: 'Imported from verified owner portfolio profile',
      isPublic: true,
    }),
  );

  const education = [
    buildEducationDocPayload({
      ownerId: params.ownerUid,
      portfolioId: params.ownerUid,
      institution: params.profile.education.institution,
      degree: params.profile.education.degree,
      fieldOfStudy: 'Computer Applications & Digital Marketing',
      startYear: '2023',
      endYear: params.profile.education.graduationYear,
      notes: 'Academic flagship build: NextAura MERN E-Commerce Platform',
      isPublic: true,
    }),
  ];

  return { portfolio, projects, skills, education };
}
