import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import EmptyState from "@/components/neo/EmptyState";
import { formatEUR } from "@/lib/format";
import { AXIS_TICK, CHART_COLORS, GRID_STROKE, TOOLTIP_STYLE } from "@/components/dashboard/chartTheme";

export default function PayrollCostChart({ series }) {
  if (series.length === 0) {
    return <EmptyState title="No payroll history yet" description="Your first calculated run appears here." />;
  }

  return (
    <div className="text-[color:var(--neo-ink-soft)]">
      <div className="h-[190px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={series} margin={{ top: 6, right: 4, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="payrollGross" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={CHART_COLORS.accent} stopOpacity={0.55} />
                <stop offset="100%" stopColor={CHART_COLORS.accent} stopOpacity={0.06} />
              </linearGradient>
              <linearGradient id="payrollPremiums" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={CHART_COLORS.violet} stopOpacity={0.6} />
                <stop offset="100%" stopColor={CHART_COLORS.violet} stopOpacity={0.08} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={GRID_STROKE} strokeDasharray="3 6" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={AXIS_TICK} />
            <YAxis tickLine={false} axisLine={false} tick={AXIS_TICK} tickFormatter={(value) => `${Math.round(value / 1000)}k`} />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              itemStyle={{ color: "var(--neo-ink)" }}
              labelStyle={{ color: "var(--neo-ink-soft)" }}
              formatter={(value, name) => [formatEUR(value), name]}
            />
            <Area
              type="monotone"
              dataKey="gross"
              name="Gross wages"
              stackId="cost"
              stroke={CHART_COLORS.accent}
              strokeWidth={2}
              fill="url(#payrollGross)"
            />
            <Area
              type="monotone"
              dataKey="premiums"
              name="Employer premiums"
              stackId="cost"
              stroke={CHART_COLORS.violet}
              strokeWidth={2}
              fill="url(#payrollPremiums)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-3 flex items-center gap-4 text-[11px]">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full" style={{ background: CHART_COLORS.accent }} /> Gross wages
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full" style={{ background: CHART_COLORS.violet }} /> Employer premiums
        </span>
      </div>
    </div>
  );
}