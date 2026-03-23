import { useState, type FormEvent } from "react";
import type { Application, ApplicationStatus } from "@job-tracker/types";
import type { UpdateApplicationRequest } from "@job-tracker/types/api";
import { useUpdateApplication } from "../../hooks/use-applications";

const STATUSES: ApplicationStatus[] = [
  "applied",
  "phone_screen",
  "interview",
  "offer",
  "rejected",
  "ghosted",
];

interface ApplicationFormProps {
  application: Application;
}

export default function ApplicationForm({ application }: ApplicationFormProps) {
  const update = useUpdateApplication();
  const [form, setForm] = useState({
    company: application.company,
    role: application.role,
    status: application.status,
    location: application.location ?? "",
    url: application.url ?? "",
    salary_min: application.salary_min?.toString() ?? "",
    salary_max: application.salary_max?.toString() ?? "",
    notes: application.notes ?? "",
    cv_version: application.cv_version ?? "",
    cover_letter_url: application.cover_letter_url ?? "",
    job_description_url: application.job_description_url ?? "",
    next_action: application.next_action ?? "",
    next_action_date: application.next_action_date ?? "",
  });

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const body: UpdateApplicationRequest = {
      company: form.company,
      role: form.role,
      status: form.status as ApplicationStatus,
      location: form.location || undefined,
      url: form.url || undefined,
      salary_min: form.salary_min ? Number(form.salary_min) : undefined,
      salary_max: form.salary_max ? Number(form.salary_max) : undefined,
      notes: form.notes || undefined,
      cv_version: form.cv_version || undefined,
      cover_letter_url: form.cover_letter_url || undefined,
      job_description_url: form.job_description_url || undefined,
      next_action: form.next_action || undefined,
      next_action_date: form.next_action_date || undefined,
    };
    update.mutate({ id: application.id, body });
  };

  const inputClass = "w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Company</label>
          <input value={form.company} onChange={set("company")} className={inputClass} required />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Role</label>
          <input value={form.role} onChange={set("role")} className={inputClass} required />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Status</label>
          <select value={form.status} onChange={set("status")} className={inputClass}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s.replace("_", " ")}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Location</label>
          <input value={form.location} onChange={set("location")} className={inputClass} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Salary Min</label>
          <input value={form.salary_min} onChange={set("salary_min")} type="number" className={inputClass} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Salary Max</label>
          <input value={form.salary_max} onChange={set("salary_max")} type="number" className={inputClass} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Job URL</label>
          <input value={form.url} onChange={set("url")} type="url" className={inputClass} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">CV Version</label>
          <input value={form.cv_version} onChange={set("cv_version")} className={inputClass} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Cover Letter URL</label>
          <input value={form.cover_letter_url} onChange={set("cover_letter_url")} type="url" className={inputClass} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">JD URL</label>
          <input value={form.job_description_url} onChange={set("job_description_url")} type="url" className={inputClass} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Next Action</label>
          <input value={form.next_action} onChange={set("next_action")} className={inputClass} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Next Action Date</label>
          <input value={form.next_action_date} onChange={set("next_action_date")} type="date" className={inputClass} />
        </div>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-gray-600">Notes</label>
        <textarea value={form.notes} onChange={set("notes")} rows={4} className={inputClass} />
      </div>
      <button
        type="submit"
        disabled={update.isPending}
        className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {update.isPending ? "Saving..." : "Save Changes"}
      </button>
      {update.isSuccess && <span className="ml-3 text-sm text-green-600">Saved</span>}
    </form>
  );
}
