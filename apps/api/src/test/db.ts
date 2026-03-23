import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "../db/schema";
import type { Database as DatabaseType } from "../db/client";

export function createTestDb(): DatabaseType {
  const sqlite = new Database(":memory:");
  const db = drizzle(sqlite, { schema }) as unknown as DatabaseType;

  // Execute schema matching production
  sqlite.exec(`
    CREATE TABLE applications (
      id TEXT PRIMARY KEY,
      company TEXT NOT NULL,
      role TEXT NOT NULL,
      location TEXT,
      url TEXT,
      salary_min INTEGER,
      salary_max INTEGER,
      status TEXT NOT NULL DEFAULT 'applied',
      applied_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      notes TEXT,
      cv_version TEXT,
      cover_letter_url TEXT,
      job_description_url TEXT,
      next_action TEXT,
      next_action_date TEXT
    );

    CREATE TABLE contacts (
      id TEXT PRIMARY KEY,
      application_id TEXT NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      role TEXT,
      email TEXT,
      linkedin_url TEXT,
      notes TEXT
    );

    CREATE TABLE activity_events (
      id TEXT PRIMARY KEY,
      application_id TEXT NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
      event TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  return db;
}
