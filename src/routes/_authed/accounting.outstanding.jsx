import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Clock } from "lucide-react";
import DateRangeFilter from "@/components/filters/DateRangeFilter";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import Badge from "@/components/neo/Badge";
import EmptyState from "@/components/neo/EmptyState";
import Loading from "@/components/neo/Loading";
import { useData } from "@/lib/DataContext";
import { formatDate, formatEUR } from "@/lib/format";
import { documentTotals, isOutstanding, round2, todayIso } from "@/lib/accounting";
import { inPeriodRange } from "@/lib/periodFilter";

export const Route = createFileRoute("/_authed/accounting/outstanding")({ component: OutstandingPage });

function ageAnalysis(invoices, today) {
  const map = new Map();
  invoices.filter(isOutstanding).forEach((invoice) => {
    const total = documentTotals(invoice).total;
    const days = invoice.dueDate ? Math.floor((new Date(`${today}T00:00:00Z`) - new Date(`${invoice.dueDate}T00:00:00Z`)) / 86400000) : 0;
    const row = map.get(invoice.contactName) || { contact: invoice.contactName, current: 0, d30: 0, d60: 0, d90: 0, total: 0, count: 0 };
    row.total = round2(row.total + total);
    row.count += 1;
    if (days <= 0) row.current = round2(row.current + total);
    else if (days <= 30) row.d30 = round2(row.d30 + total);
    else if (days <= 60) row.d60 = round2(row.d60 + total);
    else row.d90 = round2(row.d90 + total);
    map.set(invoice.contactName, row);
  });
  return [...map.values()].sort((a, b) => b.total - a.total);
}

