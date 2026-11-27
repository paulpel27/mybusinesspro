import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import EmptyState from "@/components/neo/EmptyState";
import { formatEUR } from "@/lib/format";
import { CHART_COLORS, TOOLTIP_STYLE } from "@/components/dashboard/chartTheme";

export default function OutstandingChart({ buckets }) {
  const rows = [
    { name: "Not due", value: buckets.current, color: CHART_COLORS.ok },
    { name: "1–30 days", value: buckets.d30, color: CHART_COLORS.accent },
    { name: "31–60 days", value: buckets.d60, color: CHART_COLORS.warn },
    { name: "60+ days", value: buckets.older, color: CHART_COLORS.danger },
  ].filter((row) => row.value > 0);

  if (rows.length === 0) {
    return <EmptyState title="No open invoices" description="Every sales invoice has been paid." />;
  }

  return (
    <div className="text-[color:var(--neo-ink-soft)]">
      <div className="h-[168px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={rows} dataKey="value" nameKey="name" innerRadius={50} outerRadius={76} paddingAngle={3} stroke="none">
              {rows.map((row) => (
                <Cell key={row.name} fill={row.color} />
              ))}
            </Pie>
            <Tooltip contentStyle={TOOLTIP_STYLE} itemStyle={{ color: "var(--neo-ink)" }} formatter={(value) => formatEUR(value)} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="mt-3 space-y-1.5 text-[11px]">
        {rows.map((row) => (
          <li key={row.name} className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: row.color }} /> {row.name}
            </span>
            <span className="tnum font-semibold text-[color:var(--neo-ink)]">{formatEUR(row.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}