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

export function validateContactForm(values: ContactFormValues): ContactFormErrors {
  const errors: ContactFormErrors = {};
  const name = values.name.trim();
  const email = values.email.trim();
  const collaborationType = values.collaborationType.trim();
  const message = values.message.trim();

  if (!name) {
    errors.name = 'Please enter your name.';
  } else if (name.length < FIRESTORE_BOUNDS.senderNameMin) {
    errors.name = `Name must be at least ${FIRESTORE_BOUNDS.senderNameMin} characters.`;
  } else if (name.length > FIRESTORE_BOUNDS.senderNameMax) {
    errors.name = `Name must be at most ${FIRESTORE_BOUNDS.senderNameMax} characters.`;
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

  if (!collaborationType) {
    errors.collaborationType = 'Please choose a collaboration topic.';
  }

  if (!message) {
    errors.message = 'Please share a brief message.';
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
3. Clearly reflect her current career direction: ${profile.name} is a BCA graduate (Class of 2026) focused on Artificial Intelligence, software development, and cloud technologies, working toward becoming an AI Software Engineer.
4. Distinguish clearly between:
   - Active ongoing builds explicitly marked "In Development" (ClinicQueue and LifeGrid)
   - Completed GitHub/Academic builds (PortfolioAI, NextAura MERN e-commerce platform, Pier-25, ShopLedger, OrbitFlow)
   - Previous experience in digital marketing and social media marketing (valuable foundation in creativity, communication, and user behaviour)
   - Skills she is currently learning (AI Agents, Machine Learning Fundamentals, Google Cloud Platform) vs skills with practical or foundational experience.
5. If asked about something not in her portfolio, honestly state that it is not listed yet and highlight her relevant documented projects or active learning areas.

PROFILE DATA:
- Name: ${profile.name}
- Career Direction: ${profile.roleTitle}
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
