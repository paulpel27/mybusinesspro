import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Download, PieChart } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import Badge from "@/components/neo/Badge";
import EmptyState from "@/components/neo/EmptyState";
import Loading from "@/components/neo/Loading";
import { Select } from "@/components/neo/Inputs";
import { useData } from "@/lib/DataContext";
import { formatEUR, formatNumber, formatPercent } from "@/lib/format";
import { fiscalYear, periodRange, todayIso } from "@/lib/accounting";
import { QUOTE_STATUSES, QUOTE_STATUS_TONES, quoteStats, quoteTotals, revenueByContact, revenueByItem, salesRevenue } from "@/lib/sales";

export const Route = createFileRoute("/_authed/sales/reports")({ component: SalesReportsPage });

function SalesReportsPage() {
  const { ledgerInvoices, quotations, salesItems, ready } = useData();
  const currentYear = todayIso().slice(0, 4);
  const [year, setYear] = useState(currentYear);
  const [period, setPeriod] = useState("year");

  if (!ready) return <Loading />;

  const years = [...new Set([...ledgerInvoices.map((invoice) => String(invoice.date || "").slice(0, 4)).filter(Boolean), currentYear])]
    .sort()
    .reverse();
  const range = period === "year" ? fiscalYear(year) : periodRange(year, period);
  const totals = salesRevenue(ledgerInvoices, range.from, range.to);
  const byContact = revenueByContact(ledgerInvoices, range.from, range.to);
  const byItem = revenueByItem(ledgerInvoices, salesItems, range.from, range.to);
  const stats = quoteStats(quotations);
  const topContact = byContact[0];
  const maxContact = topContact ? Math.abs(topContact.net) : 1;

  const exportCsv = () => {
    const rows = [["Contact", "Invoices", "Net revenue", "Still open"]];
    byContact.forEach((row) => rows.push([row.contact, row.count, row.net, row.open]));
    const csv = rows.map((row) => row.map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `mybusinesspro-revenue-${range.label.replace(" ", "-")}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="Sales"
        title="Sales reports"
        description="Invoiced revenue per contact and per item, plus how quotations convert."
      >
        <Select value={period} onChange={(event) => setPeriod(event.target.value)} className="w-32">
          <option value="year">Full year</option>
          <option value="1">Q1</option>
          <option value="2">Q2</option>
          <option value="3">Q3</option>
          <option value="4">Q4</option>
        </Select>
        <Select value={year} onChange={(event) => setYear(event.target.value)} className="w-28">
          {years.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </Select>
        <button type="button" onClick={exportCsv} className="neo-btn px-5 py-3 text-sm font-semibold">
          <Download className="h-4 w-4" /> Export CSV
        </button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Invoiced revenue" value={formatEUR(totals.net)} hint={`${formatNumber(totals.count, 0)} invoices, excl. VAT`} tone="ok" />
        <Stat label="VAT invoiced" value={formatEUR(totals.vat)} hint={range.label} tone="neutral" />
        <Stat label="Top contact" value={topContact ? formatEUR(topContact.net) : "—"} hint={topContact ? topContact.contact : "No revenue yet"} tone="accent" />
      </div>

      <Section title="Invoiced revenue per contact" description={`Net revenue in ${range.label}, credit notes deducted.`}>
        {byContact.length === 0 ? (
          <EmptyState icon={PieChart} title="No invoiced revenue" description="Send invoices in this period to build the report." />
        ) : (
          <ul className="space-y-3">
            {byContact.map((row) => (
              <li key={row.contact}>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="min-w-0 truncate text-[color:var(--neo-ink)]">
                    {row.contact} <span className="text-[color:var(--neo-ink-soft)]">· {row.count}</span>
                  </span>
                  <span className="flex items-center gap-3">
                    {row.open ? <span className="text-[10px] text-[color:var(--neo-ink-soft)]">{formatEUR(row.open)} open</span> : null}
                    <span className="font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(row.net)}</span>
                    <span className="w-12 text-right text-[10px] text-[color:var(--neo-ink-soft)]">
                      {totals.net ? formatPercent((row.net / totals.net) * 100, 0) : "—"}
                    </span>
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#dfe4ee]">
                  <div className="h-full rounded-full bg-[color:var(--neo-accent)]" style={{ width: `${Math.max(2, (Math.abs(row.net) / maxContact) * 100)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Revenue per item" description="Which services earn the most.">
          {byItem.length === 0 ? (
            <EmptyState title="No item revenue" description="Invoice lines built from sales items show up here." />
          ) : (
            <div className="overflow-x-auto neo-scroll">
              <table className="w-full min-w-[320px] text-sm">
                <thead>
                  <tr className="text-[10px] uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">
                    <th className="pb-2 text-left font-semibold">Item</th>
                    <th className="pb-2 text-right font-semibold">Qty</th>
                    <th className="pb-2 text-right font-semibold">Net</th>
                  </tr>
                </thead>
                <tbody>
                  {byItem.map((row) => (
                    <tr key={row.key} className="border-t border-white/60">
                      <td className="py-2 text-[color:var(--neo-ink)]">
                        {row.name}
                        {row.code ? <span className="block text-[10px] text-[color:var(--neo-ink-soft)]">{row.code}</span> : null}
                      </td>
                      <td className="py-2 text-right tnum text-[color:var(--neo-ink-soft)]">{formatNumber(row.quantity, 2)}</td>
                      <td className="py-2 text-right font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(row.net)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>

        <Section title="Quotation funnel" description="All quotations in the administration.">
          <ul className="space-y-2">
            {Object.entries(QUOTE_STATUSES).map(([value, label]) => (
              <li key={value} className="flex items-center justify-between gap-3 text-xs">
                <Badge tone={QUOTE_STATUS_TONES[value]}>{label}</Badge>
                <span className="font-semibold tnum text-[color:var(--neo-ink)]">{stats[value] || 0}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 rounded-2xl neo-inset-sm p-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[color:var(--neo-ink-soft)]">Open quotation value</span>
              <span className="font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(stats.openValue, 2)}</span>
            </div>
            <div className="mt-1 flex items-center justify-between">
              <span className="text-[color:var(--neo-ink-soft)]">Average accepted value</span>
              <span className="font-semibold tnum text-[color:var(--neo-ink)]">
                {formatEUR(
                  quotations.filter((quote) => quote.status === "accepted").reduce((sum, quote) => sum + quoteTotals(quote).total, 0) /
                    Math.max(1, quotations.filter((quote) => quote.status === "accepted").length)
                )}
              </span>
            </div>
          </div>
        </Section>
      </div>
    </div>
  );
}