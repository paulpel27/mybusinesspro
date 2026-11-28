import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import EmptyState from "@/components/neo/EmptyState";
import { formatEUR } from "@/lib/format";
import { AXIS_TICK, CURSOR_FILL, GRID_STROKE, TOOLTIP_STYLE } from "@/components/dashboard/chartTheme";
import { CONTRIBUTION_PARTS } from "@/lib/contributions";

export default function ContributionChart({ series, mode }) {
  if (series.length === 0) {
    return (
      <EmptyState
        title="No contributions yet"
        description="Calculate a payroll run to see wage tax, social security and pension per month."
      />
    );
  }

  const parts = mode === "all" ? CONTRIBUTION_PARTS : CONTRIBUTION_PARTS.filter((part) => part.key === mode);

  return (
    <div className="text-[color:var(--neo-ink-soft)]">
      <div className="h-[200px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={series} margin={{ top: 6, right: 4, left: -20, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={GRID_STROKE} strokeDasharray="3 6" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={AXIS_TICK} />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={AXIS_TICK}
              tickFormatter={(value) => `${Math.round(value / 1000)}k`}
            />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              itemStyle={{ color: "var(--neo-ink)" }}
              labelStyle={{ color: "var(--neo-ink-soft)" }}
              cursor={{ fill: CURSOR_FILL }}
              formatter={(value, name) => [formatEUR(value), name]}
            />
            {parts.map((part, index) => (
              <Bar
                key={part.key}
                dataKey={part.key}
                name={part.label}
                stackId={mode === "all" ? "contributions" : undefined}
                fill={part.color}
                radius={index === parts.length - 1 ? [6, 6, 0, 0] : [0, 0, 0, 0]}
                maxBarSize={40}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>

      {mode === "all" ? (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px]">
          {CONTRIBUTION_PARTS.map((part) => (
            <span key={part.key} className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: part.color }} /> {part.label}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}