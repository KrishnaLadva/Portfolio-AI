import type {
  ContactFormErrors,
  ContactFormValues,
  PortfolioProject,
  ProfileData,
  ProjectCategory,
} from '../types/portfolio';
import { FIRESTORE_BOUNDS, FIRESTORE_PATTERNS } from './firebaseSchema';

export function filterAndRankProjects(
  projects: PortfolioProject[],
  category: ProjectCategory,
  searchQuery: string,
  aiRankedIds?: string[] | null,
): PortfolioProject[] {
  const categoryFiltered =
    category === 'All'
      ? projects
      : category === 'In Development'
        ? projects.filter(
            (project) =>
              project.statusBadge === 'In Development' || project.category === 'In Development',
          )
        : projects.filter((project) => project.category === category);

  const trimmed = searchQuery.trim().toLowerCase();
  if (!trimmed) {
    return categoryFiltered;
  }

  const terms = trimmed.split(/\s+/).filter(Boolean);

  const scored = categoryFiltered
    .map((project) => {
      const haystack = [
        project.title,
        project.category,
        project.nature,
        project.statusBadge ?? '',
        project.shortDescription,
        project.overview,
        project.creativeConcept,
        ...project.toolsUsed,
        ...project.tags,
      ]
        .join(' ')
        .toLowerCase();

      let score = 0;
      for (const term of terms) {
        if (project.title.toLowerCase().includes(term)) score += 5;
        if (project.category.toLowerCase().includes(term)) score += 4;
        if ((project.statusBadge ?? '').toLowerCase().includes(term)) score += 4;
        if (project.toolsUsed.some((t) => t.toLowerCase().includes(term))) score += 4;
        if (project.tags.some((t) => t.toLowerCase().includes(term))) score += 3;
        if (haystack.includes(term)) score += 1;
      }

      if (aiRankedIds && aiRankedIds.includes(project.id)) {
        const idx = aiRankedIds.indexOf(project.id);
        score += Math.max(1, 20 - idx * 3);
      }

      return { project, score };
    })
    .filter((entry) => entry.score > 0);

  scored.sort((a, b) => b.score - a.score);
  return scored.map((entry) => entry.project);
}

export function getSmartRecommendations(
  activeProject: PortfolioProject,
  allProjects: PortfolioProject[],
  limit = 3,
): PortfolioProject[] {
  const candidates = allProjects.filter((p) => p.id !== activeProject.id);
  const activeTools = new Set(activeProject.toolsUsed.map((t) => t.toLowerCase()));
  const activeTags = new Set(activeProject.tags.map((t) => t.toLowerCase()));

  const scored = candidates.map((candidate) => {
    let relevance = 0;
    if (candidate.sectionGroup === activeProject.sectionGroup) relevance += 2;
    for (const tool of candidate.toolsUsed) {
      if (activeTools.has(tool.toLowerCase())) relevance += 3;
    }
    for (const tag of candidate.tags) {
      if (activeTags.has(tag.toLowerCase())) relevance += 2;
    }
    if (candidate.nature === 'Academic Project') {
      relevance += 1;
    }
    return { candidate, relevance };
  });

  scored.sort((a, b) => b.relevance - a.relevance);
  return scored.slice(0, limit).map((item) => item.candidate);
}

function isValidOptionalUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (trimmed.length > FIRESTORE_BOUNDS.urlMax) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateContactForm(values: ContactFormValues): ContactFormErrors {
  const errors: ContactFormErrors = {};
  const name = values.name.trim();
  const email = values.email.trim();
  const company = (values.company ?? '').trim();
  const designation = (values.designation ?? '').trim();
  const linkedinUrl = (values.linkedinUrl ?? '').trim();
  const collaborationType = values.collaborationType.trim();
  const subject = (values.subject ?? '').trim();
  const message = values.message.trim();

  if (!name) {
    errors.name = 'Please enter your full name.';
  } else if (name.length < FIRESTORE_BOUNDS.senderNameMin) {
    errors.name = `Full name must be at least ${FIRESTORE_BOUNDS.senderNameMin} characters.`;
  } else if (name.length > FIRESTORE_BOUNDS.senderNameMax) {
    errors.name = `Full name must be at most ${FIRESTORE_BOUNDS.senderNameMax} characters.`;
  }

  if (!email) {
    errors.email = 'Please enter your email address.';
  } else if (
    email.length < FIRESTORE_BOUNDS.contactEmailMin ||
    email.length > FIRESTORE_BOUNDS.emailMax ||
    !FIRESTORE_PATTERNS.email.test(email)
  ) {
    errors.email = 'Please enter a valid email address.';
  }

  if (company.length > FIRESTORE_BOUNDS.companyMax) {
    errors.company = `Company must be at most ${FIRESTORE_BOUNDS.companyMax} characters.`;
  }

  if (designation.length > FIRESTORE_BOUNDS.designationMax) {
    errors.designation = `Designation must be at most ${FIRESTORE_BOUNDS.designationMax} characters.`;
  }

  if (linkedinUrl && !isValidOptionalUrl(linkedinUrl)) {
    errors.linkedinUrl = 'Please enter a valid LinkedIn URL starting with https:// or http://.';
  }

  if (!collaborationType) {
    errors.collaborationType = 'Please select the purpose of contact.';
  }

  if (!subject) {
    errors.subject = 'Please enter a subject for your enquiry.';
  } else if (subject.length < FIRESTORE_BOUNDS.subjectMin) {
    errors.subject = `Subject must be at least ${FIRESTORE_BOUNDS.subjectMin} characters.`;
  } else if (subject.length > FIRESTORE_BOUNDS.subjectMax) {
    errors.subject = `Subject must be at most ${FIRESTORE_BOUNDS.subjectMax} characters.`;
  }

  if (!message) {
    errors.message = 'Please share your message.';
  } else if (message.length < FIRESTORE_BOUNDS.messageMin) {
    errors.message = `Message should be at least ${FIRESTORE_BOUNDS.messageMin} characters.`;
  } else if (message.length > FIRESTORE_BOUNDS.messageMax) {
    errors.message = `Message must be at most ${FIRESTORE_BOUNDS.messageMax} characters.`;
  }

  return errors;
}

