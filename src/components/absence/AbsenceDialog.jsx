import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/neo/Inputs";
import { useData } from "@/lib/DataContext";
import { ABSENCE_TYPES, todayIso } from "@/lib/absence";
import { formatDate, fullName } from "@/lib/format";

export default function AbsenceDialog({ open, onOpenChange, record }) {
  const { employees, save, logActivity } = useData();
  const [form, setForm] = useState({ employeeId: "", type: "sick", firstDay: "", expectedEnd: "", percentage: 100, cause: "", notes: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    if (record) {
      setForm({
        employeeId: record.employeeId,
        type: record.type || "sick",
        firstDay: record.firstDay || "",
        expectedEnd: record.expectedEnd || "",
        percentage: record.percentage ?? 100,
        cause: record.cause || "",
        notes: record.notes || "",
      });
      return;
    }
    setForm({
      employeeId: employees[0]?.id || "",
      type: "sick",
      firstDay: todayIso(),
      expectedEnd: "",
      percentage: 100,
      cause: "",
      notes: "",
    });
  }, [open, record, employees]);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    if (!form.employeeId || !form.firstDay) {
      setError("Employee and first day of absence are required.");
      return;
    }
    if (form.expectedEnd && form.expectedEnd < form.firstDay) {
      setError("The expected last day cannot be before the first day.");
      return;
    }
    setSaving(true);
    try {
      const saved = await save("absences", {
        ...(record || {}),
        ...form,
        percentage: Number(form.percentage) || 100,
        lastDay: record?.lastDay || "",
      });
      const employee = employees.find((item) => item.id === saved.employeeId);
      await logActivity(
        record
          ? `Absence case for ${fullName(employee)} updated`
          : `${ABSENCE_TYPES[saved.type] || "Sickness"} reported for ${fullName(employee)} from ${formatDate(saved.firstDay)}`,
        "absence"
      );
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="neo-panel neo-scroll max-h-[90dvh] overflow-y-auto border-0 p-6 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">{record ? "Edit absence case" : "Register absence"}</DialogTitle>
          <DialogDescription className="text-xs text-[color:var(--neo-ink-soft)]">
            A case runs until recovery is reported. Poortwachter milestones follow from the first day.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Employee" className="sm:col-span-2">
              <Select value={form.employeeId} onChange={set("employeeId")}>
                {employees.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {fullName(employee)} — {employee.functionTitle}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Absence type">
              <Select value={form.type} onChange={set("type")}>
                {Object.entries(ABSENCE_TYPES).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Sick percentage" hint="100% means fully unable to work">
              <Input type="number" min="0" max="100" step="5" value={form.percentage} onChange={set("percentage")} />
            </Field>
            <Field label="First day of absence">
              <Input type="date" value={form.firstDay} onChange={set("firstDay")} required />
            </Field>
            <Field label="Expected last day">
              <Input type="date" value={form.expectedEnd} onChange={set("expectedEnd")} />
            </Field>
          </div>
          <Field label="Cause">
            <Input value={form.cause} onChange={set("cause")} placeholder="Burnout symptoms" />
          </Field>
          <Field label="Notes">
            <Textarea value={form.notes} onChange={set("notes")} placeholder="Occupational health referral, adjustments at work…" />
          </Field>
          {error ? <p className="text-xs font-medium text-[color:var(--neo-danger)]">{error}</p> : null}

          <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => onOpenChange(false)} className="neo-btn px-5 py-2.5 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="neo-btn neo-btn-accent px-6 py-2.5 text-sm font-semibold">
              {saving ? "Saving…" : record ? "Save changes" : "Register absence"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}