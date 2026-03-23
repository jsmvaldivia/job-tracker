import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const applications = sqliteTable("applications", {
  id: text("id").primaryKey(),
  company: text("company").notNull(),
  role: text("role").notNull(),
  location: text("location"),
  url: text("url"),
  salary_min: integer("salary_min"),
  salary_max: integer("salary_max"),
  status: text("status").notNull().default("applied"),
  applied_at: text("applied_at").notNull(),
  updated_at: text("updated_at").notNull(),
  notes: text("notes"),
  cv_version: text("cv_version"),
  cover_letter_url: text("cover_letter_url"),
  job_description_url: text("job_description_url"),
  next_action: text("next_action"),
  next_action_date: text("next_action_date"),
});

export const contacts = sqliteTable("contacts", {
  id: text("id").primaryKey(),
  application_id: text("application_id")
    .notNull()
    .references(() => applications.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  role: text("role"),
  email: text("email"),
  linkedin_url: text("linkedin_url"),
  notes: text("notes"),
});

export const activityEvents = sqliteTable("activity_events", {
  id: text("id").primaryKey(),
  application_id: text("application_id")
    .notNull()
    .references(() => applications.id, { onDelete: "cascade" }),
  event: text("event").notNull(),
  created_at: text("created_at").notNull(),
});
