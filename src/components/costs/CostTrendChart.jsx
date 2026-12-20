import { useEffect, useState } from "react";
import { Bar, CartesianGrid, Cell, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import EmptyState from "@/components/neo/EmptyState";
import { formatEUR } from "@/lib/format";
import { AXIS_TICK, CHART_COLORS, GRID_STROKE, TOOLTIP_STYLE } from "@/components/dashboard/chartTheme";

// Monthly business costs against the monthly budget: bars are the spend, the
// line is the budget, and a month that went over turns red.
export default function CostTrendChart({ series, budget, onBudgetChange }) {
  const [draft, setDraft] = useState(budget ? String(budget) : "");

  useEffect(() => {
    setDraft(budget ? String(budget) : "");
  }, [budget]);

  const commit = () => {
    const next = Math.max(0, Number(draft) || 0);
    setDraft(next ? String(next) : "");
    if (next !== (Number(budget) || 0)) onBudgetChange(next);
  };

  const hasSpend = series.some((month) => month.total > 0);
  const overBudget = series.filter((month) => budget > 0 && month.total > budget).length;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[color:var(--neo-ink-soft)]">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ background: CHART_COLORS.accent }} /> Spend
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ background: CHART_COLORS.warn }} /> Budget
          </span>
          {overBudget > 0 ? (
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: CHART_COLORS.danger }} /> Over budget
            </span>
          ) : null}
        </div>

        <label className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-[color:var(--neo-ink-soft)]">
          Budget per month
          <span className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[color:var(--neo-ink-soft)]">€</span>
            <input
              type="number"
              min="0"
              step="50"
              inputMode="decimal"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onBlur={commit}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.currentTarget.blur();
              }}
              placeholder="0"
              className="neo-input w-28 py-2 pl-7 text-xs"
              aria-label="Monthly cost budget"
            />
          </span>
        </label>
      </div>

      {!hasSpend && !budget ? (
        <EmptyState title="No costs in this year yet" description="Log a cost and the monthly trend appears here against your budget." />
      ) : (
        <div className="h-[260px] w-full text-[color:var(--neo-ink-soft)]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={series} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={GRID_STROKE} strokeDasharray="3 6" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={AXIS_TICK} />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={AXIS_TICK}
                tickFormatter={(value) => (value >= 1000 ? `${Math.round(value / 1000)}k` : value)}
              />
              <Tooltip
                cursor={{ fill: "rgba(109, 132, 238, 0.08)" }}
                contentStyle={TOOLTIP_STYLE}
                itemStyle={{ color: "var(--neo-ink)" }}
                labelStyle={{ color: "var(--neo-ink-soft)" }}
                formatter={(value, name) => [formatEUR(value, 2), name]}
              />
              <Bar dataKey="total" name="Spend" radius={[6, 6, 0, 0]} maxBarSize={30}>
                {series.map((month) => (
                  <Cell
                    key={month.key}
                    fill={budget > 0 && month.total > budget ? CHART_COLORS.danger : CHART_COLORS.accent}
                  />
                ))}
              </Bar>
              {budget > 0 ? (
                <Line
                  type="monotone"
                  dataKey="budget"
                  name="Budget"
                  stroke={CHART_COLORS.warn}
                  strokeWidth={2}
                  strokeDasharray="5 4"
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              ) : null}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}