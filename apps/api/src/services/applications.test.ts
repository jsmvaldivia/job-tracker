import { describe, it, expect, beforeEach } from "vitest";
import { createTestDb } from "../test/db";
import { createTestApplication, createTestContact } from "../test/fixtures";
import type { Database } from "../db/client";
import {
  listApplications,
  getApplication,
  createApplication,
  updateApplication,
  deleteApplication,
} from "./applications";
import { listEvents } from "./events";
import { listContacts } from "./contacts";

describe("applications service", () => {
  let db: Database;

  beforeEach(() => {
    db = createTestDb();
  });

  describe("listApplications", () => {
    it("should return empty array when no applications", async () => {
      const apps = await listApplications(db);
      expect(apps).toEqual([]);
    });

    it("should return all applications", async () => {
      await createTestApplication(db, { company: "Company A" });
      await createTestApplication(db, { company: "Company B" });

      const apps = await listApplications(db);
      expect(apps).toHaveLength(2);
      expect(apps[0].company).toBe("Company A");
      expect(apps[1].company).toBe("Company B");
    });

    it("should omit null fields from response", async () => {
      const app = await createTestApplication(db, {
        company: "Test",
        role: "Engineer",
        location: undefined,
        notes: undefined,
      });

      const apps = await listApplications(db);
      expect(apps[0]).not.toHaveProperty("location");
      expect(apps[0]).not.toHaveProperty("notes");
      expect(apps[0]).toHaveProperty("company");
    });
  });

  describe("getApplication", () => {
    it("should return application by id", async () => {
      const created = await createTestApplication(db, { company: "Acme Corp" });
      const app = await getApplication(db, created.id);

      expect(app.id).toBe(created.id);
      expect(app.company).toBe("Acme Corp");
    });

    it("should throw 404 error when application not found", async () => {
      await expect(getApplication(db, "non-existent-id")).rejects.toThrow(
        "Application not found"
      );
    });

    it("should omit null fields from response", async () => {
      const created = await createTestApplication(db, {
        company: "Test",
        role: "Engineer",
      });

      const app = await getApplication(db, created.id);
      expect(app).not.toHaveProperty("location");
      expect(app).not.toHaveProperty("url");
    });
  });

  describe("createApplication", () => {
    it("should create application with required fields", async () => {
      const app = await createApplication(db, {
        company: "Acme Corp",
        role: "Software Engineer",
      });

      expect(app.id).toBeDefined();
      expect(app.company).toBe("Acme Corp");
      expect(app.role).toBe("Software Engineer");
      expect(app.status).toBe("applied");
      expect(app.applied_at).toBeDefined();
      expect(app.updated_at).toBeDefined();
    });

    it("should create application with optional fields", async () => {
      const app = await createApplication(db, {
        company: "Acme Corp",
        role: "Software Engineer",
        location: "San Francisco",
        url: "https://example.com",
        salary_min: 100000,
        salary_max: 150000,
        notes: "Great company",
      });

      expect(app.location).toBe("San Francisco");
      expect(app.url).toBe("https://example.com");
      expect(app.salary_min).toBe(100000);
      expect(app.salary_max).toBe(150000);
      expect(app.notes).toBe("Great company");
    });

    it("should throw validation error when company is missing", async () => {
      await expect(
        createApplication(db, { company: "", role: "Engineer" })
      ).rejects.toThrow("company and role are required");
    });

    it("should throw validation error when role is missing", async () => {
      await expect(
        createApplication(db, { company: "Acme", role: "" })
      ).rejects.toThrow("company and role are required");
    });

    it("should create an event when application is created", async () => {
      const app = await createApplication(db, {
        company: "Acme Corp",
        role: "Engineer",
      });

      const events = await listEvents(db, app.id);
      expect(events).toHaveLength(1);
      expect(events[0].event).toBe("Application created");
    });

    it("should set default status to applied", async () => {
      const app = await createApplication(db, {
        company: "Acme",
        role: "Engineer",
      });

      expect(app.status).toBe("applied");
    });

    it("should respect custom status", async () => {
      const app = await createApplication(db, {
        company: "Acme",
        role: "Engineer",
        status: "interview",
      });

      expect(app.status).toBe("interview");
    });
  });

  describe("updateApplication", () => {
    it("should update application fields", async () => {
      const app = await createTestApplication(db, {
        company: "Old Company",
        location: "Old Location",
      });

      const updated = await updateApplication(db, app.id, {
        company: "New Company",
        location: "New Location",
      });

      expect(updated.company).toBe("New Company");
      expect(updated.location).toBe("New Location");
    });

    it("should update timestamp", async () => {
      const app = await createTestApplication(db);
      const originalTimestamp = app.updated_at;

      // Small delay to ensure timestamp changes
      await new Promise((resolve) => setTimeout(resolve, 10));

      const updated = await updateApplication(db, app.id, {
        company: "Updated",
      });

      expect(updated.updated_at).not.toBe(originalTimestamp);
    });

    it("should create event when status changes", async () => {
      const app = await createTestApplication(db, { status: "applied" });

      await updateApplication(db, app.id, { status: "interview" });

      const events = await listEvents(db, app.id);
      expect(events).toHaveLength(2); // creation + status change
      expect(
        events.some((e) => e.event === "Status changed from applied to interview")
      ).toBe(true);
    });

    it("should not create event when status unchanged", async () => {
      const app = await createTestApplication(db, { status: "applied" });

      await updateApplication(db, app.id, { company: "Updated" });

      const events = await listEvents(db, app.id);
      expect(events).toHaveLength(1); // only creation event
    });

    it("should throw 404 error when application not found", async () => {
      await expect(
        updateApplication(db, "non-existent-id", { company: "Test" })
      ).rejects.toThrow("Application not found");
    });

    it("should clear optional fields when set to null", async () => {
      const app = await createTestApplication(db, {
        location: "San Francisco",
        notes: "Some notes",
      });

      const updated = await updateApplication(db, app.id, {
        location: null as any,
        notes: null as any,
      });

      expect(updated).not.toHaveProperty("location");
      expect(updated).not.toHaveProperty("notes");
    });
  });

  describe("deleteApplication", () => {
    it("should delete application", async () => {
      const app = await createTestApplication(db);

      await deleteApplication(db, app.id);

      await expect(getApplication(db, app.id)).rejects.toThrow(
        "Application not found"
      );
    });

    it("should cascade delete contacts", async () => {
      const app = await createTestApplication(db);
      await createTestContact(db, app.id);

      await deleteApplication(db, app.id);

      const contacts = await listContacts(db, app.id);
      expect(contacts).toHaveLength(0);
    });

    it("should cascade delete events", async () => {
      const app = await createTestApplication(db);

      await deleteApplication(db, app.id);

      const events = await listEvents(db, app.id);
      expect(events).toHaveLength(0);
    });

    it("should throw 404 error when application not found", async () => {
      await expect(deleteApplication(db, "non-existent-id")).rejects.toThrow(
        "Application not found"
      );
    });
  });
});
