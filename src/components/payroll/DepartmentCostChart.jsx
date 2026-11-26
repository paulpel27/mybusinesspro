import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatEUR } from "@/lib/format";

export default function DepartmentCostChart({ rows }) {
  return (
    <div className="w-full" style={{ height: Math.max(180, rows.length * 46) }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 56, left: 0, bottom: 0 }}>
          <CartesianGrid horizontal={false} stroke="rgba(148,163,184,0.3)" strokeDasharray="3 6" />
          <XAxis type="number" hide />
          <YAxis
            type="category"
            dataKey="name"
            width={104}
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "#6d788c" }}
          />
          <Tooltip
            cursor={{ fill: "rgba(76,99,210,0.06)" }}
            contentStyle={{ borderRadius: 14, border: "none", boxShadow: "0 12px 30px rgba(42,50,68,0.16)", fontSize: 12 }}
            formatter={(value) => [formatEUR(value), "Employer cost"]}
          />
          <Bar dataKey="employerCost" name="Employer cost" fill="#4c63d2" radius={[0, 6, 6, 0]} barSize={18}>
            <LabelList
              dataKey="employerCost"
              position="right"
              formatter={(value) => formatEUR(value)}
              style={{ fontSize: 10, fill: "#6d788c" }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}