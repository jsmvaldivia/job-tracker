import { Link } from "react-router-dom";
import { useRecentEvents } from "../../hooks/use-events";
import { relativeTime } from "../../lib/utils";

export default function ActivityFeed() {
  const { data: events, isLoading } = useRecentEvents();

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <h2 className="mb-4 text-sm font-medium text-gray-600">Recent Activity</h2>
      {isLoading ? (
        <p className="text-sm text-gray-400">Loading...</p>
      ) : !events?.length ? (
        <p className="text-sm text-gray-400">No activity yet</p>
      ) : (
        <ul className="space-y-3">
          {events.map((event) => (
            <li key={event.id} className="flex items-start gap-3">
              <div className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-blue-500" />
              <div className="min-w-0">
                <p className="text-sm text-gray-800">{event.event}</p>
                <p className="text-xs text-gray-500">
                  <Link
                    to={`/applications/${event.application_id}`}
                    className="font-medium text-blue-600 hover:underline"
                  >
                    {event.company}
                  </Link>
                  {" · "}
                  {relativeTime(event.created_at)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
