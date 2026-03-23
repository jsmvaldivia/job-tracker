import type { Application, ApplicationStatus } from "@job-tracker/types";
import ApplicationCard from "./ApplicationCard";
import { STATUS_LABELS, STATUS_COLORS } from "../../lib/utils";

interface KanbanColumnProps {
  status: ApplicationStatus;
  applications: Application[];
  onDragStart: (e: React.DragEvent, id: string) => void;
  onDrop: (e: React.DragEvent, status: ApplicationStatus) => void;
  isDragOver: boolean;
  onDragEnter: (status: ApplicationStatus) => void;
  onDragLeave: () => void;
  dragId: string | null;
}

export default function KanbanColumn({
  status,
  applications,
  onDragStart,
  onDrop,
  isDragOver,
  onDragEnter,
  onDragLeave,
  dragId,
}: KanbanColumnProps) {
  return (
    <div
      className={`flex min-w-[220px] flex-col rounded-lg p-3 transition-all duration-200 ease-in-out ${
        isDragOver ? "bg-blue-50 ring-2 ring-blue-400 ring-offset-2" : "bg-gray-100"
      }`}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => onDrop(e, status)}
      onDragEnter={() => onDragEnter(status)}
      onDragLeave={onDragLeave}
    >
      <div className="mb-3 flex items-center gap-2">
        <div className={`h-2.5 w-2.5 rounded-full ${STATUS_COLORS[status]}`} />
        <h3 className="text-sm font-medium text-gray-700">{STATUS_LABELS[status]}</h3>
        <span className="ml-auto text-xs text-gray-400">{applications.length}</span>
      </div>
      <div className="flex flex-col gap-2 transition-all duration-300 ease-out">
        {applications.map((app) => (
          <ApplicationCard
            key={app.id}
            application={app}
            onDragStart={onDragStart}
            isDragging={dragId === app.id}
          />
        ))}
      </div>
    </div>
  );
}
