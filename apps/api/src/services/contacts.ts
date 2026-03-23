import { eq } from "drizzle-orm";
import { contacts } from "../db/schema";
import type { Database } from "../db/client";
import type { Contact } from "@job-tracker/types";
import type {
  CreateContactRequest,
  UpdateContactRequest,
} from "@job-tracker/types/api";
import { AppError } from "../middleware/error";
import { createEvent } from "./events";
import { omitNullFields } from "../lib/mappers";

function toContact(row: typeof contacts.$inferSelect): Contact {
  const base = {
    id: row.id,
    application_id: row.application_id,
    name: row.name,
  };

  const optional = omitNullFields({
    role: row.role,
    email: row.email,
    linkedin_url: row.linkedin_url,
    notes: row.notes,
  });

  return { ...base, ...optional } as Contact;
}

export async function listContacts(db: Database, applicationId: string): Promise<Contact[]> {
  const rows = await db
    .select()
    .from(contacts)
    .where(eq(contacts.application_id, applicationId));
  return rows.map(toContact);
}

export async function createContact(
  db: Database,
  applicationId: string,
  data: CreateContactRequest,
): Promise<Contact> {
  if (!data.name) {
    throw new AppError(400, "name is required");
  }

  const id = crypto.randomUUID();

  const row = {
    id,
    application_id: applicationId,
    name: data.name,
    role: data.role ?? null,
    email: data.email ?? null,
    linkedin_url: data.linkedin_url ?? null,
    notes: data.notes ?? null,
  };

  await db.insert(contacts).values(row);
  await createEvent(db, applicationId, `Contact added: ${data.name}`);

  return toContact(row);
}

export async function updateContact(
  db: Database,
  id: string,
  data: UpdateContactRequest,
): Promise<Contact> {
  const rows = await db.select().from(contacts).where(eq(contacts.id, id));
  if (rows.length === 0) {
    throw new AppError(404, "Contact not found");
  }

  const updates: Record<string, unknown> = {};
  if (data.name !== undefined) updates.name = data.name;
  if (data.role !== undefined) updates.role = data.role ?? null;
  if (data.email !== undefined) updates.email = data.email ?? null;
  if (data.linkedin_url !== undefined) updates.linkedin_url = data.linkedin_url ?? null;
  if (data.notes !== undefined) updates.notes = data.notes ?? null;

  await db.update(contacts).set(updates).where(eq(contacts.id, id));

  const updated = await db.select().from(contacts).where(eq(contacts.id, id));
  return toContact(updated[0]);
}

export async function deleteContact(db: Database, id: string): Promise<void> {
  const rows = await db.select().from(contacts).where(eq(contacts.id, id));
  if (rows.length === 0) {
    throw new AppError(404, "Contact not found");
  }
  await db.delete(contacts).where(eq(contacts.id, id));
}
