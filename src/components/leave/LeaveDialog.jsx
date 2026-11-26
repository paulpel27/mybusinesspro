import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/neo/Inputs";
import { useData } from "@/lib/DataContext";
import { LEAVE_TYPES, deductsBalance } from "@/lib/payroll";
import { daysBetween, formatNumber, fullName } from "@/lib/format";

export default function LeaveDialog({ open, onOpenChange }) {
  const { employees, settings, save, logActivity } = useData();
  const hoursPerDay = Number(settings?.hoursPerDay) || 8;
  const [form, setForm] = useState({ employeeId: "", type: "vacation", startDate: "", endDate: "", hours: "", reason: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm({
      employeeId: employees[0]?.id || "",
      type: "vacation",
      startDate: new Date().toISOString().slice(0, 10),
      endDate: new Date().toISOString().slice(0, 10),
      hours: "",
      reason: "",
    });
    setError("");
  }, [open, employees]);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));
  const days = daysBetween(form.startDate, form.endDate);

  const submit = async (event) => {
    event.preventDefault();
    if (!form.employeeId || !form.startDate || !form.endDate) {
      setError("Employee and dates are required.");
      return;
    }
    if (days <= 0) {
      setError("The end date must be on or after the start date.");
      return;
    }
    setSaving(true);
    try {
      const hours = Number(form.hours) || days * hoursPerDay;
      const saved = await save("leaveRequests", { ...form, hours, status: "pending" });
      const employee = employees.find((item) => item.id === saved.employeeId);
      await logActivity(`${fullName(employee)} requested ${formatNumber(hours / hoursPerDay, 1)} days of ${LEAVE_TYPES[saved.type].toLowerCase()}`, "leave");
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="neo-panel border-0 p-6 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">New leave request</DialogTitle>
          <DialogDescription className="text-xs text-[color:var(--neo-ink-soft)]">
            Vacation and special leave are deducted from the employee&apos;s balance once approved.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <Field label="Employee">
            <Select value={form.employeeId} onChange={set("employeeId")}>
              {employees.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {fullName(employee)} — {employee.functionTitle}
                </option>
              ))}
            </Select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Leave type">
              <Select value={form.type} onChange={set("type")}>
                {Object.entries(LEAVE_TYPES).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Hours" hint={`${formatNumber(days, 0)} day(s) at ${hoursPerDay} hours`}>
              <Input type="number" min="0" step="0.5" value={form.hours} onChange={set("hours")} placeholder={String(days * hoursPerDay)} />
            </Field>
            <Field label="From">
              <Input type="date" value={form.startDate} onChange={set("startDate")} required />
            </Field>
            <Field label="To">
              <Input type="date" value={form.endDate} onChange={set("endDate")} required />
            </Field>
          </div>
          <Field label="Reason">
            <Textarea value={form.reason} onChange={set("reason")} placeholder="Optional note for the approver" />
          </Field>
          {deductsBalance(form.type) ? (
            <p className="text-[11px] text-[color:var(--neo-ink-soft)]">This leave type deducts hours from the vacation balance.</p>
          ) : (
            <p className="text-[11px] text-[color:var(--neo-ink-soft)]">This leave type is registered without touching the vacation balance.</p>
          )}
          {error ? <p className="text-xs font-medium text-[color:var(--neo-danger)]">{error}</p> : null}

          <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => onOpenChange(false)} className="neo-btn px-5 py-2.5 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="neo-btn neo-btn-accent px-6 py-2.5 text-sm font-semibold">
              {saving ? "Submitting…" : "Submit request"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}