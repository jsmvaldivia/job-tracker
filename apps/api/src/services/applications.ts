import { eq } from "drizzle-orm";
import { applications } from "../db/schema";
import type { Database } from "../db/client";
import type { Application } from "@job-tracker/types";
import type {
  CreateApplicationRequest,
  UpdateApplicationRequest,
} from "@job-tracker/types/api";
import { AppError } from "../middleware/error";
import { createEvent } from "./events";
import { omitNullFields } from "../lib/mappers";

function toApplication(row: typeof applications.$inferSelect): Application {
  const base = {
    id: row.id,
    company: row.company,
    role: row.role,
    status: row.status as Application["status"],
    applied_at: row.applied_at,
    updated_at: row.updated_at,
  };

  const optional = omitNullFields({
    location: row.location,
    url: row.url,
    salary_min: row.salary_min,
    salary_max: row.salary_max,
    notes: row.notes,
    cv_version: row.cv_version,
    cover_letter_url: row.cover_letter_url,
    job_description_url: row.job_description_url,
    next_action: row.next_action,
    next_action_date: row.next_action_date,
  });

  return { ...base, ...optional } as Application;
}

export async function listApplications(db: Database): Promise<Application[]> {
  const rows = await db.select().from(applications);
  return rows.map(toApplication);
}

export async function getApplication(db: Database, id: string): Promise<Application> {
  const rows = await db.select().from(applications).where(eq(applications.id, id));
  if (rows.length === 0) {
    throw new AppError(404, "Application not found");
  }
  return toApplication(rows[0]);
}

export async function createApplication(
  db: Database,
  data: CreateApplicationRequest,
): Promise<Application> {
  if (!data.company || !data.role) {
    throw new AppError(400, "company and role are required");
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  const row = {
    id,
    company: data.company,
    role: data.role,
    location: data.location ?? null,
    url: data.url ?? null,
    salary_min: data.salary_min ?? null,
    salary_max: data.salary_max ?? null,
    status: data.status ?? "applied",
    applied_at: now,
    updated_at: now,
    notes: data.notes ?? null,
    cv_version: data.cv_version ?? null,
    cover_letter_url: data.cover_letter_url ?? null,
    job_description_url: data.job_description_url ?? null,
    next_action: data.next_action ?? null,
    next_action_date: data.next_action_date ?? null,
  };

  await db.insert(applications).values(row);
  await createEvent(db, id, "Application created");

  return toApplication(row);
}

export async function updateApplication(
  db: Database,
  id: string,
  data: UpdateApplicationRequest,
): Promise<Application> {
  const existing = await getApplication(db, id);
  const now = new Date().toISOString();

  const updates: Record<string, unknown> = { updated_at: now };
  if (data.company !== undefined) updates.company = data.company;
  if (data.role !== undefined) updates.role = data.role;
  if (data.location !== undefined) updates.location = data.location ?? null;
  if (data.url !== undefined) updates.url = data.url ?? null;
  if (data.salary_min !== undefined) updates.salary_min = data.salary_min ?? null;
  if (data.salary_max !== undefined) updates.salary_max = data.salary_max ?? null;
  if (data.status !== undefined) updates.status = data.status;
  if (data.notes !== undefined) updates.notes = data.notes ?? null;
  if (data.cv_version !== undefined) updates.cv_version = data.cv_version ?? null;
  if (data.cover_letter_url !== undefined) updates.cover_letter_url = data.cover_letter_url ?? null;
  if (data.job_description_url !== undefined) updates.job_description_url = data.job_description_url ?? null;
  if (data.next_action !== undefined) updates.next_action = data.next_action ?? null;
  if (data.next_action_date !== undefined) updates.next_action_date = data.next_action_date ?? null;

  await db.update(applications).set(updates).where(eq(applications.id, id));

  if (data.status && data.status !== existing.status) {
    await createEvent(db, id, `Status changed from ${existing.status} to ${data.status}`);
  }

  return getApplication(db, id);
}

export async function deleteApplication(db: Database, id: string): Promise<void> {
  await getApplication(db, id);
  await db.delete(applications).where(eq(applications.id, id));
}
