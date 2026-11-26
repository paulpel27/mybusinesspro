export default function PageHeader({ eyebrow, title, description, children }) {
  return (
    <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {eyebrow ? (
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[color:var(--neo-ink-soft)]">{eyebrow}</p>
        ) : null}
        <h1 className="font-heading text-[26px] font-semibold leading-tight text-[color:var(--neo-ink)] sm:text-[32px]">{title}</h1>
        {description ? (
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[color:var(--neo-ink-soft)]">{description}</p>
        ) : null}
      </div>
      {children ? <div className="flex flex-wrap items-center gap-2">{children}</div> : null}
    </header>
  );
}