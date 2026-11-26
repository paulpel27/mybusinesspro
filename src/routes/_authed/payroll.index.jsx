import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Wallet } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import EmptyState from "@/components/neo/EmptyState";
import Loading from "@/components/neo/Loading";
import RunDialog from "@/components/payroll/RunDialog";
import RunRow from "@/components/payroll/RunRow";
import BulkRunActions from "@/components/payroll/BulkRunActions";
import { useData } from "@/lib/DataContext";
import { formatEUR, formatMonth } from "@/lib/format";
import { RUN_STATUS_LABELS } from "@/lib/payroll";

export const Route = createFileRoute("/_authed/payroll/")({ component: PayrollPage });

function PayrollPage() {
  const { payrollRuns, ready } = useData();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState([]);
  const year = new Date().getFullYear();
  const yearRuns = payrollRuns.filter((run) => run.period.startsWith(String(year)));
  const ytdCost = yearRuns.reduce((sum, run) => sum + (run.employerCost || 0), 0);
  const ytdPayslips = yearRuns.reduce((sum, run) => sum + (run.employeeCount || 0), 0);
  const openRun = payrollRuns.find((run) => run.status === "draft" || run.status === "pending");
  const selectable = payrollRuns.filter((run) => run.status === "draft" || run.status === "pending");
  const selectedRuns = selectable.filter((run) => selected.includes(run.id));
  const allSelected = selectable.length > 0 && selectedRuns.length === selectable.length;

  const toggle = (id) =>
    setSelected((ids) => (ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id]));
  const toggleAll = () => setSelected(allSelected ? [] : selectable.map((run) => run.id));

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

      <Section
        title="Run history"
        description="Newest period first. Tick runs to act on several at once."
        action={
          selectable.length > 1 ? (
            <button type="button" onClick={toggleAll} className="neo-btn px-3 py-2 text-xs font-semibold">
              {allSelected ? "Clear selection" : `Select open runs (${selectable.length})`}
            </button>
          ) : null
        }
      >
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
          <>
            <BulkRunActions runs={selectedRuns} onClear={() => setSelected([])} />
            <ul className="space-y-1.5">
              {payrollRuns.map((run) => (
                <RunRow
                  key={run.id}
                  run={run}
                  selected={selected.includes(run.id)}
                  onSelect={toggle}
                />
              ))}
            </ul>
          </>
        )}
      </Section>

      <RunDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}