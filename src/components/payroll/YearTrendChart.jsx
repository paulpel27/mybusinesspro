import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatEUR } from "@/lib/format";
import { AXIS_TICK, CURSOR_FILL, GRID_STROKE, TOOLTIP_STYLE } from "@/components/dashboard/chartTheme";

// One chart for the year trends: stacked bars, plain bars or a stacked area.
export default function YearTrendChart({ data, series, variant = "bar" }) {
  const isArea = variant === "area";
  const Chart = isArea ? AreaChart : BarChart;

  return (
    <div className="text-[color:var(--neo-ink-soft)]">
      <div className="h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <Chart data={data} margin={{ top: 6, right: 6, left: -14, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={GRID_STROKE} strokeDasharray="3 6" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={AXIS_TICK} interval={0} />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={AXIS_TICK}
              width={44}
              tickFormatter={(value) => `${Math.round(value / 1000)}k`}
            />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              itemStyle={{ color: "var(--neo-ink)" }}
              labelStyle={{ color: "var(--neo-ink-soft)" }}
              cursor={{ fill: CURSOR_FILL }}
              formatter={(value, name) => [formatEUR(value), name]}
            />
            {series.map((item, index) =>
              isArea ? (
                <Area
                  key={item.key}
                  type="monotone"
                  dataKey={item.key}
                  name={item.label}
                  stackId="year"
                  stroke={item.color}
                  fill={item.color}
                  fillOpacity={0.22}
                  strokeWidth={2.2}
                />
              ) : (
                <Bar
                  key={item.key}
                  dataKey={item.key}
                  name={item.label}
                  stackId="year"
                  fill={item.color}
                  maxBarSize={36}
                  radius={index === series.length - 1 ? [6, 6, 0, 0] : [0, 0, 0, 0]}
                />
              )
            )}
          </Chart>
        </ResponsiveContainer>
      </div>

      {series.length > 1 ? (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px]">
          {series.map((item) => (
            <span key={item.key} className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: item.color }} /> {item.label}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}