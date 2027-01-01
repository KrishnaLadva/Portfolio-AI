import type {
  AILabWorkflow,
  ExperienceItem,
  LearningJourneyMilestone,
  PortfolioProject,
  ProfileData,
  ProjectCategory,
  RecentlyLearnedNote,
  SkillCategoryGroup,
} from '../types/portfolio';

export const PORTFOLIO_CATEGORIES: ProjectCategory[] = [
  'All',
  'AI & Cloud Apps',
  'Full-Stack Web',
  'In Development',
];

export const DEV_PROJECT_PRIORITY_IDS = [
  'clinicqueue-healthcare',
  'lifegrid-smart-calendar',
  'github-portfolio-ai',
  'nextaura-ecommerce',
  'github-pier-25',
  'github-shopledger',
  'github-content-celender',
] as const;

export interface MoodboardPin {
  id: string;
  imageUrl: string;
  caption: string;
  tag: string;
  aspectClass: string;
  tiltClass: string;
  imageClassName?: string;
}

export const MOODBOARD_PINS: MoodboardPin[] = [
  {
    id: 'mb-peace',
    imageUrl: '/assets/aistudio/1__089f2097.jpg',
    caption: 'Peace & Productivity',
    tag: 'Theme Banner',
    aspectClass: 'aspect-[16/9]',
    tiltClass: '-rotate-1',
  },
  {
    id: 'mb-headphones',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-11-18_at_3.17.10_PM__1__650c56bd.jpeg',
    caption: 'Deep Focus Coding Mode',
    tag: 'Behind the Scenes',
    aspectClass: 'aspect-[3/4]',
    tiltClass: 'rotate-1',
  },
  {
    id: 'mb-calendar-butterflies',
    imageUrl: '/assets/aistudio/Screenshot_2026-08-08_145718_7a1686c0.png',
    caption: 'Calendar Collage & Butterflies',
    tag: 'Visual Moodboard',
    aspectClass: 'aspect-[5/6]',
    tiltClass: '-rotate-1',
    imageClassName: 'object-[50%_82%] scale-[1.12]',
  },
  {
    id: 'mb-overthink-poster',
    imageUrl: '/assets/aistudio/download__11__b1aa9aaa.jpg',
    caption: "Don't Overthink It",
    tag: 'Typography Mood',
    aspectClass: 'aspect-[3/4]',
    tiltClass: '-rotate-1',
  },
  {
    id: 'mb-cap',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-11-18_at_3.03.55_PM_50a6dc2c.jpeg',
    caption: 'CEO of Overthinking',
    tag: 'Personal Vibe',
    aspectClass: 'aspect-[3/4]',
    tiltClass: 'rotate-2',
  },
  {
    id: 'mb-pixel-post',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-11-18_at_3.17.10_PM_deb2f9ba.jpeg',
    caption: 'How Was This Month For You?',
    tag: 'Creative Archive',
    aspectClass: 'aspect-[4/5]',
    tiltClass: '-rotate-1',
  },
  {
    id: 'mb-chai',
    imageUrl: '/assets/aistudio/I_think_so___502dd031.jpg',
    caption: 'The Chai Story',
    tag: 'Visual Storytelling',
    aspectClass: 'aspect-[9/14]',
    tiltClass: 'rotate-1',
  },
  {
    id: 'mb-cafe-smile',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-11-18_at_3.17.08_PM_022084bd.jpeg',
    caption: 'Ahmedabad Cafe Notes',
    tag: 'Candid',
    aspectClass: 'aspect-[3/4]',
    tiltClass: '-rotate-2',
  },
  {
    id: 'mb-just-one-reel',
    imageUrl: '/assets/aistudio/Adulting_Is_Weird_Comic_-_Gauri_Mokate_9b0a6568.jpg',
    caption: 'Just One Reel…',
    tag: 'Visual Humor',
    aspectClass: 'aspect-[4/3]',
    tiltClass: 'rotate-1',
  },
  {
    id: 'mb-mirror-headphones',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-11-18_at_3.17.09_PM_2373d82c.jpeg',
    caption: 'Stripes & Playlists',
    tag: 'Daily Aesthetic',
    aspectClass: 'aspect-[3/4]',
    tiltClass: '-rotate-1',
  },
  {
    id: 'mb-great-lighting',
    imageUrl: '/assets/aistudio/download__8__0fef640c.jpg',
    caption: 'Great Lighting = Great Ideas',
    tag: 'Workspace Doodle',
    aspectClass: 'aspect-[4/5]',
    tiltClass: 'rotate-1',
  },
  {
    id: 'mb-phd-tote',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-11-18_at_3.03.54_PM__1__bf0c2a97.jpeg',
    caption: 'Permanent Head Damage Tote',
    tag: 'Creative Humor',
    aspectClass: 'aspect-[3/4]',
    tiltClass: '-rotate-2',
  },
  {
    id: 'mb-snoopy',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-11-18_at_3.17.09_PM__1__65d8c948.jpeg',
    caption: 'Off-Duty Mood',
    tag: 'Candid',
    aspectClass: 'aspect-[3/4]',
    tiltClass: 'rotate-1',
  },
  {
    id: 'mb-starbucks',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-11-18_at_3.03.55_PM__1__55bab183.jpeg',
    caption: 'Coffee & System Architecture Notes',
    tag: 'Lifestyle',
    aspectClass: 'aspect-[3/4]',
    tiltClass: '-rotate-1',
  },
  {
    id: 'mb-denim-cafe',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-11-18_at_3.03.54_PM_dac850bf.jpeg',
    caption: 'Denim & Bright Walls',
    tag: 'Candid',
    aspectClass: 'aspect-[3/4]',
    tiltClass: 'rotate-1',
  },
  {
    id: 'mb-gingham-journal',
    imageUrl: '/assets/aistudio/download__10__e2db32fa.jpg',
    caption: 'Gingham & Gold Star Notes',
    tag: 'Paper Texture',
    aspectClass: 'aspect-[9/14]',
    tiltClass: '-rotate-1',
  },
  {
    id: 'mb-checker',
    imageUrl: '/assets/aistudio/iPhone_wallpaper_a21cd8b7.jpg',
    caption: 'Wavy Teal Checker',
    tag: 'Color Theme',
    aspectClass: 'aspect-[9/14]',
    tiltClass: 'rotate-1',
  },
];

export const DEFAULT_PROFILE: ProfileData = {
  name: 'Krishna Ladva',
  roleTitle: 'Aspiring AI Automation Specialist',
  heroHeadline: 'Learning AI. Automating workflows. Building smarter solutions.',
  heroIntro:
    "I'm a BCA graduate exploring AI automation, software development and cloud technologies. I enjoy building intelligent applications, automating repetitive tasks and solving real-world problems through code.",
  aboutIntro:
    "I'm a BCA graduate exploring AI automation, software development and cloud technologies. I'm passionate about building intelligent applications, automating repetitive tasks and solving real-world problems through technology.",
  dob: "25 September' 2005",
  location: 'Ahmedabad, Gujarat, India',
  phone: '+91 70436 02164',
  email: 'krishnaladva25@gmail.com',
  linkedinUrl: 'https://www.linkedin.com/in/krishnaladva09',
  nextAuraLiveDemoUrl: '',
  nextAuraGithubUrl: '',
  photoUrl: '/assets/aistudio/Screenshot_2026-08-04_171956_fc452a27.png',
  resumePdfUrl: '/assets/aistudio/KRISHNA_LADVA_7d3144bb.pdf',
  education: {
    degree: 'Bachelor of Computer Applications (BCA)',
    institution: 'Swaminarayan University',
    graduationYear: '2026',
  },
  interests: [
    'AI Automation & Workflows',
    'AI Software Engineering',
    'Generative AI & AI Agents',
    'Cloud Computing (Firebase & GCP)',
  ],
  technicalSkills: [
    'Python',
    'SQL (Learning)',
    'JavaScript',
    'TypeScript',
    'HTML and CSS',
    'React.js',
    'Git and GitHub',
    'API Integration',
    'Generative AI',
    'Gemini API',
    'Prompt Engineering',
    'AI-assisted Development',
    'Firebase & Cloud Firestore',
    'Supabase',
    'Application Deployment',
    'AI Automation: n8n · Make · Zapier (Learning)',
    'Google Cloud Platform (Learning)',
    'Digital Marketing & SEO (Previous)',
  ],
  strengths: [
    'Problem Solving',
    'Continuous Learning',
    'Technical Curiosity',
    'Adaptability',
    'Clear Communication',
    'User-Centered Thinking',
  ],
  languages: ['English', 'Hindi', 'Gujarati'],
};

