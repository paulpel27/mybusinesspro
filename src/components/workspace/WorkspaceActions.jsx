import { useState } from "react";
import { LogOut, Moon, Sun } from "lucide-react";
import { useAccess } from "@/components/access/AccessGate";
import { useTheme } from "@/components/ThemeProvider";
import { flushWrites } from "@/lib/db";
import { cn } from "@/lib/utils";

// Background switch and exit, shown in the sidebar and the mobile top bar.
export default function WorkspaceActions({ variant = "icon" }) {
  const { theme, toggleTheme } = useTheme();
  const { lock } = useAccess();
  const [busy, setBusy] = useState(false);
  const dark = theme === "dark";
  const labeled = variant === "labeled";

  // Writes what is still queued, then locks the workspace; an installed app closes.
  const exit = async () => {
    if (busy) return;
    setBusy(true);
    await flushWrites();
    window.setTimeout(() => {
      try {
        window.close();
      } catch {
        /* a browser tab stays on the lock screen */
      }
    }, 80);
    lock();
  };

  const button = labeled ? "neo-btn gap-2 px-4 py-2.5 text-xs font-semibold" : "neo-btn h-10 w-10 shrink-0";

  return (
    <div className={cn("flex items-center gap-2", labeled && "w-full")}>
      <button
        type="button"
        onClick={toggleTheme}
        className={cn(button, labeled && "flex-1")}
        aria-label={dark ? "Switch to the light background" : "Switch to the dark background"}
        title={dark ? "Light background" : "Dark background"}
      >
        {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        {labeled ? <span>{dark ? "Light" : "Dark"}</span> : null}
      </button>
      <button
        type="button"
        onClick={exit}
        disabled={busy}
        className={cn(button, labeled && "flex-1")}
        aria-label="Save and exit"
        title="Save and exit"
      >
        <LogOut className="h-4 w-4" />
        {labeled ? <span>{busy ? "Saving…" : "Exit"}</span> : null}
      </button>
    </div>
  );
}