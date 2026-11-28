import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/neo/Inputs";
import LineEditor, { emptyLine } from "@/components/sales/LineEditor";
import { useData } from "@/lib/DataContext";
import { formatEUR } from "@/lib/format";
import { buildInvoiceEntries, documentTotals, invoiceLines, nextInvoiceNumber, todayIso } from "@/lib/accounting";
import { paymentDueDate } from "@/lib/sales";
import { invoiceNumberingEnabled, nextInvoiceNumberFor, sequenceFromNumber } from "@/lib/invoiceNumbering";

export default function InvoiceDialog({ open, onOpenChange, record, type = "sales" }) {
  const { ledgerInvoices, ledgerEntries, salesItems, save, removeRecord, logActivity, settings, saveSettings } = useData();
  const autoNumbering = invoiceNumberingEnabled(settings);
  const [form, setForm] = useState({
    type,
    number: "",
    contactName: "",
    date: todayIso(),
    paymentTermDays: 30,
    dueDate: "",
    status: "draft",
    notes: "",
  });
  const [lines, setLines] = useState([emptyLine("3000")]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    if (record) {
      setForm({
        type: record.type,
        number: record.number,
        contactName: record.contactName,
        date: record.date,
        paymentTermDays: record.paymentTermDays ?? 30,
        dueDate: record.dueDate || "",
        status: record.status === "paid" ? "paid" : record.status === "draft" ? "draft" : "open",
        notes: record.notes || "",
      });
      setLines(
        invoiceLines(record).map((line) => ({
          itemId: line.itemId,
          description: line.description,
          quantity: line.quantity,
          price: line.price,
          vatCode: line.vatCode,
          accountCode: line.accountCode,
        }))
      );
      return;
    }
    const term = 30;
    setForm({
      type,
      number:
        type === "sales" && autoNumbering
          ? nextInvoiceNumberFor(settings, ledgerInvoices).number
          : nextInvoiceNumber(ledgerInvoices, type),
      contactName: "",
      date: todayIso(),
      paymentTermDays: term,
      dueDate: paymentDueDate(todayIso(), term),
      status: "draft",
      notes: "",
    });
    setLines([emptyLine(type === "sales" ? "3000" : "4600")]);
  }, [open, record, type, ledgerInvoices]);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));
  const setTerm = (event) => {
    const term = event.target.value;
    setForm((prev) => ({ ...prev, paymentTermDays: term, dueDate: paymentDueDate(prev.date, term) }));
  };
  const setDate = (event) => {
    const date = event.target.value;
    setForm((prev) => ({ ...prev, date, dueDate: paymentDueDate(date, prev.paymentTermDays) }));
  };

  const totals = documentTotals({ type: form.type, lines });
  const cleanLines = lines.filter((line) => line.description || Number(line.price));

  const submit = async (event) => {
    event.preventDefault();
    if (!form.contactName.trim() || !form.number.trim()) {
      setError("A contact and an invoice number are required.");
      return;
    }
    if (cleanLines.length === 0) {
      setError("Add at least one invoice line with a description and a price.");
      return;
    }
    setSaving(true);
    try {
      const saved = await save("ledgerInvoices", {
        ...(record || {}),
        ...form,
        contactName: form.contactName.trim(),
        number: form.number.trim(),
        lines: cleanLines,
        netAmount: totals.net,
        paidDate: form.status === "paid" ? record?.paidDate || form.date : "",
      });
      for (const entry of ledgerEntries.filter((item) => item.sourceId === saved.id)) {
        await removeRecord("ledgerEntries", entry.id);
      }
      for (const entry of buildInvoiceEntries(saved)) {
        await save("ledgerEntries", entry);
      }
      if (!record && saved.type === "sales" && autoNumbering) {
        const { prefix, sequence } = nextInvoiceNumberFor(settings, ledgerInvoices);
        await saveSettings({ invoiceNumberNext: Math.max(sequence, sequenceFromNumber(saved.number, prefix) + 1) });
      }
      await logActivity(
        `${saved.type === "sales" ? "Sales" : "Purchase"} invoice ${saved.number} ${record ? "updated" : "created"} for ${saved.contactName}`,
        "sales"
      );
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="neo-panel neo-scroll max-h-[92dvh] overflow-y-auto border-0 p-6 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">{record ? "Edit invoice" : "New invoice"}</DialogTitle>
          <DialogDescription className="text-xs text-[color:var(--neo-ink-soft)]">
            A draft is not booked yet. Sending it posts the invoice to the ledger, with VAT per line.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Invoice type">
              <Select
                value={form.type}
                onChange={(event) =>
                  setForm((prev) => ({
                    ...prev,
                    type: event.target.value,
                    number: record
                      ? prev.number
                      : event.target.value === "sales" && autoNumbering
                        ? nextInvoiceNumberFor(settings, ledgerInvoices).number
                        : nextInvoiceNumber(ledgerInvoices, event.target.value),
                  }))
                }
              >
                <option value="sales">Sales invoice</option>
                <option value="purchase">Purchase invoice</option>
              </Select>
            </Field>
            <Field
              label="Invoice number"
              hint={autoNumbering && form.type === "sales" && !record ? "Generated automatically" : undefined}
            >
              <Input
                value={form.number}
                onChange={set("number")}
                readOnly={autoNumbering && form.type === "sales" && !record}
                required
              />
            </Field>
            <Field label="Contact" className="sm:col-span-2">
              <Input value={form.contactName} onChange={set("contactName")} placeholder="Kade Holding B.V." required />
            </Field>
            <Field label="Invoice date">
              <Input type="date" value={form.date} onChange={setDate} required />
            </Field>
            <Field label="Payment term" hint="Days">
              <Input type="number" min="0" step="1" value={form.paymentTermDays} onChange={setTerm} />
            </Field>
            <Field label="Due date">
              <Input type="date" value={form.dueDate} onChange={set("dueDate")} />
            </Field>
            <Field label="Status">
              <Select value={form.status} onChange={set("status")}>
                <option value="draft">Draft</option>
                <option value="open">Sent / open</option>
                <option value="paid">Paid</option>
              </Select>
            </Field>
          </div>

          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--neo-ink-soft)]">Invoice lines</p>
            <LineEditor
              lines={lines}
              onChange={setLines}
              items={salesItems}
              defaultAccount={form.type === "sales" ? "3000" : "4600"}
            />
          </div>

          <Field label="Notes on the invoice">
            <Textarea value={form.notes} onChange={set("notes")} placeholder="Thank you for your business." />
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
              {saving ? "Saving…" : record ? "Save invoice" : form.status === "draft" ? "Save draft" : "Book invoice"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}