export const SKILL_CATEGORIES: SkillCategoryGroup[] = [
  {
    id: 'primary-software-dev',
    title: 'Primary — Software Development',
    subtitle: 'Core languages, frontend frameworks, version control, and API integration',
    skills: [
      {
        name: 'Python',
        level: 'Foundational Knowledge',
        context: 'Core syntax, scripting, problem-solving exercises, and backend/AI exploration.',
      },
      {
        name: 'JavaScript',
        level: 'Practical Experience',
        context: 'Building interactive web features, asynchronous API calls, and Node.js server logic.',
      },
      {
        name: 'TypeScript',
        level: 'Practical Experience',
        context: 'Type-safe React components, schema validation, and maintainable frontend logic.',
      },
      {
        name: 'HTML and CSS',
        level: 'Practical Experience',
        context: 'Semantic HTML5 markup, responsive CSS/Tailwind layouts, and accessible UI styling.',
      },
      {
        name: 'React.js',
        level: 'Practical Experience',
        context: 'Component architecture, hooks, state management, and full-stack project frontends.',
      },
      {
        name: 'Git and GitHub',
        level: 'Practical Experience',
        context: 'Branching, commits, repository documentation, and shipping open-source builds.',
      },
      {
        name: 'API Integration',
        level: 'Practical Experience',
        context: 'Connecting REST endpoints, payment test suites, and generative AI services.',
      },
    ],
  },
  {
    id: 'ai-emerging-tech',
    title: 'AI & Emerging Technologies',
    subtitle: 'Applied generative AI integration paired with active foundational study',
    skills: [
      {
        name: 'Generative AI',
        level: 'Practical Experience',
        context: 'Integrating LLM-driven search, role summaries, and Q&A experiences in web apps.',
      },
      {
        name: 'Gemini API',
        level: 'Practical Experience',
        context: 'Powering server-side structured JSON outputs and assistant flows in PortfolioAI.',
      },
      {
        name: 'Prompt Engineering',
        level: 'Practical Experience',
        context: 'Designing grounded system instructions, constraints, and structured schema prompts.',
      },
      {
        name: 'AI-assisted Development',
        level: 'Practical Experience',
        context: 'Accelerating prototyping, code review, unit test drafting, and UI iteration.',
      },
      {
        name: 'AI Agents (Learning)',
        level: 'Currently Learning',
        context: 'Exploring tool-calling patterns, task decomposition, and agentic app workflows.',
      },
      {
        name: 'Machine Learning Fundamentals (Learning)',
        level: 'Currently Learning',
        context: 'Studying supervised learning concepts, model evaluation basics, and Python workflows.',
      },
    ],
  },
  {
    id: 'cloud-databases',
    title: 'Cloud & Databases',
    subtitle: 'Authentication, cloud persistence, security rules, and deployment',
    skills: [
      {
        name: 'Firebase',
        level: 'Practical Experience',
        context: 'Google & email/password authentication flows, verification, and session handling.',
      },
      {
        name: 'Cloud Firestore',
        level: 'Practical Experience',
        context: 'Collection modeling, owner-scoped security rules, and real-time portfolio storage.',
      },
      {
        name: 'Supabase',
        level: 'Foundational Knowledge',
        context: 'Exploring PostgreSQL-backed auth, relational schemas, and API queries.',
      },
      {
        name: 'Google Cloud Platform (Learning)',
        level: 'Currently Learning',
        context: 'Building familiarity with GCP project configuration, IAM, and cloud services.',
      },
      {
        name: 'Application Deployment',
        level: 'Practical Experience',
        context: 'Preparing full-stack Node.js/Vite apps, environment configs, and builds for Render.',
      },
    ],
  },
  {
    id: 'creative-marketing-skills',
    title: 'Additional Creative & Marketing Skills',
    subtitle: 'Previous hands-on creative background supporting user empathy & product polish',
    skills: [
      {
        name: 'Digital Marketing',
        level: 'Previous Experience',
        context: 'Campaign framing, user journey thinking, and online brand positioning.',
      },
      {
        name: 'Social Media Marketing',
        level: 'Previous Experience',
        context: 'Visual content planning and audience-first storytelling across social channels.',
      },
      {
        name: 'SEO',
        level: 'Foundational Knowledge',
        context: 'On-page semantic headings, metadata structure, and search-intent organization.',
      },
      {
        name: 'Content Creation',
        level: 'Previous Experience',
        context: 'Designing visual concepts, product narratives, and relatable creative assets.',
      },
      {
        name: 'Copywriting',
        level: 'Previous Experience',
        context: 'Writing clear interface micro-copy, product descriptions, and concise documentation.',
      },
      {
        name: 'Canva and Canva AI',
        level: 'Practical Experience',
        context: 'Rapid visual prototyping, moodboards, presentation spreads, and UI storyboards.',
      },
    ],
  },
  {
    id: 'currently-learning-automation',
    title: 'Currently Learning — AI Automation & Cloud',
    subtitle: 'Active learning interests (not yet client-production expertise) clearly separated from demonstrated skills',
    skills: [
      {
        name: 'n8n',
        level: 'Currently Learning',
        context: 'Exploring visual node-based workflows, webhooks, and AI agent orchestration.',
      },
      {
        name: 'Make',
        level: 'Currently Learning',
        context: 'Learning multi-step scenario routing and app-to-app automation fundamentals.',
      },
      {
        name: 'Zapier',
        level: 'Currently Learning',
        context: 'Studying trigger-action automations for everyday productivity and form workflows.',
      },
      {
        name: 'Python Automation',
        level: 'Currently Learning',
        context: 'Practicing Python scripts for data handling, file tasks, and lightweight API jobs.',
      },
      {
        name: 'Gemini API',
        level: 'Currently Learning',
        context: 'Expanding beyond PortfolioAI basics into function calling and automated agent workflows.',
      },
      {
        name: 'REST APIs',
        level: 'Currently Learning',
        context: 'Deepening hands-on comfort with webhooks, JSON payloads, auth headers, and integrations.',
      },
      {
        name: 'AI Agents and LLMs',
        level: 'Currently Learning',
        context: 'Studying tool use, prompt chaining, structured outputs, and grounded reliability.',
      },
      {
        name: 'Google Cloud',
        level: 'Currently Learning',
        context: 'Building on Firebase/Firestore fundamentals toward broader GCP services and deployment.',
      },
    ],
  },
];

export const PREVIOUS_EXPERIENCE: ExperienceItem[] = [
  {
    id: 'digital-marketing-internship',
    role: 'Digital Marketing Intern (Previous Experience)',
    contextLabel: 'Early Career Creative Foundation · Prior to Engineering Transition',
    periodLabel: 'Previous Role',
    summary:
      'Gained practical experience in social media marketing, visual storytelling, content planning, and foundational SEO before pivoting full focus toward AI and software engineering.',
    responsibilities: [
      'Planned and organized social media content themes, visual feed layouts, and carousel concepts using Canva and Canva AI.',
      'Drafted clear product descriptions, engaging social copywriting, and basic email sequence drafts.',
      'Conducted foundational keyword research and structured on-page SEO outlines aligned with user search intent.',
      'Applied basic analytics and audience feedback to refine communication clarity and content structure.',
    ],
    transferableStrengths: [
      'User Empathy & Product Intuition: Understanding how real users discover, read, and trust digital interfaces.',
      'Clear Technical Communication: Explaining complex features cleanly in UI copy, docs, and project breakdowns.',
      'Visual Systems Thinking: Bringing aesthetic balance and structured layout craft into frontend engineering.',
    ],
  },
];

