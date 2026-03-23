import { Hono } from "hono";
import type { AppContext } from "../types/context";
import { listEvents, listRecentEvents } from "../services/events";

export const events = new Hono<AppContext>();

events.get("/events", async (c) => {
  const db = c.get("db");
  const data = await listRecentEvents(db);
  return c.json({ data, error: null });
});

events.get("/applications/:appId/events", async (c) => {
  const db = c.get("db");
  const data = await listEvents(db, c.req.param("appId"));
  return c.json({ data, error: null });
});
