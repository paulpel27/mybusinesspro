import { useState } from "react";
import { KeyRound } from "lucide-react";
import Section from "@/components/neo/Section";
import { Field, Input } from "@/components/neo/Inputs";
import { useAccess } from "@/components/access/AccessGate";
import { setAccessCode, verifyCode } from "@/lib/accessCode";
import { rewrapStorageKey } from "@/lib/workspaceCrypto";

export default function AccessCodeSection() {
  const { updateCode } = useAccess();
  const [form, setForm] = useState({ current: "", next: "", repeat: "" });
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setStatus("");
    setError("");
    const next = form.next.trim();
    if (next.length < 4) {
      setError("Use at least 4 characters for the new code.");
      return;
    }
    if (next !== form.repeat.trim()) {
      setError("The new codes do not match.");
      return;
    }
    setBusy(true);
    try {
      const ok = await verifyCode(form.current.trim());
      if (!ok) {
        setError("The current code is not correct.");
        return;
      }
      await setAccessCode(next);
      await rewrapStorageKey(next);
      updateCode(next);
      setForm({ current: "", next: "", repeat: "" });
      setStatus("Access code changed. Your records stay readable and the new code applies from the next start.");
    } catch {
      setError("The new code could not be saved on this device.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Section title="Access code" description="The code MyBusinessPro asks for when it starts.">
      <form onSubmit={submit} className="space-y-3">
        <Field label="Current code">
          <Input type="password" value={form.current} onChange={set("current")} autoComplete="current-password" />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="New code">
            <Input type="password" value={form.next} onChange={set("next")} autoComplete="new-password" />
          </Field>
          <Field label="Repeat new code">
            <Input type="password" value={form.repeat} onChange={set("repeat")} autoComplete="new-password" />
          </Field>
        </div>

        {error ? <p className="text-[11px] font-medium text-[color:var(--neo-danger)]">{error}</p> : null}
        {status ? (
          <p className="rounded-xl neo-inset-sm px-3 py-2 text-[11px] font-medium text-[color:var(--neo-ink)]">{status}</p>
        ) : null}

        <button type="submit" disabled={busy} className="neo-btn neo-btn-accent px-4 py-2.5 text-xs font-semibold">
          <KeyRound className="h-3.5 w-3.5" /> Save new code
        </button>
      </form>

      <p className="mt-4 rounded-xl neo-inset-sm p-3 text-[11px] leading-relaxed text-[color:var(--neo-ink-soft)]">
        The new code applies from the next start of the app. There is no way to recover a forgotten code, so write it down in a safe
        place.
      </p>
    </Section>
  );
}