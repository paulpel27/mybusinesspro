import { cn } from "@/lib/utils";

export default function DepartmentPicker({ options, selected, onToggle, onSelectAll, onClear }) {
  const allActive = options.length > 0 && selected.length === options.length;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {options.map((option) => {
        const active = selected.includes(option.name);
        return (
          <button
            key={option.name}
            type="button"
            aria-pressed={active}
            onClick={() => onToggle(option.name)}
            className={cn(
              "chip transition-all duration-200",
              active ? "chip-accent" : "chip-neutral opacity-80 hover:opacity-100"
            )}
          >
            {option.name}
            <span className="tnum opacity-70">{option.employees}</span>
          </button>
        );
      })}
      <button type="button" onClick={onSelectAll} disabled={allActive} className="neo-btn neo-btn-ghost px-2 text-[11px] font-semibold">
        All
      </button>
      <button type="button" onClick={onClear} disabled={selected.length === 0} className="neo-btn neo-btn-ghost px-2 text-[11px] font-semibold">
        Clear
      </button>
    </div>
  );
}