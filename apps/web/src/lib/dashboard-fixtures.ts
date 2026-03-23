import type { Application, ApplicationStatus } from "@job-tracker/types";

const STATUSES: ApplicationStatus[] = [
  "applied",
  "phone_screen",
  "interview",
  "offer",
  "rejected",
  "ghosted",
];

export function buildApplication(overrides?: Partial<Application>): Application {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    company: "Test Corp",
    role: "Engineer",
    status: "applied",
    applied_at: now,
    updated_at: now,
    ...overrides,
  };
}

/**
 * Generate N mock applications with deterministic but varied data.
 * Uses a simple seed-based approach so results are reproducible.
 */
export function generateMockApplications(count: number): Application[] {
  const now = Date.now();
  const apps: Application[] = [];

  for (let i = 0; i < count; i++) {
    const status = STATUSES[i % STATUSES.length];
    const daysAgo = (i % 60) + 1;
    const appliedAt = new Date(now - daysAgo * 24 * 60 * 60 * 1000).toISOString();
    const updatedDaysAgo = Math.max(0, daysAgo - (i % 20));
    const updatedAt = new Date(now - updatedDaysAgo * 24 * 60 * 60 * 1000).toISOString();

    const hasNextAction = i % 3 === 0;
    const nextActionDaysFromNow = (i % 10) - 3;

    apps.push(buildApplication({
      id: `app-${i}`,
      company: `Company ${i}`,
      role: `Role ${i}`,
      status,
      applied_at: appliedAt,
      updated_at: updatedAt,
      next_action: hasNextAction ? `Follow up ${i}` : undefined,
      next_action_date: hasNextAction
        ? new Date(now + nextActionDaysFromNow * 24 * 60 * 60 * 1000).toISOString()
        : undefined,
      salary_min: 80000 + (i % 10) * 10000,
      salary_max: 120000 + (i % 10) * 10000,
      location: `City ${i % 5}`,
    }));
  }

  return apps;
}
