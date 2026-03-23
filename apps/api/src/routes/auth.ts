import { Hono } from "hono";
import { setCookie, deleteCookie } from "hono/cookie";
import { createSessionToken } from "../middleware/auth";
import { AppError } from "../middleware/error";
import type { Env } from "../types/env";

export const auth = new Hono<{ Bindings: Env }>();

auth.post("/login", async (c) => {
  const body = await c.req.json<{ key: string }>();

  if (!body.key || body.key !== c.env.SESSION_SECRET) {
    throw new AppError(401, "Invalid key");
  }

  const token = await createSessionToken(c.env.SESSION_SECRET);
  const isLocalhost = new URL(c.req.url).hostname === "localhost";

  setCookie(c, "session", token, {
    httpOnly: true,
    sameSite: "Strict",
    path: "/",
    secure: !isLocalhost,
    maxAge: 7 * 24 * 60 * 60,
  });

  return c.json({ data: { authenticated: true }, error: null });
});

auth.post("/logout", (c) => {
  deleteCookie(c, "session", { path: "/" });
  return c.json({ data: { authenticated: false }, error: null });
});

auth.get("/me", (c) => {
  return c.json({ data: { authenticated: true }, error: null });
});
