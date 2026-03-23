# Claude Code — Project Kickoff Prompt

Use this prompt once when starting the project in Claude Code. After scaffolding is done, discard this file.

---

Read CLAUDE.md and docs/architecture.md before doing anything. Follow the structure exactly as specified — do not add files, folders, or dependencies not listed there.

## Tasks

### 1. Folder structure
Create all folders from the monorepo structure in CLAUDE.md. Use empty `.gitkeep` files as placeholders where needed.

### 2. Root package.json
Bun workspace root referencing all three workspaces:
```json
{
  "name": "job-tracker",
  "private": true,
  "workspaces": ["apps/api", "apps/web", "packages/types"]
}
```

### 3. packages/types
- `package.json` with `"name": "@job-tracker/types"`
- `index.ts` with domain types from CLAUDE.md
- `api.ts` with API contract types from CLAUDE.md

### 4. apps/api
- `package.json` with dependencies: `hono`, `@libsql/client`, `drizzle-orm`, `@anthropic-ai/sdk`, `@job-tracker/types`; devDependencies: `wrangler`, `drizzle-kit`, `typescript`
- `wrangler.toml`:
  ```toml
  name = "job-tracker-api"
  main = "src/index.ts"
  compatibility_date = "2025-01-01"
  compatibility_flags = ["nodejs_compat"]
  ```
- `src/types/env.ts` with the `Env` interface from apps/api/CLAUDE.md
- `src/index.ts` as the Hono entry point with cors, auth middleware, error middleware registered — stubs only, not yet implemented
- `src/middleware/auth.ts` — stub
- `src/middleware/error.ts` — stub
- `.dev.vars.example` with the four keys empty (TURSO_DATABASE_URL, TURSO_AUTH_TOKEN, ANTHROPIC_API_KEY, API_KEY)

### 5. apps/web
- `package.json` with dependencies: `react`, `react-dom`, `react-router-dom`, `@tanstack/react-query`, `@job-tracker/types`; devDependencies: `vite`, `@vitejs/plugin-react`, `tailwindcss`, `typescript`
- `vite.config.ts` with React plugin and proxy: `/api` → `http://localhost:8787`
- `index.html` with standard React SPA boilerplate
- `src/main.tsx` bootstrapping React, TanStack Query client, and React Router with placeholder routes for Board, Dashboard, Application pages
- `src/lib/api.ts` with the typed API client from apps/web/CLAUDE.md
- `src/pages/Board.tsx`, `src/pages/Dashboard.tsx`, `src/pages/Application.tsx` — empty placeholder components

### 6. Root config files
- `.gitignore` covering: `node_modules`, `dist`, `.dev.vars`, `.env`, `.env.local`, `*.wasm`
- `tsconfig.json` at root with strict mode, path alias for `@job-tracker/types`

## After scaffolding

Run `bun install` from the root and confirm it resolves without errors. Report any issues.

Do not implement any features. Scaffold and wire up only.
