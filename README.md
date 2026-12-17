# KL Studio — Krishna Ladva’s AI & Software Development Portfolio

[Explore KL Studio](https://kl-studio.onrender.com/) · [LinkedIn](https://www.linkedin.com/in/krishnaladva09/) · [Instagram @ladva_2509](https://www.instagram.com/ladva_2509/) · [GitHub](https://github.com/KrishnaLadva)

I’m Krishna Ladva, a BCA graduate working toward a career in AI software engineering. I’m currently building a clinic queue manager and a calendar for everyday planning. KL Studio is where I share those projects, the decisions behind them, and what I’m learning about AI and cloud development.

My earlier work in digital marketing taught me to think about who will use a product and how to explain it clearly. You’ll find that work in the creative experience section.

## Projects

| Project | What I’m building or exploring |
| --- | --- |
| **ClinicQueue** · In development | A clinic queue manager where patients can follow their token status and staff can manage the waiting list. |
| **LifeGrid** · In development | A calendar that brings family birthdays, tasks, and project deadlines into one view. |
| **PortfolioAI** · This repository | A portfolio with Gemini-powered project discovery, a profile dashboard, and public portfolio pages. |
| **[NextAura](https://github.com/KrishnaLadva/NextAura-Fashion)** | An academic MERN e-commerce project covering product discovery, shopping carts, checkout, and store administration. |
| **[Pier-25](https://github.com/KrishnaLadva/pier-25)** | A restaurant app prototype exploring menu discovery, reservations, ordering, and AI-assisted guest support. |

## Explore the portfolio

Browse the project gallery, open a case study, or ask the portfolio assistant **“Which projects use AI, and what does AI do in each one?”** The learning timeline and blog document my progress. The visual diary, presentation carousel, and downloadable résumé round out the portfolio.

## How it works

- **Interface** — React, TypeScript, Tailwind CSS, and Motion power a responsive scrapbook layout with editorial typography and interactive project cards.
- **AI** — An Express server handles Gemini requests for portfolio questions, search, and project discovery. The Gemini API key stays on the server.
- **Accounts and data** — Firebase Authentication handles sign-in. Cloud Firestore stores portfolio data, with access controlled by Firestore security rules.

## Run locally

Install Node.js and Bun, then clone the repository and install dependencies.

```sh
git clone https://github.com/KrishnaLadva/Portfolio-AI.git
cd Portfolio-AI
bun install
```

Create a local `.env` file in the project root. Use the web app configuration from a single Firebase project you control.

```dotenv
GEMINI_API_KEY=
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_DATABASE_ID=(default)
```

Keep `.env` out of version control. Vite exposes `VITE_` values to the browser, so keep private credentials such as `GEMINI_API_KEY` outside that prefix.

For account features, enable Google and email/password sign-in, authorize your development hostname in Firebase Authentication, and configure Firestore with the project's security rules.

```sh
bun run dev
```

Open the address printed by the server. The default port is `3000`. Run `bun run lint` for TypeScript checks and `bun run build` to create the production frontend.
