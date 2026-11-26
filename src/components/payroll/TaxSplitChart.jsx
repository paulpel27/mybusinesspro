import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatEUR, formatPercent } from "@/lib/format";

const COLORS = {
  "Net pay": "#2f9e7a",
  "Payroll tax": "#c94f66",
  "Pension (employee)": "#8b6fd6",
};

export default function TaxSplitChart({ rows, total }) {
  return (
    <>
      <div className="h-[210px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={rows} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={3} stroke="none">
              {rows.map((row) => (
                <Cell key={row.name} fill={COLORS[row.name] || "#4c63d2"} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{ borderRadius: 14, border: "none", boxShadow: "0 12px 30px rgba(42,50,68,0.16)", fontSize: 12 }}
              formatter={(value) => formatEUR(value)}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="mt-2 space-y-1.5 text-[11px]">
        {rows.map((row) => (
          <li key={row.name} className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[color:var(--neo-ink-soft)]">
              <span className="h-2 w-2 rounded-full" style={{ background: COLORS[row.name] || "#4c63d2" }} />
              {row.name}
            </span>
            <span className="tnum text-[color:var(--neo-ink)]">
              <span className="font-semibold">{formatEUR(row.value)}</span>
              <span className="ml-1.5 text-[color:var(--neo-ink-soft)]">
                {formatPercent(total ? (row.value / total) * 100 : 0)}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}