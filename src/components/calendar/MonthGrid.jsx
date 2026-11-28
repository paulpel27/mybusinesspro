import { cn } from "@/lib/utils";
import { WEEKDAYS } from "@/lib/teamCalendar";

const TONE = {
  ok: "bg-[#dcefe7] text-[#23775b]",
  accent: "bg-[#dfe5fb] text-[#3a4aa8]",
  warn: "bg-[#f6ebd6] text-[#97641c]",
  danger: "bg-[#f7dde2] text-[#a43b50]",
  neutral: "bg-[#e2e7ef] text-[#5c6779]",
};

const DOT = {
  ok: "bg-[#23775b]",
  accent: "bg-[#4c63d2]",
  warn: "bg-[#c4832a]",
  danger: "bg-[#c94f66]",
  neutral: "bg-[#9daec5]",
};

const LEGEND = [
  { tone: "ok", label: "Approved leave" },
  { tone: "warn", label: "Pending leave" },
  { tone: "danger", label: "Sickness" },
  { tone: "neutral", label: "Recovered / rejected" },
  { tone: "accent", label: "Public holiday" },
];

function shortHoliday(name) {
  return name.replace(/^Eerste /, "1e ").replace(/^Tweede /, "2e ");
}

export default function MonthGrid({ cells, days, selected, onSelect }) {
  return (
    <div>
      <div className="grid grid-cols-7 gap-1 pb-2 sm:gap-1.5">
        {WEEKDAYS.map((label) => (
          <p
            key={label}
            className="text-center text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]"
          >
            {label}
          </p>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 sm:gap-1.5" data-calendar-grid>
        {cells.map((cell) => {
          const entries = days[cell.iso] || [];
          const active = cell.iso === selected;
          return (
            <button
              key={cell.iso}
              type="button"
              onClick={() => onSelect(cell.iso)}
              aria-label={`${cell.iso}${cell.holiday ? `, ${cell.holiday}` : ""}, ${entries.length} away`}
              className={cn(
                "flex min-h-[74px] flex-col gap-1 rounded-xl p-1.5 text-left transition sm:min-h-[96px] sm:p-2",
                cell.inMonth ? "bg-white/45" : "bg-white/10",
                cell.weekend && cell.inMonth ? "bg-white/25" : "",
                cell.holiday && cell.inMonth ? "bg-[color:var(--neo-chip-accent-bg)]" : "",
                active
                  ? "neo-inset ring-1 ring-[color:var(--neo-accent)]/40"
                  : cell.inMonth
                    ? "hover:bg-white/70"
                    : ""
              )}
            >
              <span
                className={cn(
                  "text-[11px] font-semibold tnum",
                  cell.isToday
                    ? "grid h-5 w-5 place-items-center rounded-full bg-[color:var(--neo-accent)] text-white"
                    : cell.inMonth
                      ? "text-[color:var(--neo-ink)]"
                      : "text-[color:var(--neo-ink-soft)]/50"
                )}
              >
                {cell.day}
              </span>

              {cell.holiday ? (
                <span
                  title={cell.holiday}
                  className="truncate rounded px-1 py-0.5 text-[9px] font-bold leading-none text-[color:var(--neo-chip-accent-ink)]"
                >
                  {shortHoliday(cell.holiday)}
                </span>
              ) : null}

              <span className="flex flex-wrap gap-0.5">
                {entries.slice(0, 2).map((entry) => (
                  <span
                    key={entry.id}
                    title={`${entry.name} · ${entry.label}`}
                    className={cn("rounded px-1 py-0.5 text-[9px] font-bold leading-none", TONE[entry.tone])}
                  >
                    {entry.initials}
                  </span>
                ))}
                {entries.length > 2 ? (
                  <span className="rounded bg-[#e2e7ef] px-1 py-0.5 text-[9px] font-bold leading-none text-[#5c6779]">
                    +{entries.length - 2}
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        {LEGEND.map((item) => (
          <span key={item.tone} className="flex items-center gap-1.5 text-[11px] text-[color:var(--neo-ink-soft)]">
            <span className={cn("h-2 w-2 rounded-full", DOT[item.tone])} />
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}