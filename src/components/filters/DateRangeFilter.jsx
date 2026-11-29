import { Input } from "@/components/neo/Inputs";

// From/to pickers for report periods. mode="month" is used by the payroll
// tables (a period is a month), mode="date" by the accounting tables.
export default function DateRangeFilter({ from, to, onChange, mode = "date", label = "Period" }) {
  const active = Boolean(from || to);
  const unit = mode === "month" ? "month" : "date";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--neo-ink-soft)]">{label}</span>
      <Input
        type={unit}
        value={from}
        max={to || undefined}
        onChange={(event) => onChange({ from: event.target.value, to })}
        className="w-[150px] px-2.5 py-1.5 text-xs"
        aria-label={`From ${unit}`}
      />
      <span className="text-[11px] text-[color:var(--neo-ink-soft)]">to</span>
      <Input
        type={unit}
        value={to}
        min={from || undefined}
        onChange={(event) => onChange({ from, to: event.target.value })}
        className="w-[150px] px-2.5 py-1.5 text-xs"
        aria-label={`To ${unit}`}
      />
      {active ? (
        <button
          type="button"
          onClick={() => onChange({ from: "", to: "" })}
          className="neo-btn px-2.5 py-1.5 text-[11px] font-semibold text-[color:var(--neo-ink-soft)]"
        >
          Clear
        </button>
      ) : null}
    </div>
  );
}