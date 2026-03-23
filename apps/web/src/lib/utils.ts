import type { ApplicationStatus } from "@job-tracker/types";

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  applied: "Applied",
  phone_screen: "Phone Screen",
  interview: "Interview",
  offer: "Offer",
  rejected: "Rejected",
  ghosted: "Ghosted",
};

export const STATUS_COLORS: Record<ApplicationStatus, string> = {
  applied: "bg-blue-500",
  phone_screen: "bg-purple-500",
  interview: "bg-yellow-500",
  offer: "bg-green-500",
  rejected: "bg-red-500",
  ghosted: "bg-gray-400",
};

// Color values for chart libraries (hex format)
export const STATUS_CHART_COLORS: Record<ApplicationStatus, string> = {
  applied: "#3b82f6",
  phone_screen: "#8b5cf6",
  interview: "#f59e0b",
  offer: "#10b981",
  rejected: "#ef4444",
  ghosted: "#6b7280",
};

export function relativeTime(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diffMs = now - then;
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

export function groupEventsByDate<T extends { created_at: string }>(
  events: T[],
): Record<string, T[]> {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const groups: Record<string, T[]> = {};

  for (const event of events) {
    const eventDate = new Date(event.created_at);
    const eventDay = new Date(
      eventDate.getFullYear(),
      eventDate.getMonth(),
      eventDate.getDate(),
    );

    let label: string;
    if (eventDay.getTime() === today.getTime()) {
      label = "Today";
    } else if (eventDay.getTime() === yesterday.getTime()) {
      label = "Yesterday";
    } else {
      label = eventDay.toLocaleDateString();
    }

    if (!groups[label]) {
      groups[label] = [];
    }
    groups[label].push(event);
  }

  return groups;
}

export function getEventType(eventText: string): "status" | "contact" | "note" | "default" {
  const lower = eventText.toLowerCase();

  if (
    lower.includes("status changed") ||
    lower.includes("moved to") ||
    lower.includes("applied") ||
    lower.includes("rejected") ||
    lower.includes("offer")
  ) {
    return "status";
  }

  if (lower.includes("contact") || lower.includes("added contact")) {
    return "contact";
  }

  if (lower.includes("note") || lower.includes("updated notes")) {
    return "note";
  }

  return "default";
}
