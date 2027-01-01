export const KL_TOOL_CATEGORIES = [
  'Productivity',
  'Development',
  'Career',
  'Business Automation',
  'Data Analysis',
  'AI Agents',
] as const;

export type KLToolCategory = (typeof KL_TOOL_CATEGORIES)[number];

export const KL_TOOL_IDS = [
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
] as const;

export type KLToolId = (typeof KL_TOOL_IDS)[number];

export type KLToolIconKey =
  | 'mail'
  | 'file-user'
  | 'message-square-quote'
  | 'file-text'
  | 'workflow'
  | 'users'
  | 'search-code'
  | 'code-xml'
  | 'list-checks'
  | 'wand-sparkles'
  | 'table-properties'
  | 'tag';

export interface KLToolField {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'select';
  required?: boolean;
  placeholder?: string;
  options?: string[];
  rows?: number;
  maxLength?: number;
}

export interface KLToolUploadConfig {
  label: string;
  accept: string;
  targetFieldKey: string;
  maxBytes: number;
  helperText: string;
}

export interface KLToolExample {
  label: string;
  values: Record<string, string>;
}

export interface KLToolDefinition {
  id: KLToolId;
  name: string;
  shortName: string;
  category: KLToolCategory;
  description: string;
  endpoint: string;
  icon: KLToolIconKey;
  accentColor: string;
  fields: KLToolField[];
  upload?: KLToolUploadConfig;
  examples: KLToolExample[];
  outputKind: string;
  tags: string[];
}

