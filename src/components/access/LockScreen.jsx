import { useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";
import { verifyCode } from "@/lib/accessCode";

const MIN_LENGTH = 6;

export default function LockScreen({ setup = false, legacy = false, onUnlock, onCreate }) {
  const [value, setValue] = useState("");
  const [repeat, setRepeat] = useState("");
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const code = value.trim();
    if (!code) return;
    setError("");

    if (setup) {
      if (code.length < MIN_LENGTH) {
        setError(`Use at least ${MIN_LENGTH} characters for your access code.`);
        return;
      }
      if (code !== repeat.trim()) {
        setError("The two codes do not match.");
        return;
      }
    }

    setBusy(true);
    try {
      if (setup) {
        await onCreate(code);
        return;
      }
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
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[color:var(--neo-ink-soft)]">
              {setup ? "First start" : "Welcome back"}
            </p>
            <h1 className="font-heading text-xl font-semibold text-[color:var(--neo-ink)]">MyBusiness</h1>
          </div>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-[color:var(--neo-ink-soft)]">
          {setup
            ? "Choose the access code for this workspace. It locks your data on this device and opens it again on every start."
            : "Enter your access code to open the workspace. Everything stays on this device."}
        </p>

        <form onSubmit={submit} className="mt-5 space-y-3">
          <label className="block">
            <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--neo-ink-soft)]">
              {setup ? "New access code" : "Access code"}
            </span>
            <div className="relative">
              <input
                type={visible ? "text" : "password"}
                value={value}
                onChange={(event) => setValue(event.target.value)}
                placeholder={setup ? `At least ${MIN_LENGTH} characters` : "Your access code"}
                autoFocus
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                autoComplete={setup ? "new-password" : "current-password"}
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

          {setup ? (
            <label className="block">
              <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--neo-ink-soft)]">
                Repeat access code
              </span>
              <input
                type={visible ? "text" : "password"}
                value={repeat}
                onChange={(event) => setRepeat(event.target.value)}
                placeholder="Same code again"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                autoComplete="new-password"
                className="neo-input"
              />
            </label>
          ) : null}

          {error ? <p className="text-[11px] font-medium text-[color:var(--neo-danger)]">{error}</p> : null}

          <button type="submit" disabled={busy || !value.trim()} className="neo-btn neo-btn-accent w-full px-5 py-3 text-sm font-semibold">
            {busy ? (setup ? "Setting up…" : "Checking…") : setup ? "Create workspace" : "Unlock"}
          </button>
        </form>

        {setup ? (
          <div className="mt-4 space-y-2">
            {legacy ? (
              <p className="rounded-xl neo-inset-sm px-3 py-2 text-[11px] leading-relaxed text-[color:var(--neo-ink-soft)]">
                This device still holds a workspace from before the access code was yours to choose. That data was locked with the old
                built-in code, so creating a code here starts a fresh workspace.
              </p>
            ) : null}
            <p className="rounded-xl neo-inset-sm px-3 py-2 text-[11px] leading-relaxed text-[color:var(--neo-ink-soft)]">
              There is no way to recover a forgotten code, and it also unlocks your encrypted backups. Write it down somewhere safe.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}