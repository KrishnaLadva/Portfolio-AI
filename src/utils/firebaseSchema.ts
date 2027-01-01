import type { ProfileData } from '../types/portfolio';

export const PUBLIC_PROFILE_CONFIG_DOC_ID = 'public_profile';

export const FIRESTORE_PATTERNS = {
  id: /^[a-zA-Z0-9_-]+$/,
  slug: /^[a-z0-9-]+$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
} as const;

export const FIRESTORE_BOUNDS = {
  idMax: 128,
  slugMin: 3,
  slugMax: 60,
  displayNameMin: 1,
  displayNameMax: 80,
  emailMin: 3,
  contactEmailMin: 5,
  emailMax: 160,
  photoUrlMax: 500,
  roleMax: 20,
  boardNoteMax: 500,
  savedPinIdsMaxCount: 40,
  pinIdMax: 80,
  senderNameMin: 2,
  senderNameMax: 80,
  collaborationTypeMax: 60,
  companyMax: 120,
  designationMax: 120,
  subjectMin: 3,
  subjectMax: 140,
  referenceIdMax: 40,
  messageMin: 10,
  messageMax: 1500,
  statusMax: 20,
  adminReplyNoteMax: 500,
  heroHeadlineMin: 5,
  heroHeadlineMax: 140,
  heroIntroMin: 10,
  heroIntroMax: 600,
  aboutIntroMin: 10,
  aboutIntroMax: 800,
  urlMax: 300,
  headlineMax: 140,
  roleTitleMax: 100,
  bioMax: 1000,
  locationMax: 100,
  themeAccentMax: 20,
  projectTitleMax: 120,
  categoryMax: 60,
  projectSummaryMax: 600,
  projectTagsMaxCount: 10,
  projectTagMax: 40,
  skillNameMax: 80,
  proficiencyMax: 20,
  skillContextMax: 300,
  institutionMax: 120,
  degreeMax: 120,
  fieldOfStudyMax: 100,
  yearMax: 20,
  notesMax: 400,
  organizationMax: 120,
  expRoleTitleMax: 120,
  periodMax: 60,
  expDescriptionMax: 800,
  certTitleMax: 120,
  certIssuerMax: 120,
  certDateMax: 40,
} as const;

export const PORTFOLIO_THEME_ACCENTS = ['butter', 'pink', 'lilac', 'peach'] as const;
export type PortfolioThemeAccent = (typeof PORTFOLIO_THEME_ACCENTS)[number];

export const SKILL_PROFICIENCIES = ['Foundational', 'Intermediate', 'Advanced'] as const;
export type SkillProficiency = (typeof SKILL_PROFICIENCIES)[number];

export const ENQUIRY_PURPOSES = [
  'Job Opportunity',
  'Internship Opportunity',
  'AI/ML Project',
  'Software Development',
  'Freelance Project',
  'Technical Collaboration',
  'Networking',
  'Portfolio Feedback',
  'General Enquiry',
] as const;

export type EnquiryPurpose = (typeof ENQUIRY_PURPOSES)[number];

export const LEGACY_COLLABORATION_TOPICS = [
  'Digital Marketing Internship',
  'Social Media & Content Creation',
  'SEO & Website Support',
  'General Inquiry',
] as const;

export const COLLABORATION_TOPICS = [
  ...ENQUIRY_PURPOSES,
  ...LEGACY_COLLABORATION_TOPICS,
] as const;

export type CollaborationTopic = (typeof COLLABORATION_TOPICS)[number];

export const CONTACT_MESSAGE_STATUSES = ['new', 'read', 'replied', 'archived'] as const;
export type ContactMessageStatus = (typeof CONTACT_MESSAGE_STATUSES)[number];

