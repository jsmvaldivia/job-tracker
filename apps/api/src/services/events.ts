import { eq, desc } from "drizzle-orm";
import { activityEvents, applications } from "../db/schema";
import type { Database } from "../db/client";
import type { ActivityEvent } from "@job-tracker/types";
import type { GlobalActivityEvent } from "@job-tracker/types/api";

export async function listEvents(db: Database, applicationId: string): Promise<ActivityEvent[]> {
  const rows = await db
    .select()
    .from(activityEvents)
    .where(eq(activityEvents.application_id, applicationId))
    .orderBy(desc(activityEvents.created_at));

  return rows;
}

export async function listRecentEvents(db: Database, limit = 20): Promise<GlobalActivityEvent[]> {
  const rows = await db
    .select({
      id: activityEvents.id,
      application_id: activityEvents.application_id,
      event: activityEvents.event,
      created_at: activityEvents.created_at,
      company: applications.company,
    })
    .from(activityEvents)
    .innerJoin(applications, eq(activityEvents.application_id, applications.id))
    .orderBy(desc(activityEvents.created_at))
    .limit(limit);

  return rows;
}

export async function createEvent(
  db: Database,
  applicationId: string,
  event: string,
): Promise<ActivityEvent> {
  const id = crypto.randomUUID();
  const created_at = new Date().toISOString();

  await db.insert(activityEvents).values({
    id,
    application_id: applicationId,
    event,
    created_at,
  });

  return { id, application_id: applicationId, event, created_at };
}
