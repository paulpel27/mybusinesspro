import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/neo/Inputs";
import ReceiptField from "@/components/costs/ReceiptField";
import { useData } from "@/lib/DataContext";
import { newId } from "@/lib/db";
import { COST_CATEGORIES, PAYMENT_METHODS, VAT_RATES, vatFor } from "@/lib/costs";
import { formatEUR } from "@/lib/format";
import { todayIso } from "@/lib/accounting";

const EMPTY = {
  date: "",
  supplier: "",
  description: "",
  category: "office",
  net: "",
  vat: "",
  vatRate: "21",
  paymentMethod: "bank",
  reference: "",
  notes: "",
};

export default function CostDialog({ open, onOpenChange, record }) {
  const { costReceipts, save, removeRecord, logActivity } = useData();
  const [form, setForm] = useState(EMPTY);
  const [receipt, setReceipt] = useState(null);
  const [removedReceiptId, setRemovedReceiptId] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    setRemovedReceiptId(null);
    if (record) {
      setForm({
        ...EMPTY,
        ...record,
        net: String(record.net ?? ""),
        vat: String(record.vat ?? ""),
        vatRate: record.vatRate === undefined || record.vatRate === null ? "custom" : String(record.vatRate),
      });
      const stored = costReceipts.find((row) => row.id === record.receiptId) || null;
      setReceipt(stored ? { ...stored, isNew: false } : null);
      return;
    }
    setForm({ ...EMPTY, date: todayIso() });
    setReceipt(null);
  }, [open, record, costReceipts]);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const setNet = (event) => {
    const net = event.target.value;
    setForm((prev) => ({ ...prev, net, vat: prev.vatRate === "custom" ? prev.vat : String(vatFor(net, prev.vatRate)) }));
  };

  const setRate = (event) => {
    const vatRate = event.target.value;
    setForm((prev) => ({ ...prev, vatRate, vat: vatRate === "custom" ? prev.vat : String(vatFor(prev.net, vatRate)) }));
  };

  const setVat = (event) => setForm((prev) => ({ ...prev, vat: event.target.value, vatRate: "custom" }));

  const changeReceipt = (picked) => {
    if (receipt && !receipt.isNew && receipt.id) setRemovedReceiptId(receipt.id);
    setReceipt({ ...picked, isNew: true });
  };

  const clearReceipt = () => {
    if (receipt && !receipt.isNew && receipt.id) setRemovedReceiptId(receipt.id);
    setReceipt(null);
  };

  const submit = async (event) => {
    event.preventDefault();
    const net = Number(form.net) || 0;
    const vat = Number(form.vat) || 0;
    if (!form.date) {
      setError("Pick the date printed on the receipt.");
      return;
    }
    if (!form.description.trim() && !form.supplier.trim()) {
      setError("Add a description or a supplier so the cost is recognisable.");
      return;
    }
    if (net + vat <= 0) {
      setError("Enter the amount of the cost.");
      return;
    }
    setSaving(true);
    try {
      const costId = record?.id || newId("costs");
      if (removedReceiptId) await removeRecord("costReceipts", removedReceiptId);

      let receiptId = "";
      if (receipt?.isNew) {
        receiptId = newId("rcp");
        await save("costReceipts", {
          id: receiptId,
          costId,
          name: receipt.name,
          type: receipt.type,
          dataUrl: receipt.dataUrl,
          createdAt: new Date().toISOString(),
        });
      } else if (receipt?.id) {
        receiptId = receipt.id;
      }

      await save("costs", {
        ...(record || {}),
        ...form,
        id: costId,
        supplier: form.supplier.trim(),
        description: form.description.trim(),
        net,
        vat,
        vatRate: form.vatRate === "custom" ? null : Number(form.vatRate),
        receiptId,
      });
      await logActivity(
        `${record ? "Updated" : "Logged"} cost ${form.description.trim() || form.supplier.trim()} (${formatEUR(net + vat, 2)})`,
        "costs"
      );
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  const total = (Number(form.net) || 0) + (Number(form.vat) || 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="neo-panel neo-scroll max-h-[92dvh] overflow-y-auto border-0 p-6 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">{record ? "Edit cost" : "New cost"}</DialogTitle>
          <DialogDescription className="text-xs text-[color:var(--neo-ink-soft)]">
            Log what you spent, its category and the VAT, and attach the receipt for your tax file.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Date">
              <Input type="date" value={form.date} onChange={set("date")} required />
            </Field>
            <Field label="Supplier">
              <Input value={form.supplier} onChange={set("supplier")} placeholder="KPN Zakelijk" />
            </Field>
            <Field label="Description" className="sm:col-span-2">
              <Input value={form.description} onChange={set("description")} placeholder="Internet and telephony, December" />
            </Field>
            <Field label="Category">
              <Select value={form.category} onChange={set("category")}>
                {Object.entries(COST_CATEGORIES).map(([value, category]) => (
                  <option key={value} value={value}>
                    {category.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Paid by">
              <Select value={form.paymentMethod} onChange={set("paymentMethod")}>
                {Object.entries(PAYMENT_METHODS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Amount excl. VAT">
              <Input type="number" step="0.01" min="0" value={form.net} onChange={setNet} placeholder="0,00" />
            </Field>
            <Field label="VAT rate">
              <Select value={form.vatRate} onChange={setRate}>
                {VAT_RATES.map((rate) => (
                  <option key={rate} value={String(rate)}>
                    {rate}%
                  </option>
                ))}
                <option value="custom">Enter VAT myself</option>
              </Select>
            </Field>
            <Field label="VAT amount" hint="Filled in from the rate; adjust it if the receipt differs.">
              <Input type="number" step="0.01" min="0" value={form.vat} onChange={setVat} placeholder="0,00" />
            </Field>
            <Field label="Invoice or receipt number">
              <Input value={form.reference} onChange={set("reference")} placeholder="2026-0114" />
            </Field>
            <Field label="Notes" className="sm:col-span-2">
              <Textarea value={form.notes} onChange={set("notes")} placeholder="What it was for, or who attended." />
            </Field>
            <div className="sm:col-span-2">
              <ReceiptField value={receipt} onChange={changeReceipt} onRemove={clearReceipt} />
            </div>
          </div>

          <p className="text-xs text-[color:var(--neo-ink-soft)]">
            Total including VAT <span className="font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(total, 2)}</span>
          </p>

          {error ? <p className="text-xs font-medium text-[color:var(--neo-danger)]">{error}</p> : null}

          <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => onOpenChange(false)} className="neo-btn px-5 py-2.5 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="neo-btn neo-btn-accent px-6 py-2.5 text-sm font-semibold">
              {saving ? "Saving…" : record ? "Save cost" : "Log cost"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}