export type ContactIdentityType = 'google_verified' | 'guest_unverified';
export type ContactEmailNotificationStatus = 'sent' | 'failed' | 'not_configured' | 'pending';

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  role: 'member';
  boardNote: string;
  savedPinIds: string[];
  migratedOwnerPortfolio?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PortfolioDoc {
  id: string;
  ownerId: string;
  slug: string;
  displayName: string;
  headline: string;
  roleTitle: string;
  bio: string;
  location: string;
  publicContactEmail: string;
  websiteUrl: string;
  linkedinUrl: string;
  githubUrl: string;
  themeAccent: PortfolioThemeAccent;
  isPublic: boolean;
  migratedFromLegacy: boolean;
  createdAtMs: number | null;
  updatedAtMs: number | null;
}

export interface ProjectDoc {
  id: string;
  ownerId: string;
  portfolioId: string;
  title: string;
  category: string;
  summary: string;
  tags: string[];
  liveUrl: string;
  repoUrl: string;
  imageUrl: string;
  isPublic: boolean;
  createdAtMs: number | null;
  updatedAtMs: number | null;
}

export interface SkillDoc {
  id: string;
  ownerId: string;
  portfolioId: string;
  name: string;
  category: string;
  proficiency: SkillProficiency;
  context: string;
  isPublic: boolean;
  createdAtMs: number | null;
  updatedAtMs: number | null;
}

export interface EducationDoc {
  id: string;
  ownerId: string;
  portfolioId: string;
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startYear: string;
  endYear: string;
  notes: string;
  isPublic: boolean;
  createdAtMs: number | null;
  updatedAtMs: number | null;
}

export interface ExperienceDoc {
  id: string;
  ownerId: string;
  portfolioId: string;
  organization: string;
  roleTitle: string;
  period: string;
  description: string;
  isPublic: boolean;
  createdAtMs: number | null;
  updatedAtMs: number | null;
}

export interface CertificationDoc {
  id: string;
  ownerId: string;
  portfolioId: string;
  title: string;
  issuer: string;
  issueDate: string;
  credentialUrl: string;
  isPublic: boolean;
  createdAtMs: number | null;
  updatedAtMs: number | null;
}

export type AiEnquiryCategory =
  | 'job'
  | 'internship'
  | 'collaboration'
  | 'freelance'
  | 'general';

export const AI_ENQUIRY_CATEGORIES: readonly AiEnquiryCategory[] = [
  'job',
  'internship',
  'collaboration',
  'freelance',
  'general',
];

export type AutomationType = 'email' | 'classify' | 'summarize' | 'content' | 'planner';

export const AUTOMATION_TYPES: readonly AutomationType[] = [
  'email',
  'classify',
  'summarize',
  'content',
  'planner',
];

export interface AutomationRunRecord {
  runId: string;
  userId: string;
  automationType: AutomationType;
  executionStatus: 'success' | 'error';
  executionTime: number;
  consentToStorePayload: boolean;
  inputText?: string;
  outputPayload?: string;
  errorMessage?: string;
  createdAtMs: number | null;
}

export interface ContactMessageRecord {
  id: string;
  referenceId: string;
  senderUid: string;
  senderName: string;
  senderEmail: string;
  company: string;
  designation: string;
  linkedinUrl: string;
  purpose: CollaborationTopic;
  collaborationType: CollaborationTopic;
  subject: string;
  message: string;
  status: ContactMessageStatus;
  identityType: ContactIdentityType;
  isVerifiedSender: boolean;
  verifiedAccountEmail: string;
  isImportant: boolean;
  submissionSource?: 'backend_api' | 'verified_client';
  emailNotificationStatus?: ContactEmailNotificationStatus;
  emailNotificationId?: string;
  emailNotificationError?: string;
  aiConsent?: boolean;
  aiCategory?: AiEnquiryCategory;
  aiSummary?: string;
  createdAtMs: number | null;
  updatedAtMs: number | null;
}

export interface ContactMessageAdminNote {
  messageId: string;
  adminReplyNote: string;
  updatedBy: string;
  createdAtMs: number | null;
  updatedAtMs: number | null;
}

