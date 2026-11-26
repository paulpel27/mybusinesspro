import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ChevronRight, Plus, Wallet } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import Badge, { STATUS_TONES } from "@/components/neo/Badge";
import EmptyState from "@/components/neo/EmptyState";
import Loading from "@/components/neo/Loading";
import RunDialog from "@/components/payroll/RunDialog";
import { useData } from "@/lib/DataContext";
import { formatDate, formatEUR, formatMonth } from "@/lib/format";
import { RUN_STATUS_LABELS } from "@/lib/payroll";

export const Route = createFileRoute("/_authed/payroll/")({ component: PayrollPage });

function PayrollPage() {
  const { payrollRuns, ready } = useData();
  const [open, setOpen] = useState(false);
  const year = new Date().getFullYear();
  const yearRuns = payrollRuns.filter((run) => run.period.startsWith(String(year)));
  const ytdCost = yearRuns.reduce((sum, run) => sum + (run.employerCost || 0), 0);
  const ytdPayslips = yearRuns.reduce((sum, run) => sum + (run.employeeCount || 0), 0);
  const openRun = payrollRuns.find((run) => run.status === "draft" || run.status === "pending");

  if (!ready) return <Loading />;

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader eyebrow="Payroll" title="Payroll runs" description="Calculate, check, approve and pay the monthly payroll.">
        <button type="button" onClick={() => setOpen(true)} className="neo-btn neo-btn-accent px-5 py-3 text-sm font-semibold">
          <Plus className="h-4 w-4" /> New payroll run
        </button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label={`Employer cost ${year}`} value={formatEUR(ytdCost)} hint={`${yearRuns.length} runs this year`} icon={Wallet} />
        <Stat label="Payslips processed" value={ytdPayslips} hint={`Across ${yearRuns.length} payroll runs`} tone="neutral" />
        <Stat
          label="Open run"
          value={openRun ? formatMonth(openRun.period) : "None"}
          hint={openRun ? `Status: ${RUN_STATUS_LABELS[openRun.status] || openRun.status}` : "Everything is finalized"}
          tone={openRun ? "warn" : "ok"}
        />
      </div>

      <Section title="Run history" description="Newest period first. Open a run to review payslips and the journal.">
        {payrollRuns.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="No payroll runs yet"
            description="Create your first run to calculate gross to net for all active employees."
            action={
              <button type="button" onClick={() => setOpen(true)} className="neo-btn px-4 py-2 text-xs font-semibold">
                New payroll run
              </button>
            }
          />
        ) : (
          <ul className="space-y-1.5">
            {payrollRuns.map((run) => (
              <li key={run.id}>
                <Link
                  to="/payroll/$runId"
                  params={{ runId: run.id }}
                  className="flex items-center gap-3 rounded-2xl px-3 py-3 transition-colors hover:bg-white/50"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full neo-inset-sm text-[10px] font-semibold uppercase text-[color:var(--neo-ink)]">
                    {run.period.slice(5)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[color:var(--neo-ink)]">{formatMonth(run.period)}</p>
                    <p className="truncate text-[11px] text-[color:var(--neo-ink-soft)]">
                      {run.type === "holiday_allowance" ? "Holiday allowance" : "Regular payroll"} · {run.employeeCount} payslips · pay date {formatDate(run.payDate, "short")}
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
              </li>
            ))}
          </ul>
        )}
      </Section>

      <RunDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}