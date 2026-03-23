import { useMutation } from "@tanstack/react-query";
import type {
  ParseJdRequest,
  DraftCoverLetterRequest,
  SuggestFollowupRequest,
} from "@job-tracker/types/api";
import { api } from "../lib/api";

export function useParseJd() {
  return useMutation({
    mutationFn: (body: ParseJdRequest) => api.ai.parseJd(body),
  });
}

export function useDraftCoverLetter() {
  return useMutation({
    mutationFn: (body: DraftCoverLetterRequest) => api.ai.draftCoverLetter(body),
  });
}

export function useSuggestFollowup() {
  return useMutation({
    mutationFn: (body: SuggestFollowupRequest) => api.ai.suggestFollowup(body),
  });
}
