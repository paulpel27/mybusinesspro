import { CalendarDays, PartyPopper, UserRound, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/format";

function Stat({ icon: Icon, label, value, hint }) {
  return (
    <div className="rounded-2xl neo-inset-sm p-3">
      <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">
        <Icon className="h-3.5 w-3.5 shrink-0" />
        {label}
      </p>
      <p className="mt-1.5 font-heading text-lg font-semibold tnum text-[color:var(--neo-ink)]">{value}</p>
      {hint ? <p className="mt-0.5 text-[10px] leading-snug text-[color:var(--neo-ink-soft)]">{hint}</p> : null}
    </div>
  );
}

export default function MonthPlanning({
  workingDays,
  absenceDays,
  headcount,
  holidays,
  busiestDays,
  selected,
  onSelect,
}) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        <Stat icon={CalendarDays} label="Working days" value={workingDays} hint="Weekdays, holidays excluded" />
        <Stat icon={PartyPopper} label="Public holidays" value={holidays.length} hint="Dutch national days" />
        <Stat icon={UserRound} label="Absence days" value={absenceDays} hint="Person-days off in the month" />
        <Stat icon={Users} label="Team size" value={headcount} hint="Active employees" />
      </div>

      <div>
        <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">
          Public holidays
        </p>
        {holidays.length === 0 ? (
          <p className="rounded-2xl neo-inset-sm p-3 text-xs text-[color:var(--neo-ink-soft)]">
            No public holidays in this month.
          </p>
        ) : (
          <ul className="space-y-1">
            {holidays.map((holiday) => (
              <li key={holiday.date}>
                <button
                  type="button"
                  onClick={() => onSelect(holiday.date)}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition",
                    holiday.date === selected ? "neo-inset-sm" : "hover:bg-white/45"
                  )}
                >
                  <span className="truncate font-semibold text-[color:var(--neo-ink)]">{holiday.name}</span>
                  <span className="shrink-0 text-[11px] tnum text-[color:var(--neo-ink-soft)]">
                    {formatDate(holiday.date, "short")}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {busiestDays.length ? (
        <div>
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">
            Busiest days
          </p>
          <ul className="space-y-1">
            {busiestDays.map((day) => (
              <li key={day.iso}>
                <button
                  type="button"
                  onClick={() => onSelect(day.iso)}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition",
                    day.iso === selected ? "neo-inset-sm" : "hover:bg-white/45"
                  )}
                >
                  <span className="truncate font-semibold text-[color:var(--neo-ink)]">
                    {formatDate(day.iso, "short")}
                  </span>
                  <span className="chip chip-warn shrink-0">
                    {day.away} away
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}