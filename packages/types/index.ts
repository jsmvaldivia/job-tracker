export type ApplicationStatus =
  | "applied"
  | "phone_screen"
  | "interview"
  | "offer"
  | "rejected"
  | "ghosted";

export interface Application {
  id: string;
  company: string;
  role: string;
  location?: string;
  url?: string;
  salary_min?: number;
  salary_max?: number;
  status: ApplicationStatus;
  applied_at: string;
  updated_at: string;
  notes?: string;
  cv_version?: string;
  cover_letter_url?: string;
  job_description_url?: string;
  next_action?: string;
  next_action_date?: string;
}

export interface Contact {
  id: string;
  application_id: string;
  name: string;
  role?: string;
  email?: string;
  linkedin_url?: string;
  notes?: string;
}

export interface ActivityEvent {
  id: string;
  application_id: string;
  event: string;
  created_at: string;
}