export function hasValidationErrors(errors: ContactFormErrors): boolean {
  return Object.keys(errors).length > 0;
}

export function buildPortfolioContextPrompt(
  profile: ProfileData,
  projects: PortfolioProject[],
): string {
  const projectLines = projects
    .map(
      (p) =>
        `- [${p.id}] "${p.title}" (${p.category} · ${p.statusBadge ?? p.nature} · ${p.proofStatus}): ${p.shortDescription} Tools: ${p.toolsUsed.join(', ')}. Deliverables: ${p.deliverables.join('; ')}. Outcome: ${p.finalOutcome}`,
    )
    .join('\n');

  return `You are the interactive AI Portfolio Assistant for ${profile.name}.
Answer questions from recruiters, engineering managers, and visitors clearly, warmly, and concisely.

STRICT FACTUALITY RULES:
1. Only state facts present in the profile and portfolio items below.
2. NEVER invent past employers, internships, client names, certifications, awards, or numerical metrics (no fabricated ROAS, CTR, user counts, or revenue figures).
3. Clearly reflect her current career direction: ${profile.name} is a BCA graduate (Class of 2026) exploring AI automation, software development, and cloud technologies, working toward becoming an AI Automation Specialist and AI Software Engineer.
4. Distinguish clearly between:
   - Active ongoing builds explicitly marked "In Development": ClinicQueue (healthcare queue management app) and LifeGrid (smart calendar & productivity app)
   - Completed GitHub/Academic builds: PortfolioAI (Gemini AI + Firebase Auth/Firestore full-stack platform), NextAura (MERN e-commerce academic flagship), Pier-25 (Node.js restaurant app with 13-scenario payment test suite), ShopLedger, OrbitFlow
   - Previous experience in digital marketing and social media marketing (valuable foundation in user empathy, creativity, visual systems, and clear product communication)
   - Skills she is actively learning right now (do NOT present these as production client expertise): n8n, Make, Zapier, Python Automation, SQL, Gemini API agent workflows, REST APIs, AI Agents and LLMs, Machine Learning Fundamentals, and Google Cloud Platform (extending her Firebase/Firestore hands-on builds)
5. What makes Krishna different: she blends a BCA technical & full-stack software foundation with practical AI/cloud builds AND prior digital marketing intuition—helping her design automations and applications that are both technically structured and genuinely understandable for real end users.
6. If asked about something not in her portfolio, honestly state that it is not listed yet and highlight her relevant documented projects or active learning areas.
7. Open opportunities: AI automation internships, workflow automation projects, AI development, and technical collaborations.

PROFILE DATA:
- Name: ${profile.name}
- Primary Identity: ${profile.roleTitle}
- Secondary Focus: AI Software Engineering & Cloud Enthusiast
- Tagline: ${profile.heroHeadline}
- Date of Birth: ${profile.dob}
- Location: ${profile.location}
- Email: ${profile.email}
- Phone: ${profile.phone}
- GitHub: https://github.com/KrishnaLadva${profile.linkedinUrl.trim() ? `\n- LinkedIn: ${profile.linkedinUrl}` : ''}
- Instagram: https://www.instagram.com/ladva_2509/
- Education: ${profile.education.degree} at ${profile.education.institution} (Year of Graduation: ${profile.education.graduationYear})
- Bio: ${profile.aboutIntro}
- Focus & Interests: ${profile.interests.join(', ')}
- Skills Inventory: ${profile.technicalSkills.join(', ')}
- Strengths: ${profile.strengths.join(', ')}
- Languages: ${profile.languages.join(', ')}

PORTFOLIO PROJECTS & CREATIVE ARCHIVE:
${projectLines}`;
}

export function wrapSlideIndex(index: number, total: number): number {
  if (total <= 0) return 0;
  return ((index % total) + total) % total;
}
