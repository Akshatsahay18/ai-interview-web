<p align="center">
  <img src="./public/image/coding-ninja.jpg" alt="Interview Ninja landing banner" width="920" />
</p>

# Interview Ninja

Interview Ninja is a full-stack coding interview platform where candidates solve real interview questions in the browser and get instant AI feedback, while recruiters create sessions and review performance from a dedicated dashboard.

## Overview

The app supports two roles:

| Role | Experience |
| --- | --- |
| Candidate | Sign in, open interview sessions, solve coding prompts in Monaco Editor, submit answers, and review feedback history. |
| Recruiter | Create interview sessions, add multiple questions, review candidate attempts, and monitor recent activity. |

Core capabilities:

- Google OAuth sign-in through InsForge
- Role-based candidate and recruiter experiences
- Browser-based coding workspace powered by Monaco Editor
- AI scoring with summary, strengths, improvements, and complexity analysis
- Persistent session, question, and submission history

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | Next.js 16, React 19, TypeScript |
| Styling | Tailwind CSS v4 |
| Auth and backend services | InsForge SDK |
| Code editor | Monaco Editor |
| AI evaluation | Anthropic Claude via `POST /api/evaluate` |
| UI utilities | `lucide-react`, `clsx`, `date-fns` |

## How the app works

### Candidate flow

1. Sign in with Google.
2. Open an interview session from the dashboard.
3. Solve prompts in the embedded editor.
4. Submit code for evaluation.
5. Receive a score, written feedback, and complexity notes.
6. Revisit previous attempts from the history page.

### Recruiter flow

1. Sign in with Google.
2. Create a session with a title, description, and one or more questions.
3. Set question difficulty and expected concepts.
4. Review candidate progress, attempts, and aggregate activity from recruiter pages.

## Architecture notes

- Auth is handled client-side with the InsForge SDK.
- Protected routes use `AuthGuard` to restore the current user and load the matching `users` profile row.
- The OAuth callback waits for InsForge to finish exchanging the temporary login code before routing the user onward.
- `POST /api/evaluate` verifies that the submission belongs to the authenticated candidate before scoring.
- Submission results are written to `candidate_attempts`, and source code may also be uploaded to storage.
- If Claude is temporarily overloaded, the API falls back to a lightweight heuristic scorer so the flow remains usable.

## Data model

Main tables used by the app:

- `users`: user profile and role (`candidate` or `recruiter`)
- `interview_sessions`: recruiter-created interview sessions
- `questions`: prompts attached to a session
- `candidate_attempts`: submitted code, score, and structured feedback

Reference SQL lives in:

- [`supabase/schema.sql`](./supabase/schema.sql)
- [`supabase/seed.sql`](./supabase/seed.sql)
- [`supabase/seed-questions-only.sql`](./supabase/seed-questions-only.sql)

## Project structure

```text
.
|-- src/
|   |-- app/
|   |   |-- api/evaluate/route.ts        # Submission evaluation and persistence
|   |   |-- auth/                        # Login, signup, and OAuth callback
|   |   |-- candidate/                   # Candidate dashboard, sessions, history
|   |   |-- recruiter/                   # Recruiter dashboard, sessions, candidates
|   |   `-- page.tsx                     # Landing page
|   |-- components/
|   |   |-- auth/AuthGuard.tsx           # Client-side route protection
|   |   |-- candidate/InterviewClient.tsx
|   |   |-- recruiter/CreateSessionForm.tsx
|   |   `-- ui/                          # Shared UI pieces
|   |-- lib/
|   |   |-- auth-storage.ts              # Lightweight auth restoration hint
|   |   `-- insforge.ts                  # Shared InsForge client
|   `-- types/database.ts                # App-level database types
|-- public/
|   `-- image/coding-ninja.jpg
|-- supabase/                            # Reference schema and seed SQL
|-- .env.example
`-- README.md
```

## Getting started

### Prerequisites

- Node.js 20 or newer
- npm
- An InsForge project
- Google OAuth configured in InsForge
- An Anthropic API key

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local` and fill in real values:

```bash
NEXT_PUBLIC_INSFORGE_URL=https://your-app.region.insforge.app
NEXT_PUBLIC_INSFORGE_ANON_KEY=your_insforge_anon_key_here
NEXT_PUBLIC_APP_URL=http://localhost:3000
ANTHROPIC_API_KEY=your_anthropic_api_key_here
```

Optional alias:

```bash
CLAUDE_API_KEY=your_anthropic_api_key_here
```

### 3. Configure OAuth

This app expects the callback route:

```text
/auth/callback
```

For local development, make sure this redirect is allowed in both InsForge and Google OAuth:

```text
http://localhost:3000/auth/callback
```

### 4. Set up the database

1. Apply the schema from `supabase/schema.sql`.
2. Sign in once so a user row can exist.
3. Seed example data if needed.

```text
supabase/seed.sql
supabase/seed-questions-only.sql
```

The seed files include comments for adapting recruiter IDs and types if your backend setup differs.

### 5. Run the app

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

## Available scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
```

## AI evaluation flow

When a candidate submits code:

1. The client sends the candidate ID, session ID, question ID, code, language, prompt, and expected concepts to `/api/evaluate`.
2. The request includes the current InsForge access token in the `Authorization` header.
3. The API verifies that the authenticated user matches the submitted `candidateId`.
4. Claude returns JSON containing:
   - `score`
   - `summary`
   - `strengths`
   - `improvements`
   - `time_complexity`
   - `space_complexity`
5. The app persists the submission and feedback in `candidate_attempts`.
6. If the AI provider is unavailable or overloaded, the route uses a fallback heuristic scorer.

If no Anthropic key is configured, evaluation returns an error.

## Important files

- `src/components/auth/AuthGuard.tsx`: restores auth state and protects role-based pages
- `src/app/auth/callback/page.tsx`: completes OAuth and creates the user profile row if needed
- `src/components/candidate/InterviewClient.tsx`: editor, navigation, submission, and feedback UI
- `src/components/recruiter/CreateSessionForm.tsx`: session and question creation flow
- `src/app/api/evaluate/route.ts`: auth verification, AI scoring, and persistence

## Deployment

You can deploy the app to Vercel or any Next.js-compatible platform.

Before deploying:

- set the same environment variables in production
- allow your production domain in InsForge and Google OAuth
- confirm `/auth/callback` is approved as a redirect

Example:

```bash
npx vercel --prod
```

## Troubleshooting

### Login does not complete

Check that:

- `NEXT_PUBLIC_APP_URL` matches the app origin you are visiting
- the OAuth callback URL is allowed in both InsForge and Google
- the `users` table exists in your backend

### Protected pages say the database is not configured

That usually means the schema has not been applied yet, or required tables are missing.

### Evaluation fails

Check that:

- `ANTHROPIC_API_KEY` or `CLAUDE_API_KEY` is set
- the candidate is authenticated
- your backend allows inserts and updates on `candidate_attempts`

## License

This repository does not currently include a license file. Add one before distributing or reusing the project publicly.
