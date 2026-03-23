import type { Application, Contact, ActivityEvent, ApplicationStatus } from "./index";

export type { Application, Contact, ActivityEvent };

export interface ApiResponse<T> {
  data: T | null;
  error: string | null;
}

export interface CreateApplicationRequest {
  company: string;
  role: string;
  location?: string;
  url?: string;
  salary_min?: number;
  salary_max?: number;
  status?: ApplicationStatus;
  notes?: string;
  cv_version?: string;
  cover_letter_url?: string;
  job_description_url?: string;
  next_action?: string;
  next_action_date?: string;
}
export type UpdateApplicationRequest = Partial<CreateApplicationRequest>;

export interface CreateContactRequest {
  name: string;
  role?: string;
  email?: string;
  linkedin_url?: string;
  notes?: string;
}
export type UpdateContactRequest = Partial<CreateContactRequest>;

export interface ParseJdRequest { text: string; }
export interface DraftCoverLetterRequest { application_id: string; }
export interface SuggestFollowupRequest { application_id: string; }

export interface ParseJdResponse {
  company?: string;
  role?: string;
  location?: string;
  salary_min?: number;
  salary_max?: number;
  skills: string[];
}

export interface GlobalActivityEvent {
  id: string;
  application_id: string;
  event: string;
  created_at: string;
  company: string;
}

export interface ListApplicationsParams {
  search?: string;
  status?: ApplicationStatus[];
  applied_after?: string;
  applied_before?: string;
  salary_min?: number;
  salary_max?: number;
}

export interface DraftCoverLetterResponse { cover_letter: string; }
export interface SuggestFollowupResponse { subject: string; body: string; }
