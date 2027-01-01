import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PROFILE, PORTFOLIO_PROJECTS } from '../data/portfolioData';
import {
  buildPortfolioContextPrompt,
  filterAndRankProjects,
  getSmartRecommendations,
  hasValidationErrors,
  validateContactForm,
  wrapSlideIndex,
} from './portfolioLogic';

test('wrapSlideIndex cycles cleanly across positive and negative bounds', () => {
  assert.equal(wrapSlideIndex(0, 6), 0);
  assert.equal(wrapSlideIndex(6, 6), 0);
  assert.equal(wrapSlideIndex(-1, 6), 5);
  assert.equal(wrapSlideIndex(7, 6), 1);
  assert.equal(wrapSlideIndex(2, 0), 0);
});

test('filterAndRankProjects filters by dev categories, In Development status, and search terms', () => {
  const devProjects = PORTFOLIO_PROJECTS.filter((p) => p.sectionGroup === 'development');
  const all = filterAndRankProjects(devProjects, 'All', '');
  assert.equal(all.length, devProjects.length);

  const webOnly = filterAndRankProjects(devProjects, 'Full-Stack Web', '');
  assert.ok(webOnly.length >= 4);
  assert.ok(webOnly.some((p) => p.id === 'nextaura-ecommerce'));
  assert.ok(webOnly.some((p) => p.id === 'github-pier-25'));

  const aiCloudOnly = filterAndRankProjects(devProjects, 'AI & Cloud Apps', '');
  assert.ok(aiCloudOnly.some((p) => p.id === 'clinicqueue-healthcare'));
  assert.ok(aiCloudOnly.some((p) => p.id === 'github-portfolio-ai'));

  const inDevOnly = filterAndRankProjects(devProjects, 'In Development', '');
  assert.equal(inDevOnly.length, 2);
  assert.deepEqual(
    inDevOnly.map((p) => p.id),
    ['clinicqueue-healthcare', 'lifegrid-smart-calendar'],
  );

  const mernSearch = filterAndRankProjects(devProjects, 'All', 'razorpay mern');
  assert.ok(mernSearch.length >= 1);
  assert.equal(mernSearch[0].id, 'nextaura-ecommerce');

  const emptySearch = filterAndRankProjects(devProjects, 'All', 'xyznonexistentterm');
  assert.equal(emptySearch.length, 0);
});

test('getSmartRecommendations excludes the active project and returns relevant neighbors', () => {
  const nextAura = PORTFOLIO_PROJECTS.find((p) => p.id === 'nextaura-ecommerce');
  assert.ok(nextAura);

  const recs = getSmartRecommendations(nextAura, PORTFOLIO_PROJECTS, 3);
  assert.equal(recs.length, 3);
  assert.ok(recs.every((r) => r.id !== nextAura.id));
});

test('validateContactForm catches empty and invalid fields across 8-field form and accepts valid input', () => {
  const emptyErrors = validateContactForm({
    name: '',
    email: 'invalid-email',
    company: '',
    designation: '',
    linkedinUrl: 'not-a-url',
    collaborationType: '',
    subject: 'Hi',
    message: 'hi',
  });
  assert.equal(hasValidationErrors(emptyErrors), true);
  assert.ok(emptyErrors.name);
  assert.ok(emptyErrors.email);
  assert.ok(emptyErrors.linkedinUrl);
  assert.ok(emptyErrors.collaborationType);
  assert.ok(emptyErrors.subject);
  assert.ok(emptyErrors.message);

  const validErrors = validateContactForm({
    name: 'Aarav Mehta',
    email: 'aarav@example.com',
    company: 'TechCorp',
    designation: 'Engineering Lead',
    linkedinUrl: 'https://www.linkedin.com/in/aarav-mehta/',
    collaborationType: 'Job Opportunity',
    subject: 'AI Software Engineer Opening',
    message: 'We would love to invite Krishna for a software developer interview.',
  });
  assert.equal(hasValidationErrors(validErrors), false);
});

test('buildPortfolioContextPrompt includes factual AI/dev details and strict grounding rules', () => {
  const prompt = buildPortfolioContextPrompt(DEFAULT_PROFILE, PORTFOLIO_PROJECTS);
  assert.ok(prompt.includes('Swaminarayan University'));
  assert.ok(prompt.includes('NextAura'));
  assert.ok(prompt.includes('ClinicQueue'));
  assert.ok(prompt.includes('LifeGrid'));
  assert.ok(prompt.includes('In Development'));
  assert.ok(prompt.includes('NEVER invent'));
  assert.ok(prompt.includes('https://github.com/KrishnaLadva'));
  assert.equal(
    DEFAULT_PROFILE.heroHeadline,
    'Learning AI. Automating workflows. Building smarter solutions.',
  );
  assert.equal(
    DEFAULT_PROFILE.roleTitle,
    'Aspiring AI Automation Specialist',
  );
  assert.ok(prompt.includes('AI Automation Specialist'));
  assert.ok(prompt.includes('AI Software Engineer'));
  assert.ok(prompt.includes('n8n'));
  assert.ok(prompt.includes('workflow automation projects'));
  assert.equal(DEFAULT_PROFILE.aboutIntro.includes('student graduating'), false);
  assert.equal(DEFAULT_PROFILE.dob, "25 September' 2005");
  assert.ok(prompt.includes("25 September' 2005"));
  assert.equal(DEFAULT_PROFILE.linkedinUrl, 'https://www.linkedin.com/in/krishnaladva09');
  assert.ok(prompt.includes('https://www.linkedin.com/in/krishnaladva09'));
  assert.ok(prompt.includes('What makes Krishna different'));
  assert.ok(prompt.includes('Python'));
  assert.ok(prompt.includes('PortfolioAI'));
});

test('NextAura case study includes all 16 real local views ordered 01 through 16', () => {
  const nextAura = PORTFOLIO_PROJECTS.find((p) => p.id === 'nextaura-ecommerce');
  assert.ok(nextAura?.views);
  assert.equal(nextAura.views.length, 16);
  assert.deepEqual(
    nextAura.views.map((v) => v.number),
    ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13', '14', '15', '16'],
  );
  assert.equal(nextAura.views[0].title, 'Account Access');
  assert.equal(nextAura.views[15].title, 'Architecture');
  assert.ok(nextAura.views.every((v) => v.imageUrl.startsWith('/assets/aistudio/')));
});
