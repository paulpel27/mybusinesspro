import { formatEUR, formatMonth } from "@/lib/format";
import { TOOLTIP_STYLE } from "@/components/dashboard/chartTheme";

export default function PayrollNetTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;

  const row = payload[0].payload;
  const rows = [
    { label: "Gross wages", value: row.gross },
    { label: "Employer premiums", value: row.premiums },
    { label: "Total employer cost", value: row.total, strong: true },
    { label: "Payroll tax withheld", value: row.tax },
    { label: "Net salary paid", value: row.net, strong: true },
  ];

  return (
    <div style={TOOLTIP_STYLE} className="min-w-[200px]">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[color:var(--neo-ink-soft)]">{formatMonth(row.period)}</p>
      <div className="mt-2 space-y-1">
        {rows.map((entry) => (
          <div key={entry.label} className="flex items-baseline justify-between gap-4">
            <span className="text-[11px] text-[color:var(--neo-ink-soft)]">{entry.label}</span>
            <span
              className={
                entry.strong
                  ? "text-[11px] font-semibold tnum text-[color:var(--neo-ink)]"
                  : "text-[11px] tnum text-[color:var(--neo-ink-soft)]"
              }
            >
              {formatEUR(entry.value, 2)}
            </span>
          </div>
        ))}
      </div>
      <div className="neo-divider my-1.5" />
      <p className="text-[10px] text-[color:var(--neo-ink-soft)]">
        {row.employeeCount === 1 ? "1 payslip in this run" : `${row.employeeCount} payslips in this run`}
      </p>
    </div>
  );
}