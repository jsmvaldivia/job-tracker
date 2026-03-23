import { createMiddleware } from "hono/factory";
import { createDb } from "../db/client";
import type { AppContext } from "../types/context";

export function dbMiddleware() {
  return createMiddleware<AppContext>(async (c, next) => {
    const db = createDb(c.env);
    c.set("db", db);
    await next();
  });
}
