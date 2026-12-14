import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_PROFILE, PORTFOLIO_PROJECTS } from '../data/portfolioData.ts';
import {
  buildLegacyOwnerMigrationPlan,
  createEmptyPortfolioSeed,
  isEligibleForOwnerMigration,
  parseAppRoute,
} from './portfolioBuilderLogic.ts';

test('createEmptyPortfolioSeed gives newly registered users a completely empty private portfolio (never Krishna data)', () => {
  const seed = createEmptyPortfolioSeed({
    uid: 'new_user_xyz_987',
    displayName: 'Riya Patel',
    email: 'riya@example.com',
  });

  assert.equal(seed.ownerId, 'new_user_xyz_987');
  assert.equal(seed.displayName, 'Riya Patel');
  assert.equal(seed.headline, '');
  assert.equal(seed.roleTitle, '');
  assert.equal(seed.bio, '');
  assert.equal(seed.location, '');
  assert.equal(seed.publicContactEmail, '');
  assert.equal(seed.linkedinUrl, '');
  assert.equal(seed.githubUrl, '');
  assert.equal(seed.isPublic, false);
  assert.equal(seed.migratedFromLegacy, false);
  assert.ok(!seed.displayName.includes('Krishna'));
  assert.ok(!seed.bio.includes('Swaminarayan'));
});

test('isEligibleForOwnerMigration restricts legacy migration strictly to verified administrators', () => {
  assert.equal(
    isEligibleForOwnerMigration({ isAdmin: true, emailVerified: true }),
    true,
  );
  assert.equal(
    isEligibleForOwnerMigration({ isAdmin: true, emailVerified: false }),
    false,
  );
  assert.equal(
    isEligibleForOwnerMigration({ isAdmin: false, emailVerified: true }),
    false,
  );
  assert.equal(
    isEligibleForOwnerMigration({ isAdmin: false, emailVerified: false }),
    false,
  );
});

test('buildLegacyOwnerMigrationPlan maps Krishna legacy profile, projects, skills, and education cleanly', () => {
  const plan = buildLegacyOwnerMigrationPlan({
    ownerUid: 'krishna_uid_01',
    profile: DEFAULT_PROFILE,
    legacyProjects: PORTFOLIO_PROJECTS,
  });

  assert.equal(plan.portfolio.ownerId, 'krishna_uid_01');
  assert.equal(plan.portfolio.slug, 'krishna-ladva');
  assert.equal(plan.portfolio.displayName, DEFAULT_PROFILE.name);
  assert.equal(plan.portfolio.isPublic, true);
  assert.equal(plan.portfolio.migratedFromLegacy, true);
  assert.ok(plan.projects.length > 0 && plan.projects.length <= 12);
  assert.ok(plan.skills.length > 0 && plan.skills.length <= 20);
  assert.equal(plan.education.length, 1);
  assert.equal(plan.education[0].institution, DEFAULT_PROFILE.education.institution);
});

test('parseAppRoute routes auth, dashboard, public user portfolios, articles, and showcase anchors accurately', () => {
  assert.deepEqual(parseAppRoute('#/login'), { view: 'auth', mode: 'login' });
  assert.deepEqual(parseAppRoute('#/signup'), { view: 'auth', mode: 'signup' });
  assert.deepEqual(parseAppRoute('#/forgot-password'), {
    view: 'auth',
    mode: 'forgot-password',
  });
  assert.deepEqual(parseAppRoute('#/dashboard'), { view: 'dashboard' });
  assert.deepEqual(parseAppRoute('#/u/krishna-ladva'), {
    view: 'public-portfolio',
    slugOrId: 'krishna-ladva',
  });
  assert.deepEqual(parseAppRoute('#article/seo-for-apparel'), {
    view: 'article',
    slug: 'seo-for-apparel',
  });
  assert.deepEqual(parseAppRoute('#portfolio'), { view: 'showcase' });
  assert.deepEqual(parseAppRoute(''), { view: 'showcase' });
});
