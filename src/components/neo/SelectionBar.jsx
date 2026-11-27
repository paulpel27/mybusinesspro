// Bar shown above a list once rows are selected: count, select-all, clear and
// the list's own bulk action buttons.
export default function SelectionBar({ count, total, onSelectAll, onClear, children }) {
  if (!count) return null;

  return (
    <div className="mb-3 flex flex-wrap items-center gap-2 rounded-2xl neo-inset-sm px-3 py-2">
      <span className="text-[11px] font-semibold text-[color:var(--neo-ink)]">{count} selected</span>
      {count < total ? (
        <button type="button" onClick={onSelectAll} className="text-[11px] font-semibold text-[color:var(--neo-accent)]">
          Select all {total}
        </button>
      ) : null}
      <button type="button" onClick={onClear} className="text-[11px] font-semibold text-[color:var(--neo-ink-soft)]">
        Clear
      </button>
      <div className="ml-auto flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}