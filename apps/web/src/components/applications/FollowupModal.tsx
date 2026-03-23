import { useSuggestFollowup } from "../../hooks/use-ai";
import { useEffect } from "react";

interface FollowupModalProps {
  applicationId: string;
  onClose: () => void;
}

export default function FollowupModal({ applicationId, onClose }: FollowupModalProps) {
  const followup = useSuggestFollowup();

  useEffect(() => {
    followup.mutate({ application_id: applicationId });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applicationId]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div className="w-full max-w-lg rounded-lg bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <h2 className="mb-4 text-lg font-semibold text-gray-900">Follow-up Suggestion</h2>
        {followup.isPending ? (
          <p className="text-sm text-gray-500">Generating follow-up...</p>
        ) : followup.isError ? (
          <p className="text-sm text-red-600">Failed to generate follow-up.</p>
        ) : (
          <div className="mb-4">
            <p className="mb-2 text-sm font-medium text-gray-700">Subject: {followup.data?.subject}</p>
            <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-md bg-gray-50 p-4 text-sm text-gray-800">
              {followup.data?.body}
            </pre>
          </div>
        )}
        <div className="flex justify-end">
          <button onClick={onClose} className="rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
