import { useState } from "react";
import type { Contact } from "@job-tracker/types";
import {
  useContacts,
  useDeleteContact,
  useUpdateContact,
} from "../../hooks/use-contacts";
import ContactForm from "./ContactForm";

interface ContactListProps {
  appId: string;
}

export default function ContactList({ appId }: ContactListProps) {
  const { data: contacts, isLoading, isError } = useContacts(appId);
  const deleteContact = useDeleteContact();
  const updateContact = useUpdateContact();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Contact>>({});
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: string; name: string } | null>(
    null,
  );

  const handleEdit = (contact: Contact) => {
    setEditingId(contact.id);
    setEditForm({
      name: contact.name,
      role: contact.role,
      email: contact.email,
      linkedin_url: contact.linkedin_url,
      notes: contact.notes,
    });
  };

  const handleSave = (id: string) => {
    updateContact.mutate(
      { id, body: editForm },
      {
        onSuccess: () => {
          setEditingId(null);
          setEditForm({});
        },
      },
    );
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditForm({});
  };

  return (
    <div>
      <h3 className="mb-3 text-sm font-semibold text-gray-900">Contacts</h3>

      {isError && <p className="mb-3 text-sm text-red-600">Failed to load contacts.</p>}

      {isLoading ? (
        <p className="mb-3 text-sm text-gray-500">Loading...</p>
      ) : (
        <>
          {(contacts ?? []).length === 0 && !isLoading && (
            <p className="mb-3 text-sm text-gray-400">
              No contacts yet. Add someone from the company below.
            </p>
          )}

          <div className="mb-3 space-y-2">
            {(contacts ?? []).map((c) =>
              editingId === c.id ? (
                <div
                  key={c.id}
                  className="rounded-md border border-blue-300 bg-blue-50 p-3"
                >
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div>
                      <label className="mb-0.5 block text-xs font-medium text-gray-700">
                        Name *
                      </label>
                      <input
                        value={editForm.name ?? ""}
                        onChange={(e) =>
                          setEditForm({ ...editForm, name: e.target.value })
                        }
                        className="w-full rounded-md border border-gray-300 px-2 py-1 text-sm"
                        required
                      />
                    </div>

                    <div>
                      <label className="mb-0.5 block text-xs font-medium text-gray-700">
                        Role
                      </label>
                      <input
                        value={editForm.role ?? ""}
                        onChange={(e) =>
                          setEditForm({ ...editForm, role: e.target.value })
                        }
                        className="w-full rounded-md border border-gray-300 px-2 py-1 text-sm"
                      />
                    </div>

                    <div>
                      <label className="mb-0.5 block text-xs font-medium text-gray-700">
                        Email
                      </label>
                      <input
                        type="email"
                        value={editForm.email ?? ""}
                        onChange={(e) =>
                          setEditForm({ ...editForm, email: e.target.value })
                        }
                        className="w-full rounded-md border border-gray-300 px-2 py-1 text-sm"
                      />
                    </div>

                    <div>
                      <label className="mb-0.5 block text-xs font-medium text-gray-700">
                        LinkedIn URL
                      </label>
                      <input
                        type="url"
                        value={editForm.linkedin_url ?? ""}
                        onChange={(e) =>
                          setEditForm({ ...editForm, linkedin_url: e.target.value })
                        }
                        className="w-full rounded-md border border-gray-300 px-2 py-1 text-sm"
                      />
                    </div>
                  </div>

                  <div className="mt-2">
                    <label className="mb-0.5 block text-xs font-medium text-gray-700">
                      Notes
                    </label>
                    <textarea
                      value={editForm.notes ?? ""}
                      onChange={(e) =>
                        setEditForm({ ...editForm, notes: e.target.value })
                      }
                      rows={2}
                      className="w-full rounded-md border border-gray-300 px-2 py-1 text-sm"
                    />
                  </div>

                  <div className="mt-2 flex gap-2">
                    <button
                      onClick={() => handleSave(c.id)}
                      disabled={updateContact.isPending || !editForm.name}
                      className="rounded-md bg-blue-600 px-3 py-1 text-xs text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      {updateContact.isPending ? "Saving..." : "Save"}
                    </button>
                    <button
                      onClick={handleCancel}
                      className="rounded-md border border-gray-300 px-3 py-1 text-xs text-gray-700 hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  key={c.id}
                  className="flex items-start justify-between rounded-md border border-gray-200 px-3 py-2"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-900">{c.name}</span>
                      {c.role && <span className="text-sm text-gray-500">{c.role}</span>}
                    </div>
                    {c.email && <p className="text-sm text-gray-500">{c.email}</p>}
                    {c.linkedin_url && (
                      <a
                        href={c.linkedin_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-blue-600 hover:underline"
                      >
                        LinkedIn →
                      </a>
                    )}
                    {c.notes && <p className="mt-1 text-xs text-gray-600">{c.notes}</p>}
                  </div>
                  <div className="ml-2 flex shrink-0 gap-2">
                    <button
                      onClick={() => handleEdit(c)}
                      className="text-xs text-blue-600 hover:text-blue-700"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => setDeleteConfirm({ id: c.id, name: c.name })}
                      className="text-xs text-red-500 hover:text-red-700"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ),
            )}
          </div>
        </>
      )}

      <ContactForm appId={appId} />

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
          onClick={() => setDeleteConfirm(null)}
        >
          <div
            className="w-full max-w-sm rounded-lg bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="mb-2 text-lg font-semibold text-gray-900">Delete Contact</h3>
            <p className="mb-4 text-sm text-gray-600">
              Are you sure you want to remove {deleteConfirm.name}? This cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  deleteContact.mutate(deleteConfirm.id);
                  setDeleteConfirm(null);
                }}
                className="rounded-md bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
