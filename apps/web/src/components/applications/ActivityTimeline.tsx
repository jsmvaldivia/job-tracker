import { useEvents } from "../../hooks/use-events";
import { relativeTime, groupEventsByDate, getEventType } from "../../lib/utils";

interface ActivityTimelineProps {
  appId: string;
}

function EventIcon({ type }: { type: string }) {
  const baseClasses = "h-4 w-4";

  if (type === "status") {
    return (
      <svg
        className={`${baseClasses} text-blue-500`}
        fill="currentColor"
        viewBox="0 0 20 20"
      >
        <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
      </svg>
    );
  }

  if (type === "contact") {
    return (
      <svg
        className={`${baseClasses} text-green-500`}
        fill="currentColor"
        viewBox="0 0 20 20"
      >
        <path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" />
      </svg>
    );
  }

  if (type === "note") {
    return (
      <svg
        className={`${baseClasses} text-yellow-500`}
        fill="currentColor"
        viewBox="0 0 20 20"
      >
        <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
      </svg>
    );
  }

  return <div className="h-2 w-2 rounded-full bg-blue-400" />;
}

export default function ActivityTimeline({ appId }: ActivityTimelineProps) {
  const { data: events, isLoading } = useEvents(appId);

  return (
    <div>
      <h3 className="mb-3 text-sm font-semibold text-gray-900">Activity</h3>
      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex gap-2 animate-pulse">
              <div className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-gray-200" />
              <div className="flex-1 space-y-1">
                <div className="h-4 w-3/4 rounded bg-gray-200" />
                <div className="h-3 w-1/4 rounded bg-gray-100" />
              </div>
            </div>
          ))}
        </div>
      ) : (events ?? []).length === 0 ? (
        <p className="text-sm text-gray-400">No activity yet</p>
      ) : (
        <div className="space-y-3">
          {Object.entries(groupEventsByDate(events ?? [])).map(([date, dateEvents]) => (
            <div key={date}>
              <h4 className="mb-1.5 text-xs font-medium text-gray-500">{date}</h4>
              <div className="space-y-2">
                {dateEvents.map((e) => (
                  <div key={e.id} className="flex items-start gap-2">
                    <div className="mt-0.5 shrink-0">
                      <EventIcon type={getEventType(e.event)} />
                    </div>
                    <div>
                      <p className="text-sm text-gray-700">{e.event}</p>
                      <p className="text-xs text-gray-400">{relativeTime(e.created_at)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