export const LEARNING_JOURNEY_MILESTONES: LearningJourneyMilestone[] = [
  {
    id: 'learn-python',
    step: '01',
    topic: 'Python',
    status: 'Active Practice',
    summary:
      'Building fluency in Python syntax, data structures, clean functions, and problem-solving scripts as the foundation for AI engineering.',
    focusAreas: ['Core Python & Data Structures', 'File & API Scripting', 'Problem Solving'],
    codePreview: `def next_step(topic: str) -> str:\n    return f"Practicing {topic} daily -> building real apps"`,
  },
  {
    id: 'learn-ai',
    step: '02',
    topic: 'Artificial Intelligence',
    status: 'Active Practice',
    summary:
      'Designing grounded generative AI features with the Gemini API, structured JSON responses, and exploring how AI agents reason over tools.',
    focusAreas: ['Gemini API Integration', 'Structured Prompting', 'AI Agents (Learning)'],
    codePreview: `const res = await ai.models.generateContent({\n  model: "gemini-4-hydrogen",\n  config: { responseMimeType: "application/json" }\n});`,
  },
  {
    id: 'learn-ml',
    step: '03',
    topic: 'Machine Learning',
    status: 'Currently Learning',
    summary:
      'Studying foundational machine learning workflows—how datasets are prepared, models are trained, and predictions are evaluated.',
    focusAreas: ['ML Fundamentals', 'Data Thinking', 'Model Evaluation Concepts'],
    codePreview: `# Learning roadmap\ntopics = ["supervised_learning", "features", "evaluation_metrics"]`,
  },
  {
    id: 'learn-gcp',
    step: '04',
    topic: 'Google Cloud',
    status: 'Currently Learning',
    summary:
      'Expanding hands-on Firebase and Cloud Firestore experience into broader Google Cloud Platform fundamentals, IAM, and cloud hosting.',
    focusAreas: ['Firebase Auth & Firestore', 'Security Rules', 'GCP Fundamentals'],
    codePreview: `service cloud.firestore {\n  match /portfolios/{uid} { allow read: if resource.data.isPublic; }\n}`,
  },
  {
    id: 'learn-swe',
    step: '05',
    topic: 'Software Engineering',
    status: 'Active Practice',
    summary:
      'Strengthening TypeScript, React state architecture, REST APIs, Git workflows, automated unit testing, and systematic debugging.',
    focusAreas: ['TypeScript & React', 'REST APIs & Express', 'Testing & Git Workflows'],
    codePreview: `npx tsx --test src/utils/*.test.ts\n# 100% deterministic logic checks before ship`,
  },
  {
    id: 'learn-apps',
    step: '06',
    topic: 'Real-World Application Development',
    status: 'Hands-on Builds',
    summary:
      'Turning learning into concrete software—actively developing ClinicQueue and LifeGrid alongside shipped builds like PortfolioAI, NextAura, and Pier-25.',
    focusAreas: ['ClinicQueue (In Dev)', 'LifeGrid (In Dev)', 'PortfolioAI · NextAura · Pier-25'],
    codePreview: `const projects = ["ClinicQueue", "LifeGrid", "PortfolioAI", "NextAura", "Pier-25"];`,
  },
];

export const RECENTLY_LEARNED_NOTES: RecentlyLearnedNote[] = [
  {
    id: 'note-gemini-schemas',
    sticker: 'genai.json',
    handwrittenTag: 'ai engineering note',
    title: 'Structured JSON Schemas with Gemini API',
    takeaway:
      'Enforcing typed response schemas and grounding rules keeps LLM search and Q&A replies predictable and factual.',
    noteColor: 'butter',
    projectLink: 'Applied in PortfolioAI',
  },
  {
    id: 'note-firestore-rules',
    sticker: 'rules v2',
    handwrittenTag: 'cloud security note',
    title: 'Owner-Only & Public Visibility Firestore Rules',
    takeaway:
      'Separating public portfolio checks from private admin notes and testing rules against real auth contexts.',
    noteColor: 'lilac',
    projectLink: 'Applied in PortfolioAI',
  },
  {
    id: 'note-python-core',
    sticker: 'py 3.12',
    handwrittenTag: 'daily practice',
    title: 'Python Data Structures & Clean Functions',
    takeaway:
      'Practicing modular Python syntax, dictionaries, list comprehensions, and API scripts toward ML workflows.',
    noteColor: 'cream',
    projectLink: 'AI & ML Roadmap',
  },
  {
    id: 'note-queue-states',
    sticker: 'queue.tsx',
    handwrittenTag: 'in development',
    title: 'Clinic Token Lifecycle & Edge Cases',
    takeaway:
      'Modeling deterministic check-in, waiting, active, and skipped token states cleanly in React & TypeScript.',
    noteColor: 'pink',
    projectLink: 'Building ClinicQueue',
  },
  {
    id: 'note-time-blocks',
    sticker: 'grid.ts',
    handwrittenTag: 'in development',
    title: 'Calendar Date Math & Time-Block Grids',
    takeaway:
      'Structuring reusable schedule intervals and keyboard-friendly daily planner grids without heavy UI clutter.',
    noteColor: 'butter',
    projectLink: 'Developing LifeGrid',
  },
  {
    id: 'note-node-tests',
    sticker: 'node:test',
    handwrittenTag: 'quality habit',
    title: 'Decoupling Pure Logic for Unit Testing',
    takeaway:
      'Extracting validation, payment checks, and prompt builders into pure TypeScript modules tested via node:test.',
    noteColor: 'lilac',
    projectLink: 'Applied across builds',
  },
];

const CLINIC_QUEUE_COVER =
  "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20640%20400%22%3E%3Crect%20width%3D%22640%22%20height%3D%22400%22%20fill%3D%22%23ded5ff%22%2F%3E%3Crect%20x%3D%2248%22%20y%3D%2244%22%20width%3D%22544%22%20height%3D%22312%22%20rx%3D%2220%22%20fill%3D%22%23fffaf0%22%20stroke%3D%22%2329212b%22%20stroke-width%3D%224%22%2F%3E%3Crect%20x%3D%2278%22%20y%3D%2276%22%20width%3D%22180%22%20height%3D%2234%22%20rx%3D%228%22%20fill%3D%22%23fff19e%22%20stroke%3D%22%2329212b%22%20stroke-width%3D%222.5%22%2F%3E%3Ctext%20x%3D%22168%22%20y%3D%2299%22%20text-anchor%3D%22middle%22%20fill%3D%22%2329212b%22%20font-family%3D%22monospace%22%20font-size%3D%2214%22%20font-weight%3D%22700%22%3EIN%20DEVELOPMENT%3C%2Ftext%3E%3Ctext%20x%3D%2278%22%20y%3D%22164%22%20fill%3D%22%2329212b%22%20font-family%3D%22Georgia%2Cserif%22%20font-size%3D%2244%22%20font-weight%3D%22700%22%3EClinicQueue%3C%2Ftext%3E%3Ctext%20x%3D%2278%22%20y%3D%22200%22%20fill%3D%22%23524656%22%20font-family%3D%22sans-serif%22%20font-size%3D%2218%22%3EHealthcare%20Queue%20%26amp%3B%20Token%20Workflow%3C%2Ftext%3E%3Crect%20x%3D%2278%22%20y%3D%22236%22%20width%3D%22150%22%20height%3D%2284%22%20rx%3D%2212%22%20fill%3D%22%23ffffff%22%20stroke%3D%22%2329212b%22%20stroke-width%3D%222.5%22%2F%3E%3Ctext%20x%3D%2296%22%20y%3D%22266%22%20fill%3D%22%237e2853%22%20font-family%3D%22monospace%22%20font-size%3D%2212%22%20font-weight%3D%22700%22%3ENOW%20SERVING%3C%2Ftext%3E%3Ctext%20x%3D%2296%22%20y%3D%22302%22%20fill%3D%22%2329212b%22%20font-family%3D%22monospace%22%20font-size%3D%2228%22%20font-weight%3D%22700%22%3E%23A-04%3C%2Ftext%3E%3Crect%20x%3D%22246%22%20y%3D%22236%22%20width%3D%22150%22%20height%3D%2284%22%20rx%3D%2212%22%20fill%3D%22%23f6b7cb%22%20stroke%3D%22%2329212b%22%20stroke-width%3D%222.5%22%2F%3E%3Ctext%20x%3D%22264%22%20y%3D%22266%22%20fill%3D%22%2329212b%22%20font-family%3D%22monospace%22%20font-size%3D%2212%22%20font-weight%3D%22700%22%3EUP%20NEXT%3C%2Ftext%3E%3Ctext%20x%3D%22264%22%20y%3D%22302%22%20fill%3D%22%2329212b%22%20font-family%3D%22monospace%22%20font-size%3D%2228%22%20font-weight%3D%22700%22%3E%23A-05%3C%2Ftext%3E%3Crect%20x%3D%22414%22%20y%3D%22236%22%20width%3D%22146%22%20height%3D%2284%22%20rx%3D%2212%22%20fill%3D%22%23ffdfcc%22%20stroke%3D%22%2329212b%22%20stroke-width%3D%222.5%22%2F%3E%3Ctext%20x%3D%22432%22%20y%3D%22266%22%20fill%3D%22%2329212b%22%20font-family%3D%22monospace%22%20font-size%3D%2212%22%20font-weight%3D%22700%22%3ESTATUS%3C%2Ftext%3E%3Ctext%20x%3D%22432%22%20y%3D%22300%22%20fill%3D%22%2329212b%22%20font-family%3D%22sans-serif%22%20font-size%3D%2218%22%20font-weight%3D%22700%22%3EActive%20Build%3C%2Ftext%3E%3C%2Fsvg%3E";

