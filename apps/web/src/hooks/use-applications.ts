import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  CreateApplicationRequest,
  UpdateApplicationRequest,
} from "@job-tracker/types/api";
import type { Application } from "@job-tracker/types";
import { api } from "../lib/api";

export function useApplications() {
  return useQuery({
    queryKey: ["applications"],
    queryFn: api.applications.list,
  });
}

export function useApplication(id: string) {
  return useQuery({
    queryKey: ["applications", id],
    queryFn: () => api.applications.get(id),
  });
}

export function useCreateApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateApplicationRequest) => api.applications.create(body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["applications"] }),
  });
}

export function useUpdateApplication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdateApplicationRequest }) =>
      api.applications.update(id, body),

    // Optimistically update cache before API call
    onMutate: async ({ id, body }) => {
      // Cancel outgoing refetches (prevents race conditions)
      await queryClient.cancelQueries({ queryKey: ["applications"] });

      // Snapshot current state for rollback
      const previousApplications = queryClient.getQueryData<Application[]>(["applications"]);

      // Optimistically update cache
      if (previousApplications) {
        queryClient.setQueryData<Application[]>(
          ["applications"],
          previousApplications.map((app) =>
            app.id === id
              ? { ...app, ...body, updated_at: new Date().toISOString() }
              : app
          )
        );
      }

      // Return context for rollback
      return { previousApplications };
    },

    // Rollback on error
    onError: (error, _variables, context) => {
      if (context?.previousApplications) {
        queryClient.setQueryData(["applications"], context.previousApplications);
      }
      console.error("Failed to update application:", error);
    },

    // Refetch to sync with server (runs on both success and error)
    onSettled: (_data, _error, variables) => {
      queryClient.invalidateQueries({ queryKey: ["applications"] });
      queryClient.invalidateQueries({ queryKey: ["applications", variables.id] });

      // Only invalidate events if status changed (activity event only created on status change)
      if (variables.body.status !== undefined) {
        queryClient.invalidateQueries({ queryKey: ["events", variables.id] });
      }
    },
  });
}

export function useDeleteApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.applications.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["applications"] }),
  });
}
