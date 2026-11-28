import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatEUR } from "@/lib/format";

export const DEPARTMENT_COLORS = ["#4c63d2", "#2f9e7a", "#c4832a", "#8b6fd6", "#c94f66", "#3f8fd0"];

export function departmentColor(index) {
  return DEPARTMENT_COLORS[index % DEPARTMENT_COLORS.length];
}

export default function DepartmentTrendChart({ months, departments, metric, metricLabel }) {
  const data = months.map((month) => {
    const row = { label: month.label };
    departments.forEach((department) => {
      row[department.name] = month.byDepartment[department.name]?.[metric] || 0;
    });
    return row;
  });

  return (
    <>
      <div className="h-[280px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="rgba(148,163,184,0.3)" strokeDasharray="3 6" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#6d788c" }} />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 11, fill: "#9aa4b6" }}
              tickFormatter={(value) => `${Math.round(value / 1000)}k`}
            />
            <Tooltip
              contentStyle={{ borderRadius: 14, border: "none", boxShadow: "0 12px 30px rgba(42,50,68,0.16)", fontSize: 12 }}
              formatter={(value, name) => [formatEUR(value), name]}
              labelFormatter={(label) => `${label} · ${metricLabel}`}
            />
            {departments.map((department, index) => (
              <Line
                key={department.name}
                type="monotone"
                dataKey={department.name}
                name={department.name}
                stroke={departmentColor(index)}
                strokeWidth={2.2}
                dot={{ r: 2.5, strokeWidth: 0, fill: departmentColor(index) }}
                activeDot={{ r: 4 }}
                connectNulls
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-[color:var(--neo-ink-soft)]">
        {departments.map((department, index) => (
          <span key={department.name} className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ background: departmentColor(index) }} />
            {department.name}
          </span>
        ))}
      </div>
    </>
  );
}