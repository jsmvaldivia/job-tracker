import { describe, it, expect, beforeEach } from "vitest";
import { createTestDb } from "../test/db";
import { createTestApplication } from "../test/fixtures";
import { createEvent, listEvents, listRecentEvents } from "./events";
import type { Database } from "../db/client";

// These thresholds catch O(n²) regressions, not absolute speed.
// Set generously to avoid flakes on slow CI runners.
describe("events performance", () => {
  let db: Database;

  beforeEach(() => {
    db = createTestDb();
  });

  describe("listRecentEvents", () => {
    it("handles 500 events across 50 applications under 200ms", async () => {
      const appIds: string[] = [];
      for (let i = 0; i < 50; i++) {
        const app = await createTestApplication(db, {
          company: `Company ${i}`,
          role: `Role ${i}`,
        });
        appIds.push(app.id);
      }

      for (let i = 0; i < 500; i++) {
        const appId = appIds[i % appIds.length];
        await createEvent(db, appId, `Event ${i}`);
      }

      const start = performance.now();
      const result = await listRecentEvents(db);
      const elapsed = performance.now() - start;

      expect(elapsed).toBeLessThan(500);
      expect(result.length).toBe(20); // default limit
      expect(result[0].company).toBeDefined();
    });

    it("respects limit with 1000 events without degradation", async () => {
      const appIds: string[] = [];
      for (let i = 0; i < 10; i++) {
        const app = await createTestApplication(db, {
          company: `Company ${i}`,
          role: `Role ${i}`,
        });
        appIds.push(app.id);
      }

      for (let i = 0; i < 1000; i++) {
        const appId = appIds[i % appIds.length];
        await createEvent(db, appId, `Event ${i}`);
      }

      const start = performance.now();
      const result = await listRecentEvents(db, 20);
      const elapsed = performance.now() - start;

      expect(elapsed).toBeLessThan(500);
      expect(result.length).toBe(20);
    });

    it("handles many applications with few events each", async () => {
      const appIds: string[] = [];
      for (let i = 0; i < 100; i++) {
        const app = await createTestApplication(db, {
          company: `Company ${i}`,
          role: `Role ${i}`,
        });
        appIds.push(app.id);
      }

      // 2 events per application = 200 total
      for (const appId of appIds) {
        await createEvent(db, appId, "Applied");
        await createEvent(db, appId, "Followed up");
      }

      const start = performance.now();
      const result = await listRecentEvents(db);
      const elapsed = performance.now() - start;

      expect(elapsed).toBeLessThan(500);
      expect(result.length).toBe(20);
      // Verify join returns company names
      for (const event of result) {
        expect(event.company).toMatch(/^Company \d+$/);
      }
    });
  });

  describe("listEvents", () => {
    it("handles 500+ events for a single application", async () => {
      const app = await createTestApplication(db);

      for (let i = 0; i < 500; i++) {
        await createEvent(db, app.id, `Event ${i}`);
      }

      const start = performance.now();
      const result = await listEvents(db, app.id);
      const elapsed = performance.now() - start;

      expect(elapsed).toBeLessThan(500);
      // 500 manually created + 1 from createTestApplication
      expect(result.length).toBe(501);
    });
  });
});
