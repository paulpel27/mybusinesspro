import { useState } from "react";
import { Download, Lock, RotateCcw, Upload } from "lucide-react";
import Section from "@/components/neo/Section";
import { Input } from "@/components/neo/Inputs";
import { useData } from "@/lib/DataContext";
import { useAccess } from "@/components/access/AccessGate";
import { decryptBackup, encryptBackup, isEncryptedBackup } from "@/lib/backup";
import { formatNumber } from "@/lib/format";

export default function BackupSection() {
  const { data, replaceAll, resetData, logActivity } = useData();
  const { code } = useAccess();
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState(null);
  const [passphrase, setPassphrase] = useState("");

  const exportBackup = async () => {
    setBusy(true);
    setStatus("");
    setError("");
    try {
      const envelope = await encryptBackup(data, code);
      const blob = new Blob([JSON.stringify(envelope, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "mybusinesspro-backup.json";
      link.click();
      URL.revokeObjectURL(url);
      await logActivity("Encrypted backup exported", "settings");
      setStatus("Encrypted backup downloaded. It opens with the access code you are using now.");
    } catch {
      setError("The backup could not be encrypted on this device.");
    } finally {
      setBusy(false);
    }
  };

  const restore = async (payload) => {
    setBusy(true);
    try {
      await replaceAll(payload);
      setPending(null);
      setPassphrase("");
      setStatus("Backup restored");
    } catch {
      setError("Could not restore this backup");
    } finally {
      setBusy(false);
    }
  };

  const chooseFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setStatus("");
    setError("");
    let parsed;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      setError("This file is not a MyBusinessPro backup.");
      return;
    }
    if (Array.isArray(parsed.employees)) {
      await restore(parsed);
      return;
    }
    if (isEncryptedBackup(parsed)) {
      setPending(parsed);
      setPassphrase("");
      return;
    }
    setError("This file is not a MyBusinessPro backup.");
  };

  const restoreEncrypted = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const payload = await decryptBackup(pending, passphrase.trim());
      if (!Array.isArray(payload.employees)) throw new Error("This backup does not contain workspace records.");
      await restore(payload);
    } catch (restoreError) {
      setError(restoreError.message || "Could not open this backup");
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    if (typeof window !== "undefined" && !window.confirm("Reset the workspace to the demo dataset? Your current records will be replaced.")) return;
    setBusy(true);
    setError("");
    try {
      await resetData();
      setStatus("Workspace reset to demo data");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Section title="Local database" description="Everything is stored in this browser with IndexedDB. No data leaves your device.">
      <div className="grid grid-cols-2 gap-2 text-xs">
        {[
          ["Employees", data.employees.length],
          ["Payroll runs", data.payrollRuns.length],
          ["Leave requests", data.leaveRequests.length],
          ["Expense claims", data.expenses.length],
          ["Journal entries", data.journals.length],
          ["Activity events", data.activity.length],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl neo-inset-sm px-3 py-2">
            <p className="text-[10px] uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">{label}</p>
            <p className="mt-0.5 font-heading text-sm font-semibold tnum text-[color:var(--neo-ink)]">{formatNumber(value, 0)}</p>
          </div>
        ))}
      </div>

      {status ? (
        <p className="mt-4 rounded-xl neo-inset-sm px-3 py-2 text-[11px] font-medium text-[color:var(--neo-ink)]">{status}</p>
      ) : null}
      {error ? (
        <p className="mt-4 rounded-xl neo-inset-sm px-3 py-2 text-[11px] font-medium text-[color:var(--neo-danger)]">{error}</p>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={exportBackup} disabled={busy} className="neo-btn px-4 py-2.5 text-xs font-semibold">
          <Download className="h-3.5 w-3.5" /> Export encrypted backup
        </button>
        <label className="neo-btn cursor-pointer px-4 py-2.5 text-xs font-semibold">
          <Upload className="h-3.5 w-3.5" /> Import backup
          <input type="file" accept="application/json,.json" onChange={chooseFile} className="hidden" />
        </label>
        <button type="button" onClick={reset} disabled={busy} className="neo-btn px-4 py-2.5 text-xs font-semibold text-[color:var(--neo-danger)]">
          <RotateCcw className="h-3.5 w-3.5" /> Reset demo data
        </button>
      </div>

      {pending ? (
        <form onSubmit={restoreEncrypted} className="mt-4 rounded-xl neo-inset-sm p-3">
          <p className="text-[11px] leading-relaxed text-[color:var(--neo-ink-soft)]">
            This backup is encrypted. Enter the access code that was active when it was exported.
          </p>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <Input
              type="password"
              value={passphrase}
              onChange={(event) => setPassphrase(event.target.value)}
              placeholder="Access code"
              autoFocus
              className="flex-1"
            />
            <button type="submit" disabled={busy || !passphrase.trim()} className="neo-btn neo-btn-accent px-4 py-2.5 text-xs font-semibold">
              Restore
            </button>
            <button
              type="button"
              onClick={() => {
                setPending(null);
                setPassphrase("");
              }}
              className="neo-btn px-4 py-2.5 text-xs font-semibold"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      <div className="mt-4 flex items-start gap-2 rounded-xl neo-inset-sm p-3 text-[11px] leading-relaxed text-[color:var(--neo-ink-soft)]">
        <Lock className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          Exports are encrypted with AES-256 and open with the access code you are using now. Keep that code safe: without it the
          backup cannot be restored.
        </span>
      </div>
    </Section>
  );
}