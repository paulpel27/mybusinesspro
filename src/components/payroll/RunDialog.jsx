import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/neo/Inputs";
import { useData } from "@/lib/DataContext";
import { buildRun, nextPeriodAfter } from "@/lib/payroll";
import { formatEUR, formatMonth } from "@/lib/format";

export default function RunDialog({ open, onOpenChange }) {
  const { employees, payrollRuns, settings, save, logActivity } = useData();
  const navigate = useNavigate();
  const latestPeriod = payrollRuns[0]?.period;
  const [period, setPeriod] = useState(latestPeriod ? nextPeriodAfter(latestPeriod) : new Date().toISOString().slice(0, 7));
  const [type, setType] = useState("regular");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const preview = useMemo(() => {
    if (!settings || !period) return null;
    return buildRun({ period, employees, settings, type });
  }, [employees, settings, period, type]);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    const clash = payrollRuns.some((run) => run.period === period && run.type === type);
    if (clash) {
      setError("A run for this period and type already exists.");
      return;
    }
    if (!preview || preview.employeeCount === 0) {
      setError("No employees are employed in this period.");
      return;
    }
    setSaving(true);
    try {
      const saved = await save("payrollRuns", preview);
      await logActivity(`Payroll run for ${formatMonth(period)} calculated`, "payroll");
      onOpenChange(false);
      navigate({ to: "/payroll/$runId", params: { runId: saved.id } });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="neo-panel border-0 p-6 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">New payroll run</DialogTitle>
          <DialogDescription className="text-xs text-[color:var(--neo-ink-soft)]">
            Calculates gross to net for every employee employed in the period.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <Field label="Pay period">
            <Input type="month" value={period} onChange={(event) => setPeriod(event.target.value)} required />
          </Field>
          <Field label="Run type">
            <Select value={type} onChange={(event) => setType(event.target.value)}>
              <option value="regular">Regular payroll</option>
              <option value="holiday_allowance">Holiday allowance payout</option>
            </Select>
          </Field>

          {preview ? (
            <div className="neo-inset rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs text-[color:var(--neo-ink-soft)]">
                <span>Payslips</span>
                <span className="font-semibold text-[color:var(--neo-ink)]">{preview.employeeCount}</span>
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-[color:var(--neo-ink-soft)]">
                <span>Gross wages</span>
                <span className="font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(preview.gross)}</span>
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-[color:var(--neo-ink-soft)]">
                <span>Net to employees</span>
                <span className="font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(preview.net)}</span>
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-[color:var(--neo-ink-soft)]">
                <span>Employer cost</span>
                <span className="font-semibold tnum text-[color:var(--neo-accent)]">{formatEUR(preview.employerCost)}</span>
              </div>
            </div>
          ) : null}

          {error ? <p className="text-xs font-medium text-[color:var(--neo-danger)]">{error}</p> : null}

          <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => onOpenChange(false)} className="neo-btn px-5 py-2.5 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="neo-btn neo-btn-accent px-6 py-2.5 text-sm font-semibold">
              {saving ? "Calculating…" : "Calculate run"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}