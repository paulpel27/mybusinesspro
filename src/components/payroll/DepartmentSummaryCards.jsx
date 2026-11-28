import Surface from "@/components/neo/Surface";
import { formatEUR, formatNumber, formatPercent } from "@/lib/format";

export default function DepartmentSummaryCards({ rows }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {rows.map((row) => (
        <Surface key={row.name} className="p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate font-heading text-sm font-semibold text-[color:var(--neo-ink)]">{row.name}</p>
              <p className="mt-0.5 text-[11px] text-[color:var(--neo-ink-soft)]">
                {formatNumber(row.employees)} {row.employees === 1 ? "person" : "people"} · {formatNumber(row.months)}{" "}
                {row.months === 1 ? "month" : "months"}
              </p>
            </div>
            <span className="chip chip-neutral tnum">{formatPercent(row.share, 0)}</span>
          </div>

          <p className="mt-3 font-heading text-[22px] font-semibold tnum text-[color:var(--neo-ink)]">
            {formatEUR(row.employerCost)}
          </p>
          <p className="text-[11px] text-[color:var(--neo-ink-soft)]">Total employer cost</p>

          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#dfe4ee]">
            <div className="h-full rounded-full bg-[color:var(--neo-accent)]" style={{ width: `${Math.min(100, row.share)}%` }} />
          </div>

          <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[color:var(--neo-ink-soft)]">Gross</dt>
              <dd className="tnum font-semibold text-[color:var(--neo-ink)]">{formatEUR(row.gross)}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[color:var(--neo-ink-soft)]">Net paid</dt>
              <dd className="tnum font-semibold text-[color:var(--neo-ink)]">{formatEUR(row.net)}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[color:var(--neo-ink-soft)]">Tax</dt>
              <dd className="tnum font-semibold text-[color:var(--neo-ink)]">{formatEUR(row.tax)}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[color:var(--neo-ink-soft)]">Premiums</dt>
              <dd className="tnum font-semibold text-[color:var(--neo-ink)]">{formatEUR(row.premiums)}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[color:var(--neo-ink-soft)]">Avg / month</dt>
              <dd className="tnum font-semibold text-[color:var(--neo-ink)]">{formatEUR(row.averageMonthly)}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[color:var(--neo-ink-soft)]">Tax rate</dt>
              <dd className="tnum font-semibold text-[color:var(--neo-ink)]">{formatPercent(row.taxRate)}</dd>
            </div>
          </dl>
        </Surface>
      ))}
    </div>
  );
}