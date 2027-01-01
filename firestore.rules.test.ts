import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  COLLABORATION_TOPICS,
  CONTACT_MESSAGE_STATUSES,
  FIRESTORE_BOUNDS,
  FIRESTORE_PATTERNS,
  PORTFOLIO_THEME_ACCENTS,
  PUBLIC_PROFILE_CONFIG_DOC_ID,
  SKILL_PROFICIENCIES,
  buildAdminMailtoReplyHref,
  buildCertificationDocPayload,
  buildContactMessageAdminNotePayload,
  buildContactMessageCreatePayload,
  buildEducationDocPayload,
  buildExperienceDocPayload,
  buildPortfolioConfigPayload,
  buildPortfolioPayload,
  buildProjectDocPayload,
  buildSkillDocPayload,
  buildUserProfileCreatePayload,
  isAllowedContactTransition,
  isValidFirestoreId,
  sanitizeBoardNote,
  sanitizeProjectTags,
  sanitizeSavedPinIds,
  sanitizeSlug,
} from './src/utils/firebaseSchema.ts';
import { DEFAULT_PROFILE } from './src/data/portfolioData.ts';

const rulesSource = fs.readFileSync(path.resolve('./firestore.rules'), 'utf8');
const blueprintSource = JSON.parse(
  fs.readFileSync(path.resolve('./firebase-blueprint.json'), 'utf8'),
);

