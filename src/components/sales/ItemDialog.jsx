import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/neo/Inputs";
import { useData } from "@/lib/DataContext";
import { todayIso } from "@/lib/accounting";
import { UNITS } from "@/lib/sales";
import { VAT_CATEGORIES, DEFAULT_VAT_CATEGORY, categoryFromVatCode } from "@/lib/vat";

export default function ItemDialog({ open, onOpenChange, record, items }) {
  const { ledgerAccounts, save } = useData();
  const [form, setForm] = useState({ code: "", name: "", description: "", unit: "hour", price: "", vatCategory: DEFAULT_VAT_CATEGORY, accountCode: "3000" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    if (record) {
      setForm({
        code: record.code,
        name: record.name,
        description: record.description || "",
        unit: record.unit || "hour",
        price: String(record.price ?? ""),
        vatCategory: categoryFromVatCode(record.vatCode),
        accountCode: record.accountCode || "3000",
      });
      return;
    }
    const highest = items.reduce((max, item) => {
      const match = String(item.code || "").match(/(\d+)$/);
      return match ? Math.max(max, Number(match[1])) : max;
    }, 0);
    setForm({
      code: `ITM-${String(highest + 1).padStart(2, "0")}`,
      name: "",
      description: "",
      unit: "hour",
      price: "",
      vatCategory: DEFAULT_VAT_CATEGORY,
      accountCode: "3000",
    });
  }, [open, record, items]);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));
  const revenueAccounts = ledgerAccounts.filter((account) => account.type === "revenue");

  const submit = async (event) => {
    event.preventDefault();
    const price = Number(form.price);
    if (!form.code.trim() || !form.name.trim()) {
      setError("A code and a name are required.");
      return;
    }
    if (!(price >= 0) || form.price === "") {
      setError("Enter a price.");
      return;
    }
    const clash = items.find((item) => item.code.toLowerCase() === form.code.trim().toLowerCase() && item.id !== record?.id);
    if (clash) {
      setError(`Item code ${form.code} already exists.`);
      return;
    }
    setSaving(true);
    try {
      const history = record?.priceHistory || [];
      const changed = !record || Number(record.price) !== price;
      await save("salesItems", {
        ...(record || {}),
        ...form,
        code: form.code.trim(),
        name: form.name.trim(),
        vatCode: VAT_CATEGORIES[form.vatCategory].vatCode,
        price,
        priceHistory: changed ? [...history, { date: todayIso(), price }] : history,
      });
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="neo-panel neo-scroll max-h-[92dvh] overflow-y-auto border-0 p-6 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">{record ? "Edit sales item" : "New sales item"}</DialogTitle>
          <DialogDescription className="text-xs text-[color:var(--neo-ink-soft)]">
            Items carry the price, VAT category and revenue account that invoices and contracts reuse.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Item code">
              <Input value={form.code} onChange={set("code")} required />
            </Field>
            <Field label="Unit">
              <Select value={form.unit} onChange={set("unit")}>
                {Object.entries(UNITS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Name" className="sm:col-span-2">
              <Input value={form.name} onChange={set("name")} placeholder="HR advisory" required />
            </Field>
            <Field label="Description" className="sm:col-span-2">
              <Textarea value={form.description} onChange={set("description")} placeholder="Consultancy per hour" />
            </Field>
            <Field label="Price per unit">
              <Input type="number" step="0.01" min="0" value={form.price} onChange={set("price")} required />
            </Field>
            <Field label="VAT category" hint={VAT_CATEGORIES[form.vatCategory]?.hint}>
              <Select value={form.vatCategory} onChange={set("vatCategory")}>
                {Object.entries(VAT_CATEGORIES).map(([value, meta]) => (
                  <option key={value} value={value}>
                    {meta.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Revenue account" className="sm:col-span-2">
              <Select value={form.accountCode} onChange={set("accountCode")}>
                {revenueAccounts.map((account) => (
                  <option key={account.code} value={account.code}>
                    {account.code} · {account.name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          {error ? <p className="text-xs font-medium text-[color:var(--neo-danger)]">{error}</p> : null}

          <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => onOpenChange(false)} className="neo-btn px-5 py-2.5 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="neo-btn neo-btn-accent px-6 py-2.5 text-sm font-semibold">
              {saving ? "Saving…" : record ? "Save item" : "Add item"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}