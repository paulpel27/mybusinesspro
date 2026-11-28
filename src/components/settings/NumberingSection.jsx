import Section from "@/components/neo/Section";
import { Field, Input } from "@/components/neo/Inputs";
import { Switch } from "@/components/ui/switch";
import { invoiceNumberingEnabled, nextInvoiceNumberFor } from "@/lib/invoiceNumbering";

export default function NumberingSection({ form, invoices, onChange }) {
  const enabled = invoiceNumberingEnabled(form);
  const { number } = nextInvoiceNumberFor(form, invoices);

  return (
    <Section title="Invoice numbering" description="Sequential numbers for new sales invoices.">
      <div className="flex items-center justify-between gap-4 rounded-2xl neo-inset-sm px-4 py-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[color:var(--neo-ink)]">Automatic numbering</p>
          <p className="mt-0.5 text-[11px] leading-snug text-[color:var(--neo-ink-soft)]">
            Each new sales invoice gets the next number for you.
          </p>
        </div>
        <Switch
          checked={enabled}
          onCheckedChange={(checked) => onChange({ autoInvoiceNumber: checked })}
          aria-label="Automatic invoice numbering"
        />
      </div>

      {enabled ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Prefix" hint="Use {year} for the current year.">
            <Input
              value={form.invoiceNumberPrefix ?? ""}
              onChange={(event) => onChange({ invoiceNumberPrefix: event.target.value })}
              placeholder="INV-{year}-"
            />
          </Field>
          <Field label="Next number">
            <Input
              type="number"
              min="1"
              step="1"
              value={form.invoiceNumberNext ?? ""}
              onChange={(event) => onChange({ invoiceNumberNext: event.target.value })}
              placeholder="1"
            />
          </Field>
          <p className="text-[11px] leading-relaxed text-[color:var(--neo-ink-soft)] sm:col-span-2">
            Next invoice: <span className="font-semibold tnum text-[color:var(--neo-ink)]">{number}</span>. The counter moves on
            after every saved invoice, so a deleted invoice does not hand its number to the next one.
          </p>
        </div>
      ) : (
        <p className="mt-4 text-[11px] leading-relaxed text-[color:var(--neo-ink-soft)]">
          You type the number yourself on each new invoice.
        </p>
      )}
    </Section>
  );
}