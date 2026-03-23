import type { Application } from "@job-tracker/types";
import type { ListApplicationsParams } from "@job-tracker/types/api";

export function filterApplications(
  apps: Application[],
  params: ListApplicationsParams,
): Application[] {
  return apps.filter((app) => {
    if (params.search) {
      const q = params.search.toLowerCase();
      if (
        !app.company.toLowerCase().includes(q) &&
        !app.role.toLowerCase().includes(q)
      ) {
        return false;
      }
    }

    if (params.status && params.status.length > 0) {
      if (!params.status.includes(app.status)) return false;
    }

    if (params.applied_after) {
      if (app.applied_at < params.applied_after) return false;
    }

    if (params.applied_before) {
      if (app.applied_at > params.applied_before) return false;
    }

    if (params.salary_min !== undefined) {
      if (app.salary_max !== undefined && app.salary_max < params.salary_min) return false;
    }

    if (params.salary_max !== undefined) {
      if (app.salary_min !== undefined && app.salary_min > params.salary_max) return false;
    }

    return true;
  });
}
