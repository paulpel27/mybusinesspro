import { useEffect, useState } from "react";
import { ShieldAlert, ShieldCheck } from "lucide-react";
import Section from "@/components/neo/Section";
import Badge from "@/components/neo/Badge";
import { hasCustomCode } from "@/lib/accessCode";
import { storageEncryptionStatus } from "@/lib/db";
import { formatNumber } from "@/lib/format";

export default function EncryptionSection() {
  const [status, setStatus] = useState(null);
  const [checked, setChecked] = useState(false);
  const [custom, setCustom] = useState(true);

  useEffect(() => {
    let alive = true;
    setCustom(hasCustomCode());
    storageEncryptionStatus()
      .then((next) => {
        if (alive) setStatus(next);
      })
      .catch(() => {
        if (alive) setStatus(null);
      })
      .finally(() => {
        if (alive) setChecked(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  const plain = status ? status.plain : 0;

  return (
    <Section
      title="Data encryption"
      description="Every employee, payroll and accounting record is encrypted at rest inside the local database."
    >
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="ok">
          <ShieldCheck className="h-3 w-3" /> AES-256-GCM active
        </Badge>
        <Badge tone={custom ? "accent" : "warn"}>{custom ? "Locked with your access code" : "Default code in use"}</Badge>
      </div>

      <dl className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="neo-inset-sm p-3">
          <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--neo-ink-soft)]">Cipher</dt>
          <dd className="mt-1 text-xs leading-relaxed text-[color:var(--neo-ink)]">
            AES-256-GCM, a new random IV for every record
          </dd>
        </div>
        <div className="neo-inset-sm p-3">
          <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--neo-ink-soft)]">Key protection</dt>
          <dd className="mt-1 text-xs leading-relaxed text-[color:var(--neo-ink)]">
            PBKDF2-SHA256, 150,000 rounds, derived from your access code
          </dd>
        </div>
        <div className="neo-inset-sm p-3">
          <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--neo-ink-soft)]">Records at rest</dt>
          <dd className="mt-1 text-xs leading-relaxed text-[color:var(--neo-ink)]">
            {status
              ? `${formatNumber(status.encrypted)} of ${formatNumber(status.rows)} encrypted`
              : checked
                ? "Not readable in this browser"
                : "Checking…"}
          </dd>
        </div>
        <div className="neo-inset-sm p-3">
          <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--neo-ink-soft)]">While the app runs</dt>
          <dd className="mt-1 text-xs leading-relaxed text-[color:var(--neo-ink)]">
            The key is held in memory only, and cleared on exit
          </dd>
        </div>
      </dl>

      {!custom ? (
        <div className="mt-3 flex gap-2 rounded-xl neo-inset-sm p-3 text-[11px] leading-relaxed text-[color:var(--neo-ink-soft)]">
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[color:var(--neo-warn)]" />
          <span>
            The database key is still locked with the built-in code, which is shown on the start screen. Set your own code above: the
            same key is re-locked with it, so your records stay readable.
          </span>
        </div>
      ) : null}

      {plain > 0 ? (
        <p className="mt-3 rounded-xl neo-inset-sm p-3 text-[11px] leading-relaxed text-[color:var(--neo-ink-soft)]">
          {formatNumber(plain)} {plain === 1 ? "record is" : "records are"} still stored unencrypted and will be encrypted the next
          time the workspace is unlocked.
        </p>
      ) : null}
    </Section>
  );
}