const LIFE_GRID_COVER =
  "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20640%20400%22%3E%3Crect%20width%3D%22640%22%20height%3D%22400%22%20fill%3D%22%23ffdfcc%22%2F%3E%3Crect%20x%3D%2248%22%20y%3D%2244%22%20width%3D%22544%22%20height%3D%22312%22%20rx%3D%2220%22%20fill%3D%22%23fffaf0%22%20stroke%3D%22%2329212b%22%20stroke-width%3D%224%22%2F%3E%3Crect%20x%3D%2278%22%20y%3D%2276%22%20width%3D%22180%22%20height%3D%2234%22%20rx%3D%228%22%20fill%3D%22%23fff19e%22%20stroke%3D%22%2329212b%22%20stroke-width%3D%222.5%22%2F%3E%3Ctext%20x%3D%22168%22%20y%3D%2299%22%20text-anchor%3D%22middle%22%20fill%3D%22%2329212b%22%20font-family%3D%22monospace%22%20font-size%3D%2214%22%20font-weight%3D%22700%22%3EIN%20DEVELOPMENT%3C%2Ftext%3E%3Ctext%20x%3D%2278%22%20y%3D%22164%22%20fill%3D%22%2329212b%22%20font-family%3D%22Georgia%2Cserif%22%20font-size%3D%2244%22%20font-weight%3D%22700%22%3ELifeGrid%3C%2Ftext%3E%3Ctext%20x%3D%2278%22%20y%3D%22200%22%20fill%3D%22%23524656%22%20font-family%3D%22sans-serif%22%20font-size%3D%2218%22%3ESmart%20Calendar%20%26amp%3B%20Productivity%20Planner%3C%2Ftext%3E%3Cg%20stroke%3D%22%2329212b%22%20stroke-width%3D%222%22%3E%3Crect%20x%3D%2278%22%20y%3D%22232%22%20width%3D%2290%22%20height%3D%2238%22%20rx%3D%228%22%20fill%3D%22%23ded5ff%22%2F%3E%3Crect%20x%3D%22180%22%20y%3D%22232%22%20width%3D%22120%22%20height%3D%2238%22%20rx%3D%228%22%20fill%3D%22%23fff19e%22%2F%3E%3Crect%20x%3D%22312%22%20y%3D%22232%22%20width%3D%22110%22%20height%3D%2238%22%20rx%3D%228%22%20fill%3D%22%23f6b7cb%22%2F%3E%3Crect%20x%3D%22434%22%20y%3D%22232%22%20width%3D%22126%22%20height%3D%2238%22%20rx%3D%228%22%20fill%3D%22%23ffffff%22%2F%3E%3Crect%20x%3D%2278%22%20y%3D%22282%22%20width%3D%22150%22%20height%3D%2238%22%20rx%3D%228%22%20fill%3D%22%23ffffff%22%2F%3E%3Crect%20x%3D%22240%22%20y%3D%22282%22%20width%3D%22160%22%20height%3D%2238%22%20rx%3D%228%22%20fill%3D%22%23ded5ff%22%2F%3E%3Crect%20x%3D%22412%22%20y%3D%22282%22%20width%3D%22148%22%20height%3D%2238%22%20rx%3D%228%22%20fill%3D%22%23fff19e%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E";