export interface PortfolioConfigPayload {
  heroHeadline: string;
  heroIntro: string;
  aboutIntro: string;
  linkedinUrl: string;
  nextAuraLiveDemoUrl: string;
  nextAuraGithubUrl: string;
  updatedBy: string;
}

export function isValidFirestoreId(value: string): boolean {
  return (
    typeof value === 'string' &&
    value.length >= 1 &&
    value.length <= FIRESTORE_BOUNDS.idMax &&
    FIRESTORE_PATTERNS.id.test(value)
  );
}

export function sanitizeSlug(rawSlug: string, fallbackUid: string): string {
  const cleaned = rawSlug
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, FIRESTORE_BOUNDS.slugMax);
  if (cleaned.length >= FIRESTORE_BOUNDS.slugMin && FIRESTORE_PATTERNS.slug.test(cleaned)) {
    return cleaned;
  }
  const safeUidPart = fallbackUid
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 10);
  return `user-${safeUidPart || 'studio'}`.slice(0, FIRESTORE_BOUNDS.slugMax);
}

export function sanitizeSavedPinIds(pinIds: string[]): string[] {
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const raw of pinIds) {
    if (typeof raw !== 'string') continue;
    const trimmed = raw.trim().slice(0, FIRESTORE_BOUNDS.pinIdMax);
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    unique.push(trimmed);
    if (unique.length >= FIRESTORE_BOUNDS.savedPinIdsMaxCount) break;
  }
  return unique;
}

export function sanitizeProjectTags(tags: string[]): string[] {
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const raw of tags) {
    if (typeof raw !== 'string') continue;
    const trimmed = raw.trim().slice(0, FIRESTORE_BOUNDS.projectTagMax);
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(trimmed);
    if (unique.length >= FIRESTORE_BOUNDS.projectTagsMaxCount) break;
  }
  return unique;
}

export function sanitizeBoardNote(note: string): string {
  return note.slice(0, FIRESTORE_BOUNDS.boardNoteMax);
}

export function normalizeCollaborationTopic(topic: string): CollaborationTopic {
  const trimmed = topic.trim();
  const match = COLLABORATION_TOPICS.find((t) => t === trimmed);
  return match ?? 'General Enquiry';
}

export function normalizeThemeAccent(value: string | undefined): PortfolioThemeAccent {
  const match = PORTFOLIO_THEME_ACCENTS.find((item) => item === value);
  return match ?? 'butter';
}

export function normalizeSkillProficiency(value: string | undefined): SkillProficiency {
  const match = SKILL_PROFICIENCIES.find((item) => item === value);
  return match ?? 'Intermediate';
}

export function buildUserProfileCreatePayload(params: {
  uid: string;
  displayName: string | null | undefined;
  email: string | null | undefined;
  photoURL: string | null | undefined;
  savedPinIds: string[];
  boardNote: string;
  migratedOwnerPortfolio?: boolean;
}): Omit<UserProfileRecord, 'createdAt' | 'updatedAt'> {
  const email = (params.email ?? '').trim().slice(0, FIRESTORE_BOUNDS.emailMax);
  const rawName = (params.displayName ?? '').trim() || email.split('@')[0] || 'Creator';
  const displayName = rawName.slice(0, FIRESTORE_BOUNDS.displayNameMax);
  const photoURL = (params.photoURL ?? '').trim().slice(0, FIRESTORE_BOUNDS.photoUrlMax);

  return {
    uid: params.uid,
    displayName,
    email,
    photoURL,
    role: 'member',
    boardNote: sanitizeBoardNote(params.boardNote),
    savedPinIds: sanitizeSavedPinIds(params.savedPinIds),
    migratedOwnerPortfolio: Boolean(params.migratedOwnerPortfolio),
  };
}

