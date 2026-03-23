import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import type { Application } from "@job-tracker/types";
import { bucketByWeek } from "../../lib/dashboard";

interface WeeklyChartProps {
  applications: Application[];
}

export default function WeeklyChart({ applications }: WeeklyChartProps) {
  const buckets = bucketByWeek(applications, 7);
  const data = buckets.map((b) => ({ name: b.label, applications: b.count }));

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <h2 className="mb-4 text-sm font-medium text-gray-600">Weekly Applications</h2>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ left: 0, right: 10 }}>
          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
          <Tooltip />
          <Bar dataKey="applications" fill="#3b82f6" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
