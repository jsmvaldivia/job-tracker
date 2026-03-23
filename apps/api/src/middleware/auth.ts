import { createMiddleware } from "hono/factory";
import { sign, verify } from "hono/jwt";
import { getCookie } from "hono/cookie";
import type { Env } from "../types/env";

export interface JwtPayload {
  sub: string;
  iat: number;
  exp: number;
}

export function authMiddleware() {
  return createMiddleware<{ Bindings: Env }>(async (c, next) => {
    const path = new URL(c.req.url).pathname;

    if (path === "/api/v1/auth/login") {
      return next();
    }

    const token = getCookie(c, "session");
    if (!token) {
      return c.json({ data: null, error: "Unauthorized" }, 401);
    }

    try {
      await verify(token, c.env.SESSION_SECRET, "HS256");
    } catch {
      return c.json({ data: null, error: "Unauthorized" }, 401);
    }

    await next();
  });
}

export async function createSessionToken(secret: string): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  return sign(
    { sub: "owner", iat: now, exp: now + 7 * 24 * 60 * 60 },
    secret,
  );
}
