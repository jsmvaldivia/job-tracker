import { describe, it, expect, beforeEach, vi } from "vitest";
import { createTestDb } from "../test/db";
import { createTestApplication, createTestContact, SAMPLE_JOB_DESCRIPTION } from "../test/fixtures";
import type { Database } from "../db/client";
import { parseJobDescription, draftCoverLetter, suggestFollowup } from "./ai";
import { createEvent } from "./events";
import type { LLMProvider } from "./ai-provider";

function createMockProvider(overrides: Partial<LLMProvider> = {}): LLMProvider & {
  complete: ReturnType<typeof vi.fn>;
  completeWithTool: ReturnType<typeof vi.fn>;
} {
  return {
    complete: vi.fn().mockResolvedValue(""),
    completeWithTool: vi.fn().mockResolvedValue(null),
    ...overrides,
  };
}

describe("ai service", () => {
  let db: Database;

  beforeEach(() => {
    db = createTestDb();
  });

  describe("parseJobDescription", () => {
    it("should extract structured details from job description", async () => {
      const llm = createMockProvider({
        completeWithTool: vi.fn().mockResolvedValue({
          company: "Acme Corp",
          role: "Software Engineer",
          location: "San Francisco",
          salary_min: 120000,
          salary_max: 180000,
          skills: ["Python", "PostgreSQL", "Docker"],
        }),
      });

      const result = await parseJobDescription(llm, SAMPLE_JOB_DESCRIPTION);

      expect(result.company).toBe("Acme Corp");
      expect(result.role).toBe("Software Engineer");
      expect(result.location).toBe("San Francisco");
      expect(result.salary_min).toBe(120000);
      expect(result.salary_max).toBe(180000);
      expect(result.skills).toEqual(["Python", "PostgreSQL", "Docker"]);
    });

    it("should handle missing optional fields", async () => {
      const llm = createMockProvider({
        completeWithTool: vi.fn().mockResolvedValue({
          company: "Acme Corp",
          skills: ["Python"],
        }),
      });

      const result = await parseJobDescription(llm, "Minimal JD");

      expect(result.company).toBe("Acme Corp");
      expect(result.role).toBeUndefined();
      expect(result.location).toBeUndefined();
      expect(result.skills).toEqual(["Python"]);
    });

    it("should return empty skills when tool returns null", async () => {
      const llm = createMockProvider({
        completeWithTool: vi.fn().mockResolvedValue(null),
      });

      const result = await parseJobDescription(llm, "Invalid JD");

      expect(result.skills).toEqual([]);
    });

    it("should call provider with correct parameters", async () => {
      const llm = createMockProvider({
        completeWithTool: vi.fn().mockResolvedValue({ skills: [] }),
      });

      await parseJobDescription(llm, "Test JD");

      expect(llm.completeWithTool).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            role: "user",
            content: expect.stringContaining("Test JD"),
          }),
        ]),
        expect.objectContaining({
          name: "extract_job_details",
        }),
        1024,
      );
    });
  });

  describe("draftCoverLetter", () => {
    it("should include application context in cover letter", async () => {
      const app = await createTestApplication(db, {
        company: "Acme Corp",
        role: "Software Engineer",
        location: "San Francisco",
        notes: "Great team culture",
      });

      const llm = createMockProvider({
        complete: vi.fn().mockResolvedValue("Dear Hiring Manager, I am excited to apply..."),
      });

      await draftCoverLetter(llm, db, app.id);

      expect(llm.complete).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            content: expect.stringContaining("Acme Corp"),
          }),
        ]),
        2048,
      );
    });

    it("should include contacts in context", async () => {
      const app = await createTestApplication(db);
      await createTestContact(db, app.id, {
        name: "Jane Doe",
        role: "Hiring Manager",
      });

      const llm = createMockProvider({
        complete: vi.fn().mockResolvedValue("Cover letter text"),
      });

      await draftCoverLetter(llm, db, app.id);

      const callArgs = (llm.complete as ReturnType<typeof vi.fn>).mock.calls[0];
      expect(callArgs[0][0].content).toContain("Jane Doe");
      expect(callArgs[0][0].content).toContain("Hiring Manager");
    });

    it("should include activity events in context", async () => {
      const app = await createTestApplication(db);
      await createEvent(db, app.id, "Phone screen completed");

      const llm = createMockProvider({
        complete: vi.fn().mockResolvedValue("Cover letter text"),
      });

      await draftCoverLetter(llm, db, app.id);

      const callArgs = (llm.complete as ReturnType<typeof vi.fn>).mock.calls[0];
      expect(callArgs[0][0].content).toContain("Phone screen completed");
    });

    it("should return cover letter text", async () => {
      const app = await createTestApplication(db);

      const llm = createMockProvider({
        complete: vi.fn().mockResolvedValue("This is a cover letter."),
      });

      const result = await draftCoverLetter(llm, db, app.id);

      expect(result.cover_letter).toBe("This is a cover letter.");
    });

    it("should return empty string when provider returns empty", async () => {
      const app = await createTestApplication(db);

      const llm = createMockProvider({
        complete: vi.fn().mockResolvedValue(""),
      });

      const result = await draftCoverLetter(llm, db, app.id);

      expect(result.cover_letter).toBe("");
    });
  });

  describe("suggestFollowup", () => {
    it("should parse subject and body from response", async () => {
      const app = await createTestApplication(db);

      const llm = createMockProvider({
        complete: vi.fn().mockResolvedValue(
          "Subject: Following up on my application\n\nDear Hiring Manager, I wanted to follow up...",
        ),
      });

      const result = await suggestFollowup(llm, db, app.id);

      expect(result.subject).toBe("Following up on my application");
      expect(result.body).toContain("Dear Hiring Manager");
      expect(result.body).not.toContain("Subject:");
    });

    it("should include application context", async () => {
      const app = await createTestApplication(db, {
        company: "Acme Corp",
        role: "Engineer",
        status: "interview",
      });

      const llm = createMockProvider({
        complete: vi.fn().mockResolvedValue("Subject: Test\n\nBody text"),
      });

      await suggestFollowup(llm, db, app.id);

      const callArgs = (llm.complete as ReturnType<typeof vi.fn>).mock.calls[0];
      expect(callArgs[0][0].content).toContain("Acme Corp");
      expect(callArgs[0][0].content).toContain("interview");
    });

    it("should include contacts in context", async () => {
      const app = await createTestApplication(db);
      await createTestContact(db, app.id, {
        name: "Jane Doe",
        email: "jane@example.com",
      });

      const llm = createMockProvider({
        complete: vi.fn().mockResolvedValue("Subject: Test\n\nBody text"),
      });

      await suggestFollowup(llm, db, app.id);

      const callArgs = (llm.complete as ReturnType<typeof vi.fn>).mock.calls[0];
      expect(callArgs[0][0].content).toContain("Jane Doe");
      expect(callArgs[0][0].content).toContain("jane@example.com");
    });

    it("should use default subject when not found in response", async () => {
      const app = await createTestApplication(db);

      const llm = createMockProvider({
        complete: vi.fn().mockResolvedValue("Just the body without a subject line."),
      });

      const result = await suggestFollowup(llm, db, app.id);

      expect(result.subject).toBe("Follow-up on Application");
      expect(result.body).toContain("Just the body");
    });
  });
});
