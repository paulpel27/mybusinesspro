import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Banknote, FileText, Landmark, Percent, Scale, TrendingDown, TrendingUp } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import Badge from "@/components/neo/Badge";
import EmptyState from "@/components/neo/EmptyState";
import Loading from "@/components/neo/Loading";
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useData } from "@/lib/DataContext";
import { formatDate, formatEUR, formatNumber, formatPercent } from "@/lib/format";
import { JOURNALS, businessMonitor, financialKpis, monthlyFinancials, periodRange, todayIso } from "@/lib/accounting";

export const Route = createFileRoute("/_authed/accounting/")({ component: AccountingPage });

function AgingList({ buckets, emptyText }) {
  const rows = [
    { label: "Current", value: buckets.current },
    { label: "1–30 days", value: buckets.d30 },
    { label: "31–60 days", value: buckets.d60 },
    { label: "Over 60 days", value: buckets.older },
  ];
  if (!buckets.total) return <p className="text-xs text-[color:var(--neo-ink-soft)]">{emptyText}</p>;
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.label} className="flex items-center justify-between gap-3 text-xs">
          <span className="text-[color:var(--neo-ink-soft)]">{row.label}</span>
          <span className={`font-semibold tnum ${row.label === "Over 60 days" && row.value ? "text-[color:var(--neo-danger)]" : "text-[color:var(--neo-ink)]"}`}>
            {formatEUR(row.value)}
          </span>
        </li>
      ))}
      <li className="flex items-center justify-between gap-3 border-t border-white/60 pt-2 text-xs font-semibold">
        <span className="text-[color:var(--neo-ink)]">Total open</span>
        <span className="tnum text-[color:var(--neo-ink)]">{formatEUR(buckets.total)}</span>
      </li>
    </ul>
  );
}

