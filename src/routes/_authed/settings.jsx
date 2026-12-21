import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Save } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Loading from "@/components/neo/Loading";
import { Field, Input } from "@/components/neo/Inputs";
import AccessCodeSection from "@/components/settings/AccessCodeSection";
import BackupSection from "@/components/settings/BackupSection";
import EncryptionSection from "@/components/settings/EncryptionSection";
import LogoField from "@/components/settings/LogoField";
import NumberingSection from "@/components/settings/NumberingSection";
import WipeDataSection from "@/components/settings/WipeDataSection";
import { useData } from "@/lib/DataContext";
import { nextInvoiceNumberFor } from "@/lib/invoiceNumbering";

export const Route = createFileRoute("/_authed/settings")({ component: SettingsPage });

const NUMERIC_KEYS = [
  "payDay",
  "holidayAllowanceRate",
  "pensionEmployeeRate",
  "pensionEmployerRate",
  "pensionFranchiseMonthly",
  "socialPremiumRate",
  "socialMaxWageMonthly",
  "taxCreditMonthly",
  "leaveDaysPerYear",
  "hoursPerDay",
  "invoiceNumberNext",
];

function SettingsPage() {
  const { settings, ready, saveSettings, logActivity, ledgerInvoices } = useData();
  const [form, setForm] = useState(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!settings) return;
    setForm({
      ...settings,
      autoInvoiceNumber: settings.autoInvoiceNumber !== false,
      invoiceNumberPrefix: settings.invoiceNumberPrefix ?? "INV-{year}-",
      invoiceNumberNext: settings.invoiceNumberNext ?? "",
      taxBrackets: (settings.taxBrackets || []).map((bracket) => ({
        upTo: bracket.upTo === null || bracket.upTo === undefined ? "" : bracket.upTo,
        rate: bracket.rate,
      })),
    });
  }, [settings]);

  if (!ready || !form) return <Loading />;

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));
  const updateBracket = (index, key, value) =>
    setForm((prev) => ({
      ...prev,
      taxBrackets: prev.taxBrackets.map((bracket, i) => (i === index ? { ...bracket, [key]: value } : bracket)),
    }));

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const payload = { ...form };
      NUMERIC_KEYS.forEach((key) => {
        payload[key] = Number(payload[key]) || 0;
      });
      payload.taxBrackets = form.taxBrackets.map((bracket) => ({
        upTo: bracket.upTo === "" ? null : Number(bracket.upTo),
        rate: Number(bracket.rate) || 0,
      }));
      payload.autoInvoiceNumber = Boolean(form.autoInvoiceNumber);
      if (!(payload.invoiceNumberNext >= 1)) {
        payload.invoiceNumberNext = nextInvoiceNumberFor(payload, ledgerInvoices).sequence;
      }
      await saveSettings(payload);
      await logActivity("Payroll settings updated", "settings");
      setStatus("Settings saved");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader eyebrow="Workspace" title="Settings" description="Company details, statutory rates and the local database behind this app.">
        <button type="submit" form="settings-form" disabled={busy} className="neo-btn neo-btn-accent px-5 py-3 text-sm font-semibold">
          <Save className="h-4 w-4" /> Save settings
        </button>
      </PageHeader>

      {status ? <p className="rounded-xl neo-inset-sm px-4 py-2.5 text-xs font-medium text-[color:var(--neo-ink)]">{status}</p> : null}

      <form id="settings-form" onSubmit={submit} className="grid gap-6 lg:grid-cols-2">
        <Section title="Company" description="Shown on payslips and journal references.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Company name" className="sm:col-span-2">
              <Input value={form.companyName || ""} onChange={set("companyName")} />
            </Field>
            <Field label="Chamber of commerce">
              <Input value={form.kvk || ""} onChange={set("kvk")} />
            </Field>
            <Field label="Payroll tax number">
              <Input value={form.taxNumber || ""} onChange={set("taxNumber")} />
            </Field>
            <Field label="Street" className="sm:col-span-2">
              <Input value={form.street || ""} onChange={set("street")} />
            </Field>
            <Field label="Postal code">
              <Input value={form.postalCode || ""} onChange={set("postalCode")} />
            </Field>
            <Field label="City">
              <Input value={form.city || ""} onChange={set("city")} />
            </Field>
            <Field label="Email">
              <Input type="email" value={form.email || ""} onChange={set("email")} />
            </Field>
            <Field label="Phone">
              <Input value={form.phone || ""} onChange={set("phone")} />
            </Field>
            <Field label="Logo" className="sm:col-span-2">
              <LogoField value={form.logoDataUrl || ""} onChange={(logo) => setForm((prev) => ({ ...prev, ...logo }))} />
            </Field>
          </div>
        </Section>

        <NumberingSection
          form={form}
          invoices={ledgerInvoices}
          onChange={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
        />

        <Section title="Payroll rates" description="Used by the gross-to-net calculation for every new run.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Pay day of month">
              <Input type="number" min="1" max="28" value={form.payDay} onChange={set("payDay")} />
            </Field>
            <Field label="Holiday allowance %">
              <Input type="number" step="0.1" value={form.holidayAllowanceRate} onChange={set("holidayAllowanceRate")} />
            </Field>
            <Field label="Pension employee %">
              <Input type="number" step="0.1" value={form.pensionEmployeeRate} onChange={set("pensionEmployeeRate")} />
            </Field>
            <Field label="Pension employer %">
              <Input type="number" step="0.1" value={form.pensionEmployerRate} onChange={set("pensionEmployerRate")} />
            </Field>
            <Field label="Pension franchise (monthly)">
              <Input type="number" step="1" value={form.pensionFranchiseMonthly} onChange={set("pensionFranchiseMonthly")} />
            </Field>
            <Field label="Social premium %">
              <Input type="number" step="0.1" value={form.socialPremiumRate} onChange={set("socialPremiumRate")} />
            </Field>
            <Field label="Maximum premium wage">
              <Input type="number" step="1" value={form.socialMaxWageMonthly} onChange={set("socialMaxWageMonthly")} />
            </Field>
            <Field label="Tax credit per month">
              <Input type="number" step="1" value={form.taxCreditMonthly} onChange={set("taxCreditMonthly")} />
            </Field>
            <Field label="Leave days per year">
              <Input type="number" step="0.5" value={form.leaveDaysPerYear} onChange={set("leaveDaysPerYear")} />
            </Field>
            <Field label="Hours per day">
              <Input type="number" step="0.5" value={form.hoursPerDay} onChange={set("hoursPerDay")} />
            </Field>
          </div>
        </Section>

        <Section title="Tax brackets" description="Annual thresholds and rates for payroll tax">
          <div className="space-y-3">
            {form.taxBrackets.map((bracket, index) => (
              <div key={`bracket-${index}`} className="grid grid-cols-[1fr_1fr_auto] items-end gap-3">
                <Field label={index === 0 ? "Up to (annual)" : `Bracket ${index + 1} up to`}>
                  <Input
                    type="number"
                    value={bracket.upTo}
                    placeholder="No limit"
                    onChange={(event) => updateBracket(index, "upTo", event.target.value)}
                  />
                </Field>
                <Field label="Rate %">
                  <Input type="number" step="0.01" value={bracket.rate} onChange={(event) => updateBracket(index, "rate", event.target.value)} />
                </Field>
                <span className="pb-2.5 text-[11px] text-[color:var(--neo-ink-soft)]">{index === 0 ? "first" : index === form.taxBrackets.length - 1 ? "top" : ""}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-[color:var(--neo-ink-soft)]">
            Leave the last threshold empty for the top bracket. Rates apply to the annualised taxable wage.
          </p>
        </Section>
      </form>

      <div className="grid gap-6 lg:grid-cols-2">
        <BackupSection />
        <AccessCodeSection />
      </div>

      <EncryptionSection />

      <WipeDataSection />
    </div>
  );
}