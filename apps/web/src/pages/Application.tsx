import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useApplication, useDeleteApplication } from "../hooks/use-applications";
import ApplicationForm from "../components/applications/ApplicationForm";
import ContactList from "../components/contacts/ContactList";
import ActivityTimeline from "../components/applications/ActivityTimeline";
import CoverLetterModal from "../components/applications/CoverLetterModal";
import FollowupModal from "../components/applications/FollowupModal";

export default function Application() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: application, isLoading } = useApplication(id!);
  const deleteApp = useDeleteApplication();
  const [showCoverLetter, setShowCoverLetter] = useState(false);
  const [showFollowup, setShowFollowup] = useState(false);

  if (isLoading) {
    return <div className="text-center text-gray-500 py-12">Loading...</div>;
  }

  if (!application) {
    return <div className="text-center text-gray-500 py-12">Application not found</div>;
  }

  const handleDelete = () => {
    if (confirm("Delete this application?")) {
      deleteApp.mutate(id!, { onSuccess: () => navigate("/") });
    }
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <button
            onClick={() => navigate("/")}
            className="text-sm text-gray-500 hover:text-gray-700"
          >
            &larr; Back to Board
          </button>
          <h1 className="mt-1 text-xl font-semibold text-gray-900">
            {application.company} — {application.role}
          </h1>
        </div>
        <button
          onClick={handleDelete}
          className="rounded-md border border-red-300 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50"
        >
          Delete
        </button>
      </div>

      <div className="mb-4 flex gap-2">
        <button
          onClick={() => setShowCoverLetter(true)}
          className="rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
        >
          Draft Cover Letter
        </button>
        <button
          onClick={() => setShowFollowup(true)}
          className="rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
        >
          Suggest Follow-up
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="rounded-lg border border-gray-200 bg-white p-6">
            <ApplicationForm application={application} />
          </div>
        </div>
        <div className="space-y-6">
          <div className="rounded-lg border border-gray-200 bg-white p-4">
            <ContactList appId={id!} />
          </div>
          <div className="rounded-lg border border-gray-200 bg-white p-4">
            <ActivityTimeline appId={id!} />
          </div>
        </div>
      </div>

      {showCoverLetter && (
        <CoverLetterModal applicationId={id!} onClose={() => setShowCoverLetter(false)} />
      )}
      {showFollowup && (
        <FollowupModal applicationId={id!} onClose={() => setShowFollowup(false)} />
      )}
    </div>
  );
}
