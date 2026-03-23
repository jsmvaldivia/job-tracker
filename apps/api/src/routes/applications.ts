import { Hono } from "hono";
import type { AppContext } from "../types/context";
import type {
  CreateApplicationRequest,
  UpdateApplicationRequest,
} from "@job-tracker/types/api";
import {
  listApplications,
  getApplication,
  createApplication,
  updateApplication,
  deleteApplication,
} from "../services/applications";

export const applications = new Hono<AppContext>();

applications.get("/", async (c) => {
  const db = c.get("db");
  const data = await listApplications(db);
  return c.json({ data, error: null });
});

applications.get("/:id", async (c) => {
  const db = c.get("db");
  const data = await getApplication(db, c.req.param("id"));
  return c.json({ data, error: null });
});

applications.post("/", async (c) => {
  const db = c.get("db");
  const body = await c.req.json<CreateApplicationRequest>();
  const data = await createApplication(db, body);
  return c.json({ data, error: null }, 201);
});

applications.patch("/:id", async (c) => {
  const db = c.get("db");
  const body = await c.req.json<UpdateApplicationRequest>();
  const data = await updateApplication(db, c.req.param("id"), body);
  return c.json({ data, error: null });
});

applications.delete("/:id", async (c) => {
  const db = c.get("db");
  await deleteApplication(db, c.req.param("id"));
  return c.json({ data: null, error: null });
});