export function buildPortfolioPayload(params: {
  ownerId: string;
  slug: string;
  displayName: string;
  headline: string;
  roleTitle: string;
  bio: string;
  location: string;
  publicContactEmail: string;
  websiteUrl: string;
  linkedinUrl: string;
  githubUrl: string;
  themeAccent?: PortfolioThemeAccent;
  isPublic: boolean;
  migratedFromLegacy: boolean;
}) {
  return {
    ownerId: params.ownerId,
    slug: sanitizeSlug(params.slug, params.ownerId),
    displayName:
      params.displayName.trim().slice(0, FIRESTORE_BOUNDS.displayNameMax) || 'New Creator',
    headline: params.headline.trim().slice(0, FIRESTORE_BOUNDS.headlineMax),
    roleTitle: params.roleTitle.trim().slice(0, FIRESTORE_BOUNDS.roleTitleMax),
    bio: params.bio.trim().slice(0, FIRESTORE_BOUNDS.bioMax),
    location: params.location.trim().slice(0, FIRESTORE_BOUNDS.locationMax),
    publicContactEmail: params.publicContactEmail.trim().slice(0, FIRESTORE_BOUNDS.emailMax),
    websiteUrl: params.websiteUrl.trim().slice(0, FIRESTORE_BOUNDS.urlMax),
    linkedinUrl: params.linkedinUrl.trim().slice(0, FIRESTORE_BOUNDS.urlMax),
    githubUrl: params.githubUrl.trim().slice(0, FIRESTORE_BOUNDS.urlMax),
    themeAccent: normalizeThemeAccent(params.themeAccent),
    isPublic: Boolean(params.isPublic),
    migratedFromLegacy: Boolean(params.migratedFromLegacy),
  };
}

export function buildProjectDocPayload(params: {
  ownerId: string;
  portfolioId: string;
  title: string;
  category: string;
  summary: string;
  tags: string[];
  liveUrl: string;
  repoUrl: string;
  imageUrl: string;
  isPublic: boolean;
}) {
  return {
    ownerId: params.ownerId,
    portfolioId: params.portfolioId,
    title: params.title.trim().slice(0, FIRESTORE_BOUNDS.projectTitleMax) || 'Untitled Project',
    category: params.category.trim().slice(0, FIRESTORE_BOUNDS.categoryMax) || 'General',
    summary:
      params.summary.trim().slice(0, FIRESTORE_BOUNDS.projectSummaryMax) ||
      'Project overview pending.',
    tags: sanitizeProjectTags(params.tags),
    liveUrl: params.liveUrl.trim().slice(0, FIRESTORE_BOUNDS.urlMax),
    repoUrl: params.repoUrl.trim().slice(0, FIRESTORE_BOUNDS.urlMax),
    imageUrl: params.imageUrl.trim().slice(0, FIRESTORE_BOUNDS.photoUrlMax),
    isPublic: Boolean(params.isPublic),
  };
}

export function buildSkillDocPayload(params: {
  ownerId: string;
  portfolioId: string;
  name: string;
  category: string;
  proficiency?: string;
  context: string;
  isPublic: boolean;
}) {
  return {
    ownerId: params.ownerId,
    portfolioId: params.portfolioId,
    name: params.name.trim().slice(0, FIRESTORE_BOUNDS.skillNameMax) || 'Skill',
    category: params.category.trim().slice(0, FIRESTORE_BOUNDS.categoryMax) || 'Core',
    proficiency: normalizeSkillProficiency(params.proficiency),
    context: params.context.trim().slice(0, FIRESTORE_BOUNDS.skillContextMax),
    isPublic: Boolean(params.isPublic),
  };
}

export function buildEducationDocPayload(params: {
  ownerId: string;
  portfolioId: string;
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startYear: string;
  endYear: string;
  notes: string;
  isPublic: boolean;
}) {
  return {
    ownerId: params.ownerId,
    portfolioId: params.portfolioId,
    institution:
      params.institution.trim().slice(0, FIRESTORE_BOUNDS.institutionMax) || 'University',
    degree: params.degree.trim().slice(0, FIRESTORE_BOUNDS.degreeMax) || 'Degree',
    fieldOfStudy: params.fieldOfStudy.trim().slice(0, FIRESTORE_BOUNDS.fieldOfStudyMax),
    startYear: params.startYear.trim().slice(0, FIRESTORE_BOUNDS.yearMax),
    endYear: params.endYear.trim().slice(0, FIRESTORE_BOUNDS.yearMax),
    notes: params.notes.trim().slice(0, FIRESTORE_BOUNDS.notesMax),
    isPublic: Boolean(params.isPublic),
  };
}

