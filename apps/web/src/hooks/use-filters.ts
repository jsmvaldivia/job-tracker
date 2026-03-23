import { useState, useMemo, useCallback } from "react";
import type { ApplicationStatus } from "@job-tracker/types";
import type { ListApplicationsParams } from "@job-tracker/types/api";

export function useFilters() {
  const [filters, setFilters] = useState<ListApplicationsParams>({});

  const setSearch = useCallback((search: string) =>
    setFilters((prev) => ({ ...prev, search: search || undefined })), []);

  const setStatuses = useCallback((status: ApplicationStatus[]) =>
    setFilters((prev) => ({ ...prev, status: status.length > 0 ? status : undefined })), []);

  const setDateRange = useCallback((applied_after?: string, applied_before?: string) =>
    setFilters((prev) => ({ ...prev, applied_after, applied_before })), []);

  const setSalaryRange = useCallback((salary_min?: number, salary_max?: number) =>
    setFilters((prev) => ({ ...prev, salary_min, salary_max })), []);

  const clearFilters = () => setFilters({});

  const hasActiveFilters = useMemo(() => {
    return !!(
      filters.search ||
      (filters.status && filters.status.length > 0) ||
      filters.applied_after ||
      filters.applied_before ||
      filters.salary_min !== undefined ||
      filters.salary_max !== undefined
    );
  }, [filters]);

  return {
    filters,
    setSearch,
    setStatuses,
    setDateRange,
    setSalaryRange,
    clearFilters,
    hasActiveFilters,
  };
}
