import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import EmptyState from "@/components/neo/EmptyState";
import PayrollNetTooltip from "@/components/dashboard/PayrollNetTooltip";
import { AXIS_TICK, CHART_COLORS, GRID_STROKE } from "@/components/dashboard/chartTheme";

const LEGEND = [
  { label: "Gross wages", color: CHART_COLORS.accent },
  { label: "Employer premiums", color: CHART_COLORS.violet },
  { label: "Net salary", color: CHART_COLORS.ok },
];

export default function PayrollNetChart({ series, filtered = false }) {
  if (series.length === 0) {
    return (
      <EmptyState
        title={filtered ? "Nothing for this selection" : "No payroll history yet"}
        description={
          filtered
            ? "None of the recent payroll runs include payslips for this department or category."
            : "Your first calculated run appears here."
        }
      />
    );
  }

  return (
    <div className="text-[color:var(--neo-ink-soft)]">
      <div className="h-[250px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={series} margin={{ top: 8, right: 6, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id="payrollNetGross" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={CHART_COLORS.accent} stopOpacity={0.5} />
                <stop offset="100%" stopColor={CHART_COLORS.accent} stopOpacity={0.05} />
              </linearGradient>
              <linearGradient id="payrollNetPremiums" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={CHART_COLORS.violet} stopOpacity={0.55} />
                <stop offset="100%" stopColor={CHART_COLORS.violet} stopOpacity={0.06} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={GRID_STROKE} strokeDasharray="3 6" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={AXIS_TICK} />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={AXIS_TICK}
              tickFormatter={(value) => `${Math.round(value / 1000)}k`}
            />
            <Tooltip
              content={<PayrollNetTooltip />}
              cursor={{ stroke: CHART_COLORS.accent, strokeOpacity: 0.35, strokeDasharray: "4 4" }}
              wrapperStyle={{ outline: "none" }}
            />
            <Area
              type="monotone"
              dataKey="gross"
              name="Gross wages"
              stackId="cost"
              stroke={CHART_COLORS.accent}
              strokeWidth={2}
              fill="url(#payrollNetGross)"
            />
            <Area
              type="monotone"
              dataKey="premiums"
              name="Employer premiums"
              stackId="cost"
              stroke={CHART_COLORS.violet}
              strokeWidth={2}
              fill="url(#payrollNetPremiums)"
            />
            <Line
              type="monotone"
              dataKey="net"
              name="Net salary"
              stroke={CHART_COLORS.ok}
              strokeWidth={2.5}
              dot={{ r: 3, strokeWidth: 0, fill: CHART_COLORS.ok }}
              activeDot={{ r: 5, strokeWidth: 0, fill: CHART_COLORS.ok }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px]">
        {LEGEND.map((item) => (
          <span key={item.label} className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ background: item.color }} /> {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}