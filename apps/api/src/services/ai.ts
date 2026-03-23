import type { Database } from "../db/client";
import type { ParseJdResponse, DraftCoverLetterResponse, SuggestFollowupResponse } from "@job-tracker/types/api";
import { getApplication } from "./applications";
import { listContacts } from "./contacts";
import { listEvents } from "./events";
import type { LLMProvider, ToolDefinition } from "./ai-provider";

const PARSE_JD_TOOL: ToolDefinition = {
  name: "extract_job_details",
  description: "Extract structured details from a job description",
  parameters: {
    type: "object",
    properties: {
      company: { type: "string" },
      role: { type: "string" },
      location: { type: "string" },
      salary_min: { type: "number" },
      salary_max: { type: "number" },
      skills: { type: "array", items: { type: "string" } },
    },
    required: ["skills"],
  },
};

interface ParseJdToolResult {
  company?: string;
  role?: string;
  location?: string;
  salary_min?: number;
  salary_max?: number;
  skills?: string[];
}

export async function parseJobDescription(
  llm: LLMProvider,
  text: string,
): Promise<ParseJdResponse> {
  const result = await llm.completeWithTool<ParseJdToolResult>(
    [
      {
        role: "user",
        content: `Extract the company name, role, location, salary range, and key skills from this job description:\n\n${text}`,
      },
    ],
    PARSE_JD_TOOL,
    1024,
  );

  if (result) {
    return {
      company: result.company,
      role: result.role,
      location: result.location,
      salary_min: result.salary_min,
      salary_max: result.salary_max,
      skills: result.skills ?? [],
    };
  }
  return { skills: [] };
}

export async function draftCoverLetter(
  llm: LLMProvider,
  db: Database,
  applicationId: string,
): Promise<DraftCoverLetterResponse> {
  const app = await getApplication(db, applicationId);
  const contactsList = await listContacts(db, applicationId);
  const eventsList = await listEvents(db, applicationId);

  const context = [
    `Company: ${app.company}`,
    `Role: ${app.role}`,
    app.location && `Location: ${app.location}`,
    app.notes && `Notes: ${app.notes}`,
    contactsList.length > 0 && `Contacts: ${contactsList.map((c) => `${c.name} (${c.role ?? "unknown role"})`).join(", ")}`,
    eventsList.length > 0 && `Activity: ${eventsList.map((e) => e.event).join("; ")}`,
  ]
    .filter(Boolean)
    .join("\n");

  const text = await llm.complete(
    [
      {
        role: "user",
        content: `Write a concise, professional cover letter for this job application. Keep it under 300 words.\n\n${context}`,
      },
    ],
    2048,
  );

  return { cover_letter: text };
}

export async function suggestFollowup(
  llm: LLMProvider,
  db: Database,
  applicationId: string,
): Promise<SuggestFollowupResponse> {
  const app = await getApplication(db, applicationId);
  const contactsList = await listContacts(db, applicationId);
  const eventsList = await listEvents(db, applicationId);

  const context = [
    `Company: ${app.company}`,
    `Role: ${app.role}`,
    `Status: ${app.status}`,
    `Applied: ${app.applied_at}`,
    app.notes && `Notes: ${app.notes}`,
    contactsList.length > 0 && `Contacts: ${contactsList.map((c) => `${c.name} (${c.email ?? "no email"})`).join(", ")}`,
    eventsList.length > 0 && `Activity: ${eventsList.map((e) => `${e.event} at ${e.created_at}`).join("; ")}`,
  ]
    .filter(Boolean)
    .join("\n");

  const text = await llm.complete(
    [
      {
        role: "user",
        content: `Suggest a follow-up email for this job application. Return a subject line and email body. Keep it professional and concise.\n\n${context}`,
      },
    ],
    1024,
  );

  const subjectMatch = text.match(/Subject:\s*(.+)/i);
  const subject = subjectMatch ? subjectMatch[1].trim() : "Follow-up on Application";
  const body = text
    .replace(/Subject:\s*.+\n*/i, "")
    .trim();

  return { subject, body };
}
