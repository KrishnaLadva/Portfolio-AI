# KL Studio · Krishna Ladva

[Visit the portfolio](https://kl-studio.onrender.com/) · [LinkedIn](https://www.linkedin.com/in/krishnaladva09/) · [GitHub](https://github.com/KrishnaLadva) · [Instagram](https://www.instagram.com/ladva_2509/)

I’m Krishna, a BCA graduate focused on AI and software development. KL Studio is where I share my projects, explain technical decisions, and document what I’m learning.

## Explore the work

- **ClinicQueue** — I’m building a way for patients to check their place in a clinic queue.
- **LifeGrid** — I’m developing a calendar that brings birthdays, tasks, and project deadlines into one view.
- **[NextAura](https://github.com/KrishnaLadva/NextAura-Fashion)** — A MERN e-commerce project covering product discovery, checkout, and store administration.

The portfolio itself runs on React, TypeScript, and Tailwind CSS. An Express server connects the portfolio assistant to Gemini. Firebase Authentication handles sign-in, and Cloud Firestore stores portfolio data.

Try asking **PortfolioAI** “Which projects use AI, and what does AI do in each one?”

## Run locally

With Node.js and Bun installed, clone the repository and install dependencies.

```sh
git clone https://github.com/KrishnaLadva/Portfolio-AI.git
cd Portfolio-AI
bun install
```

Copy [`.env.example`](.env.example) to `.env` in the project root.

1. Use one Firebase web app’s configuration for all `VITE_FIREBASE_*` values. For the default Firestore database, set `VITE_FIREBASE_DATABASE_ID=(default)`.
2. For sign-in, enable Google and Email/Password in Firebase Authentication and authorize `localhost`. Review [firestore.rules](firestore.rules) before deploying the rules to your project.
3. Set `GEMINI_API_KEY` for the assistant. Keep server secrets out of `VITE_*` variables and never commit `.env`.

Run `bun run dev` and open [localhost:3000](http://localhost:3000). Use `bun run lint` to check TypeScript and `bun run build` to build the frontend.

## Krishna’s Automation Lab

Open **Automation Lab** (`#/automation-lab`) in the navbar to run five live Gemini-backed workflows (`Trigger → AI Processing → Action → Result`) via the Express server:

- `POST /api/automation/email` — AI Email Reply Generator (draft only, never auto-sent)
- `POST /api/automation/classify` — Smart Enquiry Classifier
- `POST /api/automation/summarize` — AI Text Summarizer
- `POST /api/automation/content` — AI Social Content Generator
- `POST /api/automation/planner` — AI Task Planner
- `GET /api/automation/history` — Authenticated user’s own run history (requires verified Firebase ID token)
- `GET /api/automation/analytics` — Admin-only analytics aggregated from `automation_runs` and `contact_messages`
- `GET /api/health` — Runtime readiness check (boolean flags only, no secrets)

### Environment variables (server-side only, never `VITE_*`)

- `GEMINI_API_KEY` — Required for real Gemini automation executions and optional contact triage
- `GEMINI_AUTOMATION_MODEL` — Optional model alias (defaults to `gemini-4-hydrogen`)
- `AUTOMATION_RATE_LIMIT_MAX` — Optional max requests per 10-minute window (defaults to `15`)
- `AUTOMATION_TIMEOUT_MS` — Optional request timeout in ms (defaults to `25000`)
- `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `CONTACT_NOTIFICATION_TO` — Owner enquiry email notifications (also used as fallback if Firestore is unavailable)
- `GOOGLE_APPLICATION_CREDENTIALS` (optional on Render) — Enables Admin SDK Firestore writes for `automation_runs` history, guest enquiry persistence, and server-side `/api/automation/analytics`

### Firestore rules deployment

Review the added `automation_runs` match block and optional `aiConsent` / `aiCategory` / `aiSummary` fields on `contact_messages` in [`firestore.rules`](firestore.rules), then deploy them to Firebase project `portfoliokl09` (`(default)` database).

## KL Automate (AI Tools Hub)

Open **AI Tools** (`#/ai-tools`) alongside **Automation Lab** to access:

- **12 Live Gemini Tools** across 6 categories (`Productivity`, `Development`, `Career`, `Business Automation`, `Data Analysis`, `AI Agents`):
  - AI Email Assistant, AI Resume Analyzer, AI Interview Coach, AI Document Summarizer, AI Workflow Builder, AI Meeting Assistant, AI Research Assistant, AI Code Explainer, AI Task Planner, AI Prompt Optimizer, AI CSV Data Analyzer, AI Enquiry Classifier
  - Individual tool pages (`#/ai-tools/:toolId`) with example prompts, safe client-side file upload (`.txt`, `.md`, `.csv`, code), **Run**, **Stop** (`AbortController`), **Regenerate**, **Copy**, **Download** (`.md`/`.json`), and **Clear**
- **Interactive Drag-and-Drop Workflow Builder**: `Manual Trigger`, `Text Input`, `AI Processing`, `Condition`, `Firebase`, `Email`, `Output` nodes with SVG wire connections, cycle-checked DAG validation, safe condition evaluation (no `eval`), explicit confirmation before side effects, per-node timing/status traces, and cloud save/load/delete
- **Modular External Integrations**: honest readiness status (`Configured`, `Connect account`, `Setup required`) for **Resend**, **n8n**, **Gmail**, **Google Sheets**, **Google Calendar**, and **Google Drive**
- **Admin Analytics**: extended `/api/kl-automate/admin/analytics` showing real **tool popularity** and **sanitized API error reports**

### KL Automate Backend API (`/api/kl-automate`)

- `GET /api/kl-automate/tools` — tool catalog & Gemini readiness
- `POST /api/kl-automate/tools/:toolId` — run any of the 12 tools (rate limited, cancellable, consent-gated history)
- `GET /api/kl-automate/integrations` — honest connector readiness
- `POST /api/kl-automate/integrations/execute-email` — confirmation-gated Resend send (auth required)
- `POST /api/kl-automate/integrations/n8n-webhook` — confirmation-gated server-env n8n dispatch (auth required)
- `POST /api/kl-automate/workflows/validate` & `POST /api/kl-automate/workflows/execute`
- `GET|POST /api/kl-automate/workflows` & `DELETE /api/kl-automate/workflows/:id` (owner-scoped)
- `GET|PUT /api/kl-automate/preferences` (owner-only favourites & defaults)
- `GET /api/kl-automate/admin/analytics` (admin-only)

### Additional Firestore Collections & Env Vars

Deploy updated [`firestore.rules`](firestore.rules) to `portfoliokl09` (`(default)`) to enable:
- `kl_workflows/{workflowId}` (owner read/write/delete, admin read-only)
- `kl_user_preferences/{userId}` (strictly owner-only)
- `kl_error_reports/{errorId}` (server-only writes, admin-only reads)
- Widened `automation_runs.automationType` enum covering all 12 KL Automate tools + `workflow`

Optional server-side env vars (never prefix `VITE_`):
- `N8N_WEBHOOK_URL` and `N8N_WEBHOOK_SECRET` connect the contact form to [the delivery workflow](workflows/kl-smart-enquiry.json). Use the published HTTPS URL ending in `/webhook/kl-smart-enquiry` and the same private `X-Webhook-Secret` value in both services. Check Render logs for `n8n enquiry` after submitting a test contact.
- `KL_TOOLS_N8N_WEBHOOK_URL` and `KL_TOOLS_N8N_WEBHOOK_SECRET` are optional for a separate general workflow accepting `X-Webhook-Secret`. Leave these unset for contact-only setups. The general webhook and outbound email actions require an admin account and explicit confirmation.
- `GOOGLE_OAUTH_CLIENT_ID`
- `AUTOMATION_TIMEOUT_MS` (recommended `45000`)


