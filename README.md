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
