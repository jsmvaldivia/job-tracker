import { useDraftCoverLetter } from "../../hooks/use-ai";
import { useEffect } from "react";

interface CoverLetterModalProps {
  applicationId: string;
  onClose: () => void;
}

export default function CoverLetterModal({ applicationId, onClose }: CoverLetterModalProps) {
  const draft = useDraftCoverLetter();

  useEffect(() => {
    draft.mutate({ application_id: applicationId });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applicationId]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div className="w-full max-w-lg rounded-lg bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <h2 className="mb-4 text-lg font-semibold text-gray-900">Cover Letter Draft</h2>
        {draft.isPending ? (
          <p className="text-sm text-gray-500">Generating cover letter...</p>
        ) : draft.isError ? (
          <p className="text-sm text-red-600">Failed to generate cover letter.</p>
        ) : (
          <pre className="mb-4 max-h-96 overflow-auto whitespace-pre-wrap rounded-md bg-gray-50 p-4 text-sm text-gray-800">
            {draft.data?.cover_letter}
          </pre>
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