export const PORTFOLIO_PROJECTS: PortfolioProject[] = [
  {
    id: 'clinicqueue-healthcare',
    title: 'ClinicQueue — Healthcare Queue Management',
    category: 'AI & Cloud Apps',
    nature: 'Self-Initiated Board',
    sectionGroup: 'development',
    statusBadge: 'In Development',
    proofStatus: 'In Development · Active Engineering Project',
    aspectClass: 'aspect-[16/9]',
    imageUrl: CLINIC_QUEUE_COVER,
    imageAlt: 'ClinicQueue healthcare token and patient queue interface preview marked In Development',
    shortDescription:
      'Healthcare queue management web application being engineered to simplify patient check-ins, live token visibility, and clinic wait-time flow.',
    brief:
      'Build a practical, calm healthcare queue management system that replaces crowded waiting room uncertainty with structured token tracking and clinic reception controls.',
    overview:
      'ClinicQueue is an active development project focused on real-world clinic operations: patient registration, live queue token updates, status progression, and doctor/staff queue control.',
    problemAndObjective:
      'Small clinics often rely on paper registers or manual calling, leaving patients unsure of wait times. The objective is to create a clear, responsive queue workflow usable by both reception desks and waiting patients.',
    creativeConcept:
      'High-clarity status states paired with calm editorial typography and real-time cloud state synchronization.',
    process: [
      'Mapped clinic intake, active token queue, and completion state transitions.',
      'Designing data models and API/cloud sync architecture for real-time queue status updates.',
      'Implementing patient check-in and staff queue board interfaces iteratively (currently in development).',
    ],
    toolsUsed: ['React.js', 'TypeScript', 'Firebase / Firestore', 'API Design'],
    contribution: [
      'Designing end-to-end patient token lifecycle and clinic desk workflows.',
      'Building modular frontend queue state interfaces in React and TypeScript.',
      'Structuring cloud database models for reliable concurrent status updates.',
    ],
    deliverables: [
      'Live patient queue board UI (In Development)',
      'Reception token check-in & management workflow (In Development)',
    ],
    learnings:
      'Deepening practical skills in real-time state modeling, edge-case handling for missed/skipped tokens, and designing stress-free healthcare interfaces. Currently in active development.',
    finalOutcome:
      'In Development — actively engineering core check-in flows, queue state logic, and cloud persistence.',
    tags: ['In Development', 'Healthcare Tech', 'React.js', 'TypeScript', 'Cloud Firestore'],
  },
  {
    id: 'lifegrid-smart-calendar',
    title: 'LifeGrid — Smart Calendar and Productivity Application',
    category: 'AI & Cloud Apps',
    nature: 'Self-Initiated Board',
    sectionGroup: 'development',
    statusBadge: 'In Development',
    proofStatus: 'In Development · Active Engineering Project',
    aspectClass: 'aspect-[16/9]',
    imageUrl: LIFE_GRID_COVER,
    imageAlt: 'LifeGrid smart calendar and time-block grid interface marked In Development',
    shortDescription:
      'Smart calendar and structured productivity application in development to organize daily time blocks, learning habits, and intelligent schedule clarity.',
    brief:
      'Create a visual productivity workspace that brings calendar planning, recurring goals, and focused daily execution into a single intuitive grid.',
    overview:
      'LifeGrid is an active software build exploring time-block scheduling, structured goal tracking, and AI-assisted daily planning workflows.',
    problemAndObjective:
      'Standard to-do lists quickly overwhelm users without time boundaries. LifeGrid focuses on visual clarity so learners and builders can balance study blocks, project sprints, and rest.',
    creativeConcept:
      'A calm, tactile grid layout blending Pinterest-style visual warmth with structured developer productivity controls.',
    process: [
      'Defined core calendar blocks, priority categories, and weekly rhythm models.',
      'Developing interactive schedule views and persistent user storage in TypeScript & React.',
      'Exploring smart scheduling prompts and habit summaries (currently in development).',
    ],
    toolsUsed: ['React.js', 'TypeScript', 'Python (Exploration)', 'Generative AI'],
    contribution: [
      'Architecting visual time-grid components and schedule state structures.',
      'Designing intuitive planning flows tailored for students and developers.',
      'Iterating on smart productivity prompts and clean persistent storage.',
    ],
    deliverables: [
      'Interactive smart calendar grid UI (In Development)',
      'Task & focus block workflow prototype (In Development)',
    ],
    learnings:
      'Practicing calendar date math, accessible keyboard navigation across grid views, and clean state persistence. Currently in active development.',
    finalOutcome:
      'In Development — building interactive time-blocking views and smart planning helpers.',
    tags: ['In Development', 'Productivity', 'Smart Calendar', 'TypeScript', 'AI Workflows'],
  },
  {
    id: 'github-portfolio-ai',
    title: 'PortfolioAI — AI-Powered Portfolio Platform',
    category: 'AI & Cloud Apps',
    nature: 'Self-Initiated Board',
    sectionGroup: 'development',
    statusBadge: 'GitHub Project',
    proofStatus: 'GitHub Project · Full-Stack AI & Cloud App',
    aspectClass: 'aspect-[16/9]',
    imageUrl:
      "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20640%20360%22%3E%3Crect%20width%3D%22640%22%20height%3D%22360%22%20fill%3D%22%23ded5ff%22%2F%3E%3Cellipse%20cx%3D%22325%22%20cy%3D%22180%22%20rx%3D%22244%22%20ry%3D%22118%22%20fill%3D%22%23fffaf0%22%20transform%3D%22rotate(-12%20325%20180)%22%2F%3E%3Ctext%20x%3D%22320%22%20y%3D%22225%22%20text-anchor%3D%22middle%22%20fill%3D%22%2329212b%22%20font-family%3D%22Georgia%2Cserif%22%20font-style%3D%22italic%22%20font-size%3D%22145%22%3EKL%3C%2Ftext%3E%3C%2Fsvg%3E",
    imageAlt: 'PortfolioAI platform emblem cover',
    githubUrl: 'https://github.com/KrishnaLadva/Portfolio-AI',
    shortDescription:
      'Full-stack AI-powered portfolio platform with Gemini API discovery, Firebase Authentication, Cloud Firestore security rules, and multi-user portfolio dashboard.',
    brief:
      'Build an interactive software & AI portfolio platform featuring real authentication, cloud database isolation, Gemini AI project search, and an assistant grounded in factual resume data.',
    overview:
      'PortfolioAI combines a React + TypeScript frontend, Express backend API routes, Google Gemini API intelligence, and Firebase Auth + Cloud Firestore persistence into one cohesive application.',
    problemAndObjective:
      'Static portfolios limit interaction and cannot persist user state or provide grounded conversational Q&A. The goal was to engineer a real cloud-backed platform with strict security rules.',
    creativeConcept:
      'Editorial scrapbook warmth paired with real software engineering rigor: unit-tested logic, Firestore owner-only rules, and server-side AI endpoints.',
    process: [
      'Engineered Firebase Auth (Google & email/password) and owner-scoped Cloud Firestore collections.',
      'Integrated Gemini API endpoints (/api/ai/search, /api/ai/assistant, /api/ai/discover) via Express server routes.',
      'Added automated unit tests and Firestore emulator rule verification.',
    ],
    toolsUsed: ['React.js', 'TypeScript', 'Gemini API', 'Firebase', 'Cloud Firestore', 'Express'],
    contribution: [
      'Built full-stack client/server architecture and Gemini API proxy endpoints.',
      'Designed Cloud Firestore schema and verified security rules for multi-user isolation.',
      'Implemented searchable project boards, saved collections, and dashboard publishing.',
    ],
    deliverables: [
      'Gemini AI search, role discovery & Q&A assistant',
      'Firebase Auth + Cloud Firestore multi-user dashboard',
      'Unit-tested logic & security rules suite',
    ],
    learnings:
      'Gained practical experience debugging domain auth configs, designing defense-in-depth Firestore rules, and keeping LLM responses strictly grounded.',
    finalOutcome:
      'Shipped an interactive full-stack AI & cloud portfolio platform published on GitHub.',
    tags: ['React.js', 'TypeScript', 'Gemini API', 'Firebase', 'Cloud Firestore', 'Express'],
  },
  {
    id: 'nextaura-ecommerce',
    title: 'NextAura — E-commerce Website',
    category: 'Full-Stack Web',
    nature: 'Academic Project',
    sectionGroup: 'development',
    statusBadge: 'Academic Build',
    proofStatus: 'Academic Build · Functional Full-Stack App',
    aspectClass: 'aspect-[16/9]',
    imageUrl: '/src/assets/images/nextaura_desktop_screen_1795424559558.jpg',
    imageAlt:
      'Desktop laptop screen displaying the NextAura ethnic fashion e-commerce storefront with Sarees, Kurtis, Lehengas, search, and shopping bag',
    secondaryImageUrl: '/src/assets/images/nextaura_mobile_screen_1795424559428.jpg',
    secondaryImageAlt:
      'Mobile smartphone screen showing NextAura product detail view with size selection, Add to Cart, and Razorpay checkout',
    shortDescription:
      'Full-stack MERN e-commerce web application featuring authentication, category filtering, search, cart state, Razorpay test checkout, and admin dashboard.',
    brief:
      'Engineer an end-to-end ethnic fashion e-commerce web application as my flagship BCA academic project—connecting customer discovery, checkout, and store administration in one platform.',
    overview:
      'NextAura is my flagship BCA academic project: a full-stack e-commerce web application built with MongoDB, Express.js, React.js, and Node.js.',
    problemAndObjective:
      'Design a complete multi-role web architecture where shoppers can browse, filter, search, and check out reliably while administrators manage inventory, orders, and users.',
    creativeConcept:
      'Clean responsive catalog UI backed by modular REST APIs and clear three-tier full-stack architecture.',
    process: [
      'Mapped core customer and admin user flows (browse, filter, search, auth, cart, checkout, order updates).',
      'Designed MongoDB schemas and Express.js REST APIs for products, users, carts, and orders.',
      'Built responsive React.js storefront views for desktop and mobile with HTML5 & CSS styling.',
      'Integrated Razorpay test-mode payment checkout and verified order creation from storefront to admin dashboard.',
    ],
    views: [
      {
        number: '01',
        title: 'Account Access',
        caption: 'Account creation and user login screen for NextAura customers.',
        imageUrl: '/assets/aistudio/01-account-access_e6eb7039.jpg',
      },
      {
        number: '02',
        title: 'Catalogue',
        caption: 'All Products storefront with search bar, discount badges, and filter sidebar.',
        imageUrl: '/assets/aistudio/02-product-catalogue_609246f2.jpg',
      },
      {
        number: '03',
        title: 'Cart',
        caption: 'Shopping cart summary listing selected garments, line totals, and Pay action.',
        imageUrl: '/assets/aistudio/03_bfcd09ee.jpg',
      },
      {
        number: '04',
        title: 'UPI',
        caption: 'Alternative test-mode checkout option: Razorpay UPI QR screen.',
        imageUrl: '/assets/aistudio/04_badcffe8.jpg',
      },
      {
        number: '05',
        title: 'Cards',
        caption: 'Alternative test-mode checkout option: card details entry form.',
        imageUrl: '/assets/aistudio/05_f001275e.jpg',
      },
      {
        number: '06',
        title: 'Netbanking',
        caption: 'Alternative test-mode checkout option: bank search and netbanking selector.',
        imageUrl: '/assets/aistudio/06_23d0b1e7.jpg',
      },
      {
        number: '07',
        title: 'Wallets',
        caption:
          'Alternative test-mode checkout option: Mobikwik, Airtel Payments Bank, and Ola Money.',
        imageUrl: '/assets/aistudio/07_617893a5.jpg',
      },
      {
        number: '08',
        title: 'Pay Later',
        caption:
          'Alternative test-mode checkout option: LazyPay, ICICI, FlexiPay, and Pay Later providers.',
        imageUrl: '/assets/aistudio/08_2b83a700.jpg',
      },
      {
        number: '09',
        title: 'Bank Redirect',
        caption: 'Test-mode checkout redirect state loading the bank authorization page.',
        imageUrl: '/assets/aistudio/09_4f686700.jpg',
      },
      {
        number: '10',
        title: 'Test Bank Simulator',
        caption: 'Razorpay demo bank simulator page to test Success or Failure outcomes.',
        imageUrl: '/assets/aistudio/10_47fd400e.jpg',
      },
      {
        number: '11',
        title: 'Payment Confirmation Progress',
        caption: 'Test-mode payment confirmation progress view (not a verified live payment).',
        imageUrl: '/assets/aistudio/11_1be3cf2e.jpg',
      },
      {
        number: '12',
        title: 'Admin Dashboard',
        caption: 'Manage AURA admin dashboard showing total users, orders, revenue, and products.',
        imageUrl: '/assets/aistudio/12_5a31e6c9.jpg',
      },
      {
        number: '13',
        title: 'Product Management',
        caption: 'Admin Manage Products view with Add Product, Edit, and Delete controls.',
        imageUrl: '/assets/aistudio/13_9f19a135.jpg',
      },
      {
        number: '14',
        title: 'Order Management',
        caption: 'Admin Manage Orders view with Delivered, Shipped, and Pending status controls.',
        imageUrl: '/assets/aistudio/14_434eaa2a.jpg',
      },
      {
        number: '15',
        title: 'User Management',
        caption:
          'Admin Manage Users directory displaying customer profiles with Edit and Delete actions.',
        imageUrl: '/assets/aistudio/15_6a6598c7.jpg',
      },
      {
        number: '16',
        title: 'Architecture',
        caption: 'Three-tier MERN architecture diagram: React.js UI, Express Router, and MongoDB.',
        imageUrl: '/assets/aistudio/16_49ae7ae9.jpg',
      },
    ],
    toolsUsed: ['MongoDB', 'Express.js', 'React.js', 'Node.js', 'Razorpay', 'HTML5 – CSS'],
    contribution: [
      'Developed a responsive full-stack e-commerce website for ethnic fashion.',
      'Implemented user authentication and authorization flows.',
      'Built product listing, category filtering, search, and shopping cart features.',
      'Integrated Razorpay test-mode payment workflows.',
      'Created an admin panel for product, order, and user management.',
      'Engineered a three-tier client, REST API, and MongoDB database architecture.',
    ],
    deliverables: [
      'Responsive React storefront (Desktop & Mobile views)',
      'Node.js + Express REST API & MongoDB database models',
      'User authentication & authorization flow',
      'Razorpay test payment integration & Admin product/order panel',
    ],
    learnings:
      'Building NextAura grounded my full-stack software engineering skills across REST APIs, database schemas, state synchronization, and reliable checkout error handling.',
    finalOutcome:
      'Delivered a working full-stack academic e-commerce application connecting customer discovery, cart checkout, and administrative inventory workflows.',
    tags: ['MERN Stack', 'Full-Stack Web', 'React.js', 'MongoDB', 'Node.js', 'Razorpay'],
  },
  {
    id: 'github-pier-25',
    title: 'Pier-25 — Web Development Project',
    category: 'Full-Stack Web',
    nature: 'Self-Initiated Board',
    sectionGroup: 'development',
    statusBadge: 'GitHub Project',
    proofStatus: 'GitHub Project · Full-Stack Web Build',
    aspectClass: 'aspect-[3/4]',
    imageUrl: new URL('../../pier-25-cover.png', import.meta.url).href,
    imageAlt: 'Pier-25 mobile homepage with its menu, table booking, and courtyard photograph',
    githubUrl: 'https://github.com/KrishnaLadva/pier-25',
    shortDescription:
      'Restaurant ordering, table reservations, QR check-in, and Owner Studio built with Node.js and a 13-scenario payment verification suite.',
    brief:
      'Build an end-to-end web application connecting guest menu ordering, reservations, QR check-in, and kitchen order tracking with resilient payment recovery.',
    overview:
      'Pier-25 is a full-stack restaurant web prototype combining guest checkout with an Owner Studio order-preparation dashboard and automated test-mode payment edge-case handling.',
    problemAndObjective:
      'Orders and payments can fail mid-request or duplicate on retry. The objective was to track payment confirmation cleanly alongside preparation state and ensure idempotent loyalty points.',
    creativeConcept:
      'Warm hospitality interface paired with disciplined backend payment state transitions and recovery testing.',
    process: [
      'Trace an order from menu selection to kitchen preparation, tracking payment confirmation separately from fulfillment.',
      'Tested checkout in Razorpay Test Mode across approvals, declines, cancellations, and interrupted connections.',
      'Added idempotency checks and a 13-scenario automated payment test suite.',
    ],
    toolsUsed: ['Node.js', 'JavaScript', 'Razorpay', 'API Integration'],
    contribution: [
      'Built an AI-assisted restaurant prototype for browsing menus, ordering, table booking, and QR check-in.',
      'Connected guest checkout to Owner Studio so staff can manage paid orders from prep to pickup.',
      'Implemented recovery paths preserving guest carts after payment failures or reconnects.',
    ],
    deliverables: [
      'Online ordering & QR table check-in',
      'Owner order management studio',
      '13-scenario payment verification suite',
    ],
    learnings:
      'Learned why payment verification and idempotency matter on the backend—not just UI success indicators.',
    finalOutcome:
      'Shipped full-stack restaurant web prototype with resilient checkout logic on GitHub.',
    tags: ['Node.js', 'JavaScript', 'Razorpay', 'Backend Logic', 'Full-Stack Web'],
  },
  {
    id: 'github-shopledger',
    title: 'ShopLedger — Retail POS & Inventory System',
    category: 'Full-Stack Web',
    nature: 'Self-Initiated Board',
    sectionGroup: 'development',
    statusBadge: 'GitHub Project',
    proofStatus: 'GitHub Project · Full-Stack Web Build',
    aspectClass: 'aspect-[16/9]',
    imageUrl:
      "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20640%20360%22%3E%3Crect%20width%3D%22640%22%20height%3D%22360%22%20fill%3D%22%23fff19e%22%2F%3E%3Cellipse%20cx%3D%22325%22%20cy%3D%22180%22%20rx%3D%22244%22%20ry%3D%22118%22%20fill%3D%22%23fffaf0%22%20transform%3D%22rotate(-12%20325%20180)%22%2F%3E%3Ctext%20x%3D%22320%22%20y%3D%22225%22%20text-anchor%3D%22middle%22%20fill%3D%22%2329212b%22%20font-family%3D%22Georgia%2Cserif%22%20font-style%3D%22italic%22%20font-size%3D%22145%22%3ESL%3C%2Ftext%3E%3C%2Fsvg%3E",
    imageAlt: 'ShopLedger project cover',
    githubUrl: 'https://github.com/KrishnaLadva/ShopLedger',
    shortDescription:
      'A retail and wholesale point-of-sale web application with stock tracking, GST-aware checkout, customer credit ledgers, and printable invoices.',
    brief:
      'Bring retail checkout, customer credit settlements, and inventory tracking together into a practical Node.js & Express shop tool.',
    overview:
      'ShopLedger models real small-business billing needs: stock adjustments, GST-aware checkout totals, customer credit balances, and invoice printing.',
    problemAndObjective:
      'Shop staff juggle paper credit books and stock counts separately. The objective was to unify checkout and inventory records in one web app.',
    creativeConcept: 'Focused ledger workflows designed for quick shop counter usability.',
    process: [
      'Structured backend Express routes for stock updates, billing calculations, and settlements.',
      'Added GST-aware totals and printable invoice views.',
    ],
    toolsUsed: ['Node.js', 'Express', 'JavaScript'],
    contribution: [
      'Built stock management, GST-aware checkout calculation, and credit settlement flows.',
    ],
    deliverables: [
      'Stock management system',
      'GST-aware checkout & printable invoices',
      'Customer credit ledger',
    ],
    learnings:
      'Practiced transactional business logic and accurate financial rounding in JavaScript.',
    finalOutcome: 'Published open-source ShopLedger point-of-sale application on GitHub.',
    tags: ['Node.js', 'Express', 'POS', 'Full-Stack Web'],
  },
  {
    id: 'github-content-celender',
    title: 'OrbitFlow — Content Calendar App',
    category: 'Full-Stack Web',
    nature: 'Self-Initiated Board',
    sectionGroup: 'development',
    statusBadge: 'GitHub Project',
    proofStatus: 'GitHub Project · Full-Stack Web Build',
    aspectClass: 'aspect-[16/9]',
    imageUrl:
      "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20640%20360%22%3E%3Crect%20width%3D%22640%22%20height%3D%22360%22%20fill%3D%22%23f6b7cb%22%2F%3E%3Cellipse%20cx%3D%22325%22%20cy%3D%22180%22%20rx%3D%22244%22%20ry%3D%22118%22%20fill%3D%22%23fffaf0%22%20transform%3D%22rotate(-12%20325%20180)%22%2F%3E%3Ctext%20x%3D%22320%22%20y%3D%22225%22%20text-anchor%3D%22middle%22%20fill%3D%22%2329212b%22%20font-family%3D%22Georgia%2Cserif%22%20font-style%3D%22italic%22%20font-size%3D%22145%22%3EOF%3C%2Ftext%3E%3C%2Fsvg%3E",
    imageAlt: 'OrbitFlow project cover',
    githubUrl: 'https://github.com/KrishnaLadva/Content-celender',
    shortDescription:
      'A web dashboard application built with React, Vite, Tailwind CSS, and Express featuring persistent theme preferences.',
    brief:
      'Establish a clean React + Vite + Express dashboard foundation for organizing structured planning schedules.',
    overview:
      'OrbitFlow connects a responsive React/Tailwind frontend with an Express backend and persistent UI preferences.',
    problemAndObjective:
      'Practice clean frontend-to-backend separation using modern Vite tooling and Express.',
    creativeConcept: 'Lightweight, crisp scheduling dashboard UI with theme persistence.',
    process: [
      'Configured React + Vite frontend with Tailwind CSS utility styling.',
      'Added Express server layer and persistent client state preferences.',
    ],
    toolsUsed: ['React.js', 'Vite', 'Express', 'Tailwind CSS'],
    contribution: [
      'Built responsive React dashboard shell and Express server integration.',
    ],
    deliverables: ['Dashboard UI', 'Persistent theme preferences'],
    learnings: 'Strengthened React + Vite project scaffolding and Tailwind layout workflows.',
    finalOutcome: 'Published OrbitFlow web dashboard foundation on GitHub.',
    tags: ['React.js', 'Vite', 'Express', 'Tailwind CSS'],
  },
  // Secondary Section: Creative & Marketing Experience Archive
  {
    id: 'handloom-instagram-carousels',
    title: 'Monthly Reflection — Pixel Avatar Instagram Visual',
    category: 'Instagram Creatives',
    nature: 'Concept Study',
    sectionGroup: 'creative-marketing',
    statusBadge: 'Creative Archive',
    proofStatus: 'Previous Creative Concept · Visual Storytelling',
    aspectClass: 'aspect-[3/4]',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-11-18_at_3.17.10_PM_deb2f9ba.jpeg',
    imageAlt:
      'Pixel-art portrait of Krishna in a floral meadow with Instagram engagement icons and monthly check-in prompt',
    shortDescription:
      'Playful pixel-art character graphic designed for community check-in posts with handwritten typography and interactive comment prompts.',
    brief:
      'Create a relatable, human-centered visual concept inviting organic community conversation.',
    overview:
      'A creative visual graphic pairing custom pixel-art illustration with outdoor photography and conversational community prompts.',
    problemAndObjective:
      'Feed visuals often feel static. The goal was to design an approachable graphic that encourages thoughtful discussion.',
    creativeConcept:
      'Combining 8-bit pixel character personality with warm photography and legible handwritten typography.',
    process: [
      'Selected natural backdrop contrast suited for top-aligned display text.',
      'Paired pixel-art character framing with a direct community check-in prompt in Canva.',
    ],
    toolsUsed: ['Canva', 'Canva AI', 'Copywriting'],
    contribution: [
      'Combined custom pixel-art portrait overlay with outdoor photography.',
      'Crafted conversational prompt framing and clean visual hierarchy.',
    ],
    deliverables: ['4:5 visual feed graphic', 'Conversational headline & caption pairing'],
    learnings:
      'Practiced visual hierarchy and top-third typography legibility over real imagery.',
    finalOutcome: 'Archived creative study demonstrating visual communication and UX empathy.',
    tags: ['Creative Archive', 'Canva', 'Visual Storytelling', 'Copywriting'],
  },
  {
    id: 'elements-campaign-board',
    title: 'Relatable Reels & Chai Visual Storytelling',
    category: 'Social Media Campaigns',
    nature: 'Concept Study',
    sectionGroup: 'creative-marketing',
    statusBadge: 'Creative Archive',
    proofStatus: 'Previous Creative Concept · Campaign Moodboard',
    aspectClass: 'aspect-[4/3]',
    imageUrl: '/assets/aistudio/Adulting_Is_Weird_Comic_-_Gauri_Mokate_9b0a6568.jpg',
    imageAlt:
      'Illustrated desk scene with laptop, coffee mug, and comic speech bubble reading Just One Reel',
    shortDescription:
      'Mixed-media campaign concept using relatable doodle-over-photo storytelling and conversational speech bubbles.',
    brief:
      'Explore how mixed-media illustration over workspace photography creates engaging visual hooks.',
    overview:
      'A creative social storytelling study pairing warm desk photography with white line-art comic elements.',
    problemAndObjective:
      'Explore visual formats that feel authentic rather than overly corporate.',
    creativeConcept:
      'Cozy photography layered with crisp vector line art and witty micro-copy.',
    process: [
      'Studied mixed-media illustration trends and pacing for short-form covers.',
      'Assembled reusable moodboard layouts in Canva.',
    ],
    toolsUsed: ['Canva', 'Social Media Marketing', 'Copywriting'],
    contribution: [
      'Curated mixed-media references and drafted short visual speech-bubble hooks.',
    ],
    deliverables: ['Mixed-media visual moodboard', 'Short-form cover concepts'],
    learnings: 'Learned how visual focal points guide reader attention within the first glance.',
    finalOutcome: 'Built a cohesive mixed-media storytelling moodboard.',
    tags: ['Creative Archive', 'Storytelling', 'Canva', 'Social Media'],
  },
  {
    id: 'seo-keyword-architecture',
    title: 'Ethnic Apparel SEO & Topic Cluster Blueprint',
    category: 'SEO Projects',
    nature: 'Self-Initiated Board',
    sectionGroup: 'creative-marketing',
    statusBadge: 'Creative Archive',
    proofStatus: 'Previous Study · Information Architecture',
    aspectClass: 'aspect-[4/3]',
    imageUrl: '/src/assets/images/pin_seo_audit_1794993292214.jpg',
    imageAlt: 'Printed SEO keyword architecture chart and topic cluster index cards on linen desk',
    shortDescription:
      'Keyword research and on-page SEO hierarchy blueprint structuring pillar pages, search intent, and semantic HTML5 heading outlines.',
    brief:
      'Design a structured search-intent and internal-linking blueprint supporting the NextAura web project.',
    overview:
      'Maps user search behavior into clear category hubs, topic clusters, and clean semantic HTML heading hierarchies.',
    problemAndObjective:
      'Organize web pages logically so both human shoppers and search crawlers understand site structure.',
    creativeConcept:
      'Treating site information architecture like a structured index synced with semantic HTML5 headings.',
    process: [
      'Grouped product and informational queries by user intent.',
      'Outlined clean H1–H3 HTML5 heading plans and meta descriptions.',
    ],
    toolsUsed: ['SEO', 'HTML5 – CSS', 'Copywriting'],
    contribution: [
      'Structured topic cluster hierarchies and on-page HTML heading checklists.',
    ],
    deliverables: ['Keyword cluster map', 'On-page semantic HTML & meta checklist'],
    learnings:
      'Directly strengthened how I structure semantic HTML landmarks, titles, and metadata in software builds.',
    finalOutcome:
      'Created an information architecture reference bridging SEO thinking and semantic frontend engineering.',
    tags: ['Creative Archive', 'SEO', 'Information Architecture', 'HTML5'],
  },
  {
    id: 'ai-prompt-visual-lab',
    title: 'Great Lighting = Great Ideas — AI & Workspace Study',
    category: 'AI Experiments',
    nature: 'Self-Initiated Board',
    sectionGroup: 'creative-marketing',
    statusBadge: 'Creative Archive',
    proofStatus: 'Self-Initiated Workflow · Prompt Library',
    aspectClass: 'aspect-[3/4]',
    imageUrl: '/assets/aistudio/download__8__0fef640c.jpg',
    imageAlt:
      'Sunlit window workspace photo overlaid with a minimalist white line-art illustration working on a laptop',
    shortDescription:
      'Mixed-media creative experiments combining structured prompt frameworks, Canva AI ideation, and crisp workspace illustration.',
    brief:
      'Build constraint-driven prompting templates that keep AI-generated drafts grounded, clear, and authentic.',
    overview:
      'Documents repeatable prompt frameworks and visual prototyping experiments combining photography and line-art doodles.',
    problemAndObjective:
      'Move beyond generic AI drafts by adding strict formatting constraints, negative rules, and human editing passes.',
    creativeConcept:
      'Minimalist white outline illustrations layered over sunlit workspaces symbolizing clarity in AI workflows.',
    process: [
      'Tested constraint-first prompt templates with strict tone and accuracy boundaries.',
      'Built human review checklists that informed later Gemini API system prompts.',
    ],
    toolsUsed: ['Prompt Engineering', 'Generative AI', 'Canva AI'],
    contribution: [
      'Designed reusable prompt templates and human verification checklists.',
    ],
    deliverables: ['Reusable prompt frameworks', 'Human-review accuracy checklist'],
    learnings:
      'Prompting discipline learned here directly shaped my Gemini API structured JSON engineering work.',
    finalOutcome:
      'Assembled practical prompt engineering patterns bridging creative ideation and code.',
    tags: ['Prompt Engineering', 'Generative AI', 'Canva AI'],
  },
  {
    id: 'brand-voice-content-calendar',
    title: 'Notebook & Laptop Content Planning System',
    category: 'Content Strategy',
    nature: 'Concept Study',
    sectionGroup: 'creative-marketing',
    statusBadge: 'Creative Archive',
    proofStatus: 'Previous Creative Framework · Content Planning',
    aspectClass: 'aspect-[3/4]',
    imageUrl: '/assets/aistudio/download__13__388bdbd8.jpg',
    imageAlt: 'Cutout collage of handwritten bullet journal notebook, laptop mockup, and star cutouts',
    shortDescription:
      'Scrapbook-style content calendar and brand voice system bridging structured weekly planning with clear product communication.',
    brief:
      'Design a lightweight weekly planning structure and consistent tone reference.',
    overview:
      'Combines structured 4-pillar planning with warm editorial visual aesthetics.',
    problemAndObjective:
      'Create a repeatable weekly planning cadence without complicated tooling.',
    creativeConcept:
      'Paper-cutout collage pairing handwritten planning cards with clean digital templates.',
    process: [
      'Defined four structured weekly themes and tone guidelines.',
      'Connected weekly topics across social and email touchpoints.',
    ],
    toolsUsed: ['Content Creation', 'Canva', 'Copywriting'],
    contribution: [
      'Structured 4-week planning matrix and concise voice rules.',
    ],
    deliverables: ['4-week pillar matrix', 'Tone & communication card'],
    learnings:
      'Sharpened modular planning habits that now translate cleanly into sprint planning for software builds.',
    finalOutcome: 'Archived editorial planning reference.',
    tags: ['Creative Archive', 'Content Strategy', 'Planning'],
  },
  {
    id: 'audience-persona-journey-study',
    title: 'The Chai Story — Audience Insights & Cultural Hooks',
    category: 'Marketing Research',
    nature: 'Concept Study',
    sectionGroup: 'creative-marketing',
    statusBadge: 'Creative Archive',
    proofStatus: 'Previous Research Concept · User Behavior',
    aspectClass: 'aspect-[3/4]',
    imageUrl: '/assets/aistudio/I_think_so___502dd031.jpg',
    imageAlt: 'Sunlit wooden table with two chai glasses and comic speech bubbles reading The Chai Story',
    shortDescription:
      'User behavior and cultural insight study exploring how everyday habits shape relatable digital product experiences.',
    brief:
      'Investigate how everyday cultural context and multilingual clarity influence user trust online.',
    overview:
      'Connects user empathy across English, Hindi, and Gujarati audiences with clear digital discovery journeys.',
    problemAndObjective:
      'Understand user questions and friction points before visitors commit or check out.',
    creativeConcept:
      'Warm everyday chai photography paired with concise user-journey insights.',
    process: [
      'Mapped typical first-time user trust questions along digital journeys.',
      'Drafted relatable visual dialogue frames.',
    ],
    toolsUsed: ['User Behavior Insights', 'Copywriting', 'Visual Storytelling'],
    contribution: [
      'Mapped user questions across discovery, comparison, and checkout.',
    ],
    deliverables: ['User question & trust map', 'Visual storytelling prototypes'],
    learnings:
      'Practiced thinking from the end-user perspective—essential when building approachable software apps.',
    finalOutcome: 'Archived user-behavior insight study.',
    tags: ['Creative Archive', 'User Behavior', 'Research'],
  },
];

