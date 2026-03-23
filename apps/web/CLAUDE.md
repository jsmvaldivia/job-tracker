# apps/web

React + Vite SPA deployed to Cloudflare Pages. Talks to the API only — never calls Turso, Anthropic, or any external service directly.

See `docs/architecture.md` for the full data flow, API routes, and environment variables.

## Structure

```
src/
├── main.tsx                  ← mounts React, sets up router and TanStack Query client
├── components/
│   ├── ui/                   ← generic primitives (Button, Badge, Modal, Card)
│   ├── applications/         ← application-specific components
│   └── contacts/             ← contact-specific components
├── hooks/                    ← TanStack Query hooks, one file per resource
│   ├── useApplications.ts
│   ├── useContacts.ts
│   └── useAI.ts
├── pages/
│   ├── Board.tsx             ← kanban view (default route)
│   ├── Dashboard.tsx         ← stats and charts
│   └── Application.tsx       ← single application detail
└── lib/
    ├── api.ts                ← typed API client, uses @job-tracker/types
    └── utils.ts
```

## API client

All fetch calls live in `src/lib/api.ts`. Never call `fetch` directly from a component or hook.

Uses request/response types from `@job-tracker/types/api`.

```typescript
import type {
  ApiResponse,
  CreateApplicationRequest,
  UpdateApplicationRequest,
} from "@job-tracker/types/api";
import type { Application, Contact, ActivityEvent } from "@job-tracker/types";

const BASE_URL = import.meta.env.VITE_API_BASE_URL;

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    credentials: 'include', // send cookies with every request
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export const api = {
  applications: {
    list: () =>
      request<ApiResponse<Application[]>>("/api/v1/applications"),
    get: (id: string) =>
      request<ApiResponse<Application>>(`/api/v1/applications/${id}`),
    create: (body: CreateApplicationRequest) =>
      request<ApiResponse<Application>>("/api/v1/applications", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    update: (id: string, body: UpdateApplicationRequest) =>
      request<ApiResponse<Application>>(`/api/v1/applications/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    delete: (id: string) =>
      request<ApiResponse<null>>(`/api/v1/applications/${id}`, { method: "DELETE" }),
  },
};
```

## Data fetching

TanStack Query for all server state. One hook file per resource in `src/hooks/`.

```typescript
// src/hooks/useApplications.ts
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { UpdateApplicationRequest } from "@job-tracker/types/api";
import { api } from "../lib/api";

export function useApplications() {
  return useQuery({
    queryKey: ["applications"],
    queryFn: api.applications.list,
  });
}

export function useUpdateApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdateApplicationRequest }) =>
      api.applications.update(id, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["applications"] }),
  });
}
```

Never use `useEffect` + `fetch` for data fetching.

## Component conventions

- One component per file, PascalCase filename matching component name
- Props interface defined at top of file, named `<ComponentName>Props`
- Domain components in `components/<domain>/`, generic UI in `components/ui/`
- Tailwind CSS only — no inline styles, no CSS modules

## Adding a new page

1. Create `src/pages/<PageName>.tsx`
2. Add route in `src/main.tsx`
3. Add a hook in `src/hooks/` if the page fetches data
4. Keep pages thin — delegate rendering to components

## Routing

React Router. All route definitions in `src/main.tsx`. Do not define routes elsewhere or nest routers.

## Environment variables

Prefixed with `VITE_`, accessed via `import.meta.env`. Never use `process.env`.

```
VITE_API_BASE_URL   ← Workers URL in prod, http://localhost:8787 in dev
```

No API key needed — authentication uses HttpOnly session cookies sent automatically.

## Running locally

```bash
bun run dev    # Vite dev server on http://localhost:5173
```

Proxies `/api/*` to `http://localhost:8787` via `vite.config.ts`. The API must be running locally.
