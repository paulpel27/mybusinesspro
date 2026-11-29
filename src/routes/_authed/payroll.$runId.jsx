import { useState } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, CircleCheck, FileText, Lock, RefreshCw, RotateCcw, Send, ShieldCheck, Trash2, TriangleAlert, Wallet } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Surface from "@/components/neo/Surface";
import Badge, { STATUS_TONES } from "@/components/neo/Badge";
import EmptyState from "@/components/neo/EmptyState";
import Loading from "@/components/neo/Loading";
import PayslipPreviewDialog from "@/components/payroll/PayslipPreviewDialog";
import RunExportMenu from "@/components/payroll/RunExportMenu";
import { useData } from "@/lib/DataContext";
import { formatDate, formatEUR, formatMonth } from "@/lib/format";
import { RUN_STATUS_LABELS, buildJournalForRun, buildRun, isRunLocked, runChecks } from "@/lib/payroll";
import { downloadAllPayslipsPdf } from "@/lib/payslipPdf";

export const Route = createFileRoute("/_authed/payroll/$runId")({ component: RunDetail });

function CheckRow({ check }) {
  const tone = check.status === "ok" ? "text-[#2f9e7a]" : check.status === "warn" ? "text-[#c4832a]" : "text-[#c94f66]";
  const Icon = check.status === "ok" ? CircleCheck : TriangleAlert;
  return (
    <li className="flex items-start gap-3 rounded-xl px-2 py-2">
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${tone}`} />
      <div className="min-w-0">
        <p className="text-xs font-medium text-[color:var(--neo-ink)]">{check.label}</p>
        <p className="text-[11px] text-[color:var(--neo-ink-soft)]">{check.detail}</p>
      </div>
    </li>
  );
}

function RunDetail() {
  const { runId } = Route.useParams();
  const { payrollRuns, employees, journals, settings, ready, save, removeRecord, logActivity } = useData();
  const navigate = useNavigate();
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);

  if (!ready) return <Loading />;
  const run = payrollRuns.find((item) => item.id === runId);
  if (!run) {
    return (
      <div className="space-y-6">
        <Link to="/payroll" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[color:var(--neo-accent)]">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to payroll runs
        </Link>
        <Section>
          <EmptyState title="Run not found" description="This payroll run is no longer in your local workspace." />
        </Section>
      </div>
    );
  }

  const checks = runChecks(run, employees, settings || {});
  const warnings = checks.filter((check) => check.status !== "ok");
  const journal = journals.find((entry) => entry.id === `journal-${run.id}`) || buildJournalForRun(run, settings || {});
  const locked = isRunLocked(run);

  const recalculate = async () => {
    if (locked) return;
    setBusy(true);
    try {
      const next = buildRun({ period: run.period, employees, settings, type: run.type, id: run.id });
      await save("payrollRuns", { ...next, payDate: run.payDate, createdAt: run.createdAt });
      await logActivity(`Payroll run ${formatMonth(run.period)} recalculated`, "payroll");
    } finally {
      setBusy(false);
    }
  };

  const submitForApproval = async () => {
    setBusy(true);
    try {
      await save("payrollRuns", { ...run, status: "pending", submittedAt: new Date().toISOString() });
      await logActivity(`${formatMonth(run.period)} payroll submitted for approval`, "payroll");
    } finally {
      setBusy(false);
    }
  };

  const reopen = async () => {
    setBusy(true);
    try {
      await save("payrollRuns", { ...run, status: "draft", submittedAt: null });
      await logActivity(`${formatMonth(run.period)} payroll returned to draft`, "payroll");
    } finally {
      setBusy(false);
    }
  };

  const finalize = async () => {
    setBusy(true);
    try {
      const updated = await save("payrollRuns", { ...run, status: "finalized", finalizedAt: new Date().toISOString() });
      await save("journals", buildJournalForRun(updated, settings || {}));
      await logActivity(`Wage journal for ${formatMonth(run.period)} posted · payroll finalized`, "journal");
    } finally {
      setBusy(false);
    }
  };

  const markPaid = async () => {
    setBusy(true);
    try {
      await save("payrollRuns", { ...run, status: "paid", paidAt: new Date().toISOString() });
      await logActivity(`${formatMonth(run.period)} payroll marked as paid`, "payroll");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (locked) return;
    if (typeof window !== "undefined" && !window.confirm(`Delete the payroll run for ${formatMonth(run.period)}?`)) return;
    await removeRecord("payrollRuns", run.id);
    if (journal) await removeRecord("journals", journal.id);
    await logActivity(`Payroll run ${formatMonth(run.period)} deleted`, "payroll");
    navigate({ to: "/payroll" });
  };

  return (
    <div className="space-y-6 neo-rise">
      <Link to="/payroll" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[color:var(--neo-accent)]">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to payroll runs
      </Link>

      <PageHeader
        eyebrow={`Pay date ${formatDate(run.payDate)}`}
        title={`Payroll ${formatMonth(run.period)}`}
        description={`${run.type === "holiday_allowance" ? "Holiday allowance payout" : "Regular payroll"} · ${run.employeeCount} payslips · ${settings?.companyName || ""}`}
      >
        <Badge tone={STATUS_TONES[run.status] || "neutral"} className="px-3 py-1.5">
          {RUN_STATUS_LABELS[run.status] || run.status}
        </Badge>
        <button
          type="button"
          onClick={() => downloadAllPayslipsPdf({ run, employees, settings, runs: payrollRuns })}
          disabled={run.payslips.length === 0}
          className="neo-btn px-4 py-3 text-xs font-semibold"
        >
          <FileText className="h-3.5 w-3.5" /> All payslips (PDF)
        </button>
        <RunExportMenu run={run} employees={employees} settings={settings} runs={payrollRuns} />
        {run.status === "draft" ? (
          <>
            <button type="button" onClick={recalculate} disabled={busy} className="neo-btn px-4 py-3 text-xs font-semibold">
              <RefreshCw className={`h-3.5 w-3.5 ${busy ? "animate-spin" : ""}`} /> Recalculate
            </button>
            <button type="button" onClick={submitForApproval} disabled={busy} className="neo-btn neo-btn-accent px-5 py-3 text-xs font-semibold">
              <Send className="h-3.5 w-3.5" /> Submit for approval
            </button>
            <button type="button" onClick={remove} className="neo-btn px-4 py-3 text-xs font-semibold text-[color:var(--neo-danger)]">
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </button>
          </>
        ) : null}
        {run.status === "pending" ? (
          <>
            <button type="button" onClick={reopen} disabled={busy} className="neo-btn px-4 py-3 text-xs font-semibold">
              <RotateCcw className="h-3.5 w-3.5" /> Back to draft
            </button>
            <button type="button" onClick={finalize} disabled={busy} className="neo-btn neo-btn-accent px-5 py-3 text-xs font-semibold">
              <ShieldCheck className="h-3.5 w-3.5" /> Finalize payroll
            </button>
          </>
        ) : null}
        {run.status === "finalized" ? (
          <button type="button" onClick={markPaid} disabled={busy} className="neo-btn neo-btn-accent px-5 py-3 text-xs font-semibold">
            <Wallet className="h-3.5 w-3.5" /> Mark as paid
          </button>
        ) : null}
      </PageHeader>

      {locked ? (
        <div className="flex items-start gap-2 rounded-2xl neo-inset-sm px-4 py-3 text-[11px] leading-relaxed text-[color:var(--neo-ink-soft)]">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[color:var(--neo-accent)]" />
          <span>
            {run.finalizedAt ? `Finalized on ${formatDate(run.finalizedAt)}. ` : "This payroll is finalized. "}
            Amounts, payslips and the wage journal are locked and can no longer be edited.
          </span>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Gross wages", value: run.gross },
          { label: "Payroll tax", value: run.tax },
          { label: "Net to employees", value: run.net },
          { label: "Employer cost", value: run.employerCost, accent: true },
        ].map((item) => (
          <Surface key={item.label} className="p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[color:var(--neo-ink-soft)]">{item.label}</p>
            <p className={`mt-2 font-heading text-xl font-semibold tnum ${item.accent ? "text-[color:var(--neo-accent)]" : "text-[color:var(--neo-ink)]"}`}>
              {formatEUR(item.value)}
            </p>
          </Surface>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Section
          title="Run control"
          description="Automatic checks before the payroll is finalized."
          className="lg:col-span-2"
          action={<Badge tone={warnings.length ? "warn" : "ok"}>{warnings.length ? `${warnings.length} attention` : "All clear"}</Badge>}
        >
          <ul className="grid gap-1 sm:grid-cols-2">
            {checks.map((check) => (
              <CheckRow key={check.id} check={check} />
            ))}
          </ul>
        </Section>

        <Section title="Run details" description="Period, payment and accruals.">
          <div className="space-y-2 text-xs">
            {[
              ["Period", formatMonth(run.period)],
              ["Pay date", formatDate(run.payDate)],
              ["Payslips", String(run.employeeCount)],
              ["Holiday allowance accrued", formatEUR(run.holidayAccrual, 2)],
              ["Employer pension", formatEUR(run.pensionEmployer, 2)],
              ["Social premiums", formatEUR(run.socialEmployer, 2)],
              ["Submitted", run.submittedAt ? formatDate(run.submittedAt) : "Not yet"],
              ["Finalized", run.finalizedAt ? formatDate(run.finalizedAt) : "Not yet"],
              ["Paid", run.paidAt ? formatDate(run.paidAt) : "Not yet"],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-3 border-b border-white/50 pb-2 last:border-0">
                <span className="text-[color:var(--neo-ink-soft)]">{label}</span>
                <span className="text-right font-medium text-[color:var(--neo-ink)]">{value}</span>
              </div>
            ))}
          </div>
        </Section>
      </div>

      <Section title="Payslips" description="Tap a payslip to preview its PDF, then download or print it.">
        {run.payslips.length === 0 ? (
          <EmptyState title="No payslips in this run" description="No employees were employed in this period." />
        ) : (
          <div className="overflow-x-auto neo-scroll">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="text-[10px] uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">
                  <th className="pb-2 text-left font-semibold">Employee</th>
                  <th className="pb-2 text-right font-semibold">Gross</th>
                  <th className="pb-2 text-right font-semibold">Pension</th>
                  <th className="pb-2 text-right font-semibold">Tax</th>
                  <th className="pb-2 text-right font-semibold">Net</th>
                  <th className="pb-2 text-right font-semibold">Cost</th>
                </tr>
              </thead>
              <tbody>
                {run.payslips.map((slip) => (
                  <tr
                    key={slip.employeeId}
                    onClick={() => setSelected(slip)}
                    className="cursor-pointer border-t border-white/60 transition-colors hover:bg-white/40"
                  >
                    <td className="py-2.5">
                      <p className="font-medium text-[color:var(--neo-ink)]">{slip.name}</p>
                      <p className="text-[11px] text-[color:var(--neo-ink-soft)]">{slip.functionTitle || slip.department}</p>
                    </td>
                    <td className="py-2.5 text-right tnum text-[color:var(--neo-ink)]">{formatEUR(slip.gross, 2)}</td>
                    <td className="py-2.5 text-right tnum text-[color:var(--neo-ink-soft)]">-{formatEUR(slip.pensionEmployee, 2)}</td>
                    <td className="py-2.5 text-right tnum text-[color:var(--neo-ink-soft)]">-{formatEUR(slip.tax, 2)}</td>
                    <td className="py-2.5 text-right font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(slip.net, 2)}</td>
                    <td className="py-2.5 text-right tnum text-[color:var(--neo-ink-soft)]">{formatEUR(slip.employerCost, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <Section
        title="Wage journal"
        description={journal && journals.some((entry) => entry.id === journal.id) ? "Posted to the general ledger." : "Preview — posted when the payroll is finalized."}
        action={<Badge tone="accent">{journal.reference}</Badge>}
      >
        <div className="overflow-x-auto neo-scroll">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="text-[10px] uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">
                <th className="pb-2 text-left font-semibold">Account</th>
                <th className="pb-2 text-right font-semibold">Debit</th>
                <th className="pb-2 text-right font-semibold">Credit</th>
              </tr>
            </thead>
            <tbody>
              {journal.lines.map((line) => (
                <tr key={`${line.account}-${line.accountName}`} className="border-t border-white/60">
                  <td className="py-2 text-[color:var(--neo-ink)]">
                    <span className="mr-2 text-[11px] text-[color:var(--neo-ink-soft)]">{line.account}</span>
                    {line.accountName}
                  </td>
                  <td className="py-2 text-right tnum text-[color:var(--neo-ink)]">{line.debit ? formatEUR(line.debit, 2) : "—"}</td>
                  <td className="py-2 text-right tnum text-[color:var(--neo-ink)]">{line.credit ? formatEUR(line.credit, 2) : "—"}</td>
                </tr>
              ))}
              <tr className="border-t border-white/60 font-semibold">
                <td className="py-2 text-[color:var(--neo-ink)]">Total</td>
                <td className="py-2 text-right tnum text-[color:var(--neo-ink)]">{formatEUR(journal.debit, 2)}</td>
                <td className="py-2 text-right tnum text-[color:var(--neo-ink)]">{formatEUR(journal.credit, 2)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Section>

      <PayslipPreviewDialog
        open={Boolean(selected)}
        onOpenChange={(value) => setSelected(value ? selected : null)}
        run={run}
        slip={selected}
        employee={employees.find((employee) => employee.id === selected?.employeeId)}
        settings={settings}
        runs={payrollRuns}
      />
    </div>
  );
}