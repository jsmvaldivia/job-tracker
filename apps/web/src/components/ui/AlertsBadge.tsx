import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useApplications } from "../../hooks/use-applications";
import { computeActionAlerts, type ActionAlert } from "../../lib/dashboard";

function formatRelativeTime(daysUntilDue: number): string {
  if (daysUntilDue < 0) {
    const overdue = Math.abs(daysUntilDue);
    return overdue === 1 ? "1 day overdue" : `${overdue} days overdue`;
  }
  if (daysUntilDue === 0) return "Due today";
  if (daysUntilDue === 1) return "Due tomorrow";
  return `Due in ${daysUntilDue} days`;
}

export default function AlertsBadge() {
  const { data: applications } = useApplications();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const alerts = computeActionAlerts(applications ?? []);
  const hasOverdue = alerts.some((a) => a.type === "overdue");
  const overdueAlerts = alerts.filter((a) => a.type === "overdue");
  const dueSoonAlerts = alerts.filter((a) => a.type === "due_soon");

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  if (alerts.length === 0) return null;

  const handleItemClick = (alert: ActionAlert) => {
    setOpen(false);
    navigate(`/applications/${alert.application.id}`);
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className="relative rounded-md p-1.5 text-gray-600 hover:bg-gray-100 hover:text-gray-900"
        aria-label={`${alerts.length} action alerts`}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
          className="h-5 w-5"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0"
          />
        </svg>
        <span
          className={`absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white ${
            hasOverdue ? "bg-red-500" : "bg-amber-500"
          }`}
        >
          {alerts.length}
        </span>
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-80 rounded-lg border border-gray-200 bg-white shadow-lg">
          <div className="max-h-80 overflow-y-auto p-2">
            {overdueAlerts.length > 0 && (
              <>
                <p className="px-2 py-1 text-xs font-semibold text-red-600">Overdue</p>
                {overdueAlerts.map((alert) => (
                  <AlertItem
                    key={alert.application.id}
                    alert={alert}
                    onClick={handleItemClick}
                  />
                ))}
              </>
            )}
            {dueSoonAlerts.length > 0 && (
              <>
                <p className="px-2 py-1 text-xs font-semibold text-amber-600">Due Soon</p>
                {dueSoonAlerts.map((alert) => (
                  <AlertItem
                    key={alert.application.id}
                    alert={alert}
                    onClick={handleItemClick}
                  />
                ))}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function AlertItem({
  alert,
  onClick,
}: {
  alert: ActionAlert;
  onClick: (alert: ActionAlert) => void;
}) {
  return (
    <button
      onClick={() => onClick(alert)}
      className="w-full rounded-md px-2 py-1.5 text-left hover:bg-gray-50"
    >
      <p className="text-sm font-medium text-gray-900">
        {alert.application.company} — {alert.application.role}
      </p>
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-500">
          {alert.application.next_action}
        </span>
        <span
          className={`text-xs font-medium ${
            alert.type === "overdue" ? "text-red-600" : "text-amber-600"
          }`}
        >
          {formatRelativeTime(alert.daysUntilDue)}
        </span>
      </div>
    </button>
  );
}
