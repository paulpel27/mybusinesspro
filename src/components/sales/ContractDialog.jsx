import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/neo/Inputs";
import LineEditor, { emptyLine } from "@/components/sales/LineEditor";
import { useData } from "@/lib/DataContext";
import { formatEUR } from "@/lib/format";
import { todayIso } from "@/lib/accounting";
import { CONTRACT_FREQUENCIES, quoteTotals } from "@/lib/sales";

export default function ContractDialog({ open, onOpenChange, record }) {
  const { salesItems, save, logActivity } = useData();
  const [form, setForm] = useState({
    customerName: "",
    description: "",
    frequency: "monthly",
    startDate: todayIso(),
    nextRunDate: todayIso(),
    paymentTermDays: 30,
    active: true,
  });
  const [lines, setLines] = useState([emptyLine("3000")]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    if (record) {
      setForm({
        customerName: record.customerName,
        description: record.description || "",
        frequency: record.frequency || "monthly",
        startDate: record.startDate || todayIso(),
        nextRunDate: record.nextRunDate || todayIso(),
        paymentTermDays: record.paymentTermDays ?? 30,
        active: record.active !== false,
      });
      setLines(
        (record.lines || []).map((line) => ({
          itemId: line.itemId || "",
          description: line.description || "",
          quantity: line.quantity,
          price: line.price,
          vatCode: line.vatCode || "21",
          accountCode: line.accountCode || "3000",
        }))
      );
      return;
    }
    setForm({
      customerName: "",
      description: "",
      frequency: "monthly",
      startDate: todayIso(),
      nextRunDate: todayIso(),
      paymentTermDays: 30,
      active: true,
    });
    setLines([emptyLine("3000")]);
  }, [open, record]);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));
  const totals = quoteTotals({ lines });
  const cleanLines = lines.filter((line) => line.description || Number(line.price));

  const submit = async (event) => {
    event.preventDefault();
    if (!form.customerName.trim()) {
      setError("A customer is required.");
      return;
    }
    if (cleanLines.length === 0) {
      setError("Add at least one contract line.");
      return;
    }
    setSaving(true);
    try {
      const saved = await save("contracts", {
        ...(record || {}),
        ...form,
        customerName: form.customerName.trim(),
        lines: cleanLines,
      });
      await logActivity(`Contract for ${saved.customerName} saved`, "sales");
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="neo-panel neo-scroll max-h-[92dvh] overflow-y-auto border-0 p-6 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">{record ? "Edit contract" : "New contract"}</DialogTitle>
          <DialogDescription className="text-xs text-[color:var(--neo-ink-soft)]">
            A contract prepares a draft invoice every period, so recurring work is billed without retyping.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Customer" className="sm:col-span-2">
              <Input value={form.customerName} onChange={set("customerName")} placeholder="Kade Holding B.V." required />
            </Field>
            <Field label="Description" className="sm:col-span-2">
              <Input value={form.description} onChange={set("description")} placeholder="Payroll outsourcing retainer" />
            </Field>
            <Field label="Frequency">
              <Select value={form.frequency} onChange={set("frequency")}>
                {Object.entries(CONTRACT_FREQUENCIES).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Payment term" hint="Days">
              <Input type="number" min="0" step="1" value={form.paymentTermDays} onChange={set("paymentTermDays")} />
            </Field>
            <Field label="Start date">
              <Input type="date" value={form.startDate} onChange={set("startDate")} required />
            </Field>
            <Field label="Next invoice date">
              <Input type="date" value={form.nextRunDate} onChange={set("nextRunDate")} required />
            </Field>
          </div>

          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--neo-ink-soft)]">Contract lines</p>
            <LineEditor lines={lines} onChange={setLines} items={salesItems} />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl neo-inset-sm p-3 text-xs">
            <label className="flex items-center gap-2 font-medium text-[color:var(--neo-ink)]">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[color:var(--neo-accent)]"
                checked={form.active}
                onChange={(event) => setForm((prev) => ({ ...prev, active: event.target.checked }))}
              />
              Contract is active
            </label>
            <span className="text-[color:var(--neo-ink-soft)]">
              Per invoice <span className="font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(totals.total, 2)}</span>
            </span>
          </div>

          {error ? <p className="text-xs font-medium text-[color:var(--neo-danger)]">{error}</p> : null}

          <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => onOpenChange(false)} className="neo-btn px-5 py-2.5 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="neo-btn neo-btn-accent px-6 py-2.5 text-sm font-semibold">
              {saving ? "Saving…" : record ? "Save contract" : "Create contract"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}