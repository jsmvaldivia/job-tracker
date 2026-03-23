import type { Database } from "../db/client";
import { createApplication } from "../services/applications";
import { createContact } from "../services/contacts";
import type { CreateApplicationRequest, CreateContactRequest } from "@job-tracker/types/api";

export async function createTestApplication(
  db: Database,
  overrides: Partial<CreateApplicationRequest> = {}
) {
  return createApplication(db, {
    company: "Test Corp",
    role: "Software Engineer",
    ...overrides,
  });
}

export async function createTestContact(
  db: Database,
  applicationId: string,
  overrides: Partial<CreateContactRequest> = {}
) {
  return createContact(db, applicationId, {
    name: "John Doe",
    ...overrides,
  });
}

export const SAMPLE_JOB_DESCRIPTION = `
Software Engineer - Backend
Acme Corp
San Francisco, CA
$120,000 - $180,000

We're looking for a backend engineer with strong Python and PostgreSQL skills.
Must have 3+ years experience with distributed systems and REST APIs.

Key skills: Python, PostgreSQL, Docker, Kubernetes, AWS
`.trim();
