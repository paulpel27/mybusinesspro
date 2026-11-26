import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/neo/Inputs";
import { useData } from "@/lib/DataContext";
import { formatDate, formatEUR } from "@/lib/format";
import { documentTotals, todayIso } from "@/lib/accounting";
import { REMINDER_LEVELS, suggestedReminder } from "@/lib/sales";

export default function ReminderDialog({ open, onOpenChange, invoice }) {
  const { save, logActivity } = useData();
  const [level, setLevel] = useState(1);
  const [fee, setFee] = useState(15);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const today = todayIso();

  useEffect(() => {
    if (!open || !invoice) return;
    const suggestion = suggestedReminder(invoice, today);
    const nextLevel = suggestion ? suggestion.level : Math.min((invoice.reminders || []).length + 1, 3);
    setLevel(nextLevel);
    setFee(REMINDER_LEVELS[nextLevel - 1].fee);
    setNote("");
  }, [open, invoice, today]);

  if (!invoice) return null;

  const totals = documentTotals(invoice);
  const reminders = invoice.reminders || [];
  const overdue = invoice.dueDate
    ? Math.floor((new Date(`${today}T00:00:00Z`) - new Date(`${invoice.dueDate}T00:00:00Z`)) / 86400000)
    : 0;

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await save("ledgerInvoices", {
        ...invoice,
        reminders: [...reminders, { date: today, level: Number(level), fee: Number(fee) || 0, note: note.trim() }],
      });
      await logActivity(`Reminder ${level} sent for invoice ${invoice.number} to ${invoice.contactName}`, "sales");
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="neo-panel border-0 p-6 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">Send reminder</DialogTitle>
          <DialogDescription className="text-xs text-[color:var(--neo-ink-soft)]">
            {invoice.number} · {invoice.contactName} · {formatEUR(totals.total, 2)} ·{" "}
            {overdue > 0 ? `${overdue} days overdue` : `due ${formatDate(invoice.dueDate, "short")}`}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Reminder level">
              <Select value={level} onChange={(event) => setLevel(event.target.value)}>
                {REMINDER_LEVELS.map((item) => (
                  <option key={item.level} value={item.level}>
                    {item.label} (after {item.days} days)
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Reminder fee">
              <Input type="number" min="0" step="0.01" value={fee} onChange={(event) => setFee(event.target.value)} />
            </Field>
          </div>
          <Field label="Note">
            <Textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="Reminder sent by email." />
          </Field>

          {reminders.length ? (
            <div className="rounded-2xl neo-inset-sm p-3">
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--neo-ink-soft)]">Sent earlier</p>
              <ul className="space-y-1 text-[11px] text-[color:var(--neo-ink-soft)]">
                {reminders.map((reminder, index) => (
                  <li key={index}>
                    {formatDate(reminder.date, "short")} · reminder {reminder.level} · fee {formatEUR(reminder.fee, 2)}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => onOpenChange(false)} className="neo-btn px-5 py-2.5 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="neo-btn neo-btn-accent px-6 py-2.5 text-sm font-semibold">
              {saving ? "Saving…" : "Record reminder"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}