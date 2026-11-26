import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatEUR } from "@/lib/format";

const LEGEND = [
  { label: "Payroll tax", color: "#c94f66" },
  { label: "Pension (employee)", color: "#8b6fd6" },
  { label: "Pension (employer)", color: "#8b9bea" },
  { label: "Social premiums", color: "#c4832a" },
];

export default function TaxTrendChart({ months }) {
  return (
    <>
      <div className="h-[260px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={months} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="rgba(148,163,184,0.3)" strokeDasharray="3 6" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#6d788c" }} />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 11, fill: "#9aa4b6" }}
              tickFormatter={(value) => `${Math.round(value / 1000)}k`}
            />
            <Tooltip
              cursor={{ fill: "rgba(76,99,210,0.06)" }}
              contentStyle={{ borderRadius: 14, border: "none", boxShadow: "0 12px 30px rgba(42,50,68,0.16)", fontSize: 12 }}
              formatter={(value, name) => [formatEUR(value), name]}
            />
            <Bar dataKey="tax" name="Payroll tax" stackId="tax" fill="#c94f66" maxBarSize={38} />
            <Bar dataKey="pensionEmployee" name="Pension (employee)" stackId="tax" fill="#8b6fd6" maxBarSize={38} />
            <Bar dataKey="pensionEmployer" name="Pension (employer)" stackId="tax" fill="#8b9bea" maxBarSize={38} />
            <Bar dataKey="social" name="Social premiums" stackId="tax" fill="#c4832a" radius={[6, 6, 0, 0]} maxBarSize={38} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-[color:var(--neo-ink-soft)]">
        {LEGEND.map((item) => (
          <span key={item.label} className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ background: item.color }} />
            {item.label}
          </span>
        ))}
      </div>
    </>
  );
}