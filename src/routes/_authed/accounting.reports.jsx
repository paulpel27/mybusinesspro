import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Scale } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import Badge from "@/components/neo/Badge";
import EmptyState from "@/components/neo/EmptyState";
import Loading from "@/components/neo/Loading";
import { Select } from "@/components/neo/Inputs";
import { useData } from "@/lib/DataContext";
import { formatDate, formatEUR, formatPercent } from "@/lib/format";
import { balanceSheet, fiscalYear, periodRange, profitLoss, trialBalance } from "@/lib/accounting";

export const Route = createFileRoute("/_authed/accounting/reports")({ component: FinancialReportsPage });

function BalanceList({ rows, emptyText }) {
  if (!rows.length) return <p className="text-xs text-[color:var(--neo-ink-soft)]">{emptyText}</p>;
  return (
    <ul className="space-y-1.5">
      {rows.map(({ account, amount }) => (
        <li key={account.id} className="flex items-center justify-between gap-3 text-xs">
          <span className="min-w-0 truncate text-[color:var(--neo-ink-soft)]">
            {account.code} · {account.name}
          </span>
          <span className="shrink-0 font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(amount, 2)}</span>
        </li>
      ))}
    </ul>
  );
}

function FinancialReportsPage() {
  const { ledgerAccounts, ledgerEntries, ready } = useData();
  const currentYear = String(new Date().getFullYear());
  const [year, setYear] = useState(currentYear);
  const [period, setPeriod] = useState("year");

  if (!ready) return <Loading />;

  const years = [...new Set([...ledgerEntries.map((entry) => String(entry.date || "").slice(0, 4)).filter(Boolean), currentYear])]
    .sort()
    .reverse();
  const range = period === "year" ? fiscalYear(year) : periodRange(year, period);
  const trial = trialBalance(ledgerAccounts, ledgerEntries, range.from, range.to);
  const sheet = balanceSheet(ledgerAccounts, ledgerEntries, range.to);
  const pl = profitLoss(ledgerAccounts, ledgerEntries, range.from, range.to);
  const previousRange =
    period === "year"
      ? fiscalYear(String(Number(year) - 1))
      : periodRange(Number(period) === 1 ? String(Number(year) - 1) : year, Number(period) === 1 ? "4" : String(Number(period) - 1));
  const previous = profitLoss(ledgerAccounts, ledgerEntries, previousRange.from, previousRange.to);
  const change = (current, before) => {
    if (!before) return "No comparison";
    const value = ((current - before) / Math.abs(before)) * 100;
    return `${value >= 0 ? "+" : ""}${formatPercent(value, 1)} vs ${previousRange.label}`;
  };

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="Accounting"
        title="Financial reports"
        description={`Trial balance, balance sheet and profit & loss for ${range.label}.`}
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
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Revenue" value={formatEUR(pl.revenueTotal)} hint={change(pl.revenueTotal, previous.revenueTotal)} icon={Scale} tone="ok" />
        <Stat label="Expenses" value={formatEUR(pl.expenseTotal)} hint={change(pl.expenseTotal, previous.expenseTotal)} tone="neutral" />
        <Stat
          label="Result"
          value={formatEUR(pl.result)}
          hint={change(pl.result, previous.result)}
          tone={pl.result >= 0 ? "accent" : "danger"}
        />
      </div>

      <Section
        title="Trial balance"
        description="Opening balance, movements and the closing balance per account."
        action={<Badge tone={trial.balanced ? "ok" : "danger"}>{trial.balanced ? "Debit equals credit" : "Out of balance"}</Badge>}
      >
        {trial.rows.length === 0 ? (
          <EmptyState icon={Scale} title="Nothing booked in this period" description="Choose another period or book entries first." />
        ) : (
          <div className="overflow-x-auto neo-scroll">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="text-[10px] uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">
                  <th className="pb-2 text-left font-semibold">Account</th>
                  <th className="pb-2 text-right font-semibold">Opening</th>
                  <th className="pb-2 text-right font-semibold">Debit</th>
                  <th className="pb-2 text-right font-semibold">Credit</th>
                  <th className="pb-2 text-right font-semibold">Closing</th>
                </tr>
              </thead>
              <tbody>
                {trial.rows.map((row) => (
                  <tr key={row.account.id} className="border-t border-white/60">
                    <td className="py-2 pr-3 text-[color:var(--neo-ink)]">
                      <span className="tnum text-[color:var(--neo-ink-soft)]">{row.account.code}</span> · {row.account.name}
                    </td>
                    <td className="py-2 text-right tnum text-[color:var(--neo-ink-soft)]">{formatEUR(row.opening, 2)}</td>
                    <td className="py-2 text-right tnum text-[color:var(--neo-ink-soft)]">{row.debit ? formatEUR(row.debit, 2) : ""}</td>
                    <td className="py-2 text-right tnum text-[color:var(--neo-ink-soft)]">{row.credit ? formatEUR(row.credit, 2) : ""}</td>
                    <td className="py-2 text-right font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(row.closing, 2)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-white/80 text-[11px] font-semibold">
                  <td className="pt-2">Total movements</td>
                  <td className="pt-2 text-right tnum text-[color:var(--neo-ink-soft)]">—</td>
                  <td className="pt-2 text-right tnum">{formatEUR(trial.totals.debit, 2)}</td>
                  <td className="pt-2 text-right tnum">{formatEUR(trial.totals.credit, 2)}</td>
                  <td className="pt-2 text-right tnum text-[color:var(--neo-ink-soft)]">—</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </Section>

      <Section
        title="Balance sheet"
        description={`Position at ${formatDate(range.to)}.`}
        action={<Badge tone={sheet.balanced ? "ok" : "danger"}>{sheet.balanced ? "Balanced" : `Difference ${formatEUR(sheet.difference, 2)}`}</Badge>}
      >
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--neo-ink-soft)]">Assets</p>
            <BalanceList rows={sheet.assets} emptyText="No assets booked." />
            <div className="mt-3 flex items-center justify-between border-t border-white/60 pt-2 text-xs font-semibold">
              <span className="text-[color:var(--neo-ink)]">Total assets</span>
              <span className="tnum text-[color:var(--neo-ink)]">{formatEUR(sheet.assetTotal, 2)}</span>
            </div>
          </div>
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--neo-ink-soft)]">Liabilities</p>
            <BalanceList rows={sheet.liabilities} emptyText="No liabilities booked." />
            <div className="mt-3 flex items-center justify-between border-t border-white/60 pt-2 text-xs font-semibold">
              <span className="text-[color:var(--neo-ink)]">Total liabilities</span>
              <span className="tnum text-[color:var(--neo-ink)]">{formatEUR(sheet.liabilityTotal, 2)}</span>
            </div>

            <p className="mb-2 mt-5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--neo-ink-soft)]">Equity</p>
            <BalanceList rows={sheet.equity} emptyText="No equity booked." />
            <ul className="mt-1.5 space-y-1.5">
              <li className="flex items-center justify-between gap-3 text-xs">
                <span className="text-[color:var(--neo-ink-soft)]">Result to date</span>
                <span className="font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(sheet.result, 2)}</span>
              </li>
            </ul>
            <div className="mt-3 flex items-center justify-between border-t border-white/60 pt-2 text-xs font-semibold">
              <span className="text-[color:var(--neo-ink)]">Total equity</span>
              <span className="tnum text-[color:var(--neo-ink)]">{formatEUR(sheet.equityTotal, 2)}</span>
            </div>
          </div>
        </div>
      </Section>

      <Section title="Profit & loss" description={`Result over ${range.label}.`}>
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--neo-ink-soft)]">Revenue</p>
            <BalanceList rows={pl.revenue} emptyText="No revenue in this period." />
            <div className="mt-3 flex items-center justify-between border-t border-white/60 pt-2 text-xs font-semibold">
              <span className="text-[color:var(--neo-ink)]">Total revenue</span>
              <span className="tnum text-[color:var(--neo-ink)]">{formatEUR(pl.revenueTotal, 2)}</span>
            </div>
          </div>
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--neo-ink-soft)]">Expenses</p>
            <BalanceList rows={pl.expenses} emptyText="No expenses in this period." />
            <div className="mt-3 flex items-center justify-between border-t border-white/60 pt-2 text-xs font-semibold">
              <span className="text-[color:var(--neo-ink)]">Total expenses</span>
              <span className="tnum text-[color:var(--neo-ink)]">{formatEUR(pl.expenseTotal, 2)}</span>
            </div>
          </div>
        </div>
        <div className="mt-5 flex items-center justify-between rounded-2xl neo-inset-sm px-4 py-3">
          <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">Result</span>
          <span className={`font-heading text-lg font-semibold tnum ${pl.result >= 0 ? "text-[color:var(--neo-ink)]" : "text-[color:var(--neo-danger)]"}`}>
            {formatEUR(pl.result, 2)}
          </span>
        </div>
      </Section>
    </div>
  );
}