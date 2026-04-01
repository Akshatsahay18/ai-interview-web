<p align="center">
  <img src="./public/image/coding-ninja.jpg" alt="Interview Ninja — ML-powered coding interview platform" width="920" />
</p>

# Interview Ninja

**ML-powered coding interview platform** — candidates solve real prompts in the browser with a VS Code–style editor; each submission is scored by AI; recruiters manage sessions, questions, and a live view of candidate activity.

---

## Table of contents

- [Overview](#overview)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Architecture notes](#architecture-notes)
- [Prerequisites](#prerequisites)
- [Environment variables](#environment-variables)
- [Database setup](#database-setup)
- [Run locally](#run-locally)
- [How evaluation works](#how-evaluation-works)
- [Project structure](#project-structure)
- [Deploy](#deploy)

---

## Overview

Interview Ninja is a full-stack [Next.js](https://nextjs.org) app with two roles:

| Role          | Experience                                                                                                                                                                                                                       |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Candidate** | Sign in, join **interview sessions**, write code in **Monaco Editor**, submit for **AI feedback** (score, strengths, improvements, complexity notes), and review **history**.                                                    |
| **Recruiter** | Sign in, create **sessions** with multiple **questions** (prompt, difficulty, expected concepts), inspect **per-session** candidate performance, browse **candidates**, and use a **dashboard** with recent submission activity. |

Authentication, PostgreSQL-backed data, and file storage are provided by **[InsForge](https://insforge.dev)** (BaaS). Code evaluation uses **Anthropic Claude** via the `/api/evaluate` route.

---

## Features

### Candidates

- Google OAuth sign-in (InsForge)
- Dashboard: available sessions, recent submissions, aggregate stats
- Session runner: multi-question flow with Monaco, multiple languages
- AI evaluation per submission (structured JSON feedback + numeric score)
- History of past attempts and scores

### Recruiters

- Google OAuth sign-in
- Create sessions with **title**, **description**, and **N coding questions** each with difficulty (`easy` / `medium` / `hard`) and **expected concepts** (comma-separated tags used to steer the model)
- Sessions list and **session detail** with questions and candidate breakdowns
- **Candidates** view aggregated across sessions
- Dashboard with **live-style feed** of recent attempts (loaded with the dashboard; extend with realtime if your backend supports it)

---

## Tech stack

| Layer       | Technology                                                                                  |
| ----------- | ------------------------------------------------------------------------------------------- |
| Framework   | **Next.js 16** (App Router) + **React 19** + **TypeScript**                                 |
| Styling     | **Tailwind CSS** v4                                                                         |
| Auth & data | **InsForge** (`@insforge/sdk`) — OAuth, Postgres (PostgREST-style API), storage             |
| AI          | **Anthropic** (`@anthropic-ai/sdk`) — Claude (evaluation + fallback heuristics on overload) |
| Editor      | **Monaco Editor** (`@monaco-editor/react`)                                                  |
| UX          | **lucide-react**, **date-fns**, **clsx**                                                    |

Legacy `supabase/` SQL files in the repo are useful as a **reference schema**; the live app targets **InsForge** — run the equivalent schema and policies on your InsForge project.

---

## Architecture notes

- **Client-side auth guard** — InsForge session cookies are bound to the API origin; server components do not receive the same session as the browser. Protected routes use a client **`AuthGuard`** that calls `insforge.auth.getCurrentUser()` and loads the `users` profile before rendering sidebars and pages.
- **Evaluate API** — The browser sends `Authorization: Bearer <access token>` to `POST /api/evaluate`; the route builds an InsForge client with `edgeFunctionToken` + `isServerMode: true` to verify the user matches the `candidateId` in the body, then runs Claude and persists to Postgres + storage.

---

## Prerequisites

- **Node.js** 20+ (recommended)
- **npm** (or pnpm/yarn)
- An **[InsForge](https://insforge.dev)** project with Google OAuth configured and your app URL / callback allowed
- An **Anthropic** API key for evaluations

---

## Environment variables

Create `.env.local` in the project root (never commit secrets):

```bash
# InsForge — from your InsForge project dashboard
NEXT_PUBLIC_INSFORGE_URL=https://YOUR_PROJECT.us-east.insforge.app
NEXT_PUBLIC_INSFORGE_ANON_KEY=your_anon_jwt

# Claude — https://console.anthropic.com
ANTHROPIC_API_KEY=sk-ant-api03-...
# Optional alias used by the evaluate route:
# CLAUDE_API_KEY=...

# Used for OAuth redirect URLs in some flows
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

InsForge OAuth callback path in this app: **`/auth/callback`** (configure in InsForge + Google Cloud OAuth redirect URIs).

---

## Database setup

1. Apply your **schema** on InsForge (tables align with the intent of `supabase/schema.sql`: `users`, `interview_sessions`, `questions`, `candidate_attempts`, storage bucket for code if used).
2. **Seed** sample sessions and questions (requires at least one `users` row — sign in once first):
   - **`supabase/seed.sql`** — promotes a user to recruiter, inserts three fixed sessions, then inserts all question rows.
   - **`supabase/seed-questions-only.sql`** — questions only; use if sessions already exist.

See comments inside those files for UUID / `recruiter_id` handling (InsForge may use `text` ids — casts are documented in `seed.sql`).

---

## Run locally

```bash
npm install
npm run dev
```

Open **[http://localhost:3000](http://localhost:3000)**.

```bash
npm run build   # production build
npm run start   # run production server
npm run lint    # eslint
```

---

## How evaluation works

1. Candidate submits code from **`InterviewClient`**.
2. Client calls **`POST /api/evaluate`** with question metadata, code, language, session/candidate IDs, and **`Authorization`** from the InsForge client.
3. Route validates the token → user id must match **`candidateId`**.
4. **Claude** returns strict JSON: score, summary, strengths, improvements, time/space complexity (with retries on rate limits / overload).
5. Optional upload to InsForge **storage**; **upsert** into **`candidate_attempts`**.

If `ANTHROPIC_API_KEY` is missing, the route returns **500** with a clear error.

---

## Project structure

```
src/
├── app/
│   ├── page.tsx                    # Landing
│   ├── auth/login|signup|callback  # OAuth entry + callback handling
│   ├── candidate/                  # Dashboard, sessions list, session runner, history
│   ├── recruiter/                  # Dashboard, sessions CRUD, candidates
│   └── api/evaluate/route.ts       # AI evaluation + persistence
├── components/
│   ├── auth/AuthGuard.tsx          # Client route protection + profile
│   ├── ui/                         # Sidebar, Badge, …
│   ├── candidate/InterviewClient.tsx
│   └── recruiter/                  # CreateSessionForm, LiveFeed, …
├── lib/
│   ├── insforge.ts                 # Browser InsForge singleton
│   └── auth-storage.ts             # Optional localStorage hint after login
├── types/database.ts
public/
└── image/alabama.jpg               # README / marketing banner asset
supabase/
├── schema.sql                      # Reference PostgreSQL schema
├── seed.sql                        # Full seed (sessions + questions)
└── seed-questions-only.sql         # Questions only
```

---

## Deploy

Example: **[Vercel](https://vercel.com)**

1. Connect the repo and set all **`NEXT_PUBLIC_*`** and **`ANTHROPIC_API_KEY`** (and InsForge callback URLs) in the project **Environment** settings.
2. Deploy; ensure production URL is allowed in **Google OAuth** and **InsForge** redirect settings.

```bash
npx vercel --prod
```

---

## License

Private / unlicensed unless you add a `LICENSE` file.