test('firestore.rules enforces default deny, verified email gate, role-based admin auth without hardcoded email, and all collections', () => {
  assert.match(rulesSource, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);
  assert.match(rulesSource, /request\.auth\.token\.email_verified == true/);
  assert.ok(!rulesSource.includes('krishnaladva25@gmail.com'), 'Hardcoded admin email must not appear in rules');
  assert.match(
    rulesSource,
    /function isAdmin\(\)\s*\{[\s\S]*exists\(\/databases\/\$\(database\)\/documents\/admins\/\$\(request\.auth\.uid\)\)[\s\S]*\.data\.get\('role', ''\) == 'admin'[\s\S]*\.data\.get\('active', false\) == true/,
  );
  assert.ok(rulesSource.includes(PUBLIC_PROFILE_CONFIG_DOC_ID));

  for (const collectionPath of [
    'match /admins/{adminId}',
    'match /users/{userId}',
    'match /portfolios/{portfolioId}',
    'match /projects/{projectId}',
    'match /skills/{skillId}',
    'match /education/{educationId}',
    'match /experience/{experienceId}',
    'match /certifications/{certificationId}',
    'match /contact_messages/{messageId}',
    'match /contact_message_notes/{messageId}',
    'match /portfolio_config/{docId}',
  ]) {
    assert.ok(rulesSource.includes(collectionPath), `Missing match block: ${collectionPath}`);
  }
});

test('firestore.rules requires BOTH individual record and parent portfolio to be public for get and list across all 5 child collections', () => {
  assert.match(
    rulesSource,
    /function isPortfolioPublic\(portfolioId\)\s*\{[\s\S]*get\(\/databases\/\$\(database\)\/documents\/portfolios\/\$\(portfolioId\)\)\.data\.isPublic == true/,
  );

  for (const col of ['projects', 'skills', 'education', 'experience', 'certifications']) {
    const blockMatch = rulesSource.match(new RegExp(`match \\/${col}\\/\\{[^}]+\\} \\{[\\s\\S]*?\\n    \\}`));
    assert.ok(blockMatch, `Missing rules block for ${col}`);
    const block = blockMatch[0];
    assert.match(
      block,
      /allow get:[\s\S]*existing\(\)\.isPublic == true && isPortfolioPublic\(existing\(\)\.portfolioId\)/,
      `${col} allow get must check both record and parent portfolio`,
    );
    assert.match(
      block,
      /allow list:[\s\S]*existing\(\)\.isPublic == true && isPortfolioPublic\(existing\(\)\.portfolioId\)/,
      `${col} allow list must check both record and parent portfolio`,
    );
    assert.match(
      block,
      /allow get:[\s\S]*resource != null && isVerifiedUser\(\) && existing\(\)\.ownerId == request\.auth\.uid/,
      `${col} allow get must guard existing() with resource != null and check owner first`,
    );
  }

  const portfolioBlockMatch = rulesSource.match(/match \/portfolios\/\{portfolioId\} \{[\s\S]*?\n    \}/);
  assert.ok(portfolioBlockMatch, 'Missing rules block for portfolios');
  const portfolioBlock = portfolioBlockMatch[0];
  assert.match(
    portfolioBlock,
    /allow get:[\s\S]*portfolioId == request\.auth\.uid && \(resource == null \|\| existing\(\)\.ownerId == request\.auth\.uid\)/,
    'portfolios allow get must allow verified user to read non-existent own portfolio doc safely',
  );
  assert.match(
    portfolioBlock,
    /allow get:[\s\S]*resource != null && existing\(\)\.isPublic == true/,
    'portfolios allow get must guard existing().isPublic with resource != null',
  );
});

test('firestore.rules isolates confidential adminReplyNote in contact_message_notes and enforces message status transitions', () => {
  const contactBlockMatch = rulesSource.match(/match \/contact_messages\/\{messageId\} \{[\s\S]*?\n    \}/);
  assert.ok(contactBlockMatch);
  const contactBlock = contactBlockMatch[0];
  assert.ok(!contactBlock.includes('adminReplyNote'), 'contact_messages rules must not contain adminReplyNote');
  assert.ok(!contactBlock.includes('|| isAdmin()\n'), 'status transition check must not be bypassed by || isAdmin()');

  const notesBlockMatch = rulesSource.match(/match \/contact_message_notes\/\{messageId\} \{[\s\S]*?\n    \}/);
  assert.ok(notesBlockMatch);
  const notesBlock = notesBlockMatch[0];
  assert.match(notesBlock, /allow get: if isValidId\(messageId\) && isAdmin\(\);/);
  assert.match(notesBlock, /allow list: if isAdmin\(\);/);
  assert.match(notesBlock, /allow create: if isAdmin\(\)/);
  assert.match(notesBlock, /allow update: if isAdmin\(\)/);
  assert.match(notesBlock, /allow delete: if isValidId\(messageId\) && isAdmin\(\);/);
  assert.ok(!notesBlock.includes('senderUid'), 'contact_message_notes must not expose sender read access');
});

test('firestore.rules protects automation_runs per owner/admin and requires consent for payload storage', () => {
  const autoBlockMatch = rulesSource.match(/match \/automation_runs\/\{runId\} \{[\s\S]*?\n    \}/);
  assert.ok(autoBlockMatch, 'automation_runs match block must exist in firestore.rules');
  const autoBlock = autoBlockMatch[0];
  assert.match(autoBlock, /allow update: if false;/);
  assert.match(autoBlock, /incoming\(\)\.userId == request\.auth\.uid/);
  assert.match(autoBlock, /existing\(\)\.userId == request\.auth\.uid/);
  assert.match(autoBlock, /isAdmin\(\)/);

  assert.match(rulesSource, /function isValidAutomationRun\(data\)/);
  assert.match(rulesSource, /data\.consentToStorePayload == true/);
  assert.match(rulesSource, /'aiConsent'/);
  assert.match(rulesSource, /'aiCategory'/);
  assert.match(rulesSource, /'aiSummary'/);
});

test('blueprint bounds and enums match firestore.rules and TypeScript constants across all entities', () => {
  const userProps = blueprintSource.entities.UserProfile.properties;
  const portfolioProps = blueprintSource.entities.Portfolio.properties;
  const projectProps = blueprintSource.entities.PortfolioProjectDoc.properties;
  const skillProps = blueprintSource.entities.SkillDoc.properties;
  const eduProps = blueprintSource.entities.EducationDoc.properties;
  const expProps = blueprintSource.entities.ExperienceDoc.properties;
  const certProps = blueprintSource.entities.CertificationDoc.properties;
  const msgProps = blueprintSource.entities.ContactMessage.properties;
  const noteProps = blueprintSource.entities.ContactMessageAdminNote.properties;
  const cfgProps = blueprintSource.entities.PortfolioConfig.properties;

  assert.equal(userProps.displayName.maxLength, FIRESTORE_BOUNDS.displayNameMax);
  assert.equal(userProps.boardNote.maxLength, FIRESTORE_BOUNDS.boardNoteMax);
  assert.equal(portfolioProps.slug.maxLength, FIRESTORE_BOUNDS.slugMax);
  assert.equal(portfolioProps.headline.maxLength, FIRESTORE_BOUNDS.headlineMax);
  assert.equal(portfolioProps.bio.maxLength, FIRESTORE_BOUNDS.bioMax);
  assert.deepEqual(portfolioProps.themeAccent.enum, [...PORTFOLIO_THEME_ACCENTS]);

  assert.equal(projectProps.title.maxLength, FIRESTORE_BOUNDS.projectTitleMax);
  assert.equal(projectProps.summary.maxLength, FIRESTORE_BOUNDS.projectSummaryMax);
  assert.equal(skillProps.name.maxLength, FIRESTORE_BOUNDS.skillNameMax);
  assert.deepEqual(skillProps.proficiency.enum, [...SKILL_PROFICIENCIES]);
  assert.equal(eduProps.institution.maxLength, FIRESTORE_BOUNDS.institutionMax);
  assert.equal(expProps.organization.maxLength, FIRESTORE_BOUNDS.organizationMax);
  assert.equal(certProps.title.maxLength, FIRESTORE_BOUNDS.certTitleMax);

  assert.equal(msgProps.message.maxLength, FIRESTORE_BOUNDS.messageMax);
  assert.equal('adminReplyNote' in msgProps, false);
  assert.equal(noteProps.adminReplyNote.maxLength, FIRESTORE_BOUNDS.adminReplyNoteMax);
  assert.equal(cfgProps.heroHeadline.maxLength, FIRESTORE_BOUNDS.heroHeadlineMax);
  assert.equal(cfgProps.heroIntro.maxLength, FIRESTORE_BOUNDS.heroIntroMax);
  assert.equal(cfgProps.aboutIntro.maxLength, FIRESTORE_BOUNDS.aboutIntroMax);

  assert.deepEqual(msgProps.collaborationType.enum, [...COLLABORATION_TOPICS]);
  assert.deepEqual(msgProps.purpose.enum, [...COLLABORATION_TOPICS]);
  assert.deepEqual(msgProps.status.enum, [...CONTACT_MESSAGE_STATUSES]);
  assert.equal(msgProps.subject.maxLength, FIRESTORE_BOUNDS.subjectMax);
  assert.equal(msgProps.company.maxLength, FIRESTORE_BOUNDS.companyMax);
  assert.equal(msgProps.designation.maxLength, FIRESTORE_BOUNDS.designationMax);

  for (const topic of COLLABORATION_TOPICS) {
    assert.ok(rulesSource.includes(`'${topic}'`), `Rules missing topic: ${topic}`);
  }
});

test('Dirty Dozen: user profile create payload locks role to member and respects bounds', () => {
  const longPins = Array.from({ length: 50 }, (_, idx) => `pin-${idx}`);
  const payload = buildUserProfileCreatePayload({
    uid: 'user_abc_123',
    displayName: '  Krishna Tester  ',
    email: 'tester@example.com',
    photoURL: 'https://example.com/avatar.png',
    savedPinIds: [...longPins, 'pin-0'],
    boardNote: 'x'.repeat(700),
  });

  assert.equal(payload.role, 'member');
  assert.equal(payload.savedPinIds.length, FIRESTORE_BOUNDS.savedPinIdsMaxCount);
  assert.equal(payload.boardNote.length, FIRESTORE_BOUNDS.boardNoteMax);
  assert.ok(FIRESTORE_PATTERNS.email.test(payload.email));
  assert.ok(isValidFirestoreId(payload.uid));
});

test('Dirty Dozen: multi-user portfolio, project, skill, education, experience, certification builders enforce bounds and ownerId', () => {
  const portfolio = buildPortfolioPayload({
    ownerId: 'uid_user_1',
    slug: 'Invalid Slug!! With Spaces',
    displayName: '  Aarav Mehta  ',
    headline: 'h'.repeat(200),
    roleTitle: 'Product Designer',
    bio: 'b'.repeat(1200),
    location: 'Mumbai',
    publicContactEmail: 'aarav@example.com',
    websiteUrl: 'https://aarav.design',
    linkedinUrl: '',
    githubUrl: '',
    themeAccent: 'lilac',
    isPublic: false,
    migratedFromLegacy: false,
  });

  assert.equal(portfolio.ownerId, 'uid_user_1');
  assert.equal(portfolio.headline.length, FIRESTORE_BOUNDS.headlineMax);
  assert.equal(portfolio.bio.length, FIRESTORE_BOUNDS.bioMax);
  assert.ok(FIRESTORE_PATTERNS.slug.test(portfolio.slug));
  assert.equal(portfolio.isPublic, false);

  const project = buildProjectDocPayload({
    ownerId: 'uid_user_1',
    portfolioId: 'uid_user_1',
    title: 'Case Study',
    category: 'Design',
    summary: 's'.repeat(800),
    tags: Array.from({ length: 20 }, (_, i) => `tag-${i}`),
    liveUrl: '',
    repoUrl: '',
    imageUrl: '',
    isPublic: false,
  });
  assert.equal(project.summary.length, FIRESTORE_BOUNDS.projectSummaryMax);
  assert.equal(project.tags.length, FIRESTORE_BOUNDS.projectTagsMaxCount);

  const skill = buildSkillDocPayload({
    ownerId: 'uid_user_1',
    portfolioId: 'uid_user_1',
    name: 'Figma',
    category: 'Design',
    proficiency: 'InvalidLevel',
    context: 'UI systems',
    isPublic: true,
  });
  assert.equal(skill.proficiency, 'Intermediate');

  const edu = buildEducationDocPayload({
    ownerId: 'uid_user_1',
    portfolioId: 'uid_user_1',
    institution: 'NID',
    degree: 'B.Des',
    fieldOfStudy: 'Visual Design',
    startYear: '2022',
    endYear: '2026',
    notes: '',
    isPublic: true,
  });
  assert.equal(edu.institution, 'NID');

  const exp = buildExperienceDocPayload({
    ownerId: 'uid_user_1',
    portfolioId: 'uid_user_1',
    organization: 'Studio K',
    roleTitle: 'Intern',
    period: '2025',
    description: 'Campaign assets',
    isPublic: false,
  });
  assert.equal(exp.organization, 'Studio K');

  const cert = buildCertificationDocPayload({
    ownerId: 'uid_user_1',
    portfolioId: 'uid_user_1',
    title: 'Google Digital Garage',
    issuer: 'Google',
    issueDate: '2025',
    credentialUrl: '',
    isPublic: true,
  });
  assert.equal(cert.issuer, 'Google');
});

test('Dirty Dozen: rules enforce private portfolio isolation, parent ownership, immutable ownerId, and server timestamps', () => {
  assert.match(rulesSource, /allow update: if isVerifiedUser\(\)[\s\S]*incoming\(\)\.role == existing\(\)\.role/);
  assert.match(rulesSource, /function ownsPortfolio\(portfolioId\)/);
  assert.match(rulesSource, /incoming\(\)\.ownerId == existing\(\)\.ownerId/);
  assert.match(rulesSource, /incoming\(\)\.portfolioId == existing\(\)\.portfolioId/);
  assert.match(rulesSource, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesSource, /incoming\(\)\.updatedAt == request\.time/);
});

test('Contact message, separate admin note, and PortfolioConfig helpers behave predictably', () => {
  const payload = buildContactMessageCreatePayload({
    senderUid: 'sender-uid-99',
    senderName: '  Priya Sharma  ',
    senderEmail: '  priya@company.com  ',
    collaborationType: 'Unrecognized Hacked Topic',
    purpose: 'AI/ML Project',
    subject: '  LLM Chatbot Prototype  ',
    company: '  Acme Labs  ',
    designation: '  Engineering Lead  ',
    linkedinUrl: 'https://linkedin.com/in/priya',
    message: '  Interested in collaborating on an AI engineering prototype.  ',
  });
  assert.equal(payload.status, 'new');
  assert.equal(payload.collaborationType, 'AI/ML Project');
  assert.equal(payload.purpose, 'AI/ML Project');
  assert.equal(payload.subject, 'LLM Chatbot Prototype');
  assert.equal(payload.company, 'Acme Labs');
  assert.equal(payload.designation, 'Engineering Lead');
  assert.equal(payload.identityType, 'google_verified');
  assert.equal(payload.isVerifiedSender, true);
  assert.equal('adminReplyNote' in payload, false);

  const fallbackPayload = buildContactMessageCreatePayload({
    senderUid: 'sender-uid-100',
    senderName: 'Alex',
    senderEmail: 'alex@company.com',
    collaborationType: 'Unrecognized Hacked Topic',
    message: 'Interested in collaborating on an upcoming build.',
  });
  assert.equal(fallbackPayload.collaborationType, 'General Enquiry');

  const notePayload = buildContactMessageAdminNotePayload({
    messageId: 'msg-1',
    adminReplyNote: `  ${'n'.repeat(600)}  `,
    updatedBy: 'admin_uid_1',
  });
  assert.equal(notePayload.messageId, 'msg-1');
  assert.equal(notePayload.adminReplyNote.length, FIRESTORE_BOUNDS.adminReplyNoteMax);
  assert.equal(notePayload.updatedBy, 'admin_uid_1');

  const cfg = buildPortfolioConfigPayload(DEFAULT_PROFILE, 'admin_uid_1');
  assert.equal('email' in cfg, false);
  assert.equal('phone' in cfg, false);

  assert.equal(isAllowedContactTransition('new', 'read'), true);
  assert.equal(isAllowedContactTransition('new', 'archived'), true);
  assert.equal(isAllowedContactTransition('replied', 'archived'), true);
  assert.equal(isAllowedContactTransition('replied', 'new'), false);
  assert.equal(isAllowedContactTransition('archived', 'new'), false);
  assert.equal(isAllowedContactTransition('archived', 'read'), true);
  assert.deepEqual(sanitizeSavedPinIds(['a', 'a', '  ', 'b']), ['a', 'b']);
  assert.deepEqual(sanitizeProjectTags(['SEO', 'seo', '  ', 'React']), ['SEO', 'React']);
  assert.equal(sanitizeBoardNote('abc').length, 3);
  assert.equal(isValidFirestoreId('../bad/id'), false);
  assert.equal(sanitizeSlug('Hello World!!', 'abc12345'), 'hello-world');

  const href = buildAdminMailtoReplyHref(
    {
      senderName: 'Priya',
      senderEmail: 'priya@example.com',
      purpose: 'AI/ML Project',
      collaborationType: 'AI/ML Project',
      subject: 'AI Engineering Role',
      referenceId: 'ENQ-20261217-XYZ123',
      message: 'Let us discuss an AI engineering opportunity.',
    },
    'Krishna Ladva',
    'Thanks Priya, happy to connect this week!',
  );
  assert.ok(href.startsWith('mailto:priya@example.com?subject='));
  assert.ok(href.includes(encodeURIComponent('Thanks Priya, happy to connect this week!')));
  assert.ok(href.includes(encodeURIComponent('ENQ-20261217-XYZ123')));
});

test('KL Automate rules enforce owner-only preferences/workflows, server-only error reports, and widened automationType', () => {
  assert.match(rulesSource, /match \/kl_workflows\/\{workflowId\}/);
  assert.match(rulesSource, /function isValidKLWorkflow\(data\)/);
  assert.match(rulesSource, /data\.nodes is list && data\.nodes\.size\(\) >= 1 && data\.nodes\.size\(\) <= 15/);
  assert.match(rulesSource, /data\.edges is list && data\.edges\.size\(\) <= 25/);

  assert.match(rulesSource, /match \/kl_user_preferences\/\{userId\}/);
  assert.match(rulesSource, /allow get, delete: if isOwner\(userId\);/);
  assert.match(rulesSource, /allow list: if false;/);

  assert.match(rulesSource, /match \/kl_error_reports\/\{errorId\}/);
  assert.match(rulesSource, /allow get, list, delete: if isValidId\(errorId\) && isAdmin\(\);/);
  assert.match(rulesSource, /allow create, update: if false;/);

  for (const id of [
    'workflow',
    'email-assistant',
    'resume-analyzer',
    'interview-coach',
    'document-summarizer',
    'workflow-builder-ai',
    'meeting-assistant',
    'research-assistant',
    'code-explainer',
    'task-planner',
    'prompt-optimizer',
    'csv-data-analyzer',
    'enquiry-classifier',
  ]) {
    assert.ok(rulesSource.includes(`'${id}'`), `Expected automationType '${id}' in firestore.rules`);
  }
});
