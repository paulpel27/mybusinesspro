import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import EmptyState from "@/components/neo/EmptyState";
import { formatEUR } from "@/lib/format";
import { AXIS_TICK, CHART_COLORS, CURSOR_FILL, GRID_STROKE, TOOLTIP_STYLE } from "@/components/dashboard/chartTheme";

export default function CashFlowChart({ series }) {
  if (!series.some((row) => row.inflow || row.outflow)) {
    return <EmptyState title="No cash movements yet" description="Book a paid invoice or expense to see money in and out." />;
  }

  return (
    <div className="text-[color:var(--neo-ink-soft)]">
      <div className="h-[190px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={series} margin={{ top: 6, right: 4, left: -20, bottom: 0 }} barGap={2}>
            <CartesianGrid vertical={false} stroke={GRID_STROKE} strokeDasharray="3 6" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={AXIS_TICK} />
            <YAxis tickLine={false} axisLine={false} tick={AXIS_TICK} tickFormatter={(value) => `${Math.round(value / 1000)}k`} />
            <Tooltip
              cursor={{ fill: CURSOR_FILL }}
              contentStyle={TOOLTIP_STYLE}
              itemStyle={{ color: "var(--neo-ink)" }}
              labelStyle={{ color: "var(--neo-ink-soft)" }}
              formatter={(value, name) => [formatEUR(value), name]}
            />
            <Bar dataKey="inflow" name="Money in" fill={CHART_COLORS.ok} radius={[6, 6, 2, 2]} maxBarSize={22} />
            <Bar dataKey="outflow" name="Money out" fill={CHART_COLORS.danger} radius={[6, 6, 2, 2]} maxBarSize={22} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-3 flex items-center gap-4 text-[11px]">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full" style={{ background: CHART_COLORS.ok }} /> Money in
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full" style={{ background: CHART_COLORS.danger }} /> Money out
        </span>
      </div>
    </div>
  );
}