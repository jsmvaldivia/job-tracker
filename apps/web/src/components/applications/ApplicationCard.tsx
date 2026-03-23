import { useNavigate } from "react-router-dom";
import type { Application } from "@job-tracker/types";
import { getActionUrgency } from "../../lib/dashboard";

interface ApplicationCardProps {
  application: Application;
  onDragStart: (e: React.DragEvent, id: string) => void;
  isDragging: boolean;
}

const URGENCY_CARD_CLASSES = {
  overdue: "ring-2 ring-red-400",
  due_soon: "ring-2 ring-amber-400",
} as const;

const URGENCY_BADGE_CLASSES = {
  overdue: "bg-red-100 text-red-700",
  due_soon: "bg-amber-100 text-amber-700",
} as const;

export default function ApplicationCard({ application, onDragStart, isDragging }: ApplicationCardProps) {
  const navigate = useNavigate();
  const urgency = getActionUrgency(application.next_action_date);

  const handleDragStart = (e: React.DragEvent) => {
    onDragStart(e, application.id);

    // Create custom drag ghost with reduced opacity and slight rotation
    const dragImage = e.currentTarget.cloneNode(true) as HTMLElement;
    dragImage.style.opacity = "0.75";
    dragImage.style.transform = "rotate(3deg)";
    dragImage.style.position = "absolute";
    dragImage.style.top = "-1000px";
    document.body.appendChild(dragImage);

    e.dataTransfer.setDragImage(dragImage, 0, 0);

    // Clean up after browser captures the ghost image
    requestAnimationFrame(() => {
      document.body.removeChild(dragImage);
    });
  };

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      onClick={() => navigate(`/applications/${application.id}`)}
      className={`
        cursor-grab active:cursor-grabbing select-none
        rounded-lg border border-gray-200 bg-white p-3
        shadow-sm hover:shadow-md
        transition-all duration-200 ease-in-out
        ${isDragging ? "opacity-40 scale-95" : "opacity-100 scale-100"}
        ${urgency ? URGENCY_CARD_CLASSES[urgency] : ""}
      `}
    >
      <p className="font-medium text-gray-900 text-sm">{application.company}</p>
      <p className="text-xs text-gray-600 mt-0.5">{application.role}</p>
      <div className="mt-2 flex items-center justify-between">
        <span className="text-xs text-gray-400">
          {new Date(application.applied_at).toLocaleDateString()}
        </span>
        {application.next_action && (
          <span
            className={`rounded-full px-2 py-0.5 text-xs ${urgency ? URGENCY_BADGE_CLASSES[urgency] : "bg-amber-100 text-amber-700"}`}
          >
            {application.next_action}
          </span>
        )}
      </div>
    </div>
  );
}
