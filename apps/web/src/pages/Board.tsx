import { useState } from "react";
import type { Application, ApplicationStatus } from "@job-tracker/types";
import { useApplications, useUpdateApplication } from "../hooks/use-applications";
import { useFilters } from "../hooks/use-filters";
import { filterApplications } from "../lib/filters";
import KanbanColumn from "../components/applications/KanbanColumn";
import FilterBar from "../components/applications/FilterBar";
import CreateApplicationModal from "../components/applications/CreateApplicationModal";
import ParseJdModal from "../components/applications/ParseJdModal";

const STATUSES: ApplicationStatus[] = [
  "applied",
  "phone_screen",
  "interview",
  "offer",
  "rejected",
  "ghosted",
];

export default function Board() {
  const { data: applications, isLoading } = useApplications();
  const updateApplication = useUpdateApplication();
  const [showCreate, setShowCreate] = useState(false);
  const [showParseJd, setShowParseJd] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<ApplicationStatus | null>(null);
  const {
    filters,
    setSearch,
    setStatuses,
    setDateRange,
    setSalaryRange,
    clearFilters,
    hasActiveFilters,
  } = useFilters();

  const handleDragStart = (_e: React.DragEvent, id: string) => {
    setDragId(id);
  };

  const handleDragEnter = (status: ApplicationStatus) => {
    setDragOverStatus(status);
  };

  const handleDragLeave = () => {
    setDragOverStatus(null);
  };

  const handleDrop = (_e: React.DragEvent, status: ApplicationStatus) => {
    if (dragId) {
      updateApplication.mutate({ id: dragId, body: { status } });
      setDragId(null);
      setDragOverStatus(null);
    }
  };

  if (isLoading) {
    return <div className="text-center text-gray-500 py-12">Loading...</div>;
  }

  const filtered = filterApplications(applications ?? [], filters);

  const visibleStatuses =
    filters.status && filters.status.length > 0 ? filters.status : STATUSES;

  const grouped = visibleStatuses.reduce(
    (acc, status) => {
      acc[status] = filtered.filter((a) => a.status === status);
      return acc;
    },
    {} as Record<ApplicationStatus, Application[]>,
  );

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-900">Pipeline</h1>
        <div className="flex gap-2">
          <button
            onClick={() => setShowParseJd(true)}
            className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Parse JD
          </button>
          <button
            onClick={() => setShowCreate(true)}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Add Application
          </button>
        </div>
      </div>
      <FilterBar
        search={filters.search}
        statuses={filters.status}
        appliedAfter={filters.applied_after}
        appliedBefore={filters.applied_before}
        salaryMin={filters.salary_min}
        salaryMax={filters.salary_max}
        hasActiveFilters={hasActiveFilters}
        onSearchChange={setSearch}
        onStatusesChange={setStatuses}
        onDateRangeChange={setDateRange}
        onSalaryRangeChange={setSalaryRange}
        onClear={clearFilters}
      />
      <div className="flex gap-4 overflow-x-auto pb-4">
        {visibleStatuses.map((status) => (
          <KanbanColumn
            key={status}
            status={status}
            applications={grouped[status] ?? []}
            onDragStart={handleDragStart}
            onDrop={handleDrop}
            isDragOver={dragOverStatus === status}
            onDragEnter={handleDragEnter}
            onDragLeave={handleDragLeave}
            dragId={dragId}
          />
        ))}
      </div>
      {showCreate && <CreateApplicationModal onClose={() => setShowCreate(false)} />}
      {showParseJd && <ParseJdModal onClose={() => setShowParseJd(false)} />}
    </div>
  );
}
