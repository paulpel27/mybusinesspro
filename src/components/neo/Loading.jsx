export default function Loading({ label = "Loading workspace…" }) {
  return (
    <div className="flex items-center justify-center gap-3 py-20 text-sm text-[color:var(--neo-ink-soft)]">
      <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[color:var(--neo-accent)]" />
      {label}
    </div>
  );
}