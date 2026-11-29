import { Link } from "@tanstack/react-router";
import { ChevronRight, FileText, Lock } from "lucide-react";
import Badge, { STATUS_TONES } from "@/components/neo/Badge";
import { formatDate, formatEUR, formatMonth } from "@/lib/format";
import { RUN_STATUS_LABELS, isRunLocked } from "@/lib/payroll";

export default function RunRow({ run, selected, onSelect, onDownloadPayslips }) {
  const locked = isRunLocked(run);

  return (
    <li className="flex items-center gap-1 rounded-2xl pr-2 transition-colors hover:bg-white/50">
      <span className="grid w-8 shrink-0 place-items-center">
        {locked ? (
          <Lock className="h-3.5 w-3.5 text-[color:var(--neo-ink-soft)]/60" aria-label="Finalized and locked" />
        ) : (
          <input
            type="checkbox"
            checked={selected}
            onChange={() => onSelect(run.id)}
            className="h-4 w-4 cursor-pointer rounded accent-[var(--neo-accent)]"
            aria-label={`Select payroll ${formatMonth(run.period)}`}
          />
        )}
      </span>
      <Link
        to="/payroll/$runId"
        params={{ runId: run.id }}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl px-2 py-3"
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full neo-inset-sm text-[10px] font-semibold uppercase text-[color:var(--neo-ink)]">
          {run.period.slice(5)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-[color:var(--neo-ink)]">{formatMonth(run.period)}</p>
          <p className="truncate text-[11px] text-[color:var(--neo-ink-soft)]">
            {run.type === "holiday_allowance" ? "Holiday allowance" : "Regular payroll"} · {run.employeeCount} payslips · pay date{" "}
            {formatDate(run.payDate, "short")}
          </p>
        </div>
        <div className="hidden w-24 text-right sm:block">
          <p className="text-sm font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(run.gross)}</p>
          <p className="text-[10px] text-[color:var(--neo-ink-soft)]">gross</p>
        </div>
        <div className="w-24 text-right">
          <p className="text-sm font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(run.net)}</p>
          <p className="text-[10px] text-[color:var(--neo-ink-soft)]">net</p>
        </div>
        <Badge tone={STATUS_TONES[run.status] || "neutral"}>{RUN_STATUS_LABELS[run.status] || run.status}</Badge>
        <ChevronRight className="h-4 w-4 shrink-0 text-[color:var(--neo-ink-soft)]" />
      </Link>
      {onDownloadPayslips ? (
        <button
          type="button"
          onClick={() => onDownloadPayslips(run)}
          className="neo-btn h-9 w-9 shrink-0"
          aria-label={`Download all payslips for ${formatMonth(run.period)}`}
          title="Download all payslips (PDF)"
        >
          <FileText className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </li>
  );
}