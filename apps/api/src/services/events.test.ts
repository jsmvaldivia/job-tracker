import { describe, it, expect, beforeEach } from "vitest";
import { createTestDb } from "../test/db";
import { createTestApplication } from "../test/fixtures";
import type { Database } from "../db/client";
import { listEvents, listRecentEvents, createEvent } from "./events";

describe("events service", () => {
  let db: Database;

  beforeEach(() => {
    db = createTestDb();
  });

  describe("listEvents", () => {
    it("should return empty array when no events", async () => {
      const app = await createTestApplication(db);
      // Clear the automatic creation event
      await db.delete(await import("../db/schema").then((m) => m.activityEvents));

      const events = await listEvents(db, app.id);
      expect(events).toEqual([]);
    });

    it("should return all events for application", async () => {
      const app = await createTestApplication(db);
      await createEvent(db, app.id, "Event 1");
      await createEvent(db, app.id, "Event 2");

      const events = await listEvents(db, app.id);
      expect(events.length).toBeGreaterThanOrEqual(3); // creation + 2 custom
      expect(events.some((e) => e.event === "Event 1")).toBe(true);
      expect(events.some((e) => e.event === "Event 2")).toBe(true);
    });

    it("should return events in descending order by created_at", async () => {
      const app = await createTestApplication(db);
      const event1 = await createEvent(db, app.id, "First event");
      await new Promise((resolve) => setTimeout(resolve, 10));
      const event2 = await createEvent(db, app.id, "Second event");

      const events = await listEvents(db, app.id);
      expect(events[0].created_at >= events[events.length - 1].created_at).toBe(
        true
      );
    });

    it("should isolate events by application", async () => {
      const app1 = await createTestApplication(db, { company: "Company A" });
      const app2 = await createTestApplication(db, { company: "Company B" });

      await createEvent(db, app1.id, "Event for App 1");
      await createEvent(db, app2.id, "Event for App 2");

      const events1 = await listEvents(db, app1.id);
      const events2 = await listEvents(db, app2.id);

      expect(events1.every((e) => e.application_id === app1.id)).toBe(true);
      expect(events2.every((e) => e.application_id === app2.id)).toBe(true);
    });
  });

  describe("listRecentEvents", () => {
    it("should return empty array when no events", async () => {
      const events = await listRecentEvents(db);
      expect(events).toEqual([]);
    });

    it("should return global events across all applications", async () => {
      const app1 = await createTestApplication(db, { company: "Company A" });
      const app2 = await createTestApplication(db, { company: "Company B" });

      const events = await listRecentEvents(db);
      expect(events.length).toBeGreaterThanOrEqual(2);
    });

    it("should include company name in events", async () => {
      const app = await createTestApplication(db, { company: "Acme Corp" });

      const events = await listRecentEvents(db);
      expect(events[0]).toHaveProperty("company");
      expect(events.some((e) => e.company === "Acme Corp")).toBe(true);
    });

    it("should respect limit parameter", async () => {
      const app = await createTestApplication(db);
      for (let i = 0; i < 30; i++) {
        await createEvent(db, app.id, `Event ${i}`);
      }

      const events = await listRecentEvents(db, 10);
      expect(events).toHaveLength(10);
    });

    it("should return events in descending order by created_at", async () => {
      const app = await createTestApplication(db);
      await createEvent(db, app.id, "First");
      await new Promise((resolve) => setTimeout(resolve, 10));
      await createEvent(db, app.id, "Second");

      const events = await listRecentEvents(db);
      expect(events[0].created_at >= events[events.length - 1].created_at).toBe(
        true
      );
    });

    it("should default to 20 events when no limit specified", async () => {
      const app = await createTestApplication(db);
      for (let i = 0; i < 30; i++) {
        await createEvent(db, app.id, `Event ${i}`);
      }

      const events = await listRecentEvents(db);
      expect(events).toHaveLength(20);
    });
  });

  describe("createEvent", () => {
    it("should create event with all fields", async () => {
      const app = await createTestApplication(db);
      const event = await createEvent(db, app.id, "Test event");

      expect(event.id).toBeDefined();
      expect(event.application_id).toBe(app.id);
      expect(event.event).toBe("Test event");
      expect(event.created_at).toBeDefined();
    });

    it("should have correct timestamp format", async () => {
      const app = await createTestApplication(db);
      const event = await createEvent(db, app.id, "Test event");

      // Should be ISO 8601 format
      expect(() => new Date(event.created_at)).not.toThrow();
      expect(new Date(event.created_at).toISOString()).toBe(event.created_at);
    });

    it("should persist event to database", async () => {
      const app = await createTestApplication(db);
      const created = await createEvent(db, app.id, "Test event");

      const events = await listEvents(db, app.id);
      expect(events.some((e) => e.id === created.id)).toBe(true);
    });
  });
});
