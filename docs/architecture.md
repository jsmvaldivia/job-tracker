# Architecture

## Overview

job-tracker is a monorepo with two deployable apps and one shared package:

- `apps/api` — Hono REST API running on Cloudflare Workers
- `apps/web` — React SPA running on Cloudflare Pages
- `packages/types` — shared TypeScript types, no runtime code

## Deployment topology

```
Browser
  │
  ├── GET /* (static assets)
  │     └── Cloudflare Pages  ←  apps/web (Vite build output)
  │
  └── /api/v1/* (API calls)
        └── Cloudflare Workers  ←  apps/api
              ├── Turso (SQLite over HTTP)
              └── Anthropic API
```

Frontend and API are separate Cloudflare projects. The frontend calls the API via `VITE_API_BASE_URL` which points to the Workers URL.

## Data flow

### Standard request
```
React component
  → TanStack Query hook        (apps/web/src/hooks/)
  → API client                 (apps/web/src/lib/api.ts)
  → Hono route handler         (apps/api/src/routes/)
  → Service function           (apps/api/src/services/)
  → Drizzle query              (apps/api/src/db/)
  → Turso over HTTP
```

### AI request
```
React component
  → TanStack Query hook
  → API client
  → Hono AI route              (apps/api/src/routes/ai.ts)
  → AI service                 (apps/api/src/services/ai.ts)
  → Anthropic API
```

## API design

- Base path: `/api/v1`
- All responses use `ApiResponse<T>` from `@job-tracker/types/api` — `{ data: T | null, error: string | null }`
- Auth: JWT session cookies via HttpOnly cookies, validated by auth middleware
- Request/response types imported from `@job-tracker/types/api` on both frontend and backend

### Routes

```
GET    /api/v1/applications
POST   /api/v1/applications
GET    /api/v1/applications/:id
PATCH  /api/v1/applications/:id
DELETE /api/v1/applications/:id

GET    /api/v1/applications/:id/contacts
POST   /api/v1/applications/:id/contacts
PATCH  /api/v1/contacts/:id
DELETE /api/v1/contacts/:id

GET    /api/v1/applications/:id/events

POST   /api/v1/ai/parse-jd
POST   /api/v1/ai/draft-cover-letter
POST   /api/v1/ai/suggest-followup
```

## Database schema

Managed via Drizzle migrations in `apps/api/src/db/migrations/`. Turso (SQLite).

```
applications
  id                  TEXT PRIMARY KEY
  company             TEXT NOT NULL
  role                TEXT NOT NULL
  location            TEXT
  url                 TEXT
  salary_min          INTEGER
  salary_max          INTEGER
  status              TEXT NOT NULL DEFAULT 'applied'
  applied_at          TEXT NOT NULL
  updated_at          TEXT NOT NULL
  notes               TEXT
  cv_version          TEXT
  cover_letter_url    TEXT
  job_description_url TEXT
  next_action         TEXT
  next_action_date    TEXT

contacts
  id                TEXT PRIMARY KEY
  application_id    TEXT NOT NULL REFERENCES applications(id) ON DELETE CASCADE
  name              TEXT NOT NULL
  role              TEXT
  email             TEXT
  linkedin_url      TEXT
  notes             TEXT

activity_events
  id                TEXT PRIMARY KEY
  application_id    TEXT NOT NULL REFERENCES applications(id) ON DELETE CASCADE
  event             TEXT NOT NULL
  created_at        TEXT NOT NULL
```

## Auth

JWT session cookie authentication — no user accounts, no OAuth. This is a single-user personal tool.

- Login endpoint validates against `SESSION_SECRET` env var
- Creates JWT signed with `SESSION_SECRET` (7-day expiry)
- Returns JWT in HttpOnly cookie
- Protected routes validated in `apps/api/src/middleware/auth.ts`
- Frontend includes credentials on all requests (cookies sent automatically)

## Environment variables

### apps/api (Cloudflare Workers secrets + .dev.vars locally)
```
TURSO_DATABASE_URL    ← libsql://your-db.turso.io
TURSO_AUTH_TOKEN      ← Turso auth token
ANTHROPIC_API_KEY     ← Anthropic API key
SESSION_SECRET        ← secret for JWT signing (min 32 chars)
ALLOWED_ORIGIN        ← optional, frontend origin for CORS
```

### apps/web (Cloudflare Pages env vars + .env.local locally)
```
VITE_API_BASE_URL     ← Workers URL in prod, http://localhost:8787 in dev
```

## Local development

Both apps run independently:
- API: `wrangler dev` on `http://localhost:8787`
- Web: `vite dev` on `http://localhost:5173`, proxies `/api` to port 8787 via `vite.config.ts`
