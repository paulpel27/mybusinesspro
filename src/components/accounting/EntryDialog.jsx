import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/neo/Inputs";
import { useData } from "@/lib/DataContext";
import { formatEUR } from "@/lib/format";
import { JOURNALS, VAT_CODES, entryTotals, expandVatLines, findAccount, todayIso } from "@/lib/accounting";

const blankLine = () => ({ account: "", debit: "", credit: "", vatCode: "N" });

export default function EntryDialog({ open, onOpenChange, record, accounts }) {
  const { save, logActivity } = useData();
  const [form, setForm] = useState({ date: todayIso(), journal: "memorial", reference: "", description: "" });
  const [lines, setLines] = useState([blankLine(), blankLine()]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    if (record) {
      setForm({
        date: record.date || todayIso(),
        journal: record.journal || "memorial",
        reference: record.reference || "",
        description: record.description || "",
      });
      const rows = (record.lines || [])
        .filter((line) => !line.generated)
        .map((line) => ({
          account: line.account,
          debit: line.debit ? String(line.debit) : "",
          credit: line.credit ? String(line.credit) : "",
          vatCode: line.vatCode || "N",
        }));
      setLines(rows.length ? rows : [blankLine(), blankLine()]);
      return;
    }
    setForm({ date: todayIso(), journal: "memorial", reference: "", description: "" });
    setLines([blankLine(), blankLine()]);
  }, [open, record]);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const updateLine = (index, key, value) =>
    setLines((prev) =>
      prev.map((line, i) => {
        if (i !== index) return line;
        const next = { ...line, [key]: value };
        if (key === "debit" && value) next.credit = "";
        if (key === "credit" && value) next.debit = "";
        return next;
      })
    );

  const usableLines = lines
    .filter((line) => line.account && (Number(line.debit) || Number(line.credit)))
    .map((line) => ({
      account: line.account,
      description: findAccount(accounts, line.account)?.name || "",
      debit: Number(line.debit) || 0,
      credit: Number(line.credit) || 0,
      vatCode: line.vatCode,
    }));

  const expanded = expandVatLines(usableLines);
  const totals = entryTotals(expanded);
  const vatLines = expanded.filter((line) => line.generated);

  const submit = async (event) => {
    event.preventDefault();
    if (!form.date || !form.description.trim()) {
      setError("A date and a description are required.");
      return;
    }
    if (usableLines.length < 2) {
      setError("Add at least two lines with an account and an amount.");
      return;
    }
    if (!totals.balanced) {
      setError(`Debit and credit differ by ${formatEUR(totals.difference, 2)}.`);
      return;
    }
    setSaving(true);
    try {
      const saved = await save("ledgerEntries", {
        ...(record || {}),
        ...form,
        description: form.description.trim(),
        lines: expanded,
        ...entryTotals(expanded),
        status: "posted",
        sourceType: record?.sourceType || "manual",
      });
      await logActivity(`Journal entry ${saved.reference || saved.description} posted`, "ledger");
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="neo-panel neo-scroll max-h-[92dvh] overflow-y-auto border-0 p-6 sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">{record ? "Edit journal entry" : "New journal entry"}</DialogTitle>
          <DialogDescription className="text-xs text-[color:var(--neo-ink-soft)]">
            Enter net amounts and pick a VAT code: the VAT line is added automatically so the entry stays balanced.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-4">
            <Field label="Date">
              <Input type="date" value={form.date} onChange={set("date")} required />
            </Field>
            <Field label="Journal">
              <Select value={form.journal} onChange={set("journal")}>
                {Object.entries(JOURNALS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Reference" className="sm:col-span-2">
              <Input value={form.reference} onChange={set("reference")} placeholder="Invoice 2026-014" />
            </Field>
            <Field label="Description" className="sm:col-span-4">
              <Input value={form.description} onChange={set("description")} placeholder="Consultancy Northwind October" required />
            </Field>
          </div>

          <div className="space-y-2">
            <div className="hidden grid-cols-12 gap-2 px-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)] sm:grid">
              <span className="col-span-4">Account</span>
              <span className="col-span-2">Debit</span>
              <span className="col-span-2">Credit</span>
              <span className="col-span-3">VAT</span>
              <span className="col-span-1" />
            </div>
            {lines.map((line, index) => (
              <div key={index} className="grid grid-cols-12 items-center gap-2">
                <Select className="col-span-12 sm:col-span-4" value={line.account} onChange={(event) => updateLine(index, "account", event.target.value)}>
                  <option value="">Select account…</option>
                  {accounts.map((account) => (
                    <option key={account.code} value={account.code}>
                      {account.code} · {account.name}
                    </option>
                  ))}
                </Select>
                <Input
                  className="col-span-3 sm:col-span-2"
                  type="number"
                  step="0.01"
                  placeholder="Debit"
                  value={line.debit}
                  onChange={(event) => updateLine(index, "debit", event.target.value)}
                />
                <Input
                  className="col-span-3 sm:col-span-2"
                  type="number"
                  step="0.01"
                  placeholder="Credit"
                  value={line.credit}
                  onChange={(event) => updateLine(index, "credit", event.target.value)}
                />
                <Select className="col-span-4 sm:col-span-3" value={line.vatCode} onChange={(event) => updateLine(index, "vatCode", event.target.value)}>
                  {Object.entries(VAT_CODES).map(([value, meta]) => (
                    <option key={value} value={value}>
                      {meta.label}
                    </option>
                  ))}
                </Select>
                <button
                  type="button"
                  onClick={() => setLines((prev) => (prev.length > 2 ? prev.filter((_, i) => i !== index) : prev))}
                  className="neo-btn col-span-2 h-9 w-full sm:col-span-1 sm:w-9"
                  aria-label="Remove line"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setLines((prev) => [...prev, blankLine()])}
              className="neo-btn px-4 py-2 text-xs font-semibold"
            >
              <Plus className="h-3.5 w-3.5" /> Add line
            </button>
          </div>

          <div className="rounded-2xl neo-inset-sm p-3 text-xs">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="text-[color:var(--neo-ink-soft)]">
                Debit <span className="font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(totals.debit, 2)}</span>
              </span>
              <span className="text-[color:var(--neo-ink-soft)]">
                Credit <span className="font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(totals.credit, 2)}</span>
              </span>
              <span className={totals.balanced ? "text-[color:var(--neo-ok)]" : "text-[color:var(--neo-danger)]"}>
                {totals.balanced ? "Balanced" : `Difference ${formatEUR(totals.difference, 2)}`}
              </span>
            </div>
            {vatLines.length ? (
              <ul className="mt-2 space-y-0.5 text-[11px] text-[color:var(--neo-ink-soft)]">
                {vatLines.map((line, index) => (
                  <li key={index}>
                    VAT line: {line.account} · {line.description} — {formatEUR(line.debit || line.credit, 2)} on the{" "}
                    {line.debit ? "debit" : "credit"} side
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          {error ? <p className="text-xs font-medium text-[color:var(--neo-danger)]">{error}</p> : null}

          <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => onOpenChange(false)} className="neo-btn px-5 py-2.5 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="neo-btn neo-btn-accent px-6 py-2.5 text-sm font-semibold">
              {saving ? "Saving…" : record ? "Save entry" : "Post entry"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}