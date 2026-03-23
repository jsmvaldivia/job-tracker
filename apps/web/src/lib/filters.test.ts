import { describe, it, expect } from "vitest";
import { filterApplications } from "./filters";
import type { Application } from "@job-tracker/types";

function mockApp(overrides: Partial<Application>): Application {
  return {
    id: crypto.randomUUID(),
    company: "Test Corp",
    role: "Engineer",
    status: "applied",
    applied_at: "2026-01-15T00:00:00.000Z",
    updated_at: "2026-01-15T00:00:00.000Z",
    ...overrides,
  };
}

describe("filterApplications", () => {
  const apps: Application[] = [
    mockApp({ company: "Acme Inc", role: "Frontend Dev", status: "applied", salary_min: 80000, salary_max: 100000, applied_at: "2026-01-10T00:00:00.000Z" }),
    mockApp({ company: "Beta Corp", role: "Backend Dev", status: "interview", salary_min: 120000, salary_max: 150000, applied_at: "2026-02-01T00:00:00.000Z" }),
    mockApp({ company: "Gamma Ltd", role: "Fullstack Engineer", status: "offer", applied_at: "2026-03-01T00:00:00.000Z" }),
    mockApp({ company: "Delta Co", role: "DevOps", status: "rejected", salary_min: 90000, salary_max: 110000, applied_at: "2026-01-20T00:00:00.000Z" }),
  ];

  it("returns all apps when no filters set", () => {
    expect(filterApplications(apps, {})).toHaveLength(4);
  });

  it("filters by search on company name (case-insensitive)", () => {
    const result = filterApplications(apps, { search: "acme" });
    expect(result).toHaveLength(1);
    expect(result[0].company).toBe("Acme Inc");
  });

  it("filters by search on role", () => {
    const result = filterApplications(apps, { search: "fullstack" });
    expect(result).toHaveLength(1);
    expect(result[0].role).toBe("Fullstack Engineer");
  });

  it("filters by status array", () => {
    const result = filterApplications(apps, { status: ["applied", "interview"] });
    expect(result).toHaveLength(2);
  });

  it("ignores empty status array", () => {
    const result = filterApplications(apps, { status: [] });
    expect(result).toHaveLength(4);
  });

  it("filters by applied_after", () => {
    const result = filterApplications(apps, { applied_after: "2026-02-01T00:00:00.000Z" });
    expect(result).toHaveLength(2);
  });

  it("filters by applied_before", () => {
    const result = filterApplications(apps, { applied_before: "2026-01-15T00:00:00.000Z" });
    expect(result).toHaveLength(1);
  });

  it("filters by salary_min — excludes apps below range, keeps apps with no salary", () => {
    const result = filterApplications(apps, { salary_min: 110000 });
    // Beta Corp (120k-150k) matches, Gamma Ltd (no salary) kept, Acme (80k-100k) excluded, Delta (90k-110k) matches
    expect(result).toHaveLength(3);
  });

  it("filters by salary_max — excludes apps above range, keeps apps with no salary", () => {
    const result = filterApplications(apps, { salary_max: 105000 });
    // Acme (80k-100k) matches, Delta (90k-110k) excluded by salary_min > 105k? No: salary_min=90k <= 105k, kept
    // Beta (120k-150k) excluded because salary_min 120k > 105k
    expect(result).toHaveLength(3);
  });

  it("combines multiple filters", () => {
    const result = filterApplications(apps, { search: "dev", status: ["applied"] });
    expect(result).toHaveLength(1);
    expect(result[0].company).toBe("Acme Inc");
  });
});
