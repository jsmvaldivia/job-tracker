import { createMiddleware } from "hono/factory";
import type { Env } from "../types/env";

const REQUIRED_VARS: (keyof Env)[] = [
  "TURSO_DATABASE_URL",
  "TURSO_AUTH_TOKEN",
  "ANTHROPIC_API_KEY",
  "SESSION_SECRET",
];

export function envMiddleware() {
  return createMiddleware<{ Bindings: Env }>(async (c, next) => {
    const missing = REQUIRED_VARS.filter((key) => !c.env[key]);
    if (missing.length > 0) {
      return c.json(
        { data: null, error: `Missing required environment variables: ${missing.join(", ")}` },
        500,
      );
    }
    await next();
  });
}
