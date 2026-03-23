import type { Application, ApplicationStatus } from "@job-tracker/types";

export interface ActionAlert {
  application: Application;
  type: "overdue" | "due_soon";
  daysUntilDue: number;
}

export function computeActionAlerts(apps: Application[]): ActionAlert[] {
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  const alerts: ActionAlert[] = [];
  for (const app of apps) {
    const urgency = getActionUrgency(app.next_action_date);
    if (!urgency) continue;

    const due = new Date(app.next_action_date!);
    due.setHours(0, 0, 0, 0);
    const daysUntilDue = Math.round((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    alerts.push({ application: app, type: urgency, daysUntilDue });
  }

  return alerts.sort((a, b) => a.daysUntilDue - b.daysUntilDue);
}

export function getActionUrgency(nextActionDate: string | undefined): "overdue" | "due_soon" | null {
  if (!nextActionDate) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const due = new Date(nextActionDate);
  due.setHours(0, 0, 0, 0);
  if (due < now) return "overdue";
  const soonThreshold = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
  if (due <= soonThreshold) return "due_soon";
  return null;
}

const TERMINAL_STATUSES = new Set<ApplicationStatus>(["rejected", "ghosted"]);

export function computeResponseRate(apps: Application[]): number {
  if (apps.length === 0) return 0;
  const nonTerminal = apps.filter((a) => !TERMINAL_STATUSES.has(a.status)).length;
  return Math.round((nonTerminal / apps.length) * 100);
}

export function computeUpcomingActions(apps: Application[]): number {
  const now = new Date();
  const weekAhead = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  return apps.filter((a) => {
    if (!a.next_action_date) return false;
    const d = new Date(a.next_action_date);
    return d >= now && d <= weekAhead;
  }).length;
}

export function filterStaleApplications(apps: Application[]): Application[] {
  const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
  return apps.filter((a) => {
    if (TERMINAL_STATUSES.has(a.status)) return false;
    return new Date(a.updated_at) < fourteenDaysAgo;
  });
}

export function computeAvgDaysInPipeline(apps: Application[]): number {
  const active = apps.filter((a) => !TERMINAL_STATUSES.has(a.status));
  if (active.length === 0) return 0;
  const now = Date.now();
  const total = active.reduce((sum, a) => {
    return sum + (now - new Date(a.applied_at).getTime()) / (1000 * 60 * 60 * 24);
  }, 0);
  return Math.round(total / active.length);
}

export function computeThisWeekCount(apps: Application[]): number {
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  return apps.filter((a) => new Date(a.applied_at) >= weekAgo).length;
}

export function computeStatusCounts(apps: Application[]): Record<string, number> {
  return apps.reduce(
    (acc, a) => {
      acc[a.status] = (acc[a.status] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>,
  );
}

export function bucketByWeek(
  apps: Application[],
  weeks: number,
): { label: string; count: number }[] {
  const now = new Date();
  const buckets: { start: Date; label: string; count: number }[] = [];

  for (let i = weeks; i >= 0; i--) {
    const start = new Date(now.getTime() - i * 7 * 24 * 60 * 60 * 1000);
    start.setHours(0, 0, 0, 0);
    const month = start.toLocaleString("default", { month: "short" });
    const day = start.getDate();
    buckets.push({ start, label: `${month} ${day}`, count: 0 });
  }

  for (const app of apps) {
    const appliedAt = new Date(app.applied_at);
    for (let i = 0; i < buckets.length; i++) {
      const end =
        i < buckets.length - 1
          ? buckets[i + 1].start
          : new Date(now.getTime() + 86400000);
      if (appliedAt >= buckets[i].start && appliedAt < end) {
        buckets[i].count++;
        break;
      }
    }
  }

  return buckets.map((b) => ({ label: b.label, count: b.count }));
}
