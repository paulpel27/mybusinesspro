import { cn } from "@/lib/utils";

export default function ContributionToggle({ value, onChange, options }) {
  return (
    <div className="flex flex-wrap gap-1 rounded-full neo-inset-sm p-1" role="group" aria-label="Contribution to show">
      {options.map((option) => (
        <button
          key={option.key}
          type="button"
          onClick={() => onChange(option.key)}
          aria-pressed={value === option.key}
          className={cn(
            "rounded-full px-3 py-1.5 text-[11px] font-semibold transition",
            value === option.key
              ? "bg-[color:var(--neo-chip-accent-bg)] text-[color:var(--neo-chip-accent-ink)]"
              : "text-[color:var(--neo-ink-soft)] hover:text-[color:var(--neo-ink)]"
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}