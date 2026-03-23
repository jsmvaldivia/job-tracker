import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";

export function useEvents(appId: string) {
  return useQuery({
    queryKey: ["events", appId],
    queryFn: () => api.events.list(appId),
  });
}

export function useRecentEvents() {
  return useQuery({
    queryKey: ["events", "recent"],
    queryFn: () => api.events.listRecent(),
  });
}
