import { describe, it, expect } from "vitest";
import {
  computeResponseRate,
  computeUpcomingActions,
  computeThisWeekCount,
  filterStaleApplications,
  computeAvgDaysInPipeline,
  computeStatusCounts,
  bucketByWeek,
  computeActionAlerts,
  getActionUrgency,
} from "./dashboard";
import { generateMockApplications, buildApplication } from "./dashboard-fixtures";

const LARGE_SET = generateMockApplications(1000);

function timeMs(fn: () => unknown): number {
  const start = performance.now();
  fn();
  return performance.now() - start;
}

// These thresholds catch O(n²) regressions, not absolute speed.
// Set generously to avoid flakes on slow CI runners.
describe("dashboard computations — performance", () => {
  it("computeResponseRate with 1000 apps completes in < 100ms", () => {
    const elapsed = timeMs(() => computeResponseRate(LARGE_SET));
    expect(elapsed).toBeLessThan(100);
  });

  it("computeUpcomingActions with 1000 apps completes in < 100ms", () => {
    const elapsed = timeMs(() => computeUpcomingActions(LARGE_SET));
    expect(elapsed).toBeLessThan(100);
  });

  it("filterStaleApplications with 1000 apps completes in < 100ms", () => {
    const elapsed = timeMs(() => filterStaleApplications(LARGE_SET));
    expect(elapsed).toBeLessThan(100);
  });

  it("computeAvgDaysInPipeline with 1000 apps completes in < 100ms", () => {
    const elapsed = timeMs(() => computeAvgDaysInPipeline(LARGE_SET));
    expect(elapsed).toBeLessThan(100);
  });

  it("bucketByWeek with 1000 apps completes in < 100ms", () => {
    const elapsed = timeMs(() => bucketByWeek(LARGE_SET, 8));
    expect(elapsed).toBeLessThan(100);
  });

  it("computeActionAlerts with 1000 apps completes in < 100ms", () => {
    const elapsed = timeMs(() => computeActionAlerts(LARGE_SET));
    expect(elapsed).toBeLessThan(100);
  });

  it("getActionUrgency with 1000 apps completes in < 100ms", () => {
    const elapsed = timeMs(() => {
      for (const app of LARGE_SET) {
        getActionUrgency(app.next_action_date);
      }
    });
    expect(elapsed).toBeLessThan(100);
  });
});

describe("dashboard computations — correctness", () => {
  it("computeResponseRate returns correct percentage", () => {
    const apps = [
      buildApplication({ status: "applied" }),
      buildApplication({ status: "interview" }),
      buildApplication({ status: "rejected" }),
      buildApplication({ status: "ghosted" }),
    ];
    // 2 non-terminal out of 4 = 50%
    expect(computeResponseRate(apps)).toBe(50);
  });

  it("computeResponseRate returns 0 for empty array", () => {
    expect(computeResponseRate([])).toBe(0);
  });

  it("computeUpcomingActions counts only actions within next 7 days", () => {
    const now = Date.now();
    const apps = [
      buildApplication({ next_action_date: new Date(now + 2 * 86400000).toISOString() }),
      buildApplication({ next_action_date: new Date(now + 5 * 86400000).toISOString() }),
      buildApplication({ next_action_date: new Date(now + 10 * 86400000).toISOString() }),
      buildApplication({ next_action_date: new Date(now - 86400000).toISOString() }),
      buildApplication({}),
    ];
    expect(computeUpcomingActions(apps)).toBe(2);
  });

  it("computeThisWeekCount counts applications from the last 7 days", () => {
    const now = Date.now();
    const apps = [
      buildApplication({ applied_at: new Date(now - 1 * 86400000).toISOString() }),
      buildApplication({ applied_at: new Date(now - 3 * 86400000).toISOString() }),
      buildApplication({ applied_at: new Date(now - 10 * 86400000).toISOString() }),
    ];
    expect(computeThisWeekCount(apps)).toBe(2);
  });

  it("filterStaleApplications excludes terminal and recent apps", () => {
    const now = Date.now();
    const apps = [
      buildApplication({ status: "applied", updated_at: new Date(now - 20 * 86400000).toISOString() }),
      buildApplication({ status: "applied", updated_at: new Date(now - 5 * 86400000).toISOString() }),
      buildApplication({ status: "rejected", updated_at: new Date(now - 20 * 86400000).toISOString() }),
      buildApplication({ status: "ghosted", updated_at: new Date(now - 30 * 86400000).toISOString() }),
    ];
    const stale = filterStaleApplications(apps);
    expect(stale.length).toBe(1);
    expect(stale[0].status).toBe("applied");
  });

  it("computeAvgDaysInPipeline ignores terminal statuses", () => {
    const now = Date.now();
    const tenDaysAgo = new Date(now - 10 * 86400000).toISOString();
    const apps = [
      buildApplication({ status: "applied", applied_at: tenDaysAgo }),
      buildApplication({ status: "interview", applied_at: tenDaysAgo }),
      buildApplication({ status: "rejected", applied_at: new Date(now - 100 * 86400000).toISOString() }),
    ];
    const avg = computeAvgDaysInPipeline(apps);
    expect(avg).toBe(10);
  });

  it("computeStatusCounts tallies all statuses", () => {
    const apps = [
      buildApplication({ status: "applied" }),
      buildApplication({ status: "applied" }),
      buildApplication({ status: "interview" }),
      buildApplication({ status: "offer" }),
    ];
    const counts = computeStatusCounts(apps);
    expect(counts).toEqual({ applied: 2, interview: 1, offer: 1 });
  });

  it("bucketByWeek returns correct number of buckets", () => {
    const result = bucketByWeek([], 8);
    expect(result.length).toBe(9);
  });

  it("bucketByWeek counts applications in correct buckets", () => {
    const now = Date.now();
    const apps = [
      buildApplication({ applied_at: new Date(now - 86400000).toISOString() }),
      buildApplication({ applied_at: new Date(now - 86400000).toISOString() }),
    ];
    const result = bucketByWeek(apps, 4);
    const total = result.reduce((sum, b) => sum + b.count, 0);
    expect(total).toBe(2);
  });
});

