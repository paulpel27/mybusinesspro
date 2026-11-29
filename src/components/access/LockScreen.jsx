import { useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";
import { verifyCode } from "@/lib/accessCode";

export default function LockScreen({ customCode, onUnlock }) {
  const [value, setValue] = useState("");
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const code = value.trim();
    if (!code) return;
    setBusy(true);
    setError("");
    try {
      const ok = await verifyCode(code);
      if (ok) await onUnlock(code);
      else setError("That code does not match. Try again.");
    } catch {
      setError("The code could not be checked on this device.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-[100dvh] items-center justify-center px-5 py-10">
      <div className="w-full max-w-sm neo-panel p-7 sm:p-8">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl neo-inset-sm text-[color:var(--neo-accent)]">
            <Lock className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[color:var(--neo-ink-soft)]">Welcome</p>
            <h1 className="font-heading text-xl font-semibold text-[color:var(--neo-ink)]">MyBusinessPro</h1>
          </div>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-[color:var(--neo-ink-soft)]">
          Enter your access code to open the workspace. Everything stays on this device.
        </p>

        <form onSubmit={submit} className="mt-5 space-y-3">
          <label className="block">
            <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--neo-ink-soft)]">
              Access code
            </span>
            <div className="relative">
              <input
                type={visible ? "text" : "password"}
                value={value}
                onChange={(event) => setValue(event.target.value)}
                placeholder="Your access code"
                autoFocus
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                autoComplete="current-password"
                className="neo-input pr-11"
              />
              <button
                type="button"
                onClick={() => setVisible((current) => !current)}
                aria-label={visible ? "Hide code" : "Show code"}
                className="absolute right-1 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-[color:var(--neo-ink-soft)]"
              >
                {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </label>

          {error ? <p className="text-[11px] font-medium text-[color:var(--neo-danger)]">{error}</p> : null}

          <button type="submit" disabled={busy || !value.trim()} className="neo-btn neo-btn-accent w-full px-5 py-3 text-sm font-semibold">
            {busy ? "Checking…" : "Unlock"}
          </button>
        </form>

        {!customCode ? (
          <p className="mt-4 rounded-xl neo-inset-sm px-3 py-2 text-[11px] leading-relaxed text-[color:var(--neo-ink-soft)]">
            First start: the default access code is <span className="font-semibold text-[color:var(--neo-ink)]">MyBusinessPro</span>. You can
            change it in Settings.
          </p>
        ) : null}
      </div>
    </div>
  );
}