# job-tracker

Personal job application tracker with kanban pipeline, dashboard stats, contact tracking, and document links. AI features powered by the Anthropic API.

## Documentation

| Doc | Purpose |
|---|---|
| `CLAUDE.md` | This file — monorepo overview, stack, structure, conventions |
| `docs/architecture.md` | System design, data flow, deployment topology |
| `apps/api/CLAUDE.md` | API patterns, routing, DB access, AI integration |
| `apps/web/CLAUDE.md` | Component conventions, data fetching, routing |

Always read `docs/architecture.md` before making structural decisions.

## Stack

| Layer | Choice | Notes |
|---|---|---|
| API runtime | Cloudflare Workers | Edge runtime, no persistent server |
| API framework | Hono | Built for Workers, first-class TypeScript |
| Frontend | React + Vite | SPA, static files |
| Frontend hosting | Cloudflare Pages | Free, auto-deploy from git |
| Database | Turso | SQLite over HTTP, edge-compatible, free tier |
| ORM | Drizzle | Type-safe queries, migration tooling |
| AI | Anthropic API | Server-side only, never expose key to client |
| Local tooling | Bun | Package manager, local dev, Vite runner |
| Deployment CLI | Wrangler | Cloudflare CLI, handles Workers deploy and local dev |
| Shared types | packages/types | Domain models and API contract, imported by both apps |

## Monorepo structure

```
job-tracker/
├── CLAUDE.md
├── package.json                ← Bun workspace root
├── docs/
│   └── architecture.md
├── apps/
│   ├── api/                    ← Hono, deploys to Cloudflare Workers
│   │   ├── CLAUDE.md
│   │   ├── wrangler.toml
│   │   ├── package.json
│   │   ├── .dev.vars.example   ← local secrets template (never commit .dev.vars)
│   │   └── src/
│   │       ├── index.ts        ← entry point
│   │       ├── routes/         ← one file per resource
│   │       ├── services/       ← business logic, AI calls
│   │       ├── db/             ← Drizzle schema, Turso client, migrations
│   │       ├── middleware/     ← error handler, cors, auth
│   │       └── types/
│   │           └── env.ts      ← Cloudflare Workers Env interface
│   └── web/                    ← React + Vite, deploys to Cloudflare Pages
│       ├── CLAUDE.md
│       ├── package.json
│       ├── vite.config.ts
│       ├── index.html
│       └── src/
│           ├── main.tsx
│           ├── components/
│           ├── hooks/
│           ├── pages/
│           └── lib/
│               ├── api.ts      ← typed API client, uses @job-tracker/types
│               └── utils.ts
└── packages/
    └── types/
        ├── package.json        ← name: "@job-tracker/types"
        ├── index.ts            ← domain models (Application, Contact, etc.)
        └── api.ts              ← API contract (request/response types)
```

## Shared types — packages/types

### index.ts — domain models

```typescript
export type ApplicationStatus =
  | "applied"
  | "phone_screen"
  | "interview"
  | "offer"
  | "rejected"
  | "ghosted";

export interface Application {
  id: string;
  company: string;
  role: string;
  location?: string;
  url?: string;
  salary_min?: number;
  salary_max?: number;
  status: ApplicationStatus;
  applied_at: string;
  updated_at: string;
  notes?: string;
  cv_version?: string;
  cover_letter_url?: string;
  job_description_url?: string;
  next_action?: string;
  next_action_date?: string;
}

export interface Contact {
  id: string;
  application_id: string;
  name: string;
  role?: string;
  email?: string;
  linkedin_url?: string;
  notes?: string;
}

export interface ActivityEvent {
  id: string;
  application_id: string;
  event: string;
  created_at: string;
}
```

### api.ts — API contract

```typescript
import type { Application, Contact, ActivityEvent } from "./index";

// Response envelope — all API responses use this shape
export interface ApiResponse<T> {
  data: T | null;
  error: string | null;
}

// Application requests
export interface CreateApplicationRequest {
  company: string;
  role: string;
  location?: string;
  url?: string;
  salary_min?: number;
  salary_max?: number;
  status?: ApplicationStatus;
  notes?: string;
  cv_version?: string;
  cover_letter_url?: string;
  job_description_url?: string;
  next_action?: string;
  next_action_date?: string;
}
export type UpdateApplicationRequest = Partial<CreateApplicationRequest>;

// Contact requests
export interface CreateContactRequest {
  name: string;
  role?: string;
  email?: string;
  linkedin_url?: string;
  notes?: string;
}
export type UpdateContactRequest = Partial<CreateContactRequest>;

// AI requests
export interface ParseJdRequest { text: string; }
export interface DraftCoverLetterRequest { application_id: string; }
export interface SuggestFollowupRequest { application_id: string; }

// AI responses
export interface ParseJdResponse {
  company?: string;
  role?: string;
  location?: string;
  salary_min?: number;
  salary_max?: number;
  skills: string[];
}
```

Both `apps/api` and `apps/web` import from `@job-tracker/types`. Never redefine these types locally in either app.

## Critical constraints

- **Workers is an edge runtime** — no Node.js APIs, no `node:` imports, no persistent connections
- **Environment variables** in Workers are accessed via `c.env`, not `process.env`
- **Turso** must use `@libsql/client/http` — never use a raw SQLite driver
- **Anthropic API** calls are server-side only — never call from the frontend
- **CORS** must be locked to the Cloudflare Pages URL in production

## Running locally

```bash
bun install                  # install all deps from root

cd apps/api && bun run dev   # wrangler dev on port 8787
cd apps/web && bun run dev   # vite dev server on port 5173
```

## Coding conventions

- TypeScript strict mode everywhere — no `any`, use `unknown` and narrow
- Async/await over raw promises
- Early returns over nested conditionals
- One concern per file, named after the resource it handles
- Always commit before starting a new AI-assisted task
- One feature per branch
