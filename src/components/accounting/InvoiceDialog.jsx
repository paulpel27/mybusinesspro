import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/neo/Inputs";
import { useData } from "@/lib/DataContext";
import { formatEUR } from "@/lib/format";
import { VAT_CODES, buildInvoiceEntries, invoiceTotal, invoiceVat, nextInvoiceNumber, todayIso } from "@/lib/accounting";

export default function InvoiceDialog({ open, onOpenChange, record, type = "sales" }) {
  const { ledgerAccounts, ledgerEntries, ledgerInvoices, save, removeRecord, logActivity } = useData();
  const [form, setForm] = useState({
    type,
    number: "",
    contactName: "",
    description: "",
    date: todayIso(),
    dueDate: "",
    netAmount: "",
    vatCode: "21",
    accountCode: "3000",
    status: "open",
    paidDate: "",
  });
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
        description: record.description || "",
        date: record.date,
        dueDate: record.dueDate || "",
        netAmount: String(record.netAmount ?? ""),
        vatCode: record.vatCode || "21",
        accountCode: record.accountCode || (record.type === "sales" ? "3000" : "4600"),
        status: record.status || "open",
        paidDate: record.paidDate || "",
      });
      return;
    }
    setForm({
      type,
      number: nextInvoiceNumber(ledgerInvoices, type),
      contactName: "",
      description: "",
      date: todayIso(),
      dueDate: "",
      netAmount: "",
      vatCode: "21",
      accountCode: type === "sales" ? "3000" : "4600",
      status: "open",
      paidDate: "",
    });
  }, [open, record, type, ledgerInvoices]);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));
  const setType = (event) => {
    const nextType = event.target.value;
    setForm((prev) => ({
      ...prev,
      type: nextType,
      accountCode: nextType === "sales" ? "3000" : "4600",
      number: record ? prev.number : nextInvoiceNumber(ledgerInvoices, nextType),
    }));
  };

  const accountOptions = ledgerAccounts.filter((account) =>
    form.type === "sales" ? account.type === "revenue" : account.type === "expense" || account.type === "asset"
  );
  const preview = { netAmount: Number(form.netAmount) || 0, vatCode: form.vatCode };

  const submit = async (event) => {
    event.preventDefault();
    if (!form.number.trim() || !form.contactName.trim()) {
      setError("An invoice number and a contact are required.");
      return;
    }
    if (!(Number(form.netAmount) > 0)) {
      setError("Enter a net amount above zero.");
      return;
    }
    if (!form.date) {
      setError("Pick an invoice date.");
      return;
    }
    setSaving(true);
    try {
      const saved = await save("ledgerInvoices", {
        ...(record || {}),
        ...form,
        number: form.number.trim(),
        contactName: form.contactName.trim(),
        netAmount: Number(form.netAmount),
        paidDate: form.status === "paid" ? form.paidDate || form.date : "",
      });
      const existing = ledgerEntries.filter((entry) => entry.sourceId === saved.id);
      for (const entry of existing) {
        await removeRecord("ledgerEntries", entry.id);
      }
      for (const entry of buildInvoiceEntries(saved)) {
        await save("ledgerEntries", entry);
      }
      await logActivity(
        `${saved.type === "sales" ? "Sales" : "Purchase"} invoice ${saved.number} ${record ? "updated" : "booked"} for ${saved.contactName}`,
        "ledger"
      );
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="neo-panel neo-scroll max-h-[92dvh] overflow-y-auto border-0 p-6 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">{record ? "Edit invoice" : "New invoice"}</DialogTitle>
          <DialogDescription className="text-xs text-[color:var(--neo-ink-soft)]">
            Booking the invoice posts it to the debtors or creditors account, including VAT.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Invoice type">
              <Select value={form.type} onChange={setType}>
                <option value="sales">Sales invoice</option>
                <option value="purchase">Purchase invoice</option>
              </Select>
            </Field>
            <Field label="Invoice number">
              <Input value={form.number} onChange={set("number")} required />
            </Field>
            <Field label="Contact" className="sm:col-span-2">
              <Input value={form.contactName} onChange={set("contactName")} placeholder="Kade Holding B.V." required />
            </Field>
            <Field label="Invoice date">
              <Input type="date" value={form.date} onChange={set("date")} required />
            </Field>
            <Field label="Due date">
              <Input type="date" value={form.dueDate} onChange={set("dueDate")} />
            </Field>
            <Field label="Net amount">
              <Input type="number" step="0.01" min="0" value={form.netAmount} onChange={set("netAmount")} placeholder="11500" required />
            </Field>
            <Field label="VAT code">
              <Select value={form.vatCode} onChange={set("vatCode")}>
                {Object.entries(VAT_CODES).map(([value, meta]) => (
                  <option key={value} value={value}>
                    {meta.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={form.type === "sales" ? "Revenue account" : "Expense account"} className="sm:col-span-2">
              <Select value={form.accountCode} onChange={set("accountCode")}>
                {accountOptions.map((account) => (
                  <option key={account.code} value={account.code}>
                    {account.code} · {account.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Description" className="sm:col-span-2">
              <Textarea value={form.description} onChange={set("description")} placeholder="Payroll outsourcing November" />
            </Field>
            <Field label="Status">
              <Select value={form.status} onChange={set("status")}>
                <option value="open">Open</option>
                <option value="paid">Paid</option>
              </Select>
            </Field>
            {form.status === "paid" ? (
              <Field label="Paid on">
                <Input type="date" value={form.paidDate || form.date} onChange={set("paidDate")} />
              </Field>
            ) : null}
          </div>

          <div className="rounded-2xl neo-inset-sm p-3 text-xs text-[color:var(--neo-ink-soft)]">
            Net <span className="font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(preview.netAmount, 2)}</span> · VAT{" "}
            <span className="font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(invoiceVat(preview), 2)}</span> · Total{" "}
            <span className="font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(invoiceTotal(preview), 2)}</span>
          </div>

          {error ? <p className="text-xs font-medium text-[color:var(--neo-danger)]">{error}</p> : null}

          <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => onOpenChange(false)} className="neo-btn px-5 py-2.5 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="neo-btn neo-btn-accent px-6 py-2.5 text-sm font-semibold">
              {saving ? "Saving…" : record ? "Save invoice" : "Book invoice"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}