function AgeTable({ rows, label }) {
  if (rows.length === 0) return <EmptyState icon={Clock} title={`No open ${label}`} description="Everything has been settled." />;
  const totals = rows.reduce(
    (sum, row) => ({
      current: round2(sum.current + row.current),
      d30: round2(sum.d30 + row.d30),
      d60: round2(sum.d60 + row.d60),
      d90: round2(sum.d90 + row.d90),
      total: round2(sum.total + row.total),
    }),
    { current: 0, d30: 0, d60: 0, d90: 0, total: 0 }
  );
  return (
    <div className="overflow-x-auto neo-scroll">
      <table className="w-full min-w-[620px] text-sm">
        <thead>
          <tr className="text-[10px] uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">
            <th className="pb-2 text-left font-semibold">Contact</th>
            <th className="pb-2 text-right font-semibold">Current</th>
            <th className="pb-2 text-right font-semibold">1–30</th>
            <th className="pb-2 text-right font-semibold">31–60</th>
            <th className="pb-2 text-right font-semibold">60+</th>
            <th className="pb-2 text-right font-semibold">Total</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.contact} className="border-t border-white/60">
              <td className="py-2 text-[color:var(--neo-ink)]">
                {row.contact}
                <span className="block text-[10px] text-[color:var(--neo-ink-soft)]">{row.count} invoices</span>
              </td>
              <td className="py-2 text-right tnum text-[color:var(--neo-ink-soft)]">{row.current ? formatEUR(row.current) : "—"}</td>
              <td className="py-2 text-right tnum text-[color:var(--neo-ink-soft)]">{row.d30 ? formatEUR(row.d30) : "—"}</td>
              <td className="py-2 text-right tnum text-[color:var(--neo-ink-soft)]">{row.d60 ? formatEUR(row.d60) : "—"}</td>
              <td className="py-2 text-right tnum text-[color:var(--neo-danger)]">{row.d90 ? formatEUR(row.d90) : "—"}</td>
              <td className="py-2 text-right font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(row.total)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-white/80 text-[11px] font-semibold">
            <td className="pt-2">Total</td>
            <td className="pt-2 text-right tnum">{formatEUR(totals.current)}</td>
            <td className="pt-2 text-right tnum">{formatEUR(totals.d30)}</td>
            <td className="pt-2 text-right tnum">{formatEUR(totals.d60)}</td>
            <td className="pt-2 text-right tnum">{formatEUR(totals.d90)}</td>
            <td className="pt-2 text-right tnum">{formatEUR(totals.total)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

function OutstandingPage() {
  const { ledgerInvoices, ready } = useData();
  const [range, setRange] = useState({ from: "", to: "" });

  if (!ready) return <Loading />;

  const today = todayIso();
  const scoped = ledgerInvoices.filter((invoice) => inPeriodRange(invoice.date, range.from, range.to));
  const debtors = ageAnalysis(scoped.filter((invoice) => invoice.type === "sales"), today);
  const creditors = ageAnalysis(scoped.filter((invoice) => invoice.type === "purchase"), today);
  const openSales = scoped.filter((invoice) => invoice.type === "sales" && isOutstanding(invoice));
  const openPurchases = scoped.filter((invoice) => invoice.type === "purchase" && isOutstanding(invoice));
  const sum = (rows) => rows.reduce((total, row) => total + row.total, 0);

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="Accounting"
        title="Outstanding items"
        description="Debtors and creditors per contact, with an age analysis in 30, 60 and 90 days."
      >
        <DateRangeFilter from={range.from} to={range.to} onChange={setRange} label="Invoice date" />
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Debtors" value={formatEUR(sum(debtors))} hint={`${openSales.length} open sales invoices`} tone="accent" />
        <Stat label="Creditors" value={formatEUR(sum(creditors))} hint={`${openPurchases.length} open purchase invoices`} tone="warn" />
        <Stat label="Net position" value={formatEUR(sum(debtors) - sum(creditors))} hint="Receivable minus payable" tone="neutral" />
        <Stat label="Oldest item" value={`${Math.max(0, ...openSales.map((invoice) => (invoice.dueDate ? Math.floor((new Date(`${today}T00:00:00Z`) - new Date(`${invoice.dueDate}T00:00:00Z`)) / 86400000) : 0)), ...openPurchases.map((invoice) => (invoice.dueDate ? Math.floor((new Date(`${today}T00:00:00Z`) - new Date(`${invoice.dueDate}T00:00:00Z`)) / 86400000) : 0)))} d`} hint="Most overdue invoice" tone="danger" />
      </div>

      <Section title="Debtors" description="Customers with outstanding sales invoices.">
        <AgeTable rows={debtors} label="receivables" />
      </Section>

      <Section title="Creditors" description="Suppliers with outstanding purchase invoices.">
        <AgeTable rows={creditors} label="payables" />
      </Section>

      <Section title="Open documents" description="Every outstanding invoice, oldest due date first.">
        {[...openSales, ...openPurchases].length === 0 ? (
          <EmptyState icon={Clock} title="Nothing outstanding" description="All invoices have been paid." />
        ) : (
          <ul className="divide-y divide-white/60">
            {[...openSales, ...openPurchases]
              .sort((a, b) => String(a.dueDate || "").localeCompare(String(b.dueDate || "")))
              .map((invoice) => (
                <li key={invoice.id} className="flex flex-wrap items-center gap-3 py-2.5">
                  <Badge tone={invoice.type === "sales" ? "accent" : "neutral"}>{invoice.type === "sales" ? "Sales" : "Purchase"}</Badge>
                  <span className="w-24 shrink-0 text-[11px] tnum text-[color:var(--neo-ink-soft)]">{invoice.number}</span>
                  <span className="min-w-0 flex-1 truncate text-xs text-[color:var(--neo-ink)]">{invoice.contactName}</span>
                  <span className="text-[11px] text-[color:var(--neo-ink-soft)]">due {formatDate(invoice.dueDate, "short")}</span>
                  <span className="text-xs font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(documentTotals(invoice).total, 2)}</span>
                </li>
              ))}
          </ul>
        )}
      </Section>
    </div>
  );
}