describe("action alerts", () => {
  it("computeActionAlerts identifies overdue and due-soon items", () => {
    const now = Date.now();
    const apps = [
      buildApplication({ next_action_date: new Date(now - 2 * 86400000).toISOString() }),
      buildApplication({ next_action_date: new Date(now + 1 * 86400000).toISOString() }),
      buildApplication({ next_action_date: new Date(now + 10 * 86400000).toISOString() }),
      buildApplication({}),
    ];
    const alerts = computeActionAlerts(apps);
    expect(alerts.length).toBe(2);
    expect(alerts[0].type).toBe("overdue");
    expect(alerts[1].type).toBe("due_soon");
  });

  it("computeActionAlerts sorts most overdue first", () => {
    const now = Date.now();
    const apps = [
      buildApplication({ next_action_date: new Date(now - 1 * 86400000).toISOString() }),
      buildApplication({ next_action_date: new Date(now - 5 * 86400000).toISOString() }),
    ];
    const alerts = computeActionAlerts(apps);
    expect(alerts[0].daysUntilDue).toBeLessThan(alerts[1].daysUntilDue);
  });

  it("computeActionAlerts returns empty for no alerts", () => {
    const apps = [
      buildApplication({ next_action_date: new Date(Date.now() + 10 * 86400000).toISOString() }),
      buildApplication({}),
    ];
    expect(computeActionAlerts(apps)).toHaveLength(0);
  });

  it("computeActionAlerts classifies due today as due_soon with daysUntilDue 0", () => {
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    const apps = [buildApplication({ next_action_date: today.toISOString() })];
    const alerts = computeActionAlerts(apps);
    expect(alerts.length).toBe(1);
    expect(alerts[0].type).toBe("due_soon");
    expect(alerts[0].daysUntilDue).toBe(0);
  });

  it("getActionUrgency returns overdue for past dates", () => {
    const past = new Date(Date.now() - 86400000).toISOString();
    expect(getActionUrgency(past)).toBe("overdue");
  });

  it("getActionUrgency returns due_soon for dates within 3 days", () => {
    const soon = new Date(Date.now() + 2 * 86400000).toISOString();
    expect(getActionUrgency(soon)).toBe("due_soon");
  });

  it("getActionUrgency returns null for far future dates", () => {
    const far = new Date(Date.now() + 10 * 86400000).toISOString();
    expect(getActionUrgency(far)).toBeNull();
  });

  it("getActionUrgency returns null for undefined", () => {
    expect(getActionUrgency(undefined)).toBeNull();
  });
});