function AccountingPage() {
  const { ledgerAccounts, ledgerEntries, ledgerInvoices, ready } = useData();

  if (!ready) return <Loading />;

  const today = todayIso();
  const now = new Date();
  const year = now.getFullYear();
  const monitor = businessMonitor(ledgerAccounts, ledgerEntries, ledgerInvoices, year, today);
  const quarter = periodRange(year, Math.floor(now.getMonth() / 3) + 1);
  const recent = ledgerEntries.slice(0, 6);
  const kpis = financialKpis(ledgerAccounts, ledgerEntries, ledgerInvoices, year, today);
  const monthly = monthlyFinancials(ledgerAccounts, ledgerEntries, year, today);

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="Accounting"
        title="Business monitor"
        description={`Double-entry bookkeeping for ${year}: result, bank position, VAT and outstanding items.`}
      >
        <Link to="/accounting/entries" className="neo-btn px-5 py-3 text-sm font-semibold">
          Journal entries
        </Link>
        <Link to="/accounting/reports" className="neo-btn neo-btn-accent px-5 py-3 text-sm font-semibold">
          <Scale className="h-4 w-4" /> Financial reports
        </Link>
      </PageHeader>

      {ledgerAccounts.length === 0 ? (
        <Section>
          <EmptyState
            icon={Landmark}
            title="Set up your chart of accounts"
            description="Add the ledger accounts you book on. The standard scheme can be created from the chart of accounts page."
            action={
              <Link to="/accounting/accounts" className="neo-btn px-4 py-2 text-xs font-semibold">
                Open chart of accounts
              </Link>
            }
          />
        </Section>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Revenue this year" value={formatEUR(monitor.revenue)} hint="Turnover booked in the ledger" icon={TrendingUp} tone="ok" />
            <Stat label="Operating expenses" value={formatEUR(monitor.expenses)} hint="Wages, rent and other costs" icon={TrendingDown} tone="neutral" />
            <Stat
              label="Result"
              value={formatEUR(monitor.result)}
              hint={monitor.result >= 0 ? "Profit before tax" : "Loss before tax"}
              icon={Landmark}
              tone={monitor.result >= 0 ? "accent" : "danger"}
            />
            <Stat label="Bank & cash" value={formatEUR(monitor.bank)} hint="Balance of the bank and cash accounts" icon={Banknote} tone="accent" />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Stat
              label={`VAT ${monitor.vatPeriod}`}
              value={formatEUR(monitor.vatDue)}
              hint={monitor.vatDue >= 0 ? "To pay to the tax office" : "To reclaim"}
              icon={Percent}
              tone={monitor.vatDue > 0 ? "warn" : "ok"}
            />
            <Stat
              label="Open receivables"
              value={formatEUR(monitor.receivable.total)}
              hint={`${formatEUR(monitor.receivable.overdue)} overdue`}
              icon={FileText}
              tone={monitor.receivable.overdue > 0 ? "warn" : "neutral"}
            />
            <Stat
              label="Open payables"
              value={formatEUR(monitor.payable.total)}
              hint={`${formatEUR(monitor.payable.overdue)} overdue`}
              icon={FileText}
              tone={monitor.payable.overdue > 0 ? "warn" : "neutral"}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Working capital" value={formatEUR(kpis.workingCapital)} hint="Assets minus liabilities" tone="neutral" />
            <Stat label="Solvency" value={formatPercent(kpis.solvency)} hint="Equity as share of assets" tone={kpis.solvency > 25 ? "ok" : "warn"} />
            <Stat label="Profitability" value={formatPercent(kpis.profitability)} hint="Result as share of revenue" tone={kpis.profitability >= 0 ? "ok" : "danger"} />
            <Stat label="DSO" value={`${formatNumber(kpis.dso, 0)} d`} hint="Days sales outstanding" tone={kpis.dso > 30 ? "warn" : "ok"} />
          </div>

          <Section title="Revenue and result per month" description="Booked revenue, expenses and the monthly result.">
            {monthly.length === 0 ? (
              <EmptyState title="No months booked" description="Post entries to see the trend." />
            ) : (
              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={monthly} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="rgba(148,163,184,0.3)" strokeDasharray="3 6" />
                    <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#6d788c" }} />
                    <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#9aa4b6" }} tickFormatter={(value) => `${Math.round(value / 1000)}k`} />
                    <Tooltip
                      contentStyle={{ borderRadius: 14, border: "none", boxShadow: "0 12px 30px rgba(42,50,68,0.16)", fontSize: 12 }}
                      formatter={(value, name) => [formatEUR(value), name]}
                    />
                    <Bar dataKey="revenue" name="Revenue" fill="#4c63d2" radius={[6, 6, 0, 0]} barSize={16} />
                    <Bar dataKey="expenses" name="Expenses" fill="#cbd4e6" radius={[6, 6, 0, 0]} barSize={16} />
                    <Line type="monotone" dataKey="result" name="Result" stroke="#2f9e7a" strokeWidth={2.5} dot={{ r: 3, fill: "#2f9e7a" }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            )}
          </Section>

          <div className="grid gap-6 lg:grid-cols-2">
            <Section
              title="Outstanding receivables"
              description="Sales invoices that have not been paid yet."
              action={
                <Link to="/accounting/invoices" className="text-[11px] font-semibold text-[color:var(--neo-accent)]">
                  Invoices
                </Link>
              }
            >
              <AgingList buckets={monitor.receivable} emptyText="Every sales invoice has been paid." />
            </Section>

            <Section
              title="Outstanding payables"
              description="Purchase invoices still to be paid."
              action={
                <Link to="/accounting/invoices" className="text-[11px] font-semibold text-[color:var(--neo-accent)]">
                  Invoices
                </Link>
              }
            >
              <AgingList buckets={monitor.payable} emptyText="No purchase invoices are open." />
            </Section>

            <Section
              title="Recent journal entries"
              description="The latest postings across all journals."
              className="lg:col-span-2"
              action={
                <Link to="/accounting/entries" className="inline-flex items-center gap-1 text-[11px] font-semibold text-[color:var(--neo-accent)]">
                  All entries <ArrowRight className="h-3 w-3" />
                </Link>
              }
            >
              {recent.length === 0 ? (
                <EmptyState title="No entries yet" description="Book a journal entry or an invoice to fill the ledger." />
              ) : (
                <ul className="divide-y divide-white/60">
                  {recent.map((entry) => (
                    <li key={entry.id} className="flex flex-wrap items-center gap-3 py-2.5">
                      <span className="w-20 shrink-0 text-[11px] tnum text-[color:var(--neo-ink-soft)]">{formatDate(entry.date, "short")}</span>
                      <Badge tone={entry.journal === "payroll" ? "accent" : "neutral"}>{JOURNALS[entry.journal] || "Memoriaal"}</Badge>
                      <span className="min-w-0 flex-1 truncate text-xs text-[color:var(--neo-ink)]">{entry.description}</span>
                      <span className="shrink-0 text-xs font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(entry.debit)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          </div>

          <Section title={`VAT ${quarter.label}`} description="Position for the current VAT return period.">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl neo-inset-sm p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--neo-ink-soft)]">VAT on sales</p>
                <p className="mt-1 text-lg font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(monitor.vatDue >= 0 ? monitor.vatDue : 0)}</p>
                <p className="mt-1 text-[11px] text-[color:var(--neo-ink-soft)]">Net of input VAT</p>
              </div>
              <div className="rounded-2xl neo-inset-sm p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--neo-ink-soft)]">Entries in period</p>
                <p className="mt-1 text-lg font-semibold tnum text-[color:var(--neo-ink)]">
                  {formatNumber(ledgerEntries.filter((entry) => entry.date >= quarter.from && entry.date <= quarter.to).length, 0)}
                </p>
                <p className="mt-1 text-[11px] text-[color:var(--neo-ink-soft)]">
                  {formatDate(quarter.from, "short")} – {formatDate(quarter.to, "short")}
                </p>
              </div>
              <div className="rounded-2xl neo-inset-sm p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--neo-ink-soft)]">Next step</p>
                <Link to="/accounting/vat" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[color:var(--neo-accent)]">
                  Open the VAT return <ArrowRight className="h-3 w-3" />
                </Link>
                <p className="mt-1 text-[11px] text-[color:var(--neo-ink-soft)]">Per quarter, with all boxes</p>
              </div>
            </div>
          </Section>
        </>
      )}
    </div>
  );
}