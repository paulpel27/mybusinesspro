import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Percent } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import Badge from "@/components/neo/Badge";
import EmptyState from "@/components/neo/EmptyState";
import Loading from "@/components/neo/Loading";
import { Select } from "@/components/neo/Inputs";
import { useData } from "@/lib/DataContext";
import { formatDate, formatEUR } from "@/lib/format";
import { periodRange, vatReturn } from "@/lib/accounting";

export const Route = createFileRoute("/_authed/accounting/vat")({ component: VatReturnPage });

function VatReturnPage() {
  const { ledgerAccounts, ledgerEntries, settings, saveSettings, ready } = useData();
  const now = new Date();
  const currentYear = String(now.getFullYear());
  const currentQuarter = String(Math.floor(now.getMonth() / 3) + 1);
  const [year, setYear] = useState(currentYear);
  const [quarter, setQuarter] = useState(currentQuarter);

  if (!ready) return <Loading />;

  const years = [...new Set([...ledgerEntries.map((entry) => String(entry.date || "").slice(0, 4)).filter(Boolean), currentYear])]
    .sort()
    .reverse();
  const range = periodRange(year, quarter);
  const result = vatReturn(ledgerAccounts, ledgerEntries, range.from, range.to);
  const periodEntries = ledgerEntries.filter(
    (entry) =>
      entry.date >= range.from &&
      entry.date <= range.to &&
      (entry.lines || []).some((line) => line.vatCode || line.account === "1750" || line.account === "1510")
  );

  const filed = settings?.vatFiled || {};
  const quarters = ["1", "2", "3", "4"].map((value) => {
    const qRange = periodRange(year, value);
    const qResult = vatReturn(ledgerAccounts, ledgerEntries, qRange.from, qRange.to);
    return { quarter: value, range: qRange, result: qResult, isFiled: Boolean(filed[`${year}-Q${value}`]) };
  });

  const toggleFiled = async (quarter) => {
    const key = `${year}-Q${quarter}`;
    await saveSettings({ vatFiled: { ...filed, [key]: !filed[key] } });
  };

  const boxes = [
    { box: "1a", label: "Supplies and services, 21%", data: result.boxes.high },
    { box: "1b", label: "Supplies and services, 9%", data: result.boxes.low },
    { box: "1c", label: "Supplies and services, 0% or not taxed", data: result.boxes.zero },
    { box: "2a", label: "Reverse charge on services from abroad", data: result.boxes.reverse },
    { box: "4a", label: "Input VAT on purchases, 21%", data: result.boxes.inputHigh },
    { box: "4b", label: "Input VAT on purchases, other rates", data: result.boxes.inputOther },
  ];

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="Accounting"
        title="VAT return"
        description="The VAT position per quarter, taken straight from the ledger and split into the return's boxes."
      >
        <Select value={quarter} onChange={(event) => setQuarter(event.target.value)} className="w-28">
          {["1", "2", "3", "4"].map((value) => (
            <option key={value} value={value}>
              Q{value}
            </option>
          ))}
        </Select>
        <Select value={year} onChange={(event) => setYear(event.target.value)} className="w-28">
          {years.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </Select>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat
          label={result.payable >= 0 ? "VAT to pay" : "VAT to reclaim"}
          value={formatEUR(Math.abs(result.payable))}
          hint={`${range.label} · ${formatDate(range.from, "short")} – ${formatDate(range.to, "short")}`}
          icon={Percent}
          tone={result.payable > 0 ? "warn" : "ok"}
        />
        <Stat label="VAT on sales" value={formatEUR(result.outputVat)} hint="Boxes 1a, 1b and 2a" tone="neutral" />
        <Stat label="Input VAT" value={formatEUR(result.inputVat)} hint="Boxes 4a and 4b, deductible" tone="accent" />
      </div>

      <Section title={`Return ${range.label}`} description="Base amounts and VAT per box. Reverse charge is both charged and deducted.">
        <div className="overflow-x-auto neo-scroll">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="text-[10px] uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">
                <th className="pb-2 text-left font-semibold">Box</th>
                <th className="pb-2 text-left font-semibold">Description</th>
                <th className="pb-2 text-right font-semibold">Base</th>
                <th className="pb-2 text-right font-semibold">VAT</th>
              </tr>
            </thead>
            <tbody>
              {boxes.map((row) => (
                <tr key={row.box} className="border-t border-white/60">
                  <td className="py-2 tnum font-semibold text-[color:var(--neo-ink-soft)]">{row.box}</td>
                  <td className="py-2 text-[color:var(--neo-ink)]">{row.label}</td>
                  <td className="py-2 text-right tnum text-[color:var(--neo-ink-soft)]">{formatEUR(row.data.base, 2)}</td>
                  <td className="py-2 text-right font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(row.data.vat, 2)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-white/80">
                <td className="pt-2" colSpan={3}>
                  <span className="text-xs font-semibold text-[color:var(--neo-ink)]">
                    Total {result.payable >= 0 ? "to pay" : "to reclaim"}
                  </span>
                </td>
                <td className="pt-2 text-right font-heading text-base font-semibold tnum text-[color:var(--neo-ink)]">
                  {formatEUR(Math.abs(result.payable), 2)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Section>

      <Section title={`VAT returns ${year}`} description="All four quarters, with what is due and whether the return was filed.">
        <div className="overflow-x-auto neo-scroll">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="text-[10px] uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">
                <th className="pb-2 text-left font-semibold">Quarter</th>
                <th className="pb-2 text-right font-semibold">VAT on sales</th>
                <th className="pb-2 text-right font-semibold">Input VAT</th>
                <th className="pb-2 text-right font-semibold">Position</th>
                <th className="pb-2 text-right font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {quarters.map((row) => (
                <tr key={row.quarter} className="border-t border-white/60">
                  <td className="py-2 text-[color:var(--neo-ink)]">Q{row.quarter}</td>
                  <td className="py-2 text-right tnum text-[color:var(--neo-ink-soft)]">{formatEUR(row.result.outputVat, 2)}</td>
                  <td className="py-2 text-right tnum text-[color:var(--neo-ink-soft)]">{formatEUR(row.result.inputVat, 2)}</td>
                  <td className="py-2 text-right font-semibold tnum text-[color:var(--neo-ink)]">
                    {formatEUR(Math.abs(row.result.payable), 2)}
                    <span className="ml-1 text-[10px] font-normal text-[color:var(--neo-ink-soft)]">
                      {row.result.payable >= 0 ? "to pay" : "to reclaim"}
                    </span>
                  </td>
                  <td className="py-2 text-right">
                    <button type="button" onClick={() => toggleFiled(row.quarter)} className="inline-flex">
                      <Badge tone={row.isFiled ? "ok" : "warn"}>{row.isFiled ? "Filed" : "Open"}</Badge>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="VAT postings in this period" description="The entries that feed the return.">
        {periodEntries.length === 0 ? (
          <EmptyState icon={Percent} title="No VAT postings" description="Book an invoice or a journal entry with a VAT code in this quarter." />
        ) : (
          <ul className="divide-y divide-white/60">
            {periodEntries.map((entry) => {
              const vatTotal = (entry.lines || [])
                .filter((line) => line.account === "1750" || line.account === "1510")
                .reduce((sum, line) => sum + (line.debit || 0) - (line.credit || 0), 0);
              return (
                <li key={entry.id} className="flex flex-wrap items-center gap-3 py-2.5">
                  <span className="w-16 shrink-0 text-[11px] tnum text-[color:var(--neo-ink-soft)]">{formatDate(entry.date, "short")}</span>
                  <span className="min-w-0 flex-1 truncate text-xs text-[color:var(--neo-ink)]">{entry.description}</span>
                  <Badge tone={vatTotal > 0 ? "accent" : "neutral"}>{vatTotal > 0 ? "input" : "output"}</Badge>
                  <span className="shrink-0 text-xs font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(Math.abs(vatTotal), 2)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <p className="px-1 text-[11px] leading-relaxed text-[color:var(--neo-ink-soft)]">
        The return is calculated from the VAT codes on your postings: 21% and 9% sales, 0% and EU services, reverse charge, and the
        deductible VAT on purchases. File the figures with the tax office and record the payment as a bank entry.
      </p>
    </div>
  );
}