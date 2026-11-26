import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/neo/Inputs";
import { useData } from "@/lib/DataContext";
import { EXPENSE_CATEGORIES } from "@/lib/payroll";
import { formatEUR, fullName } from "@/lib/format";

export default function ExpenseDialog({ open, onOpenChange }) {
  const { employees, save, logActivity } = useData();
  const [form, setForm] = useState({ employeeId: "", date: "", category: "travel", description: "", amount: "", vat: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm({
      employeeId: employees[0]?.id || "",
      date: new Date().toISOString().slice(0, 10),
      category: "travel",
      description: "",
      amount: "",
      vat: "",
    });
    setError("");
  }, [open, employees]);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    if (!form.employeeId || !form.description.trim() || !(Number(form.amount) > 0)) {
      setError("Employee, description and an amount above zero are required.");
      return;
    }
    setSaving(true);
    try {
      const saved = await save("expenses", {
        ...form,
        amount: Number(form.amount),
        vat: Number(form.vat) || 0,
        status: "submitted",
      });
      const employee = employees.find((item) => item.id === saved.employeeId);
      await logActivity(`${fullName(employee)} submitted a claim of ${formatEUR(saved.amount, 2)}`, "expense");
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="neo-panel border-0 p-6 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">New expense claim</DialogTitle>
          <DialogDescription className="text-xs text-[color:var(--neo-ink-soft)]">
            Approved claims can be reimbursed and are posted to the wage journal.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <Field label="Employee">
            <Select value={form.employeeId} onChange={set("employeeId")}>
              {employees.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {fullName(employee)}
                </option>
              ))}
            </Select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Date">
              <Input type="date" value={form.date} onChange={set("date")} required />
            </Field>
            <Field label="Category">
              <Select value={form.category} onChange={set("category")}>
                {Object.entries(EXPENSE_CATEGORIES).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Amount incl. VAT">
              <Input type="number" min="0" step="0.01" value={form.amount} onChange={set("amount")} placeholder="0,00" required />
            </Field>
            <Field label="VAT included">
              <Input type="number" min="0" step="0.01" value={form.vat} onChange={set("vat")} placeholder="0,00" />
            </Field>
          </div>
          <Field label="Description">
            <Textarea value={form.description} onChange={set("description")} placeholder="Client visit Rotterdam — 128 km" required />
          </Field>
          {error ? <p className="text-xs font-medium text-[color:var(--neo-danger)]">{error}</p> : null}

          <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => onOpenChange(false)} className="neo-btn px-5 py-2.5 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="neo-btn neo-btn-accent px-6 py-2.5 text-sm font-semibold">
              {saving ? "Submitting…" : "Submit claim"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}