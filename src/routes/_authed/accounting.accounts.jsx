import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Library, Plus, Search, Upload } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import Badge from "@/components/neo/Badge";
import EmptyState from "@/components/neo/EmptyState";
import Loading from "@/components/neo/Loading";
import { Input } from "@/components/neo/Inputs";
import AccountDialog from "@/components/accounting/AccountDialog";
import ImportAccountsDialog from "@/components/accounting/ImportAccountsDialog";
import { useData } from "@/lib/DataContext";
import { formatEUR } from "@/lib/format";
import { ACCOUNT_TYPES, ACCOUNT_TYPE_TONES, VAT_CODES, accountMovements, netBalance, todayIso } from "@/lib/accounting";

export const Route = createFileRoute("/_authed/accounting/accounts")({ component: ChartOfAccountsPage });

function ChartOfAccountsPage() {
  const { ledgerAccounts, ledgerEntries, ready } = useData();
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  if (!ready) return <Loading />;

  const today = todayIso();
  const movement = accountMovements(ledgerEntries, null, today);
  const term = search.trim().toLowerCase();
  const rows = ledgerAccounts
    .filter((account) => !term || `${account.code} ${account.name}`.toLowerCase().includes(term))
    .map((account) => ({ account, balance: netBalance(account, movement.get(account.code)) }));

  const totalsByType = Object.keys(ACCOUNT_TYPES).reduce((acc, type) => {
    acc[type] = ledgerAccounts
      .filter((account) => account.type === type)
      .reduce((sum, account) => sum + netBalance(account, movement.get(account.code)), 0);
    return acc;
  }, {});

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="Accounting"
        title="Chart of accounts"
        description="The ledger accounts you book on. The balance is the position to date, from the account's own side."
      >
        <button type="button" onClick={() => setImportOpen(true)} className="neo-btn px-5 py-3 text-sm font-semibold">
          <Upload className="h-4 w-4" /> Import CSV
        </button>
        <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn neo-btn-accent px-5 py-3 text-sm font-semibold">
          <Plus className="h-4 w-4" /> New account
        </button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Assets" value={formatEUR(totalsByType.asset)} hint="Bank, debtors and equipment" tone="accent" />
        <Stat label="Liabilities" value={formatEUR(totalsByType.liability)} hint="Creditors, taxes and pension" tone="warn" />
        <Stat label="Revenue" value={formatEUR(totalsByType.revenue)} hint="Booked turnover to date" tone="ok" />
        <Stat label="Expenses" value={formatEUR(totalsByType.expense)} hint="Costs to date" tone="neutral" />
      </div>

      <Section
        title="Ledger accounts"
        description={`${ledgerAccounts.length} accounts in the scheme.`}
        action={
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[color:var(--neo-ink-soft)]" />
            <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search code or name" className="w-56 pl-9" />
          </div>
        }
      >
        {rows.length === 0 ? (
          <EmptyState
            icon={Library}
            title="No accounts found"
            description="Add a ledger account to start booking entries."
            action={
              <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn px-4 py-2 text-xs font-semibold">
                New account
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto neo-scroll">
            <table className="w-full min-w-[620px] text-sm">
              <thead>
                <tr className="text-[10px] uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">
                  <th className="pb-2 text-left font-semibold">Code</th>
                  <th className="pb-2 text-left font-semibold">Account</th>
                  <th className="pb-2 text-left font-semibold">Type</th>
                  <th className="pb-2 text-left font-semibold">VAT</th>
                  <th className="pb-2 text-right font-semibold">Balance</th>
                  <th className="pb-2 text-right font-semibold" />
                </tr>
              </thead>
              <tbody>
                {rows.map(({ account, balance }) => (
                  <tr key={account.id} className="border-t border-white/60">
                    <td className="py-2.5 tnum text-[color:var(--neo-ink-soft)]">{account.code}</td>
                    <td className="py-2.5 text-[color:var(--neo-ink)]">
                      {account.name}
                      {account.active === false ? <span className="ml-2 text-[10px] text-[color:var(--neo-ink-soft)]">inactive</span> : null}
                    </td>
                    <td className="py-2.5">
                      <Badge tone={ACCOUNT_TYPE_TONES[account.type]}>{ACCOUNT_TYPES[account.type]?.label || account.type}</Badge>
                    </td>
                    <td className="py-2.5 text-[11px] text-[color:var(--neo-ink-soft)]">
                      {account.vatCode ? VAT_CODES[account.vatCode]?.label : "—"}
                    </td>
                    <td className="py-2.5 text-right font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(balance, 2)}</td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => setEditing(account)}
                        className="neo-btn px-3 py-1.5 text-[11px] font-semibold text-[color:var(--neo-ink-soft)]"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <AccountDialog open={dialogOpen} onOpenChange={setDialogOpen} accounts={ledgerAccounts} />
      <ImportAccountsDialog open={importOpen} onOpenChange={setImportOpen} />
      <AccountDialog
        open={Boolean(editing)}
        onOpenChange={(value) => setEditing(value ? editing : null)}
        record={editing}
        accounts={ledgerAccounts}
      />
    </div>
  );
}