export const AI_LAB_WORKFLOWS: AILabWorkflow[] = [
  {
    id: 'ai-gemini-apps',
    number: '01',
    title: 'Gemini API & Structured JSON',
    tools: 'Gemini API · TypeScript · Express',
    description:
      'Building server-side generative AI routes that enforce strict JSON response schemas, retry handling, and grounded system instructions.',
    samplePrompt:
      '"Rank matching projects by ID using only factual project metadata and return structured JSON discovery notes."',
    outputFocus: 'Deterministic schemas & safe AI responses',
  },
  {
    id: 'ai-prompt-arch',
    number: '02',
    title: 'Prompt Engineering & Grounding',
    tools: 'Prompt Engineering · Generative AI',
    description:
      'Writing constraint-first system prompts that anchor AI outputs in real profile data without inventing metrics, roles, or history.',
    samplePrompt:
      '"Answer strictly from the supplied resume context; if something is not listed, say so honestly."',
    outputFocus: 'Factual, grounded assistant behavior',
  },
  {
    id: 'ai-assisted-dev',
    number: '03',
    title: 'AI-Assisted Software Engineering',
    tools: 'TypeScript · React · Unit Testing',
    description:
      'Using AI coding workflows for rapid UI prototyping, refactoring TypeScript types, and drafting deterministic Node unit tests.',
    samplePrompt:
      '"Write edge-case tests for queue state transitions and URL sanitization logic."',
    outputFocus: 'Faster iteration with verified tests',
  },
  {
    id: 'ai-python-ml',
    number: '04',
    title: 'Python & ML Study Workflows',
    tools: 'Python · ML Fundamentals (Learning)',
    description:
      'Practicing Python scripts, data manipulation concepts, and foundational machine learning ideas through structured exercises.',
    samplePrompt:
      '"Walk through feature preparation and evaluation accuracy trade-offs on a simple classification dataset."',
    outputFocus: 'Hands-on Python & ML intuition',
  },
  {
    id: 'ai-cloud-rules',
    number: '05',
    title: 'Cloud & Security Architecture',
    tools: 'Firebase · Cloud Firestore · GCP (Learning)',
    description:
      'Modeling Firestore collections, verifying owner-only access rules, and testing multi-role permissions across authenticated states.',
    samplePrompt:
      '"Audit these Firestore rules to ensure public reads require explicit isPublic == true on both parent and child records."',
    outputFocus: 'Secure cloud data isolation',
  },
  {
    id: 'ai-visual-ux',
    number: '06',
    title: 'Creative Prototyping & UX Clarity',
    tools: 'Canva AI · HTML & CSS · User Empathy',
    description:
      'Combining visual storytelling instincts from my marketing background with responsive CSS layouts and accessible UI micro-copy.',
    samplePrompt:
      '"Simplify this dashboard onboarding copy so first-time users immediately understand what to do next."',
    outputFocus: 'Human-centered interface polish',
  },
];
