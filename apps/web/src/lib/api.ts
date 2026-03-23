import type {
  CreateApplicationRequest,
  UpdateApplicationRequest,
  CreateContactRequest,
  UpdateContactRequest,
  ParseJdRequest,
  ParseJdResponse,
  DraftCoverLetterRequest,
  DraftCoverLetterResponse,
  SuggestFollowupRequest,
  SuggestFollowupResponse,
  GlobalActivityEvent,
  ApiResponse,
} from "@job-tracker/types/api";
import type { Application, Contact, ActivityEvent } from "@job-tracker/types";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  const json = (await res.json()) as ApiResponse<T>;

  if (!res.ok || json.error) {
    throw new ApiError(res.status, json.error ?? `API error: ${res.status}`);
  }

  return json.data as T;
}

export const api = {
  auth: {
    login: (key: string) =>
      request<{ authenticated: boolean }>("/api/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({ key }),
      }),
    logout: () =>
      request<{ authenticated: boolean }>("/api/v1/auth/logout", {
        method: "POST",
      }),
    me: () => request<{ authenticated: boolean }>("/api/v1/auth/me"),
  },
  applications: {
    list: () => request<Application[]>("/api/v1/applications"),
    get: (id: string) => request<Application>(`/api/v1/applications/${id}`),
    create: (body: CreateApplicationRequest) =>
      request<Application>("/api/v1/applications", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    update: (id: string, body: UpdateApplicationRequest) =>
      request<Application>(`/api/v1/applications/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    delete: (id: string) =>
      request<null>(`/api/v1/applications/${id}`, { method: "DELETE" }),
  },
  contacts: {
    list: (appId: string) =>
      request<Contact[]>(`/api/v1/applications/${appId}/contacts`),
    create: (appId: string, body: CreateContactRequest) =>
      request<Contact>(`/api/v1/applications/${appId}/contacts`, {
        method: "POST",
        body: JSON.stringify(body),
      }),
    update: (id: string, body: UpdateContactRequest) =>
      request<Contact>(`/api/v1/contacts/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    delete: (id: string) =>
      request<null>(`/api/v1/contacts/${id}`, { method: "DELETE" }),
  },
  events: {
    list: (appId: string) =>
      request<ActivityEvent[]>(`/api/v1/applications/${appId}/events`),
    listRecent: () =>
      request<GlobalActivityEvent[]>("/api/v1/events"),
  },
  ai: {
    parseJd: (body: ParseJdRequest) =>
      request<ParseJdResponse>("/api/v1/ai/parse-jd", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    draftCoverLetter: (body: DraftCoverLetterRequest) =>
      request<DraftCoverLetterResponse>("/api/v1/ai/draft-cover-letter", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    suggestFollowup: (body: SuggestFollowupRequest) =>
      request<SuggestFollowupResponse>("/api/v1/ai/suggest-followup", {
        method: "POST",
        body: JSON.stringify(body),
      }),
  },
};
