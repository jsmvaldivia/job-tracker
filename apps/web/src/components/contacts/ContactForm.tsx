import { useState, type FormEvent } from "react";
import { useCreateContact } from "../../hooks/use-contacts";

interface ContactFormProps {
  appId: string;
}

export default function ContactForm({ appId }: ContactFormProps) {
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [email, setEmail] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);
  const create = useCreateContact();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    create.mutate(
      {
        appId,
        body: {
          name,
          ...(role && { role }),
          ...(email && { email }),
          ...(linkedinUrl && { linkedin_url: linkedinUrl }),
          ...(notes && { notes }),
        },
      },
      {
        onSuccess: () => {
          setName("");
          setRole("");
          setEmail("");
          setLinkedinUrl("");
          setNotes("");
          setShowSuccess(true);
          setTimeout(() => setShowSuccess(false), 3000);
        },
      },
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="contact-name"
            className="mb-1 block text-xs font-medium text-gray-600"
          >
            Name *
          </label>
          <input
            id="contact-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="John Doe"
            required
            className="w-full rounded-md border border-gray-300 px-2 py-1 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="contact-role"
            className="mb-1 block text-xs font-medium text-gray-600"
          >
            Role
          </label>
          <input
            id="contact-role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="Engineering Manager"
            className="w-full rounded-md border border-gray-300 px-2 py-1 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="contact-email"
            className="mb-1 block text-xs font-medium text-gray-600"
          >
            Email
          </label>
          <input
            id="contact-email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="john@company.com"
            type="email"
            className="w-full rounded-md border border-gray-300 px-2 py-1 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="contact-linkedin"
            className="mb-1 block text-xs font-medium text-gray-600"
          >
            LinkedIn URL
          </label>
          <input
            id="contact-linkedin"
            value={linkedinUrl}
            onChange={(e) => setLinkedinUrl(e.target.value)}
            placeholder="https://linkedin.com/in/..."
            type="url"
            className="w-full rounded-md border border-gray-300 px-2 py-1 text-sm"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="contact-notes"
          className="mb-1 block text-xs font-medium text-gray-600"
        >
          Notes
        </label>
        <textarea
          id="contact-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Met at career fair, referred by..."
          rows={2}
          className="w-full rounded-md border border-gray-300 px-2 py-1 text-sm"
        />
      </div>

      {create.isError && (
        <p className="text-sm text-red-600">Failed to add contact. Please try again.</p>
      )}

      {showSuccess && (
        <p className="text-sm text-green-600">Contact added successfully!</p>
      )}

      <button
        type="submit"
        disabled={create.isPending}
        className="w-full rounded-md bg-blue-600 px-3 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50 sm:w-auto"
      >
        {create.isPending ? "Adding..." : "Add Contact"}
      </button>
    </form>
  );
}
