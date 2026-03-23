import { Hono } from "hono";
import type { AppContext } from "../types/context";
import type {
  CreateContactRequest,
  UpdateContactRequest,
} from "@job-tracker/types/api";
import {
  listContacts,
  createContact,
  updateContact,
  deleteContact,
} from "../services/contacts";

export const contacts = new Hono<AppContext>();

contacts.get("/applications/:appId/contacts", async (c) => {
  const db = c.get("db");
  const data = await listContacts(db, c.req.param("appId"));
  return c.json({ data, error: null });
});

contacts.post("/applications/:appId/contacts", async (c) => {
  const db = c.get("db");
  const body = await c.req.json<CreateContactRequest>();
  const data = await createContact(db, c.req.param("appId"), body);
  return c.json({ data, error: null }, 201);
});

contacts.patch("/contacts/:id", async (c) => {
  const db = c.get("db");
  const body = await c.req.json<UpdateContactRequest>();
  const data = await updateContact(db, c.req.param("id"), body);
  return c.json({ data, error: null });
});

contacts.delete("/contacts/:id", async (c) => {
  const db = c.get("db");
  await deleteContact(db, c.req.param("id"));
  return c.json({ data: null, error: null });
});
