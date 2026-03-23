# apps/api

Hono REST API deployed to Cloudflare Workers. Handles all business logic, DB access via Turso, and AI calls via Anthropic.

See `docs/architecture.md` for routes, DB schema, auth design, and environment variables.

## Entry point

`src/index.ts` — registers middleware and route groups, exports the Hono app. No logic here.

```typescript
import { Hono } from "hono";
import { cors } from "hono/cors";
import { authMiddleware } from "./middleware/auth";
import { errorMiddleware } from "./middleware/error";
import { applications } from "./routes/applications";
import { contacts } from "./routes/contacts";
import { ai } from "./routes/ai";
import type { Env } from "./types/env";

const app = new Hono<{ Bindings: Env }>();

app.use("*", cors({ origin: (origin) => origin })); // lock to Pages URL in prod via env
app.use("/api/*", authMiddleware());
app.use("*", errorMiddleware());

app.route("/api/v1/applications", applications);
app.route("/api/v1/contacts", contacts);
app.route("/api/v1/ai", ai);

export default app;
```

## Environment bindings

Workers env vars are typed via `src/types/env.ts`. Access via `c.env` — never `process.env`.

```typescript
export interface Env {
  TURSO_DATABASE_URL: string;
  TURSO_AUTH_TOKEN: string;
  ANTHROPIC_API_KEY: string;
  SESSION_SECRET: string;
  ALLOWED_ORIGIN?: string;
}
```

Pass `env` (i.e. `c.env`) from route handlers down into services and DB calls.

## Adding a new route

1. Create `src/routes/<resource>.ts`
2. Create `src/services/<resource>.ts` for all business logic
3. Register in `src/index.ts`
4. Use request/response types from `@job-tracker/types/api`

Route pattern:
```typescript
import { Hono } from "hono";
import type { Env } from "../types/env";
import type { CreateApplicationRequest } from "@job-tracker/types/api";
import { listApplications, createApplication } from "../services/applications";

export const applications = new Hono<{ Bindings: Env }>();

applications.get("/", async (c) => {
  const data = await listApplications(c.env);
  return c.json({ data, error: null });
});

applications.post("/", async (c) => {
  const body = await c.req.json<CreateApplicationRequest>();
  const data = await createApplication(c.env, body);
  return c.json({ data, error: null }, 201);
});
```

## Authentication flow

This app uses JWT session cookie authentication:

1. **Login endpoint** (`POST /api/v1/auth/login`) validates password against `SESSION_SECRET`
2. Creates a JWT signed with `SESSION_SECRET`, 7-day expiry
3. Returns JWT in an HttpOnly cookie (not accessible to JavaScript)
4. **Protected routes** (`/api/v1/*`) check for valid JWT in cookies via auth middleware
5. Frontend sends `credentials: 'include'` on all requests — cookies sent automatically

No Bearer tokens, no Authorization headers — just cookies.

## DB access (Drizzle + Turso)

Client is created per-request — Workers does not guarantee module-level state between requests.

`src/db/client.ts`:
```typescript
import { createClient } from "@libsql/client/http";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";
import type { Env } from "../types/env";

export function getDb(env: Env) {
  const client = createClient({
    url: env.TURSO_DATABASE_URL,
    authToken: env.TURSO_AUTH_TOKEN,
  });
  return drizzle(client, { schema });
}
```

Schema lives in `src/db/schema.ts`. Migrations in `src/db/migrations/`.

## Running migrations

```bash
bunx drizzle-kit generate   # generate SQL migration from schema changes
bunx drizzle-kit migrate    # apply to Turso
```

Always review the generated SQL before applying.

## AI endpoints

All Anthropic calls go through `src/services/ai.ts`. Never call the SDK directly from a route.

```typescript
import Anthropic from "@anthropic-ai/sdk";
import type { Env } from "../types/env";
import type { ParseJdResponse } from "@job-tracker/types/api";

const PARSE_JD_PROMPT = `Extract the following from the job description as JSON:
company, role, location, salary_min, salary_max, skills (array). Return only valid JSON.`;

export async function parseJobDescription(env: Env, text: string): Promise<ParseJdResponse> {
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 1024,
    messages: [{ role: "user", content: `${PARSE_JD_PROMPT}\n\n${text}` }],
  });
  return JSON.parse(message.content[0].type === "text" ? message.content[0].text : "{}");
}
```

Keep all prompt strings as named constants at the top of `ai.ts`. Never inline prompts.

## Error handling

Throw typed errors from services, never return error responses manually from routes:

```typescript
export class NotFoundError extends Error {}
export class ValidationError extends Error {}
```

`src/middleware/error.ts` catches these and maps them to HTTP status codes.

## Running locally

```bash
bun run dev    # wrangler dev on http://localhost:8787
```

Local secrets go in `.dev.vars` (gitignored — use `.dev.vars.example` as template):
```
TURSO_DATABASE_URL=
TURSO_AUTH_TOKEN=
ANTHROPIC_API_KEY=
SESSION_SECRET=
ALLOWED_ORIGIN=
```
