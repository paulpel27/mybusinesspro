import { INVOICE_TEMPLATES } from "@/lib/invoiceTemplates";

// Layout chooser for the invoice PDF, with the saved default as the reference.
export default function TemplateSelector({ value, savedValue, onChange, onSaveDefault, status }) {
  const active = INVOICE_TEMPLATES.find((item) => item.id === value) || INVOICE_TEMPLATES[0];

  return (
    <div className="rounded-2xl neo-inset-sm p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {INVOICE_TEMPLATES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              aria-pressed={value === item.id}
              className={value === item.id ? "chip chip-accent px-3 py-1.5 text-[11px]" : "chip chip-neutral px-3 py-1.5 text-[11px]"}
            >
              {item.name}
            </button>
          ))}
        </div>
        {value === savedValue ? (
          <span className="text-[11px] font-medium text-[color:var(--neo-ink-soft)]">Default design</span>
        ) : (
          <button type="button" onClick={onSaveDefault} className="neo-btn px-3 py-1.5 text-[11px] font-semibold">
            Set as default
          </button>
        )}
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-[color:var(--neo-ink-soft)]">{active.description}</p>
      {status ? <p className="mt-1 text-[11px] font-medium text-[color:var(--neo-ok)]">{status}</p> : null}
    </div>
  );
}