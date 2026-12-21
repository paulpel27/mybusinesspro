import { useState } from "react";
import { ShieldAlert, Trash2 } from "lucide-react";
import Section from "@/components/neo/Section";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useData } from "@/lib/DataContext";
import { clearAll, put } from "@/lib/db";
import { DEFAULT_SETTINGS } from "@/lib/payroll";

// Wipes every record in the local database after a typed Y/N confirmation.
export default function WipeDataSection() {
  const { reload } = useData();
  const [open, setOpen] = useState(false);
  const [answer, setAnswer] = useState("N");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  const ask = () => {
    setAnswer("N");
    setStatus("");
    setError("");
    setOpen(true);
  };

  const confirm = async () => {
    if (answer.trim().toLowerCase() !== "y") {
      setOpen(false);
      return;
    }
    setBusy(true);
    setError("");
    try {
      await clearAll();
      // One empty settings record keeps the workspace usable, so it opens empty
      // instead of seeding the demo dataset again.
      await put("settings", { ...DEFAULT_SETTINGS, id: "company" });
      await reload();
      setOpen(false);
      setStatus("All stored data has been deleted.");
    } catch {
      setError("The stored data could not be deleted on this device.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Section
      title="Delete all data"
      description="Empties the database in this browser: employees, payroll, sales, accounting and every other record."
    >
      <button
        type="button"
        onClick={ask}
        disabled={busy}
        className="neo-btn px-4 py-2.5 text-xs font-semibold text-[color:var(--neo-danger)]"
      >
        <Trash2 className="h-4 w-4" />
        Delete all stored data
      </button>

      {status ? (
        <p className="mt-4 rounded-xl neo-inset-sm px-3 py-2 text-[11px] font-medium text-[color:var(--neo-ink)]">{status}</p>
      ) : null}
      {error ? (
        <p className="mt-4 rounded-xl neo-inset-sm px-3 py-2 text-[11px] font-medium text-[color:var(--neo-danger)]">{error}</p>
      ) : null}

      <div className="mt-4 flex items-start gap-2 rounded-xl neo-inset-sm p-3 text-[11px] leading-relaxed text-[color:var(--neo-ink-soft)]">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          This cannot be undone. Download a backup first if you may need these records again. Your access code and app settings stay
          on this device.
        </span>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete all stored data</DialogTitle>
            <DialogDescription>Are You absolutely sure You want to delete all stored data (Y/N)?</DialogDescription>
          </DialogHeader>

          <div className="flex items-center gap-3">
            <input
              value={answer}
              maxLength={1}
              autoFocus
              onFocus={(event) => event.target.select()}
              onChange={(event) => setAnswer(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  confirm();
                }
              }}
              aria-label="Answer Y or N"
              className="neo-input w-16 py-2 text-center font-heading text-base font-semibold uppercase"
            />
            <p className="text-[11px] leading-relaxed text-[color:var(--neo-ink-soft)]">
              Default is N. Type Y to delete everything, or N to keep your data.
            </p>
          </div>

          <DialogFooter>
            <button type="button" onClick={() => setOpen(false)} className="neo-btn px-4 py-2.5 text-xs font-semibold">
              Cancel
            </button>
            <button
              type="button"
              onClick={confirm}
              disabled={busy}
              className="neo-btn neo-btn-accent px-4 py-2.5 text-xs font-semibold"
            >
              {busy ? "Deleting…" : "OK"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Section>
  );
}