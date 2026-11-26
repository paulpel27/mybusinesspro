import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatEUR, formatNumber } from "@/lib/format";

const LEGEND = [
  { label: "Gross wages", color: "#4c63d2" },
  { label: "Employer pension", color: "#8b9bea" },
  { label: "Social premiums", color: "#c3cdf3" },
  { label: "Payslips", color: "#c4832a" },
];

export default function MonthlyCostChart({ months }) {
  return (
    <>
      <div className="h-[280px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={months} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="rgba(148,163,184,0.3)" strokeDasharray="3 6" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#6d788c" }} />
            <YAxis
              yAxisId="cost"
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 11, fill: "#9aa4b6" }}
              tickFormatter={(value) => `${Math.round(value / 1000)}k`}
            />
            <YAxis
              yAxisId="count"
              orientation="right"
              width={32}
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 11, fill: "#9aa4b6" }}
              allowDecimals={false}
            />
            <Tooltip
              cursor={{ fill: "rgba(76,99,210,0.06)" }}
              contentStyle={{ borderRadius: 14, border: "none", boxShadow: "0 12px 30px rgba(42,50,68,0.16)", fontSize: 12 }}
              formatter={(value, name) => (name === "Payslips" ? [formatNumber(value), name] : [formatEUR(value), name])}
            />
            <Bar yAxisId="cost" dataKey="gross" name="Gross wages" stackId="cost" fill="#4c63d2" maxBarSize={38} />
            <Bar yAxisId="cost" dataKey="pensionEmployer" name="Employer pension" stackId="cost" fill="#8b9bea" maxBarSize={38} />
            <Bar yAxisId="cost" dataKey="social" name="Social premiums" stackId="cost" fill="#c3cdf3" radius={[6, 6, 0, 0]} maxBarSize={38} />
            <Line
              yAxisId="count"
              type="monotone"
              dataKey="payslips"
              name="Payslips"
              stroke="#c4832a"
              strokeWidth={2}
              dot={{ r: 3, fill: "#c4832a", strokeWidth: 0 }}
              activeDot={{ r: 4 }}
            />
          </ComposedChart>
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