import { useState, useEffect, useRef } from "react";
import type { ApplicationStatus } from "@job-tracker/types";
import { STATUS_LABELS } from "../../lib/utils";

const ALL_STATUSES: ApplicationStatus[] = [
  "applied",
  "phone_screen",
  "interview",
  "offer",
  "rejected",
  "ghosted",
];

interface FilterBarProps {
  search: string | undefined;
  statuses: ApplicationStatus[] | undefined;
  appliedAfter: string | undefined;
  appliedBefore: string | undefined;
  salaryMin: number | undefined;
  salaryMax: number | undefined;
  hasActiveFilters: boolean;
  onSearchChange: (value: string) => void;
  onStatusesChange: (statuses: ApplicationStatus[]) => void;
  onDateRangeChange: (after?: string, before?: string) => void;
  onSalaryRangeChange: (min?: number, max?: number) => void;
  onClear: () => void;
}

export default function FilterBar({
  search,
  statuses,
  appliedAfter,
  appliedBefore,
  salaryMin,
  salaryMax,
  hasActiveFilters,
  onSearchChange,
  onStatusesChange,
  onDateRangeChange,
  onSalaryRangeChange,
  onClear,
}: FilterBarProps) {
  const [expanded, setExpanded] = useState(false);
  const [searchInput, setSearchInput] = useState(search ?? "");
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      onSearchChange(searchInput);
    }, 300);
    return () => clearTimeout(timerRef.current);
  }, [searchInput, onSearchChange]);

  // Sync external clear back to local input
  useEffect(() => {
    if (!search && searchInput) setSearchInput("");
  }, [search]);

  const toggleStatus = (s: ApplicationStatus) => {
    const current = statuses ?? [];
    const next = current.includes(s)
      ? current.filter((x) => x !== s)
      : [...current, s];
    onStatusesChange(next);
  };

  return (
    <div className="mb-4 rounded-lg border border-gray-200 bg-white p-3">
      <div className="flex items-center gap-3">
        <input
          type="text"
          placeholder="Search company or role..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="flex-1 rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
        <button
          onClick={() => setExpanded(!expanded)}
          className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          {expanded ? "Hide Filters" : "Filters"}
        </button>
        {hasActiveFilters && (
          <button
            onClick={onClear}
            className="rounded-md px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50"
          >
            Clear
          </button>
        )}
      </div>

      {expanded && (
        <div className="mt-3 grid gap-4 border-t border-gray-100 pt-3 sm:grid-cols-3">
          <div>
            <p className="mb-1.5 text-xs font-medium text-gray-500">Status</p>
            <div className="flex flex-wrap gap-1.5">
              {ALL_STATUSES.map((s) => (
                <button
                  key={s}
                  onClick={() => toggleStatus(s)}
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors ${
                    (statuses ?? []).includes(s)
                      ? "bg-blue-100 text-blue-700"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {STATUS_LABELS[s]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-medium text-gray-500">Applied Date</p>
            <div className="flex gap-2">
              <input
                type="date"
                value={appliedAfter?.split("T")[0] ?? ""}
                onChange={(e) =>
                  onDateRangeChange(
                    e.target.value ? `${e.target.value}T00:00:00.000Z` : undefined,
                    appliedBefore,
                  )
                }
                className="w-full rounded-md border border-gray-300 px-2 py-1 text-xs"
              />
              <input
                type="date"
                value={appliedBefore?.split("T")[0] ?? ""}
                onChange={(e) =>
                  onDateRangeChange(
                    appliedAfter,
                    e.target.value ? `${e.target.value}T23:59:59.999Z` : undefined,
                  )
                }
                className="w-full rounded-md border border-gray-300 px-2 py-1 text-xs"
              />
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-medium text-gray-500">Salary Range</p>
            <div className="flex gap-2">
              <input
                type="number"
                placeholder="Min"
                value={salaryMin ?? ""}
                onChange={(e) =>
                  onSalaryRangeChange(
                    e.target.value ? Number(e.target.value) : undefined,
                    salaryMax,
                  )
                }
                className="w-full rounded-md border border-gray-300 px-2 py-1 text-xs"
              />
              <input
                type="number"
                placeholder="Max"
                value={salaryMax ?? ""}
                onChange={(e) =>
                  onSalaryRangeChange(
                    salaryMin,
                    e.target.value ? Number(e.target.value) : undefined,
                  )
                }
                className="w-full rounded-md border border-gray-300 px-2 py-1 text-xs"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