export const KL_AUTOMATE_TOOLS: readonly KLToolDefinition[] = [
  {
    id: 'email-assistant',
    name: 'AI Email Assistant',
    shortName: 'Email Assistant',
    category: 'Business Automation',
    description: 'Draft clear, polite, review-ready email replies or outbound messages. Never sends automatically.',
    endpoint: '/api/kl-automate/tools/email-assistant',
    icon: 'mail',
    accentColor: '#fff19e',
    outputKind: 'email_draft',
    tags: ['email', 'reply', 'outreach', 'draft'],
    fields: [
      { key: 'mode', label: 'Mode', type: 'select', options: ['Reply to incoming email', 'Compose new email'], required: true },
      { key: 'tone', label: 'Tone', type: 'select', options: ['professional', 'friendly', 'concise', 'persuasive'], required: true },
      { key: 'recipient', label: 'Recipient name / context', type: 'text', placeholder: 'e.g. Hiring Manager at CloudOps', maxLength: 200 },
      { key: 'sourceEmail', label: 'Incoming email or purpose', type: 'textarea', required: true, rows: 5, placeholder: 'Paste the email to reply to, or describe the email you want to write...', maxLength: 5000 },
      { key: 'keyPoints', label: 'Key points to cover', type: 'text', placeholder: 'e.g. Confirm interest, share availability next Tuesday', maxLength: 600 },
    ],
    examples: [
      {
        label: 'Internship reply',
        values: {
          mode: 'Reply to incoming email',
          tone: 'professional',
          recipient: 'Priya Sharma (Tech Recruiter)',
          sourceEmail: 'Hi Krishna, we reviewed your AI Automation portfolio and would love to schedule a 20-minute intro call for our AI Automation Intern role. Are you available next week?',
          keyPoints: 'Excited to connect, free Tuesday or Thursday afternoon IST, attach updated resume',
        },
      },
    ],
  },
  {
    id: 'resume-analyzer',
    name: 'AI Resume Analyzer',
    shortName: 'Resume Analyzer',
    category: 'Career',
    description: 'Evaluate resume alignment against a target role with strengths, keyword gaps, and actionable bullet upgrades.',
    endpoint: '/api/kl-automate/tools/resume-analyzer',
    icon: 'file-user',
    accentColor: '#f6b7cb',
    outputKind: 'resume_analysis',
    tags: ['resume', 'ats', 'career', 'cv'],
    upload: {
      label: 'Upload resume (.txt / .md)',
      accept: '.txt,.md,text/plain,text/markdown',
      targetFieldKey: 'resumeText',
      maxBytes: 150_000,
      helperText: 'Plain text or Markdown up to 150 KB. Never stored unless you check history consent.',
    },
    fields: [
      { key: 'targetRole', label: 'Target role', type: 'text', required: true, placeholder: 'e.g. Junior AI Automation Engineer', maxLength: 160 },
      { key: 'resumeText', label: 'Resume content', type: 'textarea', required: true, rows: 7, placeholder: 'Paste your resume text or upload a .txt/.md file...', maxLength: 12000 },
      { key: 'jobDescription', label: 'Job description (optional)', type: 'textarea', rows: 4, placeholder: 'Paste the job posting to check keyword alignment...', maxLength: 6000 },
    ],
    examples: [
      {
        label: 'AI Automation Intern',
        values: {
          targetRole: 'AI Automation Intern',
          resumeText: 'BCA Graduate (2026). Built Portfolio-AI with React, TypeScript, Express, Firebase Firestore, and Gemini API. Created automation lab with email reply generator, enquiry classifier, and task planner. Familiar with Python, SQL, REST APIs, and Google Cloud basics.',
          jobDescription: 'Seeking an intern with hands-on experience in Python automation, REST APIs, LLM prompt workflows, n8n/Make/Zapier, and structured JSON output handling.',
        },
      },
    ],
  },
  {
    id: 'interview-coach',
    name: 'AI Interview Coach',
    shortName: 'Interview Coach',
    category: 'Career',
    description: 'Generate role-specific interview questions, strong answer frameworks, or constructive feedback on your draft answer.',
    endpoint: '/api/kl-automate/tools/interview-coach',
    icon: 'message-square-quote',
    accentColor: '#ffd3b0',
    outputKind: 'interview_prep',
    tags: ['interview', 'practice', 'star', 'career'],
    fields: [
      { key: 'role', label: 'Target role', type: 'text', required: true, placeholder: 'e.g. Aspiring AI Software Engineer', maxLength: 160 },
      { key: 'level', label: 'Experience level', type: 'select', options: ['Student / Graduate', 'Entry-Level', 'Mid-Level'], required: true },
      { key: 'focus', label: 'Focus area', type: 'select', options: ['Mixed', 'Technical & APIs', 'AI Automation', 'Behavioral / STAR'], required: true },
      { key: 'yourAnswer', label: 'Optional draft answer to critique', type: 'textarea', rows: 4, placeholder: 'Leave blank to generate practice questions, or paste your answer for structured feedback...', maxLength: 4000 },
    ],
    examples: [
      {
        label: 'Automation & APIs prep',
        values: {
          role: 'AI Automation Specialist',
          level: 'Entry-Level',
          focus: 'AI Automation',
          yourAnswer: '',
        },
      },
    ],
  },
  {
    id: 'document-summarizer',
    name: 'AI Document Summarizer',
    shortName: 'Doc Summarizer',
    category: 'Productivity',
    description: 'Distill long documents, notes, or specs into an executive summary, key takeaways, risks, and action items.',
    endpoint: '/api/kl-automate/tools/document-summarizer',
    icon: 'file-text',
    accentColor: '#bbdafa',
    outputKind: 'doc_summary',
    tags: ['summarize', 'notes', 'pdf-text', 'tldr'],
    upload: {
      label: 'Upload text file (.txt / .md / .json)',
      accept: '.txt,.md,.json,text/plain,text/markdown,application/json',
      targetFieldKey: 'documentText',
      maxBytes: 180_000,
      helperText: 'Processed safely server-side up to 180 KB.',
    },
    fields: [
      { key: 'depth', label: 'Summary depth', type: 'select', options: ['short', 'medium', 'detailed'], required: true },
      { key: 'documentText', label: 'Document text', type: 'textarea', required: true, rows: 7, placeholder: 'Paste an article, specification, or notes (min 40 characters)...', maxLength: 12000 },
    ],
    examples: [
      {
        label: 'Project spec summary',
        values: {
          depth: 'medium',
          documentText: 'KL Automate will unify twelve AI workflows inside the existing portfolio Express server. Phase 1 focuses on server-side Gemini tool APIs with strict input validation, AbortController cancellation, per-user rate limiting, and explicit consent before saving prompt payloads to Firestore. Phase 2 introduces a visual DAG workflow builder supporting Manual Trigger, Text Input, AI Processing, Condition, Firebase, Email, and Output nodes with confirmation gates before external actions.',
        },
      },
    ],
  },
  {
    id: 'workflow-builder-ai',
    name: 'AI Workflow Builder',
    shortName: 'Workflow Architect',
    category: 'AI Agents',
    description: 'Describe an automation goal and generate a structured node-by-node workflow graph you can load straight into the canvas.',
    endpoint: '/api/kl-automate/tools/workflow-builder-ai',
    icon: 'workflow',
    accentColor: '#dfd1fa',
    outputKind: 'workflow_blueprint',
    tags: ['workflow', 'automation', 'nodes', 'agent'],
    fields: [
      { key: 'goal', label: 'Automation goal', type: 'textarea', required: true, rows: 4, placeholder: 'Describe the workflow trigger, AI step, condition, and action...', maxLength: 2000 },
      { key: 'includeExternal', label: 'Include email/database step?', type: 'select', options: ['Yes — include Email/Firebase', 'No — AI & Output only'], required: true },
    ],
    examples: [
      {
        label: 'Lead triage pipeline',
        values: {
          goal: 'When an enquiry arrives, classify whether it is a job or internship opportunity with AI. If it contains "internship", draft a polite acknowledgement email for manual approval and log metadata to Firebase.',
          includeExternal: 'Yes — include Email/Firebase',
        },
      },
    ],
  },
  {
    id: 'meeting-assistant',
    name: 'AI Meeting Assistant',
    shortName: 'Meeting Assistant',
    category: 'Productivity',
    description: 'Convert messy meeting notes or transcripts into decisions, owners, follow-up deadlines, and a recap email draft.',
    endpoint: '/api/kl-automate/tools/meeting-assistant',
    icon: 'users',
    accentColor: '#c9ecd8',
    outputKind: 'meeting_notes',
    tags: ['meeting', 'minutes', 'actions', 'notes'],
    upload: {
      label: 'Upload transcript (.txt / .md)',
      accept: '.txt,.md,text/plain,text/markdown',
      targetFieldKey: 'transcript',
      maxBytes: 180_000,
      helperText: 'Plain text meeting notes or transcript up to 180 KB.',
    },
    fields: [
      { key: 'meetingTitle', label: 'Meeting title (optional)', type: 'text', placeholder: 'e.g. Weekly Sprint Sync', maxLength: 160 },
      { key: 'transcript', label: 'Meeting notes / transcript', type: 'textarea', required: true, rows: 7, placeholder: 'Paste raw meeting notes or transcript...', maxLength: 12000 },
    ],
    examples: [
      {
        label: 'Sprint planning notes',
        values: {
          meetingTitle: 'Portfolio Automation Sprint Sync',
          transcript: 'Krishna: Phase 1 endpoints will go live first with strict validation and cancellation. Maya: Please finish the CSV profiler tests by Thursday. We agreed not to auto-send emails without owner confirmation. Next check-in is Friday at 4 PM IST.',
        },
      },
    ],
  },
  {
    id: 'research-assistant',
    name: 'AI Research Assistant',
    shortName: 'Research Assistant',
    category: 'AI Agents',
    description: 'Synthesize a technical or product question into structured findings, trade-offs, open questions, and next reading steps.',
    endpoint: '/api/kl-automate/tools/research-assistant',
    icon: 'search-code',
    accentColor: '#bbdafa',
    outputKind: 'research_brief',
    tags: ['research', 'analysis', 'tradeoffs', 'compare'],
    fields: [
      { key: 'question', label: 'Research topic or question', type: 'textarea', required: true, rows: 4, placeholder: 'e.g. Compare n8n, Make, and custom Node.js APIs for portfolio AI workflows', maxLength: 2000 },
      { key: 'context', label: 'Context / constraints (optional)', type: 'text', placeholder: 'e.g. Free tier, single developer, TypeScript stack', maxLength: 500 },
      { key: 'angle', label: 'Output angle', type: 'select', options: ['Structured Brief', 'Comparison Matrix', 'Beginner Deep-Dive'], required: true },
    ],
    examples: [
      {
        label: 'n8n vs custom Node.js',
        values: {
          question: 'When should a developer choose n8n vs custom Express + Gemini API routes for workflow automation?',
          context: 'Solo developer deploying on Render free tier with Firebase Firestore',
          angle: 'Comparison Matrix',
        },
      },
    ],
  },
  {
    id: 'code-explainer',
    name: 'AI Code Explainer',
    shortName: 'Code Explainer',
    category: 'Development',
    description: 'Break down unfamiliar code line-by-line with complexity notes, edge-case warnings, and clean refactoring ideas.',
    endpoint: '/api/kl-automate/tools/code-explainer',
    icon: 'code-xml',
    accentColor: '#c9ecd8',
    outputKind: 'code_explanation',
    tags: ['code', 'debug', 'refactor', 'explain'],
    upload: {
      label: 'Upload code file (.ts/.js/.py/.sql/.json/.txt)',
      accept: '.ts,.tsx,.js,.jsx,.py,.sql,.json,.txt,.md',
      targetFieldKey: 'code',
      maxBytes: 120_000,
      helperText: 'Read as plain text locally before sending to Gemini server-side.',
    },
    fields: [
      { key: 'language', label: 'Language', type: 'select', options: ['Auto-detect', 'TypeScript', 'JavaScript', 'Python', 'SQL', 'HTML/CSS'], required: true },
      { key: 'level', label: 'Explanation depth', type: 'select', options: ['Beginner-friendly', 'Intermediate', 'Code review / Senior'], required: true },
      { key: 'code', label: 'Code snippet', type: 'textarea', required: true, rows: 7, placeholder: 'Paste code here or upload a source file...', maxLength: 10000 },
    ],
    examples: [
      {
        label: 'Async retry helper',
        values: {
          language: 'TypeScript',
          level: 'Beginner-friendly',
          code: 'async function withRetry<T>(fn: () => Promise<T>, tries = 2): Promise<T> {\n  let lastErr: unknown;\n  for (let i = 0; i <= tries; i++) {\n    try { return await fn(); } catch (err) { lastErr = err; }\n  }\n  throw lastErr;\n}',
        },
      },
    ],
  },
  {
    id: 'task-planner',
    name: 'AI Task Planner',
    shortName: 'Task Planner',
    category: 'Productivity',
    description: 'Turn an ambitious goal into sequenced milestones, priorities, effort estimates, and practical risk tips.',
    endpoint: '/api/kl-automate/tools/task-planner',
    icon: 'list-checks',
    accentColor: '#fff19e',
    outputKind: 'task_plan',
    tags: ['planning', 'roadmap', 'tasks', 'schedule'],
    fields: [
      { key: 'goal', label: 'Goal or project', type: 'textarea', required: true, rows: 4, placeholder: 'e.g. Build a Python script that classifies GitHub issues and sends a weekly digest', maxLength: 2000 },
      { key: 'timeframe', label: 'Timeframe', type: 'text', placeholder: 'e.g. 2 weeks', maxLength: 120 },
      { key: 'constraints', label: 'Constraints / resources', type: 'text', placeholder: 'e.g. 2 hours/day, free-tier APIs only', maxLength: 600 },
    ],
    examples: [
      {
        label: '7-day automation sprint',
        values: {
          goal: 'Learn n8n fundamentals and ship one working webhook-to-Gemini-to-Email portfolio workflow.',
          timeframe: '7 days',
          constraints: '90 minutes per evening, free self-hosted/local testing',
        },
      },
    ],
  },
  {
    id: 'prompt-optimizer',
    name: 'AI Prompt Optimizer',
    shortName: 'Prompt Optimizer',
    category: 'AI Agents',
    description: 'Upgrade a rough prompt into a crisp, structured instruction with role framing, constraints, and evaluation checks.',
    endpoint: '/api/kl-automate/tools/prompt-optimizer',
    icon: 'wand-sparkles',
    accentColor: '#dfd1fa',
    outputKind: 'prompt_optimization',
    tags: ['prompt', 'engineering', 'llm', 'optimize'],
    fields: [
      { key: 'rawPrompt', label: 'Original prompt', type: 'textarea', required: true, rows: 5, placeholder: 'Paste the prompt you want to sharpen...', maxLength: 4000 },
      { key: 'targetOutcome', label: 'Desired output format / goal', type: 'text', placeholder: 'e.g. Strict JSON array for an automated backend pipeline', maxLength: 300 },
    ],
    examples: [
      {
        label: 'Sharpen classifier prompt',
        values: {
          rawPrompt: 'read this email and tell me if it is a job or spam or something else and summarize it',
          targetOutcome: 'Reliable structured JSON output with category enum, priority, and 1-sentence summary',
        },
      },
    ],
  },
  {
    id: 'csv-data-analyzer',
    name: 'AI CSV Data Analyzer',
    shortName: 'CSV Analyzer',
    category: 'Data Analysis',
    description: 'Safely parse CSV data into deterministic server-side column stats (min/max/avg, nulls, uniques) paired with real Gemini insights.',
    endpoint: '/api/kl-automate/tools/csv-data-analyzer',
    icon: 'table-properties',
    accentColor: '#ffd3b0',
    outputKind: 'csv_analysis',
    tags: ['csv', 'data', 'stats', 'analytics'],
    upload: {
      label: 'Upload CSV file (.csv)',
      accept: '.csv,text/csv',
      targetFieldKey: 'csvText',
      maxBytes: 200_000,
      helperText: 'Max 200 KB, 1,000 rows, 40 columns. Parsed deterministically without eval.',
    },
    fields: [
      { key: 'question', label: 'Analysis question (optional)', type: 'text', placeholder: 'e.g. Which tool has the highest latency or failure rate?', maxLength: 400 },
      { key: 'csvText', label: 'CSV content', type: 'textarea', required: true, rows: 7, placeholder: 'Paste CSV rows (header required) or upload a .csv file...', maxLength: 150000 },
    ],
    examples: [
      {
        label: 'Sample enquiry log',
        values: {
          question: 'Summarize trends by category and highlight any bottlenecks in response hours.',
          csvText: 'id,category,status,response_hours\n1,internship,replied,6\n2,job,new,28\n3,freelance,replied,12\n4,internship,replied,4\n5,collaboration,read,18\n6,job,replied,14',
        },
      },
    ],
  },
  {
    id: 'enquiry-classifier',
    name: 'AI Enquiry Classifier',
    shortName: 'Enquiry Classifier',
    category: 'Business Automation',
    description: 'Classify incoming portfolio or business enquiries into structured categories with priority, confidence, and next action.',
    endpoint: '/api/kl-automate/tools/enquiry-classifier',
    icon: 'tag',
    accentColor: '#f6b7cb',
    outputKind: 'enquiry_classification',
    tags: ['classify', 'triage', 'leads', 'routing'],
    fields: [
      { key: 'senderName', label: 'Sender name (optional)', type: 'text', placeholder: 'e.g. Rohan Mehta', maxLength: 160 },
      { key: 'subject', label: 'Subject (optional)', type: 'text', placeholder: 'e.g. Collaboration on AI Workflow Tool', maxLength: 200 },
      { key: 'enquiryText', label: 'Enquiry message', type: 'textarea', required: true, rows: 5, placeholder: 'Paste the message to classify and prioritize...', maxLength: 4000 },
    ],
    examples: [
      {
        label: 'Freelance workflow inquiry',
        values: {
          senderName: 'Ananya Patel',
          subject: 'Automating client onboarding emails',
          enquiryText: 'Hi Krishna, we run a small studio and want to automate our onboarding form triage with Gemini and email notifications. Are you available for a short freelance project next month?',
        },
      },
    ],
  },
] as const;

export function getKLToolById(id: string): KLToolDefinition | undefined {
  return KL_AUTOMATE_TOOLS.find((tool) => tool.id === id);
}
