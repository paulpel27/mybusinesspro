import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/neo/Inputs";
import LineEditor, { emptyLine } from "@/components/sales/LineEditor";
import { useData } from "@/lib/DataContext";
import { formatEUR } from "@/lib/format";
import { todayIso } from "@/lib/accounting";
import { QUOTE_STATUSES, nextQuoteNumber, paymentDueDate, quoteTotals } from "@/lib/sales";

export default function QuoteDialog({ open, onOpenChange, record }) {
  const { quotations, salesItems, save, logActivity } = useData();
  const [form, setForm] = useState({ number: "", contactName: "", description: "", date: todayIso(), validUntil: "", status: "draft", notes: "" });
  const [lines, setLines] = useState([emptyLine("3000")]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    if (record) {
      setForm({
        number: record.number,
        contactName: record.contactName,
        description: record.description || "",
        date: record.date,
        validUntil: record.validUntil || "",
        status: record.status === "invoiced" ? "accepted" : record.status,
        notes: record.notes || "",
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
      number: nextQuoteNumber(quotations),
      contactName: "",
      description: "",
      date: todayIso(),
      validUntil: paymentDueDate(todayIso(), 30),
      status: "draft",
      notes: "",
    });
    setLines([emptyLine("3000")]);
  }, [open, record, quotations]);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));
  const totals = quoteTotals({ lines });
  const cleanLines = lines.filter((line) => line.description || Number(line.price));

  const submit = async (event) => {
    event.preventDefault();
    if (!form.contactName.trim() || !form.number.trim()) {
      setError("A contact and a quotation number are required.");
      return;
    }
    if (cleanLines.length === 0) {
      setError("Add at least one quotation line.");
      return;
    }
    setSaving(true);
    try {
      const saved = await save("quotations", {
        ...(record || {}),
        ...form,
        contactName: form.contactName.trim(),
        number: form.number.trim(),
        lines: cleanLines,
        status: record?.status === "invoiced" ? "invoiced" : form.status,
      });
      await logActivity(`Quotation ${saved.number} saved for ${saved.contactName}`, "sales");
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="neo-panel neo-scroll max-h-[92dvh] overflow-y-auto border-0 p-6 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">{record ? "Edit quotation" : "New quotation"}</DialogTitle>
          <DialogDescription className="text-xs text-[color:var(--neo-ink-soft)]">
            Send the quotation, track whether it is accepted, and turn it into an invoice in one step.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Quotation number">
              <Input value={form.number} onChange={set("number")} required />
            </Field>
            <Field label="Status">
              <Select value={form.status} onChange={set("status")}>
                {Object.entries(QUOTE_STATUSES)
                  .filter(([value]) => value !== "invoiced")
                  .map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
              </Select>
            </Field>
            <Field label="Contact" className="sm:col-span-2">
              <Input value={form.contactName} onChange={set("contactName")} placeholder="Meridian Group" required />
            </Field>
            <Field label="Subject" className="sm:col-span-2">
              <Input value={form.description} onChange={set("description")} placeholder="Advisory and workshop" />
            </Field>
            <Field label="Quotation date">
              <Input type="date" value={form.date} onChange={set("date")} required />
            </Field>
            <Field label="Valid until">
              <Input type="date" value={form.validUntil} onChange={set("validUntil")} />
            </Field>
          </div>

          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--neo-ink-soft)]">Quotation lines</p>
            <LineEditor lines={lines} onChange={setLines} items={salesItems} />
          </div>

          <Field label="Notes">
            <Textarea value={form.notes} onChange={set("notes")} placeholder="Valid for 30 days." />
          </Field>

          <div className="rounded-2xl neo-inset-sm p-3 text-xs text-[color:var(--neo-ink-soft)]">
            Net <span className="font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(totals.net, 2)}</span> · VAT{" "}
            <span className="font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(totals.vat, 2)}</span> · Total{" "}
            <span className="font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(totals.total, 2)}</span>
          </div>

          {error ? <p className="text-xs font-medium text-[color:var(--neo-danger)]">{error}</p> : null}

          <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => onOpenChange(false)} className="neo-btn px-5 py-2.5 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="neo-btn neo-btn-accent px-6 py-2.5 text-sm font-semibold">
              {saving ? "Saving…" : record ? "Save quotation" : "Create quotation"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}