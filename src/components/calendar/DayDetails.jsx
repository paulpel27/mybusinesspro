import Badge from "@/components/neo/Badge";
import { formatDate } from "@/lib/format";

const STATUS_LABEL = {
  approved: "approved",
  pending: "pending",
  rejected: "rejected",
  open: "sick",
  recovered: "recovered",
};

export default function DayDetails({ iso, entries, holiday }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[color:var(--neo-ink-soft)]">
        {formatDate(iso)}
      </p>

      {holiday ? (
        <p className="mt-2 flex items-center gap-2 rounded-2xl bg-[color:var(--neo-chip-accent-bg)] px-3 py-2 text-xs font-semibold text-[color:var(--neo-chip-accent-ink)]">
          Public holiday · {holiday}
        </p>
      ) : null}

      {entries.length === 0 ? (
        <p className="mt-3 rounded-2xl neo-inset-sm p-3 text-xs leading-relaxed text-[color:var(--neo-ink-soft)]">
          {holiday ? "No absences on this public holiday." : "Everyone is available on this day."}
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {entries.map((entry) => (
            <li key={entry.id} className="flex items-start gap-2.5 rounded-2xl px-1 py-1.5">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full neo-inset-sm text-[10px] font-semibold text-[color:var(--neo-ink)]">
                {entry.initials}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-[color:var(--neo-ink)]">{entry.name}</p>
                <p className="truncate text-[11px] text-[color:var(--neo-ink-soft)]">
                  {entry.label} ·{" "}
                  {entry.start === entry.end
                    ? formatDate(entry.start, "short")
                    : `${formatDate(entry.start, "short")} – ${formatDate(entry.end, "short")}`}
                </p>
              </div>
              <Badge tone={entry.tone}>{STATUS_LABEL[entry.status] || entry.status}</Badge>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}