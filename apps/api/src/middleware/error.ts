import { createMiddleware } from "hono/factory";
import type { Env } from "../types/env";

export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
  ) {
    super(message);
  }
}

export function errorMiddleware() {
  return createMiddleware<{ Bindings: Env }>(async (c, next) => {
    try {
      await next();
    } catch (err) {
      if (err instanceof AppError) {
        return c.json({ data: null, error: err.message }, err.statusCode as 400);
      }
      console.error("Unhandled error:", err);
      return c.json({ data: null, error: "Internal server error" }, 500);
    }
  });
}
