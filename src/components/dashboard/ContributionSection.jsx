import { useState } from "react";
import { cn } from "@/lib/utils";
import Section from "@/components/neo/Section";
import Badge from "@/components/neo/Badge";
import ContributionToggle from "@/components/dashboard/ContributionToggle";
import ContributionChart from "@/components/dashboard/ContributionChart";
import { CONTRIBUTION_PARTS, contributionSeries, contributionTotals } from "@/lib/contributions";
import { formatEUR, formatMonth } from "@/lib/format";

const MODES = [{ key: "all", label: "All" }, ...CONTRIBUTION_PARTS.map(({ key, label }) => ({ key, label }))];

export default function ContributionSection({ runs }) {
  const [mode, setMode] = useState("all");
  const series = contributionSeries(runs, 6);
  const latest = series[series.length - 1] || null;
  const totals = contributionTotals(series);
  const activeLabel = mode === "all" ? "All contributions" : CONTRIBUTION_PARTS.find((part) => part.key === mode)?.label;
  const headline = latest ? (mode === "all" ? latest.total : latest[mode]) : 0;

  return (
    <Section
      title="Wage tax, social security & pension"
      description="Monthly contributions from your calculated payroll runs. Pick a component to compare it over the last six months."
      action={<ContributionToggle value={mode} onChange={setMode} options={MODES} />}
    >
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <p className="font-heading text-[24px] font-semibold leading-none tnum text-[color:var(--neo-ink)]">
          {formatEUR(headline)}
        </p>
        <p className="text-[11px] text-[color:var(--neo-ink-soft)]">
          {latest ? `${formatMonth(latest.period)} · ${activeLabel}` : "No payroll run yet"}
        </p>
        {latest ? <Badge tone="accent">{formatEUR(totals[mode === "all" ? "total" : mode])} in six months</Badge> : null}
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        {CONTRIBUTION_PARTS.map((part) => (
          <button
            key={part.key}
            type="button"
            onClick={() => setMode(mode === part.key ? "all" : part.key)}
            aria-pressed={mode === part.key}
            className={cn(
              "rounded-2xl p-3 text-left transition",
              mode === part.key ? "neo-inset-sm" : "hover:bg-white/45"
            )}
          >
            <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">
              <span className="h-2 w-2 rounded-full" style={{ background: part.color }} />
              {part.label}
            </p>
            <p className="mt-1.5 font-heading text-base font-semibold tnum text-[color:var(--neo-ink)]">
              {formatEUR(latest ? latest[part.key] : 0)}
            </p>
            <p className="mt-0.5 text-[10px] leading-snug text-[color:var(--neo-ink-soft)]">
              {formatEUR(totals[part.key])} over six months
            </p>
          </button>
        ))}
      </div>

      <div className="mt-4">
        <ContributionChart series={series} mode={mode} />
      </div>
    </Section>
  );
}