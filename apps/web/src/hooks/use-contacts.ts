import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  CreateContactRequest,
  UpdateContactRequest,
} from "@job-tracker/types/api";
import { api } from "../lib/api";

export function useContacts(appId: string) {
  return useQuery({
    queryKey: ["contacts", appId],
    queryFn: () => api.contacts.list(appId),
  });
}

export function useCreateContact() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ appId, body }: { appId: string; body: CreateContactRequest }) =>
      api.contacts.create(appId, body),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["contacts", variables.appId] });
      queryClient.invalidateQueries({ queryKey: ["events", variables.appId] });
    },
  });
}

export function useUpdateContact() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdateContactRequest }) =>
      api.contacts.update(id, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["contacts"] }),
  });
}

export function useDeleteContact() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.contacts.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["contacts"] }),
  });
}
