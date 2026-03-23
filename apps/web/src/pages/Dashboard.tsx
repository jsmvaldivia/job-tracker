import { useApplications } from "../hooks/use-applications";
import type { ApplicationStatus } from "@job-tracker/types";
import PipelineFunnel from "../components/dashboard/PipelineFunnel";
import WeeklyChart from "../components/dashboard/WeeklyChart";
import ActivityFeed from "../components/dashboard/ActivityFeed";
import {
  computeResponseRate,
  computeUpcomingActions,
  computeThisWeekCount,
  filterStaleApplications,
  computeAvgDaysInPipeline,
  computeStatusCounts,
} from "../lib/dashboard";
import { STATUS_LABELS } from "../lib/utils";

const STATUS_COLORS: Record<ApplicationStatus, string> = {
  applied: "bg-blue-100 text-blue-800",
  phone_screen: "bg-purple-100 text-purple-800",
  interview: "bg-amber-100 text-amber-800",
  offer: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
  ghosted: "bg-gray-100 text-gray-600",
};

const STATUS_BORDER_COLORS: Record<string, string> = {
  total: "border-l-gray-900",
  week: "border-l-blue-500",
  response: "border-l-green-500",
  actions: "border-l-amber-500",
};

export default function Dashboard() {
  const { data: applications, isLoading } = useApplications();

  if (isLoading) {
    return <div className="text-center text-gray-500 py-12">Loading...</div>;
  }

  const apps = applications ?? [];
  const thisWeek = computeThisWeekCount(apps);
  const responseRate = computeResponseRate(apps);
  const upcomingActions = computeUpcomingActions(apps);
  const staleApps = filterStaleApplications(apps);
  const avgDays = computeAvgDaysInPipeline(apps);
  const statusCounts = computeStatusCounts(apps);

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold text-gray-900">Dashboard</h1>

      {/* Summary Cards */}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <SummaryCard
          label="Total Applications"
          value={apps.length}
          border={STATUS_BORDER_COLORS.total}
        />
        <SummaryCard
          label="This Week"
          value={thisWeek}
          border={STATUS_BORDER_COLORS.week}
        />
        <SummaryCard
          label="Response Rate"
          value={`${responseRate}%`}
          border={STATUS_BORDER_COLORS.response}
        />
        <SummaryCard
          label="Upcoming Actions"
          value={upcomingActions}
          border={STATUS_BORDER_COLORS.actions}
        />
      </div>

      {/* Charts Row */}
      <div className="mb-6 grid gap-4 md:grid-cols-2">
        <PipelineFunnel applications={apps} />
        <WeeklyChart applications={apps} />
      </div>

      {/* Insights + Activity Feed */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Insights */}
        <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
          <h2 className="mb-4 text-sm font-medium text-gray-600">Insights</h2>

          <div className="space-y-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                Avg Days in Pipeline
              </p>
              <p className="mt-1 text-2xl font-semibold text-gray-900">{avgDays}</p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                Stale Applications ({"> "}14 days)
              </p>
              {staleApps.length === 0 ? (
                <p className="mt-1 text-sm text-gray-400">None</p>
              ) : (
                <ul className="mt-1 space-y-1">
                  {staleApps.slice(0, 5).map((a) => (
                    <li key={a.id} className="text-sm text-gray-700">
                      {a.company} — {a.role}
                    </li>
                  ))}
                  {staleApps.length > 5 && (
                    <li className="text-xs text-gray-400">
                      +{staleApps.length - 5} more
                    </li>
                  )}
                </ul>
              )}
            </div>

            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-500">
                Status Breakdown
              </p>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(STATUS_LABELS) as ApplicationStatus[]).map((status) => (
                  <span
                    key={status}
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLORS[status]}`}
                  >
                    {STATUS_LABELS[status]}: {statusCounts[status] || 0}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Activity Feed */}
        <ActivityFeed />
      </div>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  border,
}: {
  label: string;
  value: number | string;
  border: string;
}) {
  return (
    <div className={`rounded-lg border border-gray-200 border-l-4 ${border} bg-white p-4 shadow-sm`}>
      <p className="text-sm text-gray-600">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-gray-900">{value}</p>
    </div>
  );
}