export function buildExperienceDocPayload(params: {
  ownerId: string;
  portfolioId: string;
  organization: string;
  roleTitle: string;
  period: string;
  description: string;
  isPublic: boolean;
}) {
  return {
    ownerId: params.ownerId,
    portfolioId: params.portfolioId,
    organization:
      params.organization.trim().slice(0, FIRESTORE_BOUNDS.organizationMax) || 'Organization',
    roleTitle: params.roleTitle.trim().slice(0, FIRESTORE_BOUNDS.expRoleTitleMax) || 'Role',
    period: params.period.trim().slice(0, FIRESTORE_BOUNDS.periodMax),
    description: params.description.trim().slice(0, FIRESTORE_BOUNDS.expDescriptionMax),
    isPublic: Boolean(params.isPublic),
  };
}

export function buildCertificationDocPayload(params: {
  ownerId: string;
  portfolioId: string;
  title: string;
  issuer: string;
  issueDate: string;
  credentialUrl: string;
  isPublic: boolean;
}) {
  return {
    ownerId: params.ownerId,
    portfolioId: params.portfolioId,
    title: params.title.trim().slice(0, FIRESTORE_BOUNDS.certTitleMax) || 'Certification',
    issuer: params.issuer.trim().slice(0, FIRESTORE_BOUNDS.certIssuerMax) || 'Issuer',
    issueDate: params.issueDate.trim().slice(0, FIRESTORE_BOUNDS.certDateMax),
    credentialUrl: params.credentialUrl.trim().slice(0, FIRESTORE_BOUNDS.urlMax),
    isPublic: Boolean(params.isPublic),
  };
}

export function buildContactMessageCreatePayload(params: {
  senderUid: string;
  senderName: string;
  senderEmail: string;
  collaborationType: string;
  purpose?: string;
  subject?: string;
  company?: string;
  designation?: string;
  linkedinUrl?: string;
  referenceId?: string;
  verifiedAccountEmail?: string;
  message: string;
}): {
  senderUid: string;
  senderName: string;
  senderEmail: string;
  collaborationType: CollaborationTopic;
  purpose: CollaborationTopic;
  subject: string;
  company: string;
  designation: string;
  linkedinUrl: string;
  referenceId: string;
  identityType: 'google_verified';
  isVerifiedSender: true;
  verifiedAccountEmail: string;
  isImportant: false;
  submissionSource: 'verified_client';
  message: string;
  status: 'new';
} {
  const normalizedPurpose = normalizeCollaborationTopic(params.purpose || params.collaborationType);
  const rawSubject = (params.subject ?? '').trim();
  const subject = (rawSubject.length >= FIRESTORE_BOUNDS.subjectMin ? rawSubject : normalizedPurpose).slice(
    0,
    FIRESTORE_BOUNDS.subjectMax,
  );
  const referenceId = (
    params.referenceId?.trim() ||
    `ENQ-${Date.now().toString(36).toUpperCase()}`
  ).slice(0, FIRESTORE_BOUNDS.referenceIdMax);

  return {
    senderUid: params.senderUid,
    senderName: params.senderName.trim().slice(0, FIRESTORE_BOUNDS.senderNameMax),
    senderEmail: params.senderEmail.trim().slice(0, FIRESTORE_BOUNDS.emailMax),
    collaborationType: normalizedPurpose,
    purpose: normalizedPurpose,
    subject,
    company: (params.company ?? '').trim().slice(0, FIRESTORE_BOUNDS.companyMax),
    designation: (params.designation ?? '').trim().slice(0, FIRESTORE_BOUNDS.designationMax),
    linkedinUrl: (params.linkedinUrl ?? '').trim().slice(0, FIRESTORE_BOUNDS.urlMax),
    referenceId,
    identityType: 'google_verified',
    isVerifiedSender: true,
    verifiedAccountEmail: (params.verifiedAccountEmail ?? params.senderEmail)
      .trim()
      .slice(0, FIRESTORE_BOUNDS.emailMax),
    isImportant: false,
    submissionSource: 'verified_client',
    message: params.message.trim().slice(0, FIRESTORE_BOUNDS.messageMax),
    status: 'new',
  };
}

