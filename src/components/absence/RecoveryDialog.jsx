import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input } from "@/components/neo/Inputs";
import { useData } from "@/lib/DataContext";
import { caseDays, todayIso } from "@/lib/absence";
import { formatDate, formatNumber, fullName } from "@/lib/format";

export default function RecoveryDialog({ open, onOpenChange, record, employee }) {
  const { save, logActivity } = useData();
  const [lastDay, setLastDay] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLastDay(todayIso());
    setError("");
  }, [open]);

  if (!record) return null;

  const submit = async (event) => {
    event.preventDefault();
    if (lastDay < record.firstDay) {
      setError("The last day cannot be before the first day of absence.");
      return;
    }
    setSaving(true);
    try {
      await save("absences", { ...record, lastDay, recoveredAt: new Date().toISOString() });
      await logActivity(`${fullName(employee)} reported recovered after ${caseDays({ ...record, lastDay })} days`, "absence");
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="neo-panel border-0 p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">Report recovery</DialogTitle>
          <DialogDescription className="text-xs text-[color:var(--neo-ink-soft)]">
            {fullName(employee)} · absence since {formatDate(record.firstDay)} · {formatNumber(caseDays(record), 0)} days so far
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <Field label="Last day of absence">
            <Input type="date" value={lastDay} min={record.firstDay} onChange={(event) => setLastDay(event.target.value)} required />
          </Field>
          {error ? <p className="text-xs font-medium text-[color:var(--neo-danger)]">{error}</p> : null}
          <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => onOpenChange(false)} className="neo-btn px-5 py-2.5 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="neo-btn neo-btn-accent px-6 py-2.5 text-sm font-semibold">
              {saving ? "Saving…" : "Close case"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}