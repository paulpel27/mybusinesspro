import { useState } from "react";
import { Send, ShieldCheck, X } from "lucide-react";
import { useData } from "@/lib/DataContext";
import { buildJournalForRun } from "@/lib/payroll";

export default function BulkRunActions({ runs, onClear }) {
  const { settings, save, logActivity } = useData();
  const [busy, setBusy] = useState(false);

  if (runs.length === 0) return null;

  const drafts = runs.filter((run) => run.status === "draft");
  const pending = runs.filter((run) => run.status === "pending");
  const label = (count) => `${count} payroll ${count === 1 ? "run" : "runs"}`;

  const submit = async () => {
    setBusy(true);
    try {
      for (const run of drafts) {
        await save("payrollRuns", { ...run, status: "pending", submittedAt: new Date().toISOString() });
      }
      await logActivity(`${label(drafts.length)} submitted for approval`, "payroll");
      onClear();
    } finally {
      setBusy(false);
    }
  };

  const finalize = async () => {
    setBusy(true);
    try {
      for (const run of pending) {
        const updated = await save("payrollRuns", { ...run, status: "finalized", finalizedAt: new Date().toISOString() });
        await save("journals", buildJournalForRun(updated, settings || {}));
      }
      await logActivity(`${label(pending.length)} finalized and posted to the ledger`, "journal");
      onClear();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mb-3 flex flex-wrap items-center gap-2 rounded-2xl neo-inset-sm px-3 py-2.5">
      <p className="mr-auto text-xs font-semibold text-[color:var(--neo-ink)]">{runs.length} selected</p>
      <button
        type="button"
        onClick={submit}
        disabled={busy || drafts.length === 0}
        className="neo-btn px-3 py-2 text-xs font-semibold"
      >
        <Send className="h-3.5 w-3.5" /> Submit for approval ({drafts.length})
      </button>
      <button
        type="button"
        onClick={finalize}
        disabled={busy || pending.length === 0}
        className="neo-btn neo-btn-accent px-3 py-2 text-xs font-semibold"
      >
        <ShieldCheck className="h-3.5 w-3.5" /> Finalize ({pending.length})
      </button>
      <button type="button" onClick={onClear} className="neo-btn h-8 w-8" aria-label="Clear selection">
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}