export function buildContactMessageAdminNotePayload(params: {
  messageId: string;
  adminReplyNote: string;
  updatedBy: string;
}): {
  messageId: string;
  adminReplyNote: string;
  updatedBy: string;
} {
  return {
    messageId: params.messageId,
    adminReplyNote: params.adminReplyNote.trim().slice(0, FIRESTORE_BOUNDS.adminReplyNoteMax),
    updatedBy: params.updatedBy,
  };
}

export function buildPortfolioConfigPayload(
  profile: ProfileData,
  updatedByUid: string,
): PortfolioConfigPayload {
  return {
    heroHeadline: profile.heroHeadline.trim().slice(0, FIRESTORE_BOUNDS.heroHeadlineMax),
    heroIntro: profile.heroIntro.trim().slice(0, FIRESTORE_BOUNDS.heroIntroMax),
    aboutIntro: profile.aboutIntro.trim().slice(0, FIRESTORE_BOUNDS.aboutIntroMax),
    linkedinUrl: profile.linkedinUrl.trim().slice(0, FIRESTORE_BOUNDS.urlMax),
    nextAuraLiveDemoUrl: profile.nextAuraLiveDemoUrl.trim().slice(0, FIRESTORE_BOUNDS.urlMax),
    nextAuraGithubUrl: profile.nextAuraGithubUrl.trim().slice(0, FIRESTORE_BOUNDS.urlMax),
    updatedBy: updatedByUid,
  };
}

export function buildAdminMailtoReplyHref(
  record: Pick<
    ContactMessageRecord,
    'senderName' | 'senderEmail' | 'purpose' | 'collaborationType' | 'subject' | 'referenceId' | 'message'
  >,
  ownerName: string,
  adminReplyNote = '',
): string {
  const topic = record.subject?.trim() || record.purpose || record.collaborationType;
  const refSuffix = record.referenceId ? ` [${record.referenceId}]` : '';
  const subject = encodeURIComponent(`Re: ${topic}${refSuffix} — ${ownerName}`);
  const trimmedNote = adminReplyNote.trim();
  const notePart = trimmedNote
    ? `${trimmedNote}\n\n`
    : `Hi ${record.senderName},\n\nThank you for reaching out regarding ${record.purpose || record.collaborationType}!\n\n`;
  const quotePart = `---\nYour original message (${record.referenceId || 'Enquiry'}):\n${record.message}`;
  const body = encodeURIComponent(`${notePart}Best regards,\n${ownerName}\n\n${quotePart}`);
  return `mailto:${record.senderEmail}?subject=${subject}&body=${body}`;
}

export function isAllowedContactTransition(
  currentStatus: ContactMessageStatus,
  nextStatus: ContactMessageStatus,
): boolean {
  if (currentStatus === nextStatus) return true;
  if (currentStatus === 'new') {
    return nextStatus === 'read' || nextStatus === 'replied' || nextStatus === 'archived';
  }
  if (currentStatus === 'read') {
    return nextStatus === 'replied' || nextStatus === 'archived';
  }
  if (currentStatus === 'replied') {
    return nextStatus === 'archived';
  }
  if (currentStatus === 'archived') {
    return nextStatus === 'read' || nextStatus === 'replied';
  }
  return false;
}
