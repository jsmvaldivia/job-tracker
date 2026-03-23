import { useState, type FormEvent } from "react";
import { useParseJd } from "../../hooks/use-ai";
import { useCreateApplication } from "../../hooks/use-applications";
import type { ParseJdResponse } from "@job-tracker/types/api";

interface ParseJdModalProps {
  onClose: () => void;
}

export default function ParseJdModal({ onClose }: ParseJdModalProps) {
  const [text, setText] = useState("");
  const [parsed, setParsed] = useState<ParseJdResponse | null>(null);
  const parseJd = useParseJd();
  const createApp = useCreateApplication();

  const handleParse = (e: FormEvent) => {
    e.preventDefault();
    parseJd.mutate({ text }, { onSuccess: (data) => setParsed(data) });
  };

  const handleCreate = () => {
    if (!parsed) return;
    createApp.mutate(
      {
        company: parsed.company ?? "",
        role: parsed.role ?? "",
        location: parsed.location,
        salary_min: parsed.salary_min,
        salary_max: parsed.salary_max,
        notes: parsed.skills.length > 0 ? `Key skills: ${parsed.skills.join(", ")}` : undefined,
      },
      { onSuccess: onClose },
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div className="w-full max-w-lg rounded-lg bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <h2 className="mb-4 text-lg font-semibold text-gray-900">Parse Job Description</h2>
        {!parsed ? (
          <form onSubmit={handleParse}>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={10}
              placeholder="Paste job description here..."
              required
              className="mb-4 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
            <div className="flex justify-end gap-3">
              <button type="button" onClick={onClose} className="rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
                Cancel
              </button>
              <button type="submit" disabled={parseJd.isPending} className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
                {parseJd.isPending ? "Parsing..." : "Parse"}
              </button>
            </div>
          </form>
        ) : (
          <div>
            <div className="mb-4 space-y-2 text-sm">
              {parsed.company && <p><span className="font-medium">Company:</span> {parsed.company}</p>}
              {parsed.role && <p><span className="font-medium">Role:</span> {parsed.role}</p>}
              {parsed.location && <p><span className="font-medium">Location:</span> {parsed.location}</p>}
              {parsed.salary_min && <p><span className="font-medium">Salary:</span> {parsed.salary_min}–{parsed.salary_max}</p>}
              {parsed.skills.length > 0 && <p><span className="font-medium">Skills:</span> {parsed.skills.join(", ")}</p>}
            </div>
            <div className="flex justify-end gap-3">
              <button onClick={() => setParsed(null)} className="rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
                Back
              </button>
              <button onClick={handleCreate} disabled={createApp.isPending} className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
                {createApp.isPending ? "Creating..." : "Create Application"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
