export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
      {Icon ? (
        <span className="grid h-12 w-12 place-items-center rounded-full neo-inset-sm text-[color:var(--neo-ink-soft)]">
          <Icon className="h-5 w-5" />
        </span>
      ) : null}
      <div>
        <p className="font-heading text-sm font-semibold text-[color:var(--neo-ink)]">{title}</p>
        {description ? <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-[color:var(--neo-ink-